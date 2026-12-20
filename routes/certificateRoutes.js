const express = require('express');
const { generateCertificate, getMyCertificates } = require('../controllers/certificateController');
const protect = require('../middleware/authMiddleware');
const router = express.Router();

router.get('/my-certificates', protect, getMyCertificates);  // YENİ
router.get('/:courseId', protect, generateCertificate);

module.exports = router;