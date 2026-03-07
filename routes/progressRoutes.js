// backend/routes/progressRoutes.js
const express = require('express');
const router = express.Router();
const protect = require('../middleware/authMiddleware');
const {
  getProgress,
  completeLesson,
  getMyProgress
} = require('../controllers/progressController');

router.get('/my-progress', protect, getMyProgress);
router.get('/course/:courseId', protect, getProgress);
router.post('/course/:courseId/lesson/:lessonId/complete', protect, completeLesson);

module.exports = router;