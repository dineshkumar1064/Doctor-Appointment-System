const express = require('express');
const router = express.Router();
const {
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
} = require('../controllers/adminController');
const { protect } = require('../middleware/auth');
const { allowRoles } = require('../middleware/roleCheck');
const { uploadLogo: uploadLogoMiddleware, handleUpload } = require('../middleware/upload');

router.use(protect, allowRoles('admin'));

router.get('/doctors/pending', getPendingDoctors);
router.get('/doctors', getAllDoctors);
router.put('/doctors/:id/approve', approveDoctor);
router.put('/doctors/:id/reject', rejectDoctor);

router.get('/users', getAllUsers);
router.put('/users/:id/status', setUserStatus);

router.get('/appointments', getAllAppointments);

router.get('/settings', getSettings);
router.put('/settings', updateSettings);
router.post('/settings/logo', handleUpload(uploadLogoMiddleware.single('logo')), uploadLogo);

router.get('/reports', getReports);

module.exports = router;
