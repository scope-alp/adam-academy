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

// ========== ÖNEMLİ: SIRALAMA ÇOK KRİTİK ==========
// ÖZEL ROUTES (/:lessonId'den ÖNCE gelmeli)
router.get('/my-lessons', protect, getLessonsForStudent);              // /api/lessons/my-lessons
router.get('/my-teacher-lessons', protect, getLessonsForTeacher);      // /api/lessons/my-teacher-lessons
router.get('/module/:moduleId', protect, getModuleLessons);            // /api/lessons/module/:moduleId

// PARAMETRELİ ROUTES (EN SONA)
router.get('/:lessonId', protect, getLessonById);                      // /api/lessons/:lessonId

// Diğer routes
router.post('/', protect, createModuleLesson);                         // /api/lessons
router.put('/:lessonId', protect, updateLesson);
router.delete('/:lessonId', protect, deleteLesson);

module.exports = router;