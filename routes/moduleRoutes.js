const express = require('express');
const router = express.Router();
const protect = require('../middleware/authMiddleware');
const {
  createModule,
  getCourseModules,
  getModuleById,    // YENİ
  updateModule,
  deleteModule
} = require('../controllers/moduleController');

// Tüm route'lar için authentication gerekli
router.use(protect);

// ========== ÖNEMLİ: SIRALAMA ÇOK KRİTİK ==========
// ÖZEL ROUTES (/:moduleId'den ÖNCE gelmeli)
router.get('/course/:courseId', getCourseModules);  // /api/modules/course/:courseId

// PARAMETRELİ ROUTES (EN SONA)
router.get('/:moduleId', getModuleById);            // /api/modules/:moduleId  (YENİ)

// Diğer routes
router.post('/', createModule);
router.put('/:moduleId', updateModule);
router.delete('/:moduleId', deleteModule);

module.exports = router;