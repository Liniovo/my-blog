const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const { verifyToken } = require('../middleware/auth');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '..', 'uploads'));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, Date.now() + '-' + Math.round(Math.random() * 1e6) + ext);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 6 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|webp/;
    const ext = allowed.test(path.extname(file.originalname).toLowerCase());
    const mime = allowed.test(file.mimetype);
    cb(null, ext && mime);
  }
});

router.post('/', verifyToken, upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.json({ code: 400, message: '请上传图片文件（jpg/png/gif/webp，最大6MB）' });
  }
  const url = `/uploads/${req.file.filename}`;
  res.json({ code: 200, data: { url } });
});

module.exports = router;
