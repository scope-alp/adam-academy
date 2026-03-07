// backend/routes/quizRoutes.js
const express = require('express');
const router = express.Router();
const protect = require('../middleware/authMiddleware');
const {
  createQuiz,
  getQuiz,
  updateQuiz,
  deleteQuiz,
  startQuiz,
  completeQuiz,
  getQuizResults
} = require('../controllers/quizController');

router.post('/', protect, createQuiz);
router.get('/:quizId', protect, getQuiz);
router.put('/:quizId', protect, updateQuiz);
router.delete('/:quizId', protect, deleteQuiz);
router.post('/:quizId/start', protect, startQuiz);
router.post('/attempt/:attemptId/complete', protect, completeQuiz);
router.get('/:quizId/results', protect, getQuizResults);

module.exports = router;