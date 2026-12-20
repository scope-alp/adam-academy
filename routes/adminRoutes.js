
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
  getAllTeachers,
  createStudentAccount,
  createTeacher
} = require('../controllers/adminController');

const authMiddleware = require('../middleware/authMiddleware');

// Bütün Admin endpoint'leri için kimlik ve rol kontrolü
router.use(authMiddleware);

router.use((req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({
      msg: 'Bu işlem için Admin yetkisi gereklidir.'
    });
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

// Onaylanmış başvurudan öğrenci hesabı oluşturma
router.post(
  '/students/from-request/:requestId',
  createStudentAccount
);

// Öğretmen yönetimi
router.get('/teachers', getAllTeachers);
router.post('/teachers', createTeacher);

module.exports = router;
