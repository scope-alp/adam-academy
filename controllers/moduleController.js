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
        msg: 'courseId and title are required'
      });
    }

    // Kursu bul
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ msg: 'Course not found' });
    }

    // Yetki kontrolü
    if (course.teacher.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'This course does not belong to you' });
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
    console.error('❌ Module creation error:', err);
    res.status(500).json({
      msg: 'Server error',
      error: err.message
    });
  }
};

// ========== YENİ: Tek modül getir ==========
exports.getModuleById = async (req, res) => {
  try {
    const { moduleId } = req.params;

    console.log('📚 Fetching module by ID:', moduleId);

    // Geçerli ObjectId mi kontrol et
    if (!moduleId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ msg: 'Invalid module ID format' });
    }

    const module = await Module.findById(moduleId)
      .populate('course', 'title teacher')
      .populate({
        path: 'lessons',
        populate: [
          { path: 'quiz', select: 'title passingScore' },
          { path: 'assignment', select: 'title dueDate totalPoints' }
        ]
      });

    if (!module) {
      return res.status(404).json({ msg: 'Module not found' });
    }

    // Yetki kontrolü (isteğe bağlı - sadece öğretmen veya kayıtlı öğrenciler görebilir)
    const course = await Course.findById(module.course._id);
    if (course.teacher.toString() !== req.user.id &&
        !course.students.includes(req.user.id) &&
        req.user.role !== 'admin') {
      return res.status(403).json({ msg: 'You do not have permission to view this module' });
    }

    console.log('✅ Module found:', module.title);
    res.json(module);
  } catch (err) {
    console.error('❌ Get module by ID error:', err);
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
};

// Kursun modüllerini getir
exports.getCourseModules = async (req, res) => {
  try {
    const { courseId } = req.params;

    const modules = await Module.find({ course: courseId })
      .populate({
        path: 'lessons',
        select: 'title duration isFree'
      })
      .sort({ order: 1 });

    res.json(modules);
  } catch (err) {
    console.error('❌ Error fetching modules:', err);
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
};

// Modül güncelle
exports.updateModule = async (req, res) => {
  try {
    const { moduleId } = req.params;
    const { title, description, order, isPublished } = req.body;

    const module = await Module.findById(moduleId).populate('course');
    if (!module) {
      return res.status(404).json({ msg: 'Module not found' });
    }

    // Yetki kontrolü
    if (module.course.teacher.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'This module does not belong to you' });
    }

    if (title !== undefined) module.title = title;
    if (description !== undefined) module.description = description;
    if (order !== undefined) module.order = order;
    if (isPublished !== undefined) module.isPublished = isPublished;

    await module.save();
    res.json(module);
  } catch (err) {
    console.error('❌ Module update error:', err);
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
};

// Modül sil
exports.deleteModule = async (req, res) => {
  try {
    const { moduleId } = req.params;

    const module = await Module.findById(moduleId).populate('course');
    if (!module) {
      return res.status(404).json({ msg: 'Module not found' });
    }

    // Yetki kontrolü
    if (module.course.teacher.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'This module does not belong to you' });
    }

    // Modüle ait dersleri sil
    await Lesson.deleteMany({ module: moduleId });

    // Kursun modules dizisinden modülü kaldır
    await Course.findByIdAndUpdate(module.course._id, {
      $pull: { modules: moduleId }
    });

    await module.deleteOne();
    res.json({ msg: 'Module and its lessons deleted successfully' });
  } catch (err) {
    console.error('❌ Module deletion error:', err);
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
};