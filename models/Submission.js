const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema({
  assignment: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Assignment', 
    required: true 
  },
  student: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  course: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Course' 
  },
  files: [{
    fileName: String,
    fileUrl: String,      // Cloudinary URL
    fileSize: Number,
    publicId: String,      // Cloudinary public ID (silme için)
    uploadedAt: { type: Date, default: Date.now }
  }],
  notes: String,
  status: { 
    type: String, 
    enum: ['submitted', 'graded', 'late'], 
    default: 'submitted' 
  },
  grade: Number,
  feedback: String,
  submittedAt: { 
    type: Date, 
    default: Date.now 
  },
  gradedAt: Date
});

module.exports = mongoose.model('Submission', submissionSchema);