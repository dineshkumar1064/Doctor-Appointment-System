const multer = require('multer');
const path = require('path');
const fs = require('fs');

const MAX_BYTES = (parseInt(process.env.MAX_UPLOAD_MB, 10) || 5) * 1024 * 1024;

const ensureDir = (dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
};

const makeStorage = (subfolder) => {
  const dest = path.join(__dirname, '..', 'uploads', subfolder);
  ensureDir(dest);
  return multer.diskStorage({
    destination: (req, file, cb) => cb(null, dest),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname);
      const safeBase = path
        .basename(file.originalname, ext)
        .replace(/[^a-zA-Z0-9_-]/g, '')
        .slice(0, 40);
      cb(null, `${Date.now()}-${safeBase}${ext}`);
    },
  });
};

const certificateFileFilter = (req, file, cb) => {
  const allowed = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
  if (allowed.includes(file.mimetype)) cb(null, true);
  else cb(new Error('Certificate must be a PDF, JPG, or PNG file'));
};

const imageFileFilter = (req, file, cb) => {
  const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/svg+xml'];
  if (allowed.includes(file.mimetype)) cb(null, true);
  else cb(new Error('File must be an image (JPG, PNG, WEBP, or SVG)'));
};

const uploadCertificate = multer({
  storage: makeStorage('certificates'),
  limits: { fileSize: MAX_BYTES },
  fileFilter: certificateFileFilter,
});

const uploadLogo = multer({
  storage: makeStorage('logos'),
  limits: { fileSize: MAX_BYTES },
  fileFilter: imageFileFilter,
});

const uploadPhoto = multer({
  storage: makeStorage('photos'),
  limits: { fileSize: MAX_BYTES },
  fileFilter: imageFileFilter,
});

// Wraps a multer middleware so file-validation errors come back as clean
// JSON (400) instead of an unhandled exception / generic 500.
const handleUpload = (multerMiddleware) => (req, res, next) => {
  multerMiddleware(req, res, (err) => {
    if (err) {
      return res.status(400).json({ message: err.message || 'File upload failed' });
    }
    next();
  });
};

module.exports = { uploadCertificate, uploadLogo, uploadPhoto, handleUpload };
