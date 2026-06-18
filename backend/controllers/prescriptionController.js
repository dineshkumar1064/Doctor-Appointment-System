const asyncHandler = require('express-async-handler');
const Appointment = require('../models/Appointment');
const Prescription = require('../models/Prescription');

// @desc    Doctor issues a prescription for one of their (completed or in-progress) appointments
// @route   POST /api/prescriptions
// @access  Private (doctor, approved)
// body: { appointmentId, diagnosis, medicines: [{name,dosage,frequency,duration,instructions}], advice, followUpDate }
const createPrescription = asyncHandler(async (req, res) => {
  const { appointmentId, diagnosis, medicines, advice, followUpDate } = req.body;

  if (!appointmentId) {
    res.status(400);
    throw new Error('appointmentId is required');
  }

  const appointment = await Appointment.findById(appointmentId);
  if (!appointment) {
    res.status(404);
    throw new Error('Appointment not found');
  }
  if (appointment.doctor.toString() !== req.doctorProfile._id.toString()) {
    res.status(403);
    throw new Error('Not authorized to add a prescription for this appointment');
  }
  if (!['confirmed', 'completed'].includes(appointment.status)) {
    res.status(400);
    throw new Error('Prescriptions can only be added for confirmed or completed appointments');
  }

  const existing = await Prescription.findOne({ appointment: appointmentId });
  if (existing) {
    res.status(400);
    throw new Error('A prescription already exists for this appointment. Use the update endpoint instead.');
  }

  const prescription = await Prescription.create({
    appointment: appointmentId,
    doctor: req.doctorProfile._id,
    patient: appointment.patient,
    diagnosis: diagnosis || '',
    medicines: medicines || [],
    advice: advice || '',
    followUpDate: followUpDate || undefined,
  });

  appointment.prescription = prescription._id;
  await appointment.save();

  res.status(201).json(prescription);
});

// @desc    Doctor updates a prescription they previously issued
// @route   PUT /api/prescriptions/:id
// @access  Private (doctor, approved - must own it)
const updatePrescription = asyncHandler(async (req, res) => {
  const prescription = await Prescription.findById(req.params.id);
  if (!prescription) {
    res.status(404);
    throw new Error('Prescription not found');
  }
  if (prescription.doctor.toString() !== req.doctorProfile._id.toString()) {
    res.status(403);
    throw new Error('Not authorized to edit this prescription');
  }

  const editable = ['diagnosis', 'medicines', 'advice', 'followUpDate'];
  editable.forEach((field) => {
    if (req.body[field] !== undefined) prescription[field] = req.body[field];
  });

  await prescription.save();
  res.json(prescription);
});

// @desc    Get a single prescription by id
// @route   GET /api/prescriptions/:id
// @access  Private (the patient it belongs to, the issuing doctor, or admin)
const getPrescriptionById = asyncHandler(async (req, res) => {
  const prescription = await Prescription.findById(req.params.id)
    .populate({ path: 'doctor', populate: { path: 'user', select: 'name' } })
    .populate('patient', 'name email');

  if (!prescription) {
    res.status(404);
    throw new Error('Prescription not found');
  }

  const isPatient = prescription.patient._id.toString() === req.user._id.toString();
  const isDoctor = prescription.doctor.user._id.toString() === req.user._id.toString();
  if (!isPatient && !isDoctor && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Not authorized to view this prescription');
  }

  res.json(prescription);
});

// @desc    Get the prescription tied to a given appointment (if any)
// @route   GET /api/prescriptions/appointment/:appointmentId
// @access  Private (patient/doctor on the appointment, or admin)
const getPrescriptionByAppointment = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.appointmentId).populate('doctor');
  if (!appointment) {
    res.status(404);
    throw new Error('Appointment not found');
  }

  const isPatient = appointment.patient.toString() === req.user._id.toString();
  const isDoctor = req.user.role === 'doctor' && appointment.doctor.user.toString() === req.user._id.toString();
  if (!isPatient && !isDoctor && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Not authorized');
  }

  const prescription = await Prescription.findOne({ appointment: req.params.appointmentId });
  if (!prescription) {
    res.status(404);
    throw new Error('No prescription has been issued for this appointment yet');
  }

  res.json(prescription);
});

module.exports = {
  createPrescription,
  updatePrescription,
  getPrescriptionById,
  getPrescriptionByAppointment,
};
