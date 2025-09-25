const Course = require('../models/Course');
const User = require('../models/User');

// Kurs oluştur (Sadece öğretmen)
exports.createCourse = async (req, res) => {
  const { title, description, category, imageUrl, zoomLink } = req.body;

  try {
    if (req.user.role !== 'teacher') {
      return res.status(403).json({ msg: 'Sadece öğretmenler kurs oluşturabilir' });
    }

    const newCourse = new Course({
      title,
      description,
      category,
      imageUrl,
      zoomLink,
      teacher: req.user.id,
    });

    await newCourse.save();
    res.status(201).json(newCourse);
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// Öğretmene ait kursları getir
exports.getMyCourses = async (req, res) => {
  try {
    const courses = await Course.find({ teacher: req.user.id });
    res.status(200).json(courses);
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// Kursa öğrenci ekle (email ile)
exports.addStudentToCourse = async (req, res) => {
  const { studentEmail } = req.body;
  const { courseId } = req.params;

  try {
    if (req.user.role !== 'teacher') {
      return res.status(403).json({ msg: 'Yetkisiz işlem' });
    }

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ msg: 'Kurs bulunamadı' });
    }

    if (course.teacher.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'Bu kurs sizin değil' });
    }

    let student = await User.findOne({ email: studentEmail });

    // Öğrenci yoksa oluştur
    if (!student) {
      const password = Math.random().toString(36).slice(-8);
      student = new User({
        name: studentEmail.split('@')[0],
        email: studentEmail,
        password,
        role: 'student',
      });
      await student.save();
    }

    // Zaten kayıtlı mı?
    if (course.students.includes(student._id)) {
      return res.status(400).json({ msg: 'Öğrenci zaten kursa kayıtlı' });
    }

    course.students.push(student._id);
    await course.save();

    res.status(200).json({ msg: 'Öğrenci başarıyla eklendi', studentEmail });
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// Öğrencinin kayıtlı olduğu kursları getir
exports.getMyEnrollments = async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ msg: 'Sadece öğrenciler bu veriyi görebilir' });
    }

    const courses = await Course.find({ students: req.user.id });
    res.status(200).json(courses);
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};
