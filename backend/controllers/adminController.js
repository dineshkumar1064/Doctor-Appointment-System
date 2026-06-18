const asyncHandler = require('express-async-handler');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const Appointment = require('../models/Appointment');
const Settings = require('../models/Settings');
const { notify } = require('../utils/notify');

// =============================================================================
// Doctor approval workflow
// =============================================================================

// @desc    List doctors pending approval
// @route   GET /api/admin/doctors/pending
// @access  Private (admin)
const getPendingDoctors = asyncHandler(async (req, res) => {
  const doctors = await Doctor.find({ approvalStatus: 'pending' })
    .populate('user', 'name email phone createdAt')
    .sort({ createdAt: 1 });
  res.json(doctors);
});

// @desc    List all doctors, optionally filtered by approval status
// @route   GET /api/admin/doctors?status=approved|pending|rejected
// @access  Private (admin)
const getAllDoctors = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.approvalStatus = req.query.status;

  const doctors = await Doctor.find(filter).populate('user', 'name email phone createdAt').sort({ createdAt: -1 });
  res.json(doctors);
});

// @desc    Approve a doctor's registration
// @route   PUT /api/admin/doctors/:id/approve
// @access  Private (admin)
const approveDoctor = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id).populate('user', 'name email');
  if (!doctor) {
    res.status(404);
    throw new Error('Doctor not found');
  }

  doctor.approvalStatus = 'approved';
  doctor.approvedAt = new Date();
  doctor.approvedBy = req.user._id;
  doctor.rejectionReason = '';
  await doctor.save();

  await notify({
    recipientId: doctor.user._id,
    type: 'doctor_approved',
    title: 'Your doctor profile has been approved',
    message: 'Congratulations - your profile is now live on the platform. You can start adding availability and accepting bookings.',
  });

  res.json({ message: 'Doctor approved', doctor });
});

// @desc    Reject a doctor's registration
// @route   PUT /api/admin/doctors/:id/reject
// @access  Private (admin)
// body: { reason }
const rejectDoctor = asyncHandler(async (req, res) => {
  const { reason } = req.body;
  const doctor = await Doctor.findById(req.params.id).populate('user', 'name email');
  if (!doctor) {
    res.status(404);
    throw new Error('Doctor not found');
  }

  doctor.approvalStatus = 'rejected';
  doctor.rejectionReason = reason || 'Did not meet verification requirements';
  await doctor.save();

  await notify({
    recipientId: doctor.user._id,
    type: 'doctor_rejected',
    title: 'Your doctor application was not approved',
    message: `Reason: ${doctor.rejectionReason}. You're welcome to update your details and resubmit your certificate.`,
  });

  res.json({ message: 'Doctor rejected', doctor });
});

// =============================================================================
// User / doctor monitoring
// =============================================================================

// @desc    List patients (and optionally all users) for admin monitoring
// @route   GET /api/admin/users?role=patient
// @access  Private (admin)
const getAllUsers = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  const users = await User.find(filter).sort({ createdAt: -1 });
  res.json(users);
});

// @desc    Activate/deactivate a user account
// @route   PUT /api/admin/users/:id/status
// @access  Private (admin)
// body: { isActive }
const setUserStatus = asyncHandler(async (req, res) => {
  const { isActive } = req.body;
  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }
  if (user.role === 'admin') {
    res.status(400);
    throw new Error('Cannot deactivate an admin account');
  }
  user.isActive = !!isActive;
  await user.save();
  res.json({ message: `User ${isActive ? 'activated' : 'deactivated'}`, user: user.toSafeObject() });
});

// @desc    List all appointments platform-wide, with optional filters
// @route   GET /api/admin/appointments?status=&doctorId=
// @access  Private (admin)
const getAllAppointments = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.doctorId) filter.doctor = req.query.doctorId;

  const appointments = await Appointment.find(filter)
    .populate({ path: 'doctor', populate: { path: 'user', select: 'name' } })
    .populate('patient', 'name email')
    .sort({ appointmentTime: -1 })
    .limit(500);

  res.json(appointments);
});

// =============================================================================
// Platform settings
// =============================================================================

// @desc    Get current platform settings
// @route   GET /api/admin/settings
// @access  Private (admin)
const getSettings = asyncHandler(async (req, res) => {
  const settings = await Settings.getSettings();
  res.json(settings);
});

// @desc    Update platform settings (commission %, refund %, cancellation window, app name)
// @route   PUT /api/admin/settings
// @access  Private (admin)
const updateSettings = asyncHandler(async (req, res) => {
  const settings = await Settings.getSettings();

  const editable = [
    'appName',
    'commissionPercentage',
    'cancellationWindowHours',
    'refundPercentageOutsideWindow',
    'defaultSearchRadiusKm',
  ];
  editable.forEach((field) => {
    if (req.body[field] !== undefined) settings[field] = req.body[field];
  });
  settings.updatedBy = req.user._id;

  await settings.save();
  res.json(settings);
});

// @desc    Upload/replace the platform logo
// @route   POST /api/admin/settings/logo
// @access  Private (admin)
const uploadLogo = asyncHandler(async (req, res) => {
  if (!req.file) {
    res.status(400);
    throw new Error('No logo file provided');
  }
  const settings = await Settings.getSettings();
  settings.appLogoUrl = `/uploads/logos/${req.file.filename}`;
  settings.updatedBy = req.user._id;
  await settings.save();
  res.json({ appLogoUrl: settings.appLogoUrl });
});

// =============================================================================
// Reporting
// =============================================================================

// @desc    Platform-level reporting: appointment counts, revenue split, etc.
// @route   GET /api/admin/reports
// @access  Private (admin)
const getReports = asyncHandler(async (req, res) => {
  const [statusCounts, revenue, topDoctors, totals] = await Promise.all([
    Appointment.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),

    Appointment.aggregate([
      { $match: { paymentStatus: { $in: ['paid', 'refunded', 'partially_refunded'] } } },
      {
        $group: {
          _id: null,
          grossRevenue: { $sum: '$totalAmount' },
          doctorPayout: { $sum: '$doctorFee' },
          commissionRevenue: { $sum: '$commissionAmount' },
          totalRefunded: { $sum: { $ifNull: ['$refundAmount', 0] } },
        },
      },
    ]),

    Appointment.aggregate([
      { $match: { status: { $in: ['confirmed', 'completed'] } } },
      { $group: { _id: '$doctor', appointmentCount: { $sum: 1 }, revenue: { $sum: '$totalAmount' } } },
      { $sort: { appointmentCount: -1 } },
      { $limit: 5 },
      {
        $lookup: { from: 'doctors', localField: '_id', foreignField: '_id', as: 'doctor' },
      },
      { $unwind: '$doctor' },
      {
        $lookup: { from: 'users', localField: 'doctor.user', foreignField: '_id', as: 'doctorUser' },
      },
      { $unwind: '$doctorUser' },
      {
        $project: {
          appointmentCount: 1,
          revenue: 1,
          specialty: '$doctor.specialty',
          doctorName: '$doctorUser.name',
        },
      },
    ]),

    Promise.all([
      User.countDocuments({ role: 'patient' }),
      Doctor.countDocuments({ approvalStatus: 'approved' }),
      Doctor.countDocuments({ approvalStatus: 'pending' }),
      Appointment.countDocuments(),
    ]),
  ]);

  const [totalPatients, totalApprovedDoctors, totalPendingDoctors, totalAppointments] = totals;

  res.json({
    totals: { totalPatients, totalApprovedDoctors, totalPendingDoctors, totalAppointments },
    statusCounts: statusCounts.reduce((acc, s) => ({ ...acc, [s._id]: s.count }), {}),
    revenue: revenue[0] || {
      grossRevenue: 0,
      doctorPayout: 0,
      commissionRevenue: 0,
      totalRefunded: 0,
    },
    topDoctors,
  });
});

module.exports = {
  getPendingDoctors,
  getAllDoctors,
  approveDoctor,
  rejectDoctor,
  getAllUsers,
  setUserStatus,
  getAllAppointments,
  getSettings,
  updateSettings,
  uploadLogo,
  getReports,
};
