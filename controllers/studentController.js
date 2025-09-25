const Course = require('../models/Course');
const Lesson = require('../models/Lesson');

exports.getStudentCourses = async (req, res) => {
  try {
    const studentId = req.user.id;
    const courses = await Course.find({ students: studentId }).select('title description teacher');

    res.json(courses);
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

exports.getUpcomingLessons = async (req, res) => {
  try {
    const studentId = req.user.id;

    // Önce öğrencinin kayıtlı olduğu kursları bul
    const courses = await Course.find({ students: studentId }).select('_id');
    const courseIds = courses.map(c => c._id);

    // Bu kurslara ait, bugünden sonraki dersleri getir
    const lessons = await Lesson.find({
      course: { $in: courseIds },
      scheduledAt: { $gte: new Date() }
    })
    .populate('course', 'title')
    .sort({ scheduledAt: 1 });

    res.json(lessons);
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};
