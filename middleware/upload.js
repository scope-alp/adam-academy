const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Uploads klasörünü kontrol et ve oluştur
const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
  console.log('📁 Uploads directory created:', uploadDir);
}

// Storage configuration
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    console.log('📁 Saving file to:', uploadDir);
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    // Benzersiz dosya adı oluştur
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const filename = file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname);
    console.log('📄 Saving file as:', filename);
    cb(null, filename);
  }
});

// Dosya filtresi - sadece belirli dosya tiplerine izin ver
const fileFilter = (req, file, cb) => {
  const allowedTypes = /pdf|doc|docx|zip|rar|jpg|jpeg|png|txt/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  console.log('📄 Checking file:', file.originalname, 'mimetype:', file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error('Only PDF, DOC, DOCX, ZIP, RAR, JPG, JPEG, PNG, TXT files are allowed'));
  }
};

// Upload middleware
const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: fileFilter
});

module.exports = upload;