const express = require('express');
const router = express.Router();
const protect = require('../middleware/authMiddleware');
const {
  getTeacherStats,
  getUpcomingLessons,
  getRecentActivities
} = require('../controllers/teacherController');

// Tüm route'lar için authentication gerekli
router.use(protect);

// Sadece teacher rolü kontrolü
router.use((req, res, next) => {
  if (req.user.role !== 'teacher') {
    return res.status(403).json({ msg: 'Access denied. Teacher only.' });
  }
  next();
});

// Dashboard istatistikleri
router.get('/stats', getTeacherStats);

// Yaklaşan dersler
router.get('/upcoming-lessons', getUpcomingLessons);

// Son aktiviteler
router.get('/recent-activities', getRecentActivities);

module.exports = router;