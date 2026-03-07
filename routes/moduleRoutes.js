// backend/routes/moduleRoutes.js
const express = require('express');
const router = express.Router();
const protect = require('../middleware/authMiddleware');
const {
  createModule,
  getCourseModules,
  updateModule,
  deleteModule
} = require('../controllers/moduleController');

// Tüm route'lar için authentication gerekli
router.use(protect);

// Modül oluştur
router.post('/', createModule);

// Kursun modüllerini getir
router.get('/course/:courseId', getCourseModules);

// Modül güncelle
router.put('/:moduleId', updateModule);

// Modül sil
router.delete('/:moduleId', deleteModule);

module.exports = router;