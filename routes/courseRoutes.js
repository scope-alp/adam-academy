const express = require('express');
const router = express.Router();
const {
  createCourse,
  getMyCourses,
  addStudentToCourse,
  getMyEnrollments,
  getCourseById,
  getAllCourses,
  updateCourse,
  deleteCourse,
  getCourseStats
} = require('../controllers/courseController');
const protect = require('../middleware/authMiddleware');

// ========== ÖNEMLİ: SIRALAMA ÇOK KRİTİK ==========
// ÖZEL ROUTES (/:courseId'den ÖNCE gelmeli)
router.get('/my-courses', protect, getMyCourses);           // /courses/my-courses
router.get('/my-enrollments', protect, getMyEnrollments);   // /courses/my-enrollments
router.get('/all', getAllCourses);                           // /courses/all

// PARAMETRELİ ROUTES (EN SONA)
router.get('/:courseId', protect, getCourseById);
// Diğer routes
router.post('/', protect, createCourse);
router.post('/:courseId/add-student', protect, addStudentToCourse);
router.put('/:courseId', protect, updateCourse);
router.delete('/:courseId', protect, deleteCourse);
// YENİ: Kurs istatistikleri
router.get('/:courseId/stats', protect, getCourseStats);
module.exports = router;