const express = require('express');
const router = express.Router();
const {
  createPrescription,
  updatePrescription,
  getPrescriptionById,
  getPrescriptionByAppointment,
} = require('../controllers/prescriptionController');
const { protect } = require('../middleware/auth');
const { allowRoles, requireApprovedDoctor } = require('../middleware/roleCheck');

router.use(protect);

router.post('/', allowRoles('doctor'), requireApprovedDoctor, createPrescription);
router.put('/:id', allowRoles('doctor'), requireApprovedDoctor, updatePrescription);
router.get('/appointment/:appointmentId', getPrescriptionByAppointment);
router.get('/:id', getPrescriptionById);

module.exports = router;
