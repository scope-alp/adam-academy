
// backend/models/Course.js
const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },

  description: {
    type: String,
    required: true,
    trim: true
  },

  category: {
    type: String,
    required: true,
    trim: true
  },

  imageUrl: {
    type: String,
    default: ''
  },

  // Kursun genel canlı ders bağlantısı
  zoomLink: {
    type: String,
    default: ''
  },

  level: {
    type: String,
    enum: ['beginner', 'intermediate', 'advanced'],
    default: 'beginner'
  },

  price: {
    type: Number,
    default: 0,
    min: 0
  },

  isPublished: {
    type: Boolean,
    default: false
  },

  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },

  teacher: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  students: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],

  modules: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Module'
  }],

  rejectionReason: {
    type: String,
    default: ''
  },

  createdAt: {
    type: Date,
    default: Date.now
  },

  publishedAt: {
    type: Date,
    default: null
  }
});

module.exports = mongoose.model('Course', courseSchema);
