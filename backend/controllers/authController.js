const asyncHandler = require('express-async-handler');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const generateToken = require('../utils/generateToken');
const { geocodeCityArea } = require('../utils/geocode');

// @desc    Register a new patient
// @route   POST /api/auth/register/patient
// @access  Public
const registerPatient = asyncHandler(async (req, res) => {
  const { name, email, password, phone, dateOfBirth, gender } = req.body;

  if (!name || !email || !password) {
    res.status(400);
    throw new Error('Name, email, and password are required');
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    res.status(400);
    throw new Error('An account with this email already exists');
  }

  const user = await User.create({
    name,
    email,
    password,
    phone,
    dateOfBirth,
    gender,
    role: 'patient',
  });

  res.status(201).json({
    user: user.toSafeObject(),
    token: generateToken(user._id, user.role),
  });
});

// @desc    Register a new doctor (pending admin approval)
// @route   POST /api/auth/register/doctor
// @access  Public (multipart/form-data, field "certificate")
const registerDoctor = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    password,
    phone,
    specialty,
    qualifications,
    bio,
    consultationFee,
    yearsOfExperience,
    city,
    area,
  } = req.body;

  if (!name || !email || !password || !specialty || !qualifications || !consultationFee || !city) {
    res.status(400);
    throw new Error('Name, email, password, specialty, qualifications, consultation fee, and city are required');
  }

  if (!req.file) {
    res.status(400);
    throw new Error('A certificate file (PDF/JPG/PNG) is required for verification');
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    res.status(400);
    throw new Error('An account with this email already exists');
  }

  const user = await User.create({
    name,
    email,
    password,
    phone,
    role: 'doctor',
  });

  const certificateUrl = `/uploads/certificates/${req.file.filename}`;

  // Best-effort geocode so "near me" search works without ever showing the
  // doctor a map. Never blocks registration if it fails or times out.
  const geo = await geocodeCityArea(city, area);

  const doctorProfile = await Doctor.create({
    user: user._id,
    specialty,
    qualifications,
    bio: bio || '',
    consultationFee,
    yearsOfExperience: yearsOfExperience || 0,
    certificateUrl,
    approvalStatus: 'pending',
    location: { city, area: area || '', lat: geo?.lat ?? null, lng: geo?.lng ?? null },
  });

  res.status(201).json({
    user: user.toSafeObject(),
    doctorProfile,
    token: generateToken(user._id, user.role),
    message: 'Registration submitted. Your account will be reviewed by an admin before you can accept bookings.',
  });
});

// @desc    Login (patient, doctor, or admin - role is read from the stored user)
// @route   POST /api/auth/login
// @access  Public
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400);
    throw new Error('Email and password are required');
  }

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    res.status(401);
    throw new Error('Invalid email or password');
  }

  if (!user.isActive) {
    res.status(403);
    throw new Error('This account has been deactivated. Contact support.');
  }

  let doctorProfile = null;
  if (user.role === 'doctor') {
    doctorProfile = await Doctor.findOne({ user: user._id });
  }

  res.json({
    user: user.toSafeObject(),
    doctorProfile,
    token: generateToken(user._id, user.role),
  });
});

// @desc    Get current logged-in user's profile
// @route   GET /api/auth/me
// @access  Private
const getMe = asyncHandler(async (req, res) => {
  let doctorProfile = null;
  if (req.user.role === 'doctor') {
    doctorProfile = await Doctor.findOne({ user: req.user._id });
  }
  res.json({ user: req.user.toSafeObject(), doctorProfile });
});

module.exports = { registerPatient, registerDoctor, login, getMe };
