const express = require('express');
const router = express.Router();
const { 
  register, 
  login, 
  getMe,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
  getProfile,
  updateProfile
} = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');

router.post('/register', register);
router.post('/login', login);
router.get('/me', authMiddleware, getMe);

// Email doğrulama
router.get('/verify-email/:token', verifyEmail);
router.post('/resend-verification', resendVerification);

// Şifre sıfırlama
router.post('/forgot-password', forgotPassword);
router.post('/reset-password/:token', resetPassword);

// Profil
router.get('/profile', authMiddleware, getProfile);
router.put('/profile', authMiddleware, updateProfile);

module.exports = router;