// backend/routes/lessonRoutes.js
const express = require('express');
const protect = require('../middleware/authMiddleware');
const {
  // Ana fonksiyonlar
  createModuleLesson,
  getModuleLessons,
  getLessonById,
  updateLesson,
  deleteLesson,
  getLessonsForStudent,
  getLessonsForTeacher
} = require('../controllers/lessonController');

const router = express.Router();

// ========== ANA ROUTES (Yeni sistem) ==========
router.post('/', protect, createModuleLesson);  // POST /api/lessons
router.get('/module/:moduleId', protect, getModuleLessons);  // GET /api/lessons/module/:moduleId
router.get('/:lessonId', protect, getLessonById);  // GET /api/lessons/:lessonId
router.put('/:lessonId', protect, updateLesson);
router.delete('/:lessonId', protect, deleteLesson);

// ========== LİSTELEME ROUTES ==========
router.get('/my-lessons', protect, getLessonsForStudent);
router.get('/my-teacher-lessons', protect, getLessonsForTeacher);

// ========== ESKİ SİSTEM (Uyumluluk) - KALDIRILACAK ==========
// router.post('/create', protect, createLesson); // YORUM SATIRI

module.exports = router;