// backend/controllers/moduleController.js
const Module = require('../models/Module');
const Course = require('../models/Course');
const Lesson = require('../models/Lesson');

// Modül oluştur
exports.createModule = async (req, res) => {
  try {
    const { courseId, title, description, order } = req.body;

    // Gerekli alanları kontrol et
    if (!courseId || !title) {
      return res.status(400).json({ 
        msg: 'courseId ve title alanları zorunludur' 
      });
    }

    // Kursu bul
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ msg: 'Kurs bulunamadı' });
    }

    // Yetki kontrolü
    if (course.teacher.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'Bu kurs size ait değil' });
    }

    // Yeni modül oluştur
    const newModule = new Module({
      title,
      description: description || '',
      order: order || 1,
      course: courseId,
      lessons: [],
      isPublished: false
    });

    await newModule.save();

    // Kursa modülü ekle
    course.modules = course.modules || [];
    course.modules.push(newModule._id);
    await course.save();

    res.status(201).json({
      ...newModule.toObject(),
      lessons: []
    });
  } catch (err) {
    console.error('❌ Modül oluşturma hatası:', err);
    res.status(500).json({ 
      msg: 'Sunucu hatası', 
      error: err.message,
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
  }
};

// Kursun modüllerini getir
exports.getCourseModules = async (req, res) => {
  try {
    const { courseId } = req.params;

    const modules = await Module.find({ course: courseId })
      .populate('lessons')
      .sort({ order: 1 });

    res.json(modules);
  } catch (err) {
    console.error('❌ Modüller getirilirken hata:', err);
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// Modül güncelle
exports.updateModule = async (req, res) => {
  try {
    const { moduleId } = req.params;
    const { title, description, order, isPublished } = req.body;

    const module = await Module.findById(moduleId).populate('course');
    if (!module) {
      return res.status(404).json({ msg: 'Modül bulunamadı' });
    }

    // Yetki kontrolü
    if (module.course.teacher.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'Bu modül size ait değil' });
    }

    if (title !== undefined) module.title = title;
    if (description !== undefined) module.description = description;
    if (order !== undefined) module.order = order;
    if (isPublished !== undefined) module.isPublished = isPublished;

    await module.save();
    res.json(module);
  } catch (err) {
    console.error('❌ Modül güncellenirken hata:', err);
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// Modül sil
exports.deleteModule = async (req, res) => {
  try {
    const { moduleId } = req.params;

    const module = await Module.findById(moduleId).populate('course');
    if (!module) {
      return res.status(404).json({ msg: 'Modül bulunamadı' });
    }

    // Yetki kontrolü
    if (module.course.teacher.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'Bu modül size ait değil' });
    }

    // Modüle ait dersleri sil
    await Lesson.deleteMany({ module: moduleId });

    // Kursun modules dizisinden modülü kaldır
    await Course.findByIdAndUpdate(module.course._id, {
      $pull: { modules: moduleId }
    });

    await module.deleteOne();
    res.json({ msg: 'Modül ve dersleri başarıyla silindi' });
  } catch (err) {
    console.error('❌ Modül silinirken hata:', err);
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};