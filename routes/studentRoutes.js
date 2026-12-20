const express = require('express');
const router = express.Router();
const {
  getStudentCourses,
  getUpcomingLessons,
  getPendingTasks,
  getStudentProgress
} = require('../controllers/studentController');
const authMiddleware = require('../middleware/authMiddleware');

// Tüm route'lar için authentication gerekli
router.use(authMiddleware);

// Öğrencinin kurslarını getir
router.get('/courses', getStudentCourses);

// Yaklaşan dersleri getir
router.get('/lessons/upcoming', getUpcomingLessons);

// ========== YENİ: Bekleyen görevleri getir ==========
router.get('/pending-tasks', getPendingTasks);

// Öğrencinin progress'ini getir
router.get('/progress', getStudentProgress);

module.exports = router;