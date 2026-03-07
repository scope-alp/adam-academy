// backend/routes/assignmentRoutes.js
const express = require('express');
const router = express.Router();
const protect = require('../middleware/authMiddleware');
const {
  createAssignment,
  getAssignment,
  updateAssignment,
  deleteAssignment,
  submitAssignment,
  getSubmissions,
  gradeSubmission
} = require('../controllers/assignmentController');

router.post('/', protect, createAssignment);
router.get('/:assignmentId', protect, getAssignment);
router.put('/:assignmentId', protect, updateAssignment);
router.delete('/:assignmentId', protect, deleteAssignment);
router.post('/:assignmentId/submit', protect, submitAssignment);
router.get('/:assignmentId/submissions', protect, getSubmissions);
router.put('/submission/:submissionId/grade', protect, gradeSubmission);

module.exports = router;