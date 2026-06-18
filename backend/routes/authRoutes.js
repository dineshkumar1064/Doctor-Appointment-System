const express = require('express');
const router = express.Router();
const { registerPatient, registerDoctor, login, getMe } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { uploadCertificate, handleUpload } = require('../middleware/upload');

router.post('/register/patient', registerPatient);
router.post('/register/doctor', handleUpload(uploadCertificate.single('certificate')), registerDoctor);
router.post('/login', login);
router.get('/me', protect, getMe);

module.exports = router;
