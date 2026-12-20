const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('../config/cloudinary');

// Cloudinary storage configuration
const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: async (req, file) => {
    // Dosya adını ve uzantıyı al
    const originalName = file.originalname;
    const fileExtension = originalName.split('.').pop().toLowerCase();
    const fileNameWithoutExt = originalName.substring(0, originalName.lastIndexOf('.')) || originalName;
    
    // Geçerli karakterleri temizle (Cloudinary güvenli adlar için)
    const safeFileName = fileNameWithoutExt
      .replace(/[^a-zA-Z0-9_-]/g, '_') // Özel karakterleri _ ile değiştir
      .substring(0, 100); // Uzunluğu sınırla
    
    // Benzersiz ID ekle ama orijinal adı koru
    const uniqueSuffix = Date.now();
    const publicId = `${safeFileName}-${uniqueSuffix}`;

    // Dosya tipine göre folder belirle
    const isImage = ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(fileExtension);
    const isPdf = fileExtension === 'pdf';
    const isDoc = ['doc', 'docx'].includes(fileExtension);
    const isZip = ['zip', 'rar', '7z', 'tar', 'gz'].includes(fileExtension);
    const isTxt = fileExtension === 'txt';
    const isPpt = ['ppt', 'pptx'].includes(fileExtension);
    const isXls = ['xls', 'xlsx'].includes(fileExtension);

    let folder = 'adam-akademi/assignments';
    let resourceType = 'auto';
    
    // Dosya tipine göre alt klasör
    if (isImage) {
      folder = 'adam-akademi/assignments/images';
      resourceType = 'image';
    } else if (isPdf) {
      folder = 'adam-akademi/assignments/pdfs';
      resourceType = 'raw';
    } else if (isDoc) {
      folder = 'adam-akademi/assignments/documents';
      resourceType = 'raw';
    } else if (isZip) {
      folder = 'adam-akademi/assignments/archives';
      resourceType = 'raw';
    } else if (isPpt) {
      folder = 'adam-akademi/assignments/presentations';
      resourceType = 'raw';
    } else if (isXls) {
      folder = 'adam-akademi/assignments/spreadsheets';
      resourceType = 'raw';
    } else if (isTxt) {
      folder = 'adam-akademi/assignments/text';
      resourceType = 'raw';
    }

    console.log('📤 Uploading to Cloudinary:', { 
      originalName,
      safeFileName,
      folder, 
      resourceType, 
      publicId,
      extension: fileExtension
    });

    return {
      folder: folder,
      public_id: publicId,
      resource_type: resourceType,
      allowed_formats: ['pdf', 'doc', 'docx', 'zip', 'rar', '7z', 'jpg', 'jpeg', 'png', 'txt', 'ppt', 'pptx', 'xls', 'xlsx'],
    };
  }
});

// File filter
const fileFilter = (req, file, cb) => {
  const allowedTypes = /pdf|doc|docx|zip|rar|7z|jpg|jpeg|png|txt|ppt|pptx|xls|xlsx/;
  const extname = allowedTypes.test(file.originalname.split('.').pop().toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  console.log('📄 Checking file:', { 
    originalname: file.originalname, 
    mimetype: file.mimetype,
    extension: file.originalname.split('.').pop().toLowerCase()
  });

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error('Only PDF, DOC, DOCX, ZIP, RAR, 7Z, JPG, JPEG, PNG, TXT, PPT, PPTX, XLS, XLSX files are allowed'));
  }
};

// Upload middleware
const upload = multer({
  storage: storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB limit
  fileFilter: fileFilter
});

console.log('✅ Cloudinary upload middleware configured');

module.exports = upload;