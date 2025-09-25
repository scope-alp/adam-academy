const express = require('express');
const  protect  = require('../middleware/authMiddleware');
const { createLesson, getLessonsForStudent, getLessonsForTeacher } = require('../controllers/lessonController');

const router = express.Router();

router.post('/create', protect, createLesson);
router.get('/my-lessons', protect, getLessonsForStudent);
router.get('/my-teacher-lessons', protect, getLessonsForTeacher);

module.exports = router;
