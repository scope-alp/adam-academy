
// backend/controllers/progressController.js

const mongoose = require('mongoose');

const Progress = require('../models/Progress');
const Course = require('../models/Course');
const Lesson = require('../models/Lesson');

const isValidObjectId = (id) => {
  return mongoose.Types.ObjectId.isValid(id);
};

const isStudentEnrolled = (course, studentId) => {
  return course.students.some(
    id => id.toString() === studentId.toString()
  );
};


// Öğrencinin belirli bir kurstaki ilerlemesini getir
exports.getProgress = async (req, res) => {
  try {
    const { courseId } = req.params;

    if (req.user.role !== 'student') {
      return res.status(403).json({
        msg: 'Only students can view their progress'
      });
    }

    if (!isValidObjectId(courseId)) {
      return res.status(400).json({
        msg: 'Invalid course ID'
      });
    }

    const course = await Course.findById(courseId);

    if (!course) {
      return res.status(404).json({
        msg: 'Course not found'
      });
    }

    if (!isStudentEnrolled(course, req.user.id)) {
      return res.status(403).json({
        msg: 'You are not enrolled in this course'
      });
    }

    let progress = await Progress.findOne({
      student: req.user.id,
      course: courseId
    }).populate('completedLessons');

    if (!progress) {
      progress = new Progress({
        student: req.user.id,
        course: courseId,
        completedLessons: [],
        completedQuizzes: [],
        completedAssignments: [],
        progress: 0,
        isCompleted: false
      });

      await progress.save();
    }

    return res.status(200).json(progress);

  } catch (err) {
    console.error('Get progress error:', err);

    return res.status(500).json({
      msg: 'Server error'
    });
  }
};


// Öğrencinin dersini tamamla
exports.completeLesson = async (req, res) => {
  try {
    const { courseId, lessonId } = req.params;

    if (req.user.role !== 'student') {
      return res.status(403).json({
        msg: 'Only students can complete lessons'
      });
    }

    if (
      !isValidObjectId(courseId) ||
      !isValidObjectId(lessonId)
    ) {
      return res.status(400).json({
        msg: 'Invalid course or lesson ID'
      });
    }

    const course = await Course.findById(courseId);

    if (!course) {
      return res.status(404).json({
        msg: 'Course not found'
      });
    }

    if (!isStudentEnrolled(course, req.user.id)) {
      return res.status(403).json({
        msg: 'You are not enrolled in this course'
      });
    }

    // Dersin gerçekten bu kursa ait olduğunu doğrula
    const lesson = await Lesson.findOne({
      _id: lessonId,
      course: courseId
    }).select('_id');

    if (!lesson) {
      return res.status(404).json({
        msg: 'Lesson not found in this course'
      });
    }

    // Kursun gerçek ders listesini getir
    const courseLessons = await Lesson.find({
      course: courseId
    }).select('_id');

    const validLessonIds = new Set(
      courseLessons.map(lesson => lesson._id.toString())
    );

    const totalLessons = courseLessons.length;

    let progress = await Progress.findOne({
      student: req.user.id,
      course: courseId
    });

    if (!progress) {
      progress = new Progress({
        student: req.user.id,
        course: courseId,
        completedLessons: []
      });
    }

    // Yalnızca bu kursa ait geçerli tamamlanmış dersleri koru
    const completedIds = new Set(
      (progress.completedLessons || [])
        .map(id => id.toString())
        .filter(id => validLessonIds.has(id))
    );

    // Yeni tamamlanan dersi ekle
    completedIds.add(lessonId.toString());

    progress.completedLessons = Array.from(completedIds);

    // İlerleme yüzdesini yeniden hesapla
    const completedCount = progress.completedLessons.length;

    progress.progress = totalLessons > 0
      ? Math.min(
          100,
          Math.round((completedCount / totalLessons) * 100)
        )
      : 0;

    // Kursun tamamlanma durumunu yeniden değerlendir
    const isCourseCompleted =
      totalLessons > 0 &&
      completedCount >= totalLessons;

    progress.isCompleted = isCourseCompleted;

    if (isCourseCompleted) {
      if (!progress.completedAt) {
        progress.completedAt = new Date();
      }

      // Daha önce düzenlenmiş sertifikayı geri alma.
      progress.certificateIssued = true;

    } else {
      progress.completedAt = null;
    }

    await progress.save();

    console.log('Lesson completed:', {
      courseId,
      lessonId,
      studentId: req.user.id,
      progress: progress.progress
    });

    return res.status(200).json(progress);

  } catch (err) {
    console.error('Complete lesson error:', err);

    return res.status(500).json({
      msg: 'Server error'
    });
  }
};


// Öğrencinin bütün kurs ilerlemelerini getir
exports.getMyProgress = async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({
        msg: 'Only students can view their progress'
      });
    }

    const progresses = await Progress.find({
      student: req.user.id
    })
      .populate('course', 'title imageUrl category')
      .populate('completedLessons', 'title');

    return res.status(200).json(progresses);

  } catch (err) {
    console.error('Get my progress error:', err);

    return res.status(500).json({
      msg: 'Server error'
    });
  }
};
