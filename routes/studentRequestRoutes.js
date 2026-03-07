// backend/routes/studentRequestRoutes.js
const express = require('express');
const router = express.Router();
const {
  createStudentRequest,
  getAllStudentRequests,
  updateStudentRequestStatus,
  verifyStudentEmail // YENİ
} = require('../controllers/studentRequestController');

const authMiddleware = require('../middleware/authMiddleware');

// Public: Öğrenci talebi gönder
router.post('/', createStudentRequest);

// Public: Email doğrulama (YENİ)
router.get('/verify-email/:token', verifyStudentEmail);

// Admin: Tüm talepleri getir
router.get('/', authMiddleware, getAllStudentRequests);

// Admin: Talep durumunu güncelle
router.put('/:id/status', authMiddleware, updateStudentRequestStatus);

module.exports = router;