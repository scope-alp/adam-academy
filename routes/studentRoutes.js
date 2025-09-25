const express = require('express');
const router = express.Router();
const { getStudentCourses, getUpcomingLessons } = require('../controllers/studentController');
const authMiddleware = require('../middleware/authMiddleware');

router.get('/courses', authMiddleware, getStudentCourses);
router.get('/lessons/upcoming', authMiddleware, getUpcomingLessons);

module.exports = router;
