// backend/models/Quiz.js
const mongoose = require('mongoose');

const quizSchema = new mongoose.Schema({
  title: { 
    type: String, 
    required: true 
  },
  description: String,
  course: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Course' 
  },
  module: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Module' 
  },
  lesson: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Lesson' 
  },
  timeLimit: Number, // dakika cinsinden
  passingScore: { 
    type: Number, 
    default: 70 
  },
  questions: [{
    question: { 
      type: String, 
      required: true 
    },
    type: { 
      type: String, 
      enum: ['multiple', 'truefalse'], 
      default: 'multiple' 
    },
    options: [String],
    correctAnswer: { 
      type: String, 
      required: true 
    },
    points: { 
      type: Number, 
      default: 1 
    }
  }],
  attempts: { 
    type: Number, 
    default: 3 
  },
  createdAt: { 
    type: Date, 
    default: Date.now 
  }
});

module.exports = mongoose.model('Quiz', quizSchema);