// backend/models/StudentRequest.js
const mongoose = require('mongoose');

const studentRequestSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  phone: { type: String },
  note: { type: String },
  password: { type: String, required: true }, // Formdan gelen şifre (hashli)
  
  // YENİ: Email doğrulama alanları
  emailVerified: {
    type: Boolean,
    default: false
  },
  verificationToken: String,
  verificationTokenExpires: Date,
  
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('StudentRequest', studentRequestSchema);