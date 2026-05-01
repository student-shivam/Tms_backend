const multer = require("multer");

const storage = multer.memoryStorage();

const allowedTypes = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/svg+xml",
  "application/pdf"
];

function fileFilter(req, file, cb) {
  if (allowedTypes.includes(file.mimetype)) return cb(null, true);
  cb(new Error("Invalid file type"), false);
}

const uploadAttachment = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter
});

module.exports = uploadAttachment;

