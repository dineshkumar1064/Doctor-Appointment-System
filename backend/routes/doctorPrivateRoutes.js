const express = require('express');
const router = express.Router();
const {
  getMyDoctorProfile,
  updateMyDoctorProfile,
  uploadMyPhoto,
  setAcceptingBookings,
  getMySlots,
  createSlot,
  bulkCreateSlots,
  deleteSlot,
} = require('../controllers/doctorController');
const { protect } = require('../middleware/auth');
const { allowRoles, requireApprovedDoctor } = require('../middleware/roleCheck');
const { uploadPhoto, handleUpload } = require('../middleware/upload');

// Everything here requires a logged-in user with role "doctor"
router.use(protect, allowRoles('doctor'));

// Profile - allowed even while pending approval, so the doctor can complete their info
router.get('/me/profile', getMyDoctorProfile);
router.put('/me/profile', updateMyDoctorProfile);
router.post('/me/photo', handleUpload(uploadPhoto.single('photo')), uploadMyPhoto);

// Everything below requires the doctor to be admin-approved
router.use(requireApprovedDoctor);

router.put('/me/accepting', setAcceptingBookings);
router.get('/me/slots', getMySlots);
router.post('/me/slots', createSlot);
router.post('/me/slots/bulk', bulkCreateSlots);
router.delete('/me/slots/:slotId', deleteSlot);

module.exports = router;
