
const express = require('express');
const router = express.Router();

const {
  login,
  getMe,
  setPassword,
  forgotPassword,
  resetPassword,
  getProfile,
  updateProfile
} = require('../controllers/authController');

const authMiddleware = require('../middleware/authMiddleware');

// Giriş
router.post('/login', login);

// Mevcut oturum
router.get('/me', authMiddleware, getMe);

// İlk parola belirleme
router.post('/set-password/:token', setPassword);

// Şifre sıfırlama
router.post('/forgot-password', forgotPassword);
router.post('/reset-password/:token', resetPassword);

// Profil
router.get('/profile', authMiddleware, getProfile);
router.put('/profile', authMiddleware, updateProfile);

module.exports = router;
