// backend/models/Lesson.js
const mongoose = require('mongoose');

const lessonSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
  },
  description: String,
  
  // İÇERİK (video, PDF, kaynaklar)
  content: {
    videoUrl: String,
    pdfUrl: String,
    resources: [{
      title: String,
      url: String,
      type: {
        type: String,
        enum: ['pdf', 'video', 'link']
      }
    }]
  },
  
  // CANLI DERS BİLGİLERİ (Eski sistemden)
  zoomLink: String,
  scheduledAt: Date,
  durationMinutes: Number,
  
  // ORTAK ALANLAR
  duration: Number, // dakika cinsinden
  order: {
    type: Number,
    default: 1
  },
  module: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Module',
    required: true
  },
  course: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true
  },
  isFree: {
    type: Boolean,
    default: false
  },
  quiz: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Quiz'
  },
  assignment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Assignment'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Eski sistemden gelen verileri yeni sisteme dönüştüren middleware
lessonSchema.pre('save', function(next) {
  // zoomLink varsa content'e de ekle
  if (this.zoomLink && !this.content?.zoomLink) {
    this.content = this.content || {};
    this.content.zoomLink = this.zoomLink;
  }
  
  // durationMinutes varsa duration'a aktar
  if (this.durationMinutes && !this.duration) {
    this.duration = this.durationMinutes;
  }
  
  next();
});

module.exports = mongoose.model('Lesson', lessonSchema);