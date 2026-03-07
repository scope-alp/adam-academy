// backend/models/Progress.js
const mongoose = require('mongoose');

const progressSchema = new mongoose.Schema({
  student: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  course: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Course', 
    required: true 
  },
  completedLessons: [{ 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Lesson' 
  }],
  completedQuizzes: [{ 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Quiz' 
  }],
  completedAssignments: [{ 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Assignment' 
  }],
  quizScores: [{
    quizId: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz' },
    score: Number,
    passed: Boolean,
    completedAt: Date
  }],
  assignmentGrades: [{
    assignmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Assignment' },
    grade: Number,
    feedback: String,
    gradedAt: Date
  }],
  progress: { 
    type: Number, 
    default: 0 
  },
  isCompleted: { 
    type: Boolean, 
    default: false 
  },
  completedAt: Date,
  certificateIssued: { 
    type: Boolean, 
    default: false 
  }
});

module.exports = mongoose.model('Progress', progressSchema);