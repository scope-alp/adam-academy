const mongoose = require('mongoose');

const studentRequestSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  phone: { type: String },
  note: { type: String },
  password: { type: String, required: true }, // Formdan gelen şifre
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
