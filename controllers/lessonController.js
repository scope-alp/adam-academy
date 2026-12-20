// backend/controllers/lessonController.js
const Lesson = require('../models/Lesson');
const Module = require('../models/Module');
const Course = require('../models/Course');

// ========== YENİ SİSTEM (Modül tabanlı) - TÜM ÖZELLİKLER ==========

// Ders oluştur (modül tabanlı + zoom linki + tarih + süre)
exports.createModuleLesson = async (req, res) => {
  const {
    moduleId,
    title,
    description,
    content,
    zoomLink,
    scheduledAt,
    durationMinutes,
    duration,
    order,
    isFree
  } = req.body;

  try {
    const module = await Module.findById(moduleId).populate('course');
    if (!module) {
      return res.status(404).json({ msg: 'Modül bulunamadı' });
    }

    // Yetki kontrolü
    if (module.course.teacher.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'Bu kurs size ait değil' });
    }

    // Yeni lesson oluştur - tüm alanları birleştir
    const lesson = new Lesson({
      title,
      description,
      content: content || {},
      zoomLink,
      scheduledAt,
      durationMinutes,
      duration: duration || durationMinutes,
      order,
      isFree,
      module: moduleId,
      course: module.course._id
    });

    await lesson.save();

    // Modüle dersi ekle
    module.lessons.push(lesson._id);
    await module.save();

    res.status(201).json(lesson);
  } catch (err) {
    console.error('❌ Ders oluşturma hatası:', err);
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// getModuleLessons fonksiyonunu güncelleyelim (hata ayıklama eklendi)
exports.getModuleLessons = async (req, res) => {
  const { moduleId } = req.params;

  try {
    console.log('📚 Fetching lessons for module:', moduleId);

    // Geçerli ObjectId mi kontrol et
    if (!moduleId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ msg: 'Invalid module ID format' });
    }

    const lessons = await Lesson.find({ module: moduleId })
      .populate('quiz', 'title passingScore')
      .populate('assignment', 'title dueDate totalPoints')
      .sort({ order: 1 });

    console.log(`✅ Found ${lessons.length} lessons for module`);
    res.json(lessons);
  } catch (err) {
    console.error('❌ Error fetching module lessons:', err);
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
};

// Tek ders getir
exports.getLessonById = async (req, res) => {
  const { lessonId } = req.params;

  try {
    const lesson = await Lesson.findById(lessonId)
      .populate('quiz')
      .populate('assignment')
      .populate('module', 'title')
      .populate('course', 'title');

    if (!lesson) {
      return res.status(404).json({ msg: 'Ders bulunamadı' });
    }

    res.json(lesson);
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// Ders güncelle
exports.updateLesson = async (req, res) => {
  const { lessonId } = req.params;
  const updates = req.body;

  try {
    const lesson = await Lesson.findById(lessonId).populate({
      path: 'module',
      populate: { path: 'course' }
    });

    if (!lesson) {
      return res.status(404).json({ msg: 'Ders bulunamadı' });
    }

    // Yetki kontrolü
    if (lesson.module.course.teacher.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'Bu ders size ait değil' });
    }

    Object.keys(updates).forEach(key => {
      lesson[key] = updates[key];
    });

    await lesson.save();
    res.json(lesson);
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// Ders sil
exports.deleteLesson = async (req, res) => {
  const { lessonId } = req.params;

  try {
    const lesson = await Lesson.findById(lessonId).populate('module');
    if (!lesson) {
      return res.status(404).json({ msg: 'Ders bulunamadı' });
    }

    // Yetki kontrolü
    const course = await Course.findById(lesson.course);
    if (course.teacher.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'Bu ders size ait değil' });
    }

    // Modülden dersi kaldır
    await Module.findByIdAndUpdate(lesson.module._id, {
      $pull: { lessons: lessonId }
    });

    await lesson.deleteOne();
    res.json({ msg: 'Ders başarıyla silindi' });
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// ========== ÖĞRENCİ/ÖĞRETMEN DERS LİSTELEME ==========

// Öğrenci için dersleri getir
exports.getLessonsForStudent = async (req, res) => {
  try {
    const studentId = req.user.id;
    const enrolledCourses = await Course.find({ students: studentId }).select('_id');
    const courseIds = enrolledCourses.map(c => c._id);

    const lessons = await Lesson.find({ course: { $in: courseIds } })
      .populate('course', 'title')
      .populate('module', 'title')
      .populate('quiz')
      .populate('assignment')
      .sort({ scheduledAt: 1 }); // Yaklaşan dersler önce

    res.json(lessons);
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// Öğretmen için dersleri getir (HATA DÜZELTİLDİ - GÜVENLİ VERSİYON)
exports.getLessonsForTeacher = async (req, res) => {
  try {
    console.log('📚 Fetching lessons for teacher:', req.user.id);

    const teacherId = req.user.id;
    const myCourses = await Course.find({ teacher: teacherId }).select('_id');
    const courseIds = myCourses.map(c => c._id);

    console.log('📚 Course IDs:', courseIds);

    if (courseIds.length === 0) {
      console.log('📚 No courses found for teacher');
      return res.json([]); // Boş array döndür
    }

    // Dersleri bul - populate'leri tek tek güvenli yap
    const lessons = await Lesson.find({ course: { $in: courseIds } })
      .populate('course', 'title') // Sadece title al
      .populate('module', 'title') // Sadece title al
      .sort({ scheduledAt: -1 });

    // Quiz ve assignment'ları elle ekle (populate hatası varsa diye)
    const lessonsWithDetails = await Promise.all(lessons.map(async (lesson) => {
      const lessonObj = lesson.toObject();

      // Quiz varsa getir
      if (lesson.quiz) {
        try {
          const Quiz = require('../models/Quiz');
          const quiz = await Quiz.findById(lesson.quiz).select('title passingScore');
          lessonObj.quiz = quiz;
        } catch (err) {
          console.log('⚠️ Quiz fetch error:', err.message);
          lessonObj.quiz = null;
        }
      }

      // Assignment varsa getir
      if (lesson.assignment) {
        try {
          const Assignment = require('../models/Assignment');
          const assignment = await Assignment.findById(lesson.assignment).select('title dueDate totalPoints');
          lessonObj.assignment = assignment;
        } catch (err) {
          console.log('⚠️ Assignment fetch error:', err.message);
          lessonObj.assignment = null;
        }
      }

      return lessonObj;
    }));

    console.log(`✅ Found ${lessonsWithDetails.length} lessons`);
    res.json(lessonsWithDetails);
  } catch (err) {
    console.error('❌ Get lessons for teacher error DETAIL:', err);
    console.error('❌ Error stack:', err.stack);
    res.status(500).json({
      msg: 'Server error',
      error: err.message,
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
  }
};