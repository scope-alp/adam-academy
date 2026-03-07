// backend/models/QuizAttempt.js
const mongoose = require('mongoose');

const quizAttemptSchema = new mongoose.Schema({
  quiz: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Quiz', 
    required: true 
  },
  student: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  answers: [{
    questionId: String,
    answer: String,
    isCorrect: Boolean,
    points: Number
  }],
  score: Number,
  timeSpent: Number,
  passed: Boolean,
  startedAt: { 
    type: Date, 
    default: Date.now 
  },
  completedAt: Date
});

module.exports = mongoose.model('QuizAttempt', quizAttemptSchema);