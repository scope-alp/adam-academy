
const express = require('express');
const router = express.Router();

const {
  createStudentRequest,
  getAllStudentRequests,
  updateStudentRequestStatus
} = require('../controllers/studentRequestController');

const authMiddleware = require('../middleware/authMiddleware');

// Admin yetki kontrolü
const adminMiddleware = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({
      msg: 'Bu işlem için Admin yetkisi gereklidir.'
    });
  }

  next();
};

// Public: Öğrenci talebi gönder.
// Bu endpoint kullanıcı hesabı oluşturmaz.
router.post('/', createStudentRequest);

// Admin: Tüm öğrenci taleplerini getir.
router.get(
  '/',
  authMiddleware,
  adminMiddleware,
  getAllStudentRequests
);

// Admin: Talebi onayla veya reddet.
router.put(
  '/:id/status',
  authMiddleware,
  adminMiddleware,
  updateStudentRequestStatus
);

module.exports = router;
