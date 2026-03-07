// backend/routes/adminRoutes.js
const express = require('express');
const router = express.Router();
const { 
  getAdminStats,
  getRecentActivity,
  getAllCourses,
  updateCourseStatus,
  deleteCourse,
  getAllStudents,
  updateStudent,
  deleteStudent,
  getAllTeachers
} = require('../controllers/adminController');
const authMiddleware = require('../middleware/authMiddleware');

// Tüm route'lar için authMiddleware ve admin kontrolü
router.use(authMiddleware);
router.use((req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ msg: 'Bu işlem için admin yetkisi gerekli' });
  }
  next();
});

// İstatistikler
router.get('/stats', getAdminStats);

// Aktiviteler
router.get('/activities', getRecentActivity);

// Kurs yönetimi
router.get('/courses', getAllCourses);
router.put('/courses/:courseId/status', updateCourseStatus);
router.delete('/courses/:courseId', deleteCourse);

// Öğrenci yönetimi
router.get('/students', getAllStudents);
router.put('/students/:studentId', updateStudent);
router.delete('/students/:studentId', deleteStudent);

// Öğretmen yönetimi
router.get('/teachers', getAllTeachers);

module.exports = router;