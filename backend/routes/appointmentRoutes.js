const express = require('express');
const router = express.Router();
const {
  bookAppointment,
  verifyPayment,
  getMyAppointmentsAsPatient,
  getMyAppointmentsAsDoctor,
  cancelAppointment,
  suggestReschedule,
  confirmReschedule,
  markCompleted,
  getAppointmentById,
} = require('../controllers/appointmentController');
const { protect } = require('../middleware/auth');
const { allowRoles, requireApprovedDoctor } = require('../middleware/roleCheck');

router.use(protect);

// Patient-initiated booking & payment
router.post('/', allowRoles('patient'), bookAppointment);
router.post('/:id/verify-payment', allowRoles('patient'), verifyPayment);
router.get('/my', allowRoles('patient'), getMyAppointmentsAsPatient);

// Patient-initiated reschedule (always requires explicit confirm step)
router.get('/:id/reschedule/suggest', allowRoles('patient'), suggestReschedule);
router.put('/:id/reschedule/confirm', allowRoles('patient'), confirmReschedule);

// Doctor views & actions
router.get('/doctor/my', allowRoles('doctor'), requireApprovedDoctor, getMyAppointmentsAsDoctor);
router.put('/:id/complete', allowRoles('doctor'), requireApprovedDoctor, markCompleted);

// Shared - patient who owns it, doctor who owns it, or admin (checked inside controllers)
router.get('/:id', getAppointmentById);
router.put('/:id/cancel', cancelAppointment);

module.exports = router;
