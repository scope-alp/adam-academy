const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    // Yeni alanlar
  emailVerified: {
    type: Boolean,
    default: false
  },
  verificationToken: String,
  verificationTokenExpires: Date,
  resetPasswordToken: String,
  resetPasswordTokenExpires: Date,
  role: {
    type: String,
    enum: ['admin', 'teacher', 'student'],
    default: 'student',
  },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  branch: { type: String },       // öğretmen branşı
  experience: { type: String },   // deneyim süresi
  note: { type: String },         // notlar
  createdAt: {
    type: Date,
    default: Date.now,
  }
});

module.exports = mongoose.model('User', userSchema);
