
const mongoose = require('mongoose');

const studentRequestSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },

  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true
  },

  phone: {
    type: String,
    trim: true,
    default: ''
  },

  note: {
    type: String,
    trim: true,
    default: ''
  },

  // Eski taleplerle geriye dönük uyumluluk.
  // Yeni taleplerde parola alınmayacak.
  password: {
    type: String,
    required: false,
    select: false
  },

  emailVerified: {
    type: Boolean,
    default: false
  },

  verificationToken: {
    type: String,
    select: false
  },

  verificationTokenExpires: {
    type: Date,
    select: false
  },

  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending',
    index: true
  },

  accountCreated: {
    type: Boolean,
    default: false
  },

  createdUser: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },

  accountCreatedAt: {
    type: Date,
    default: null
  },

  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Aynı e-posta için yalnızca bir aktif talep bulunabilir.
// Reddedilmiş talepler bu indekse dahil edilmez.
studentRequestSchema.index(
  { email: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ['pending', 'approved'] }
    },
    name: 'unique_active_student_request_email'
  }
);

module.exports = mongoose.model(
  'StudentRequest',
  studentRequestSchema
);
