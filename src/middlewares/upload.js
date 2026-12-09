const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');

const uploadRoot = path.resolve(process.cwd(), 'uploads');

const FOLDERS = { profileImage: 'profiles', logo: 'logos', image: 'products', icon: 'icons' };
const EXTENSIONS = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(uploadRoot, FOLDERS[file.fieldname] || 'others');
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${EXTENSIONS[file.mimetype]}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: env.upload.maxFileSize, files: 2 },
  fileFilter: (req, file, cb) => {
    if (!EXTENSIONS[file.mimetype]) {
      return cb(new ApiError(400, 'Only image files are allowed (jpeg, png, webp, gif)'));
    }
    cb(null, true);
  },
});

// Single file upload: uploadSingle('profileImage')
const uploadSingle = (field) => upload.single(field);

// PATCH /account/me accepts profileImage (Client/Delivery) or logo (Commerce)
const uploadProfileOrLogo = [
  upload.fields([{ name: 'profileImage', maxCount: 1 }, { name: 'logo', maxCount: 1 }]),
  (req, res, next) => {
    const files = req.files || {};
    req.file = (files.profileImage || files.logo || [])[0];
    next();
  },
];

// Path stored in the database (served statically from /uploads)
const toPublicPath = (file) =>
  file ? `/${path.relative(process.cwd(), file.path).split(path.sep).join('/')}` : undefined;

const removeStoredFile = (publicPath) => {
  if (!publicPath || !publicPath.startsWith('/uploads/')) return;
  const absolute = path.join(process.cwd(), publicPath);
  if (absolute.startsWith(uploadRoot)) fs.unlink(absolute, () => {});
};

// Deletes files uploaded in a request that ended with an error
const cleanupUploads = (req) => {
  const files = [];
  if (req.file) files.push(req.file);
  if (req.files) Object.values(req.files).flat().forEach((f) => files.push(f));
  files.forEach((f) => fs.unlink(f.path, () => {}));
};

module.exports = { uploadSingle, uploadProfileOrLogo, toPublicPath, removeStoredFile, cleanupUploads, uploadRoot };
