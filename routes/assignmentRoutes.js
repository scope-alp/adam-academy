const express = require('express');
const router = express.Router();
const protect = require('../middleware/authMiddleware');
const cloudinaryUpload = require('../middleware/cloudinaryUpload');
const {
  createAssignment,
  getAssignment,
  updateAssignment,
  deleteAssignment,
  submitAssignment,
  getSubmissions,
  gradeSubmission,
  getMySubmission,
  downloadSubmissionFile,
  deleteFileFromCloudinary // Opsiyonel
} = require('../controllers/assignmentController');

// ========== ÖNEMLİ: SIRALAMA ÇOK KRİTİK ==========
// ÖZEL ROUTES (/:assignmentId'den ÖNCE gelmeli)
router.get('/submission/:submissionId/file/:fileIndex', protect, downloadSubmissionFile);

// PARAMETRELİ ROUTES
router.get('/:assignmentId/my-submission', protect, getMySubmission);
router.get('/:assignmentId/submissions', protect, getSubmissions);
router.post('/:assignmentId/submit',
  protect,
  cloudinaryUpload.array('files', 5), // Cloudinary upload - en fazla 5 dosya
  submitAssignment
);

// EN SON: :assignmentId parametreli routes
router.get('/:assignmentId', protect, getAssignment);
router.put('/:assignmentId', protect, updateAssignment);
router.delete('/:assignmentId', protect, deleteAssignment);

// Diğer routes
router.post('/', protect, createAssignment);
router.put('/submission/:submissionId/grade', protect, gradeSubmission);

// Opsiyonel: Cloudinary'den dosya silme
router.delete('/file/:publicId', protect, deleteFileFromCloudinary);

module.exports = router;