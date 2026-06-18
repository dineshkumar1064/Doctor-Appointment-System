const asyncHandler = require('express-async-handler');

// Usage: router.get('/admin/x', protect, allowRoles('admin'), handler)
const allowRoles = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    res.status(403);
    throw new Error(`Access denied. Requires one of roles: ${roles.join(', ')}`);
  }
  next();
};

// Specifically guards doctor-only routes that require the doctor profile
// itself to be admin-approved before they can act (e.g. publish slots,
// appear in search, accept bookings).
// Wrapped in asyncHandler so a thrown error inside this async middleware is
// forwarded to next(err) instead of becoming an unhandled promise rejection
// (Express does not await middleware functions on its own).
const requireApprovedDoctor = asyncHandler(async (req, res, next) => {
  const Doctor = require('../models/Doctor');
  const doctorProfile = await Doctor.findOne({ user: req.user._id });

  if (!doctorProfile) {
    res.status(404);
    throw new Error('Doctor profile not found');
  }
  if (doctorProfile.approvalStatus !== 'approved') {
    res.status(403);
    throw new Error(
      `Your doctor profile is ${doctorProfile.approvalStatus}. You cannot perform this action until an admin approves your account.`
    );
  }

  req.doctorProfile = doctorProfile;
  next();
});

module.exports = { allowRoles, requireApprovedDoctor };
