const express = require('express');
const router = express.Router();
const {
  createCourse,
  getMyCourses,
  addStudentToCourse,
  getMyEnrollments
} = require('../controllers/courseController');
const protect = require('../middleware/authMiddleware');

// Kurs oluştur (sadece öğretmen)
router.post('/', protect, createCourse);

// Öğretmenin oluşturduğu kursları getir
router.get('/my-courses', protect, getMyCourses);

// Kursa öğrenci ekle (sadece öğretmen)
router.post('/:courseId/add-student', protect, addStudentToCourse);

// Öğrencinin kayıtlı olduğu kursları getir
router.get('/my-enrollments', protect, getMyEnrollments);

module.exports = router;
