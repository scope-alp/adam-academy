// backend/index.js
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');

dotenv.config();
connectDB();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Route dosyaları
const authRoutes = require('./routes/authRoutes');
const courseRoutes = require('./routes/courseRoutes');
const lessonRoutes = require('./routes/lessonRoutes');
const moduleRoutes = require('./routes/moduleRoutes'); // YENİ
const quizRoutes = require('./routes/quizRoutes'); // YENİ
const assignmentRoutes = require('./routes/assignmentRoutes'); // YENİ
const progressRoutes = require('./routes/progressRoutes'); // YENİ
const certificateRoutes = require('./routes/certificateRoutes');
const adminRoutes = require('./routes/adminRoutes');
const studentRequestRoutes = require('./routes/studentRequestRoutes');
const studentRoutes = require('./routes/studentRoutes');

// API rotaları
app.use('/api/auth', authRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/lessons', lessonRoutes);
app.use('/api/modules', moduleRoutes); // YENİ
app.use('/api/quizzes', quizRoutes); // YENİ
app.use('/api/assignments', assignmentRoutes); // YENİ
app.use('/api/progress', progressRoutes); // YENİ
app.use('/api/certificates', certificateRoutes);
app.use('/api/student-requests', studentRequestRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/student', studentRoutes);

// Ana test rotası
app.get('/', (req, res) => {
  res.send('🎓 Adam Akademi Backend Çalışıyor!');
});

// Hata yakalayıcı middleware
app.use((err, req, res, next) => {
  console.error('❌ Hata:', err.stack);
  res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Backend sunucusu çalışıyor → http://localhost:${PORT}`);
});