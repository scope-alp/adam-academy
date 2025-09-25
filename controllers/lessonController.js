const Lesson = require('../models/Lesson');
const Course = require('../models/Course');

exports.createLesson = async (req, res) => {
  const { courseId, title, zoomLink, scheduledAt, durationMinutes } = req.body;

  try {
    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ msg: 'Kurs bulunamadı' });

    // Yetki kontrolü
    if (course.teacher.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'Bu kurs size ait değil' });
    }

    const lesson = new Lesson({
      course: courseId,
      title,
      zoomLink,
      scheduledAt,
      durationMinutes,
    });

    await lesson.save();
    res.status(201).json(lesson);
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};
exports.getLessonsForStudent = async (req, res) => {
  try {
    const studentId = req.user.id;

    const enrolledCourses = await Course.find({ students: studentId }).select('_id');
    const courseIds = enrolledCourses.map((c) => c._id);

    const lessons = await Lesson.find({ course: { $in: courseIds } }).populate('course', 'title');
    res.status(200).json(lessons);
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};
exports.getLessonsForTeacher = async (req, res) => {
  try {
    const teacherId = req.user.id;

    // Önce öğretmenin oluşturduğu kursları bul
    const myCourses = await Course.find({ teacher: teacherId }).select('_id');
    const courseIds = myCourses.map(c => c._id);

    // Bu kurslara ait tüm dersleri getir
    const lessons = await Lesson.find({ course: { $in: courseIds } })
      .populate('course', 'title');

    res.status(200).json(lessons);
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};