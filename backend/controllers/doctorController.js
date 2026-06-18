const asyncHandler = require('express-async-handler');
const Doctor = require('../models/Doctor');
const Slot = require('../models/Slot');
const Settings = require('../models/Settings');
const { generateSlots, toDateKey } = require('../utils/slotGenerator');
const { haversineDistanceKm } = require('../utils/distance');
const { geocodeCityArea } = require('../utils/geocode');

// Looks up the earliest open (unbooked, not-on-hold, future) slot for each
// doctor in `doctorIds` in a single aggregation, so doctor cards can show
// "Available today 4:30 PM" without an N+1 query per doctor in the list.
const getNextAvailableSlotMap = async (doctorIds) => {
  if (doctorIds.length === 0) return {};
  const now = new Date();

  const rows = await Slot.aggregate([
    {
      $match: {
        doctor: { $in: doctorIds },
        isBooked: false,
        startTime: { $gt: now },
        $or: [{ holdExpiresAt: null }, { holdExpiresAt: { $lte: now } }],
      },
    },
    { $sort: { startTime: 1 } },
    { $group: { _id: '$doctor', nextAvailableSlot: { $first: '$startTime' } } },
  ]);

  return rows.reduce((acc, r) => ({ ...acc, [r._id.toString()]: r.nextAvailableSlot }), {});
};

// =============================================================================
// PUBLIC: browsing doctors (patients don't need to be logged in to look around)
// =============================================================================

// @desc    List/search approved doctors who are currently accepting bookings.
//          Location works two ways: pass city (+ optional area) for the
//          always-available dropdown filter, OR pass lat+lng for "near me"
//          GPS search (sorted by distance, radius from Settings or ?radiusKm).
// @route   GET /api/doctors?specialty=&search=&city=&area=&lat=&lng=&radiusKm=
// @access  Public
const listDoctors = asyncHandler(async (req, res) => {
  const { specialty, search, city, area, lat, lng, radiusKm } = req.query;

  const filter = { approvalStatus: 'approved', isAcceptingBookings: true };
  if (specialty) filter.specialty = new RegExp(`^${specialty}$`, 'i');
  if (city) filter['location.city'] = new RegExp(`^${city}$`, 'i');
  if (area) filter['location.area'] = new RegExp(`^${area}$`, 'i');

  const useNearMe = lat !== undefined && lng !== undefined && lat !== '' && lng !== '';
  if (useNearMe) {
    // Only doctors who were successfully geocoded can appear in "near me" results.
    filter['location.lat'] = { $ne: null };
    filter['location.lng'] = { $ne: null };
  }

  const doctors = await Doctor.find(filter)
    .populate('user', 'name email phone')
    .sort({ averageRating: -1, createdAt: -1 });

  const settings = await Settings.getSettings();
  const nextSlotMap = await getNextAvailableSlotMap(doctors.map((d) => d._id));

  let results = doctors.map((d) => {
    const pricing = d.computePricing(settings.commissionPercentage);
    return {
      ...d.toObject(),
      patientFacingFee: pricing.totalAmount,
      nextAvailableSlot: nextSlotMap[d._id.toString()] || null,
    };
  });

  if (search) {
    const re = new RegExp(search, 'i');
    results = results.filter((d) => re.test(d.user?.name || '') || re.test(d.specialty));
  }

  if (useNearMe) {
    const patientLat = parseFloat(lat);
    const patientLng = parseFloat(lng);
    const radius = parseFloat(radiusKm) || settings.defaultSearchRadiusKm;

    results = results
      .map((d) => ({
        ...d,
        distanceKm: Math.round(haversineDistanceKm(patientLat, patientLng, d.location.lat, d.location.lng) * 10) / 10,
      }))
      .filter((d) => d.distanceKm <= radius)
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }

  res.json(results);
});

// @desc    Distinct cities currently offered on the platform
// @route   GET /api/doctors/cities
// @access  Public
const listCities = asyncHandler(async (req, res) => {
  const cities = await Doctor.distinct('location.city', {
    approvalStatus: 'approved',
    isAcceptingBookings: true,
    'location.city': { $ne: '' },
  });
  res.json(cities.sort());
});

// @desc    Distinct areas within a city currently offered on the platform
// @route   GET /api/doctors/areas?city=
// @access  Public
const listAreas = asyncHandler(async (req, res) => {
  const { city } = req.query;
  if (!city) return res.json([]);

  const areas = await Doctor.distinct('location.area', {
    approvalStatus: 'approved',
    isAcceptingBookings: true,
    'location.city': new RegExp(`^${city}$`, 'i'),
    'location.area': { $ne: '' },
  });
  res.json(areas.sort());
});

// @desc    Distinct specialties currently offered on the platform
// @route   GET /api/doctors/specialties
// @access  Public
const listSpecialties = asyncHandler(async (req, res) => {
  const specialties = await Doctor.distinct('specialty', {
    approvalStatus: 'approved',
    isAcceptingBookings: true,
  });
  res.json(specialties.sort());
});

// @desc    Public profile for a single doctor, including the patient-facing price
// @route   GET /api/doctors/:id
// @access  Public
const getDoctorPublic = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findOne({ _id: req.params.id, approvalStatus: 'approved' }).populate(
    'user',
    'name email phone'
  );
  if (!doctor) {
    res.status(404);
    throw new Error('Doctor not found');
  }

  const settings = await Settings.getSettings();
  const pricing = doctor.computePricing(settings.commissionPercentage);
  const nextSlotMap = await getNextAvailableSlotMap([doctor._id]);

  res.json({
    ...doctor.toObject(),
    patientFacingFee: pricing.totalAmount,
    nextAvailableSlot: nextSlotMap[doctor._id.toString()] || null,
  });
});

// @desc    Available (unbooked, future) slots for a doctor, optionally filtered by date
// @route   GET /api/doctors/:id/slots?date=YYYY-MM-DD
// @access  Public
const getDoctorAvailableSlots = asyncHandler(async (req, res) => {
  const { date } = req.query;
  const now = new Date();

  const filter = {
    doctor: req.params.id,
    isBooked: false,
    startTime: { $gt: now },
    $or: [{ holdExpiresAt: null }, { holdExpiresAt: { $lte: now } }],
  };
  if (date) filter.date = date;

  const slots = await Slot.find(filter).sort({ startTime: 1 });
  res.json(slots);
});

// =============================================================================
// PRIVATE: a doctor managing their own profile & slots
// =============================================================================

// @desc    Get the logged-in doctor's own full profile (includes approval status)
// @route   GET /api/doctor/me/profile
// @access  Private (doctor)
const getMyDoctorProfile = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findOne({ user: req.user._id }).populate('user', 'name email phone');
  if (!doctor) {
    res.status(404);
    throw new Error('Doctor profile not found');
  }
  res.json(doctor);
});

// @desc    Update the logged-in doctor's own profile fields
// @route   PUT /api/doctor/me/profile
// @access  Private (doctor)
const updateMyDoctorProfile = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findOne({ user: req.user._id });
  if (!doctor) {
    res.status(404);
    throw new Error('Doctor profile not found');
  }

  const editable = ['specialty', 'qualifications', 'bio', 'consultationFee', 'yearsOfExperience'];
  editable.forEach((field) => {
    if (req.body[field] !== undefined) doctor[field] = req.body[field];
  });

  const { city, area } = req.body;
  const cityChanged = city !== undefined && city !== doctor.location.city;
  const areaChanged = area !== undefined && area !== doctor.location.area;

  if (city !== undefined) doctor.location.city = city;
  if (area !== undefined) doctor.location.area = area;

  // Only re-geocode when the address text actually changed - no point
  // re-hitting Nominatim on every unrelated profile save (e.g. fee changes).
  if (cityChanged || areaChanged) {
    const geo = await geocodeCityArea(doctor.location.city, doctor.location.area);
    doctor.location.lat = geo?.lat ?? null;
    doctor.location.lng = geo?.lng ?? null;
  }

  await doctor.save();
  res.json(doctor);
});

// @desc    Upload/replace the logged-in doctor's profile photo
// @route   POST /api/doctor/me/photo
// @access  Private (doctor)
const uploadMyPhoto = asyncHandler(async (req, res) => {
  if (!req.file) {
    res.status(400);
    throw new Error('No photo file provided');
  }
  const doctor = await Doctor.findOne({ user: req.user._id });
  if (!doctor) {
    res.status(404);
    throw new Error('Doctor profile not found');
  }
  doctor.photoUrl = `/uploads/photos/${req.file.filename}`;
  await doctor.save();
  res.json({ photoUrl: doctor.photoUrl });
});

// @desc    Toggle whether the doctor is currently accepting new bookings
// @route   PUT /api/doctor/me/accepting
// @access  Private (doctor, approved)
const setAcceptingBookings = asyncHandler(async (req, res) => {
  const { isAcceptingBookings } = req.body;
  req.doctorProfile.isAcceptingBookings = !!isAcceptingBookings;
  await req.doctorProfile.save();
  res.json({ isAcceptingBookings: req.doctorProfile.isAcceptingBookings });
});

// @desc    List all of the logged-in doctor's own slots (any status), optional ?date=
// @route   GET /api/doctor/me/slots
// @access  Private (doctor)
const getMySlots = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findOne({ user: req.user._id });
  if (!doctor) {
    res.status(404);
    throw new Error('Doctor profile not found');
  }
  const filter = { doctor: doctor._id };
  if (req.query.date) filter.date = req.query.date;

  const slots = await Slot.find(filter).sort({ startTime: 1 });
  res.json(slots);
});

// @desc    Create a single availability slot
// @route   POST /api/doctor/me/slots
// @access  Private (doctor, approved)
const createSlot = asyncHandler(async (req, res) => {
  const { startTime, endTime } = req.body;
  if (!startTime || !endTime) {
    res.status(400);
    throw new Error('startTime and endTime are required');
  }

  const start = new Date(startTime);
  const end = new Date(endTime);
  if (isNaN(start) || isNaN(end) || end <= start) {
    res.status(400);
    throw new Error('Invalid time range');
  }
  if (start <= new Date()) {
    res.status(400);
    throw new Error('Cannot create a slot in the past');
  }

  const slot = await Slot.create({
    doctor: req.doctorProfile._id,
    date: toDateKey(start),
    startTime: start,
    endTime: end,
  });

  res.status(201).json(slot);
});

// @desc    Bulk-generate slots across a time window on a given day
// @route   POST /api/doctor/me/slots/bulk
// @access  Private (doctor, approved)
// body: { date: 'YYYY-MM-DD', startTime: '09:00', endTime: '13:00', durationMinutes: 30 }
const bulkCreateSlots = asyncHandler(async (req, res) => {
  const { date, startTime, endTime, durationMinutes } = req.body;
  if (!date || !startTime || !endTime || !durationMinutes) {
    res.status(400);
    throw new Error('date, startTime, endTime, and durationMinutes are required');
  }

  const dayStart = new Date(`${date}T${startTime}:00`);
  const dayEnd = new Date(`${date}T${endTime}:00`);

  let windows;
  try {
    windows = generateSlots(dayStart, dayEnd, Number(durationMinutes));
  } catch (err) {
    res.status(400);
    throw err;
  }

  if (windows.length === 0) {
    res.status(400);
    throw new Error('No slots could be generated from that time window');
  }

  const docs = windows.map((w) => ({
    doctor: req.doctorProfile._id,
    date,
    startTime: w.startTime,
    endTime: w.endTime,
  }));

  // insertMany with ordered:false so one duplicate-time clash (unique index)
  // doesn't block the rest of the batch from being created.
  let created = [];
  try {
    created = await Slot.insertMany(docs, { ordered: false });
  } catch (err) {
    // Some succeeded, some hit the unique index (duplicate start time) - that's fine.
    if (err.insertedDocs) created = err.insertedDocs;
    else if (err.writeErrors) {
      created = docs.filter((_, i) => !err.writeErrors.some((we) => we.index === i));
    }
  }

  res.status(201).json({ requested: windows.length, created: created.length, slots: created });
});

// @desc    Delete a slot that hasn't been booked yet
// @route   DELETE /api/doctor/me/slots/:slotId
// @access  Private (doctor, approved)
const deleteSlot = asyncHandler(async (req, res) => {
  const slot = await Slot.findOne({ _id: req.params.slotId, doctor: req.doctorProfile._id });
  if (!slot) {
    res.status(404);
    throw new Error('Slot not found');
  }
  if (slot.isBooked) {
    res.status(400);
    throw new Error('Cannot delete a slot that already has a booking. Cancel the appointment first.');
  }
  await slot.deleteOne();
  res.json({ message: 'Slot deleted' });
});

module.exports = {
  listDoctors,
  listSpecialties,
  listCities,
  listAreas,
  getDoctorPublic,
  getDoctorAvailableSlots,
  getMyDoctorProfile,
  updateMyDoctorProfile,
  uploadMyPhoto,
  setAcceptingBookings,
  getMySlots,
  createSlot,
  bulkCreateSlots,
  deleteSlot,
};
