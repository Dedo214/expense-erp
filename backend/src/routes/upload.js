const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { authenticate } = require('../middleware/auth');
const { uploadLimiter } = require('../middleware/rateLimit');
const uploadController = require('../controllers/uploadController');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = process.env.UPLOAD_DIR || './uploads';
    const subDir = file.fieldname === 'excel' ? 'excel' : 'documents';
    const dir = path.join(uploadDir, subDir);
    require('fs').mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = {
    documents: ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'],
    excel: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel', 'text/csv'],
  };
  const types = file.fieldname === 'excel' ? allowedTypes.excel : allowedTypes.documents;
  if (types.includes(file.mimetype)) cb(null, true);
  else cb(new Error('نوع الملف غير مسموح به'), false);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024 },
});

router.use(authenticate);
router.post('/file', uploadLimiter, upload.single('file'), uploadController.uploadFile);
router.post('/import-excel', uploadLimiter, upload.single('excel'), uploadController.importExcel);
router.get('/files', uploadController.getFiles);
router.get('/download/:id', uploadController.downloadFile);

module.exports = router;
