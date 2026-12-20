
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  // Hesap ve rol bilgileri
  role: {
    type: String,
    enum: ['admin', 'teacher', 'student'],
    default: 'student',
    required: true
  },

  name: {
    type: String,
    required: true,
    trim: true
  },

  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },

  phone: {
    type: String,
    trim: true,
    default: ''
  },

  // Şifre bilgileri
  password: {
    type: String,
    required: true,
    select: false
  },

  // İlk parola belirleme
  passwordSetupToken: {
    type: String,
    select: false
  },

  passwordSetupTokenExpires: {
    type: Date,
    select: false
  },

  passwordSetupCompleted: {
    type: Boolean,
    default: true
  },

  // Şifre sıfırlama
  resetPasswordToken: {
    type: String,
    select: false
  },

  resetPasswordTokenExpires: {
    type: Date,
    select: false
  },

  // Eski e-posta doğrulama alanları
  // Eski kayıtlarla uyumluluk için korunuyor.
  emailVerified: {
    type: Boolean,
    default: true
  },

  verificationToken: {
    type: String,
    select: false
  },

  verificationTokenExpires: {
    type: Date,
    select: false
  },

  // Öğretmen bilgileri
  branch: {
    type: String,
    default: ''
  },

  experience: {
    type: String,
    default: ''
  },

  note: {
    type: String,
    default: ''
  },

  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('User', userSchema);
