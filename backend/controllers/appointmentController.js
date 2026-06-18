const asyncHandler = require('express-async-handler');
const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Slot = require('../models/Slot');
const Doctor = require('../models/Doctor');
const Settings = require('../models/Settings');
const { getRazorpay } = require('../utils/razorpay');
const { notify } = require('../utils/notify');

const HOLD_MINUTES = 10; // how long an unpaid booking reserves the slot

// ---------------------------------------------------------------------------
// @desc    Patient initiates a booking: atomically reserve the slot, snapshot
//          the fee breakdown, and create a Razorpay order.
// @route   POST /api/appointments
// @access  Private (patient)
// ---------------------------------------------------------------------------
const bookAppointment = asyncHandler(async (req, res) => {
  const { slotId, notes } = req.body;
  if (!slotId) {
    res.status(400);
    throw new Error('slotId is required');
  }

  const slot = await Slot.findById(slotId);
  if (!slot) {
    res.status(404);
    throw new Error('Slot not found');
  }

  const doctor = await Doctor.findById(slot.doctor);
  if (!doctor || doctor.approvalStatus !== 'approved' || !doctor.isAcceptingBookings) {
    res.status(400);
    throw new Error('This doctor is not currently accepting bookings');
  }

  if (slot.startTime <= new Date()) {
    res.status(400);
    throw new Error('This slot is in the past and cannot be booked');
  }

  // --- Atomic slot reservation -------------------------------------------
  // This single findOneAndUpdate is the race-condition guard: MongoDB
  // executes it as one atomic operation, so two patients hitting "book" at
  // the same instant cannot both succeed against the same slot. We treat a
  // slot as "free" if it's never been booked, OR its previous payment hold
  // has expired (abandoned checkout).
  const now = new Date();
  const holdExpiresAt = new Date(now.getTime() + HOLD_MINUTES * 60000);

  const reservedSlot = await Slot.findOneAndUpdate(
    {
      _id: slotId,
      isBooked: false,
      $or: [{ holdExpiresAt: null }, { holdExpiresAt: { $lte: now } }],
    },
    { $set: { holdExpiresAt } },
    { new: true }
  );

  if (!reservedSlot) {
    res.status(409);
    throw new Error('This slot was just booked by someone else. Please pick another slot.');
  }

  try {
    const settings = await Settings.getSettings();
    const { doctorFee, commissionAmount, totalAmount, commissionPercentage } = doctor.computePricing(
      settings.commissionPercentage
    );

    const appointment = await Appointment.create({
      patient: req.user._id,
      doctor: doctor._id,
      slot: slot._id,
      appointmentTime: slot.startTime,
      doctorFee,
      commissionPercentage,
      commissionAmount,
      totalAmount,
      status: 'pending_payment',
      paymentStatus: 'unpaid',
      notes: notes || '',
    });

    reservedSlot.appointment = appointment._id;
    await reservedSlot.save();

    const razorpay = getRazorpay();
    const order = await razorpay.orders.create({
      amount: totalAmount * 100, // paise
      currency: 'INR',
      receipt: `appt_${appointment._id}`,
      notes: { appointmentId: appointment._id.toString() },
    });

    appointment.razorpayOrderId = order.id;
    await appointment.save();

    res.status(201).json({
      appointment,
      razorpayOrder: order,
      razorpayKeyId: process.env.RAZORPAY_KEY_ID,
      holdExpiresAt,
    });
  } catch (err) {
    // Roll back the slot reservation manually since we're not using a
    // multi-document transaction (kept this way so the app runs against a
    // plain standalone MongoDB instance without needing a replica set).
    await Slot.findByIdAndUpdate(slotId, { $set: { holdExpiresAt: null, appointment: null } });
    throw err;
  }
});

// ---------------------------------------------------------------------------
// @desc    Verify Razorpay payment signature and confirm the appointment
// @route   POST /api/appointments/:id/verify-payment
// @access  Private (patient)
// ---------------------------------------------------------------------------
const verifyPayment = asyncHandler(async (req, res) => {
  const crypto = require('crypto');
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

  const appointment = await Appointment.findById(req.params.id).populate({
    path: 'doctor',
    populate: { path: 'user', select: 'name email' },
  });
  if (!appointment) {
    res.status(404);
    throw new Error('Appointment not found');
  }
  if (appointment.patient.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error('Not authorized to verify this appointment');
  }
  if (appointment.status !== 'pending_payment') {
    res.status(400);
    throw new Error(`Appointment is already ${appointment.status}`);
  }
  if (appointment.razorpayOrderId !== razorpay_order_id) {
    res.status(400);
    throw new Error('Order ID mismatch');
  }

  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  if (expectedSignature !== razorpay_signature) {
    appointment.status = 'payment_failed';
    appointment.paymentStatus = 'failed';
    await appointment.save();
    res.status(400);
    throw new Error('Payment signature verification failed');
  }

  appointment.status = 'confirmed';
  appointment.paymentStatus = 'paid';
  appointment.razorpayPaymentId = razorpay_payment_id;
  await appointment.save();

  await Slot.findByIdAndUpdate(appointment.slot, { $set: { isBooked: true, holdExpiresAt: null } });

  const when = new Date(appointment.appointmentTime).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  await notify({
    recipientId: appointment.patient,
    type: 'booking_confirmation',
    title: 'Appointment confirmed',
    message: `Your appointment with Dr. ${appointment.doctor.user.name} is confirmed for ${when}. Total paid: ₹${appointment.totalAmount}.`,
    relatedAppointment: appointment._id,
  });

  await notify({
    recipientId: appointment.doctor.user._id,
    type: 'booking_confirmation',
    title: 'New appointment booked',
    message: `A patient has booked a confirmed appointment with you for ${when}.`,
    relatedAppointment: appointment._id,
  });

  res.json({ message: 'Payment verified, appointment confirmed', appointment });
});

// ---------------------------------------------------------------------------
// @desc    Get appointments for the logged-in patient
// @route   GET /api/appointments/my
// @access  Private (patient)
// ---------------------------------------------------------------------------
const getMyAppointmentsAsPatient = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = { patient: req.user._id };
  if (status) filter.status = status;

  const appointments = await Appointment.find(filter)
    .populate({ path: 'doctor', populate: { path: 'user', select: 'name email phone' } })
    .populate('slot')
    .populate('prescription')
    .sort({ appointmentTime: -1 });

  res.json(appointments);
});

// ---------------------------------------------------------------------------
// @desc    Get appointments for the logged-in doctor
// @route   GET /api/appointments/doctor/my
// @access  Private (doctor, approved)
// ---------------------------------------------------------------------------
const getMyAppointmentsAsDoctor = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = { doctor: req.doctorProfile._id };
  if (status) filter.status = status;

  const appointments = await Appointment.find(filter)
    .populate('patient', 'name email phone')
    .populate('slot')
    .populate('prescription')
    .sort({ appointmentTime: -1 });

  res.json(appointments);
});

// ---------------------------------------------------------------------------
// @desc    Cancel an appointment (by patient or the treating doctor)
// @route   PUT /api/appointments/:id/cancel
// @access  Private (patient who owns it, or doctor who owns it, or admin)
// ---------------------------------------------------------------------------
const cancelAppointment = asyncHandler(async (req, res) => {
  const { reason } = req.body;
  const appointment = await Appointment.findById(req.params.id).populate('doctor');
  if (!appointment) {
    res.status(404);
    throw new Error('Appointment not found');
  }

  const isOwnerPatient = appointment.patient.toString() === req.user._id.toString();
  const isOwnerDoctor =
    req.user.role === 'doctor' && appointment.doctor.user.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';

  if (!isOwnerPatient && !isOwnerDoctor && !isAdmin) {
    res.status(403);
    throw new Error('Not authorized to cancel this appointment');
  }

  if (!['confirmed', 'pending_payment'].includes(appointment.status)) {
    res.status(400);
    throw new Error(`Cannot cancel an appointment that is already ${appointment.status}`);
  }

  const settings = await Settings.getSettings();
  const hoursUntilAppointment = (appointment.appointmentTime - new Date()) / (1000 * 60 * 60);

  // The 24-hour (admin-configurable) restriction applies to patient-initiated
  // cancellations of already-confirmed, paid appointments. Doctors/admins can
  // still cancel inside the window (e.g. doctor emergency) - in that case the
  // patient is always made whole with a full refund regardless of the
  // window, since the patient isn't the one breaking the policy.
  let refundPercentage = 0;
  if (appointment.status === 'confirmed') {
    if (isOwnerPatient && hoursUntilAppointment < settings.cancellationWindowHours) {
      res.status(400);
      throw new Error(
        `Cancellations are not allowed within ${settings.cancellationWindowHours} hours of the appointment`
      );
    }
    refundPercentage = isOwnerPatient ? settings.refundPercentageOutsideWindow : 100;
  }

  let refundAmount = 0;
  let razorpayRefundId = null;

  if (appointment.paymentStatus === 'paid' && refundPercentage > 0) {
    refundAmount = Math.round((appointment.totalAmount * refundPercentage) / 100);
    try {
      const razorpay = getRazorpay();
      const refund = await razorpay.payments.refund(appointment.razorpayPaymentId, {
        amount: refundAmount * 100,
        notes: { reason: reason || 'Appointment cancelled', appointmentId: appointment._id.toString() },
      });
      razorpayRefundId = refund.id;
    } catch (err) {
      console.error('[razorpay] Refund failed:', err.message);
      // Continue cancelling the appointment even if the refund call fails -
      // the refund can be retried/handled manually by the admin. We record
      // the attempted amount either way for auditability.
    }
  }

  appointment.status = 'cancelled';
  appointment.cancelledAt = new Date();
  appointment.cancelledBy = req.user._id;
  appointment.cancellationReason = reason || '';
  appointment.refundPercentageApplied = refundPercentage;
  appointment.refundAmount = refundAmount;
  appointment.razorpayRefundId = razorpayRefundId;
  appointment.paymentStatus =
    refundAmount > 0 ? (refundAmount === appointment.totalAmount ? 'refunded' : 'partially_refunded') : appointment.paymentStatus;
  await appointment.save();

  await Slot.findByIdAndUpdate(appointment.slot, {
    $set: { isBooked: false, holdExpiresAt: null, appointment: null },
  });

  await notify({
    recipientId: appointment.patient,
    type: 'cancellation',
    title: 'Appointment cancelled',
    message: refundAmount
      ? `Your appointment has been cancelled. A refund of ₹${refundAmount} has been initiated.`
      : 'Your appointment has been cancelled.',
    relatedAppointment: appointment._id,
  });

  await notify({
    recipientId: appointment.doctor.user,
    type: 'cancellation',
    title: 'Appointment cancelled',
    message: 'An appointment on your schedule has been cancelled and the slot is now free.',
    relatedAppointment: appointment._id,
  });

  res.json({ message: 'Appointment cancelled', appointment });
});

// ---------------------------------------------------------------------------
// @desc    Suggest the doctor's next available slot for a reschedule
// @route   GET /api/appointments/:id/reschedule/suggest
// @access  Private (patient who owns the appointment)
// ---------------------------------------------------------------------------
const suggestReschedule = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) {
    res.status(404);
    throw new Error('Appointment not found');
  }
  if (appointment.patient.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error('Not authorized');
  }
  if (appointment.status !== 'confirmed') {
    res.status(400);
    throw new Error('Only confirmed appointments can be rescheduled');
  }

  const settings = await Settings.getSettings();
  const hoursUntilAppointment = (appointment.appointmentTime - new Date()) / (1000 * 60 * 60);
  if (hoursUntilAppointment < settings.cancellationWindowHours) {
    res.status(400);
    throw new Error(
      `Rescheduling is not allowed within ${settings.cancellationWindowHours} hours of the appointment`
    );
  }

  const nextSlot = await Slot.findOne({
    doctor: appointment.doctor,
    isBooked: false,
    startTime: { $gt: new Date() },
    _id: { $ne: appointment.slot },
    $or: [{ holdExpiresAt: null }, { holdExpiresAt: { $lte: new Date() } }],
  }).sort({ startTime: 1 });

  if (!nextSlot) {
    res.status(404);
    throw new Error('No available slots found for this doctor right now');
  }

  // Nothing is changed yet - this is just a suggestion the patient must
  // explicitly confirm via /reschedule/confirm.
  res.json({ suggestedSlot: nextSlot });
});

// ---------------------------------------------------------------------------
// @desc    Confirm a reschedule to a specific slot (requires explicit consent)
// @route   PUT /api/appointments/:id/reschedule/confirm
// @access  Private (patient who owns the appointment)
// ---------------------------------------------------------------------------
const confirmReschedule = asyncHandler(async (req, res) => {
  const { newSlotId } = req.body;
  if (!newSlotId) {
    res.status(400);
    throw new Error('newSlotId is required');
  }

  const appointment = await Appointment.findById(req.params.id).populate('doctor');
  if (!appointment) {
    res.status(404);
    throw new Error('Appointment not found');
  }
  if (appointment.patient.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error('Not authorized');
  }
  if (appointment.status !== 'confirmed') {
    res.status(400);
    throw new Error('Only confirmed appointments can be rescheduled');
  }

  const settings = await Settings.getSettings();
  const hoursUntilAppointment = (appointment.appointmentTime - new Date()) / (1000 * 60 * 60);
  if (hoursUntilAppointment < settings.cancellationWindowHours) {
    res.status(400);
    throw new Error(
      `Rescheduling is not allowed within ${settings.cancellationWindowHours} hours of the appointment`
    );
  }

  const now = new Date();
  const newSlot = await Slot.findOneAndUpdate(
    {
      _id: newSlotId,
      doctor: appointment.doctor._id,
      isBooked: false,
      $or: [{ holdExpiresAt: null }, { holdExpiresAt: { $lte: now } }],
    },
    { $set: { isBooked: true, holdExpiresAt: null } },
    { new: true }
  );

  if (!newSlot) {
    res.status(409);
    throw new Error('That slot is no longer available. Please request a new suggestion.');
  }

  // Free the old slot
  await Slot.findByIdAndUpdate(appointment.slot, {
    $set: { isBooked: false, holdExpiresAt: null, appointment: null },
  });

  const newAppointment = await Appointment.create({
    patient: appointment.patient,
    doctor: appointment.doctor._id,
    slot: newSlot._id,
    appointmentTime: newSlot.startTime,
    doctorFee: appointment.doctorFee,
    commissionPercentage: appointment.commissionPercentage,
    commissionAmount: appointment.commissionAmount,
    totalAmount: appointment.totalAmount,
    status: 'confirmed',
    paymentStatus: appointment.paymentStatus,
    razorpayOrderId: appointment.razorpayOrderId,
    razorpayPaymentId: appointment.razorpayPaymentId,
    rescheduledFrom: appointment._id,
    notes: appointment.notes,
  });

  newSlot.appointment = newAppointment._id;
  await newSlot.save();

  appointment.status = 'rescheduled';
  appointment.rescheduledTo = newAppointment._id;
  await appointment.save();

  const when = new Date(newAppointment.appointmentTime).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  await notify({
    recipientId: newAppointment.patient,
    type: 'reschedule',
    title: 'Appointment rescheduled',
    message: `Your appointment has been moved to ${when}.`,
    relatedAppointment: newAppointment._id,
  });

  await notify({
    recipientId: appointment.doctor.user,
    type: 'reschedule',
    title: 'Appointment rescheduled',
    message: `A patient rescheduled their appointment with you to ${when}.`,
    relatedAppointment: newAppointment._id,
  });

  res.json({ message: 'Appointment rescheduled', appointment: newAppointment });
});

// ---------------------------------------------------------------------------
// @desc    Doctor marks an appointment completed (optionally with a prescription)
// @route   PUT /api/appointments/:id/complete
// @access  Private (doctor who owns it, approved)
// ---------------------------------------------------------------------------
const markCompleted = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) {
    res.status(404);
    throw new Error('Appointment not found');
  }
  if (appointment.doctor.toString() !== req.doctorProfile._id.toString()) {
    res.status(403);
    throw new Error('Not authorized');
  }
  if (appointment.status !== 'confirmed') {
    res.status(400);
    throw new Error(`Cannot complete an appointment that is ${appointment.status}`);
  }

  appointment.status = 'completed';
  appointment.completedAt = new Date();
  await appointment.save();

  await notify({
    recipientId: appointment.patient,
    type: 'completion',
    title: 'Appointment completed',
    message: 'Your consultation has been marked complete. Check your prescriptions tab for any notes from the doctor.',
    relatedAppointment: appointment._id,
  });

  res.json({ message: 'Appointment marked as completed', appointment });
});

const getAppointmentById = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id)
    .populate({ path: 'doctor', populate: { path: 'user', select: 'name email phone' } })
    .populate('patient', 'name email phone')
    .populate('slot')
    .populate('prescription');

  if (!appointment) {
    res.status(404);
    throw new Error('Appointment not found');
  }

  const isPatient = appointment.patient._id.toString() === req.user._id.toString();
  const isDoctor = appointment.doctor.user._id.toString() === req.user._id.toString();
  if (!isPatient && !isDoctor && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Not authorized to view this appointment');
  }

  res.json(appointment);
});

module.exports = {
  bookAppointment,
  verifyPayment,
  getMyAppointmentsAsPatient,
  getMyAppointmentsAsDoctor,
  cancelAppointment,
  suggestReschedule,
  confirmReschedule,
  markCompleted,
  getAppointmentById,
};
