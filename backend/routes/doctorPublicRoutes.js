const express = require('express');
const router = express.Router();
const {
  listDoctors,
  listSpecialties,
  listCities,
  listAreas,
  getDoctorPublic,
  getDoctorAvailableSlots,
} = require('../controllers/doctorController');

// All public - patients can browse without logging in
router.get('/', listDoctors);
router.get('/specialties', listSpecialties);
router.get('/cities', listCities);
router.get('/areas', listAreas);
router.get('/:id', getDoctorPublic);
router.get('/:id/slots', getDoctorAvailableSlots);

module.exports = router;
