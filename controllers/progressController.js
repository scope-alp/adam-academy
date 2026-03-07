// backend/controllers/progressController.js
const Progress = require('../models/Progress');
const Course = require('../models/Course');
const Lesson = require('../models/Lesson');

// İlerlemeyi getir
exports.getProgress = async (req, res) => {
  const { courseId } = req.params;

  try {
    let progress = await Progress.findOne({
      student: req.user.id,
      course: courseId
    }).populate('completedLessons');

    if (!progress) {
      progress = new Progress({
        student: req.user.id,
        course: courseId
      });
      await progress.save();
    }

    res.json(progress);
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// Ders tamamla
exports.completeLesson = async (req, res) => {
  const { courseId, lessonId } = req.params;

  try {
    const course = await Course.findById(courseId).populate('modules');
    if (!course) {
      return res.status(404).json({ msg: 'Kurs bulunamadı' });
    }

    // Öğrenci kursa kayıtlı mı?
    if (!course.students.includes(req.user.id)) {
      return res.status(403).json({ msg: 'Bu kursa kayıtlı değilsiniz' });
    }

    let progress = await Progress.findOne({
      student: req.user.id,
      course: courseId
    });

    if (!progress) {
      progress = new Progress({
        student: req.user.id,
        course: courseId
      });
    }

    // Ders zaten tamamlanmış mı?
    if (!progress.completedLessons.includes(lessonId)) {
      progress.completedLessons.push(lessonId);
    }

    // İlerleme yüzdesini hesapla
    const totalLessons = await Lesson.countDocuments({ course: courseId });
    progress.progress = Math.round((progress.completedLessons.length / totalLessons) * 100);

    // Kurs tamamlandı mı?
    if (progress.progress === 100 && !progress.isCompleted) {
      progress.isCompleted = true;
      progress.completedAt = new Date();
    }

    await progress.save();
    res.json(progress);
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// Öğrencinin tüm ilerlemelerini getir
exports.getMyProgress = async (req, res) => {
  try {
    const progresses = await Progress.find({ student: req.user.id })
      .populate('course', 'title imageUrl')
      .sort('-updatedAt');

    res.json(progresses);
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};