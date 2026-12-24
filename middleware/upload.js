const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');

const UPLOAD_DIR = path.join(__dirname, '..', 'public', 'uploads', 'activities');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const IMAGE_EXTENSIONS = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif'
};

// shortcut: MIME type from client is trusted, add magic-byte check if uploads become untrusted
const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOAD_DIR),
    filename: (req, file, cb) => cb(null, `${Date.now()}-${crypto.randomUUID()}${IMAGE_EXTENSIONS[file.mimetype]}`)
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (IMAGE_EXTENSIONS[file.mimetype]) return cb(null, true);
    const error = new Error('Format gambar tidak didukung.');
    error.code = 'INVALID_IMAGE_TYPE';
    cb(error);
  }
});

function uploadActivityImage(req, res, next) {
  upload.single('image')(req, res, (error) => {
    if (!error) return next();
    const message = error.code === 'LIMIT_FILE_SIZE'
      ? 'Ukuran gambar maksimal 5MB.'
      : 'Format gambar tidak didukung. Gunakan JPG, PNG, WEBP, atau GIF.';
    res.redirect(`/admin/activities/${req.params.id}/edit?error=${encodeURIComponent(message)}`);
  });
}

module.exports = { uploadActivityImage };
