// backend/models/Assignment.js
const mongoose = require('mongoose');

const assignmentSchema = new mongoose.Schema({
  title: { 
    type: String, 
    required: true 
  },
  description: { 
    type: String, 
    required: true 
  },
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
  dueDate: Date,
  totalPoints: { 
    type: Number, 
    default: 100 
  },
  attachments: [{
    title: String,
    url: String,
    type: String
  }],
  createdAt: { 
    type: Date, 
    default: Date.now 
  }
});

module.exports = mongoose.model('Assignment', assignmentSchema);