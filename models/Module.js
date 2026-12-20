const mongoose = require('mongoose');

const moduleSchema = new mongoose.Schema({
  title: { 
    type: String, 
    required: true 
  },
  description: String,
  order: { 
    type: Number, 
    default: 1 
  },
  course: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Course', 
    required: true 
  },
  lessons: [{ 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Lesson' 
  }],
  totalDuration: { 
    type: Number, 
    default: 0 
  },
  isPublished: { 
    type: Boolean, 
    default: false 
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Populate için virtual populate ekleyelim (opsiyonel)
moduleSchema.virtual('lessonCount').get(function() {
  return this.lessons?.length || 0;
});

module.exports = mongoose.model('Module', moduleSchema);