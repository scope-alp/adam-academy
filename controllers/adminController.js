// backend/controllers/adminController.js
const User = require('../models/User');
const Course = require('../models/Course');
const StudentRequest = require('../models/StudentRequest');
const Lesson = require('../models/Lesson');

// Mevcut getAdminStats
exports.getAdminStats = async (req, res) => {
  try {
    const totalStudents = await User.countDocuments({ role: 'student' });
    const totalTeachers = await User.countDocuments({ role: 'teacher' });
    const pendingRequests = await StudentRequest.countDocuments({ status: 'pending' });
    const totalUsers = await User.countDocuments();
    const totalCourses = await Course.countDocuments();
    const totalLessons = await Lesson.countDocuments();

    res.json({
      totalStudents,
      totalTeachers,
      pendingRequests,
      totalUsers,
      totalCourses,
      totalLessons
    });
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// YENİ: Son aktiviteleri getir
exports.getRecentActivity = async (req, res) => {
  try {
    const recentRequests = await StudentRequest.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select('name email status createdAt');

    const recentUsers = await User.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select('name email role createdAt');

    const recentCourses = await Course.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select('title teacher createdAt')
      .populate('teacher', 'name');

    const activities = [];

    // Talepleri aktivite olarak ekle
    recentRequests.forEach(req => {
      activities.push({
        icon: getStatusIcon(req.status),
        description: `${req.name} yeni kayıt talebi gönderdi`,
        time: formatTimeAgo(req.createdAt),
        type: 'request',
        status: req.status
      });
    });

    // Kullanıcıları aktivite olarak ekle
    recentUsers.forEach(user => {
      activities.push({
        icon: getUserIcon(user.role),
        description: `${user.name} (${user.role}) sisteme kayıt oldu`,
        time: formatTimeAgo(user.createdAt),
        type: 'user',
        role: user.role
      });
    });

    // Kursları aktivite olarak ekle
    recentCourses.forEach(course => {
      activities.push({
        icon: '📚',
        description: `${course.title} kursu ${course.teacher?.name || 'bir öğretmen'} tarafından oluşturuldu`,
        time: formatTimeAgo(course.createdAt),
        type: 'course'
      });
    });

    // Tarihe göre sırala (en yeni en üstte)
    activities.sort((a, b) => new Date(b.time) - new Date(a.time));
    
    // Son 10 aktiviteyi gönder
    res.json(activities.slice(0, 10));
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// YENİ: Tüm kursları getir (admin için)
exports.getAllCourses = async (req, res) => {
  try {
    const courses = await Course.find()
      .populate('teacher', 'name email')
      .populate('students', 'name email')
      .sort({ createdAt: -1 });

    const formattedCourses = courses.map(course => ({
      _id: course._id,
      title: course.title,
      description: course.description,
      category: course.category,
      imageUrl: course.imageUrl,
      zoomLink: course.zoomLink,
      instructor: course.teacher,
      enrolledStudents: course.students.length,
      lessonCount: 0, // Lesson sayısı için ayrı sorgu gerek
      status: course.status || 'active',
      createdAt: course.createdAt,
      updatedAt: course.updatedAt
    }));

    res.json(formattedCourses);
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// YENİ: Kurs durumunu güncelle (admin için)
exports.updateCourseStatus = async (req, res) => {
  const { courseId } = req.params;
  const { status } = req.body; // 'active', 'inactive', 'draft'

  try {
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ msg: 'Kurs bulunamadı' });
    }

    course.status = status;
    await course.save();

    res.json({ 
      msg: `Kurs durumu ${status} olarak güncellendi`,
      course 
    });
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// YENİ: Kurs sil (admin için)
exports.deleteCourse = async (req, res) => {
  const { courseId } = req.params;

  try {
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ msg: 'Kurs bulunamadı' });
    }

    // İlişkili dersleri de sil
    await Lesson.deleteMany({ course: courseId });
    
    // Kursu sil
    await course.deleteOne();

    res.json({ msg: 'Kurs ve ilişkili dersler başarıyla silindi' });
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// YENİ: Tüm öğrencileri getir (admin için)
exports.getAllStudents = async (req, res) => {
  try {
    const students = await User.find({ role: 'student' })
      .select('-password')
      .sort({ createdAt: -1 });

    // Her öğrencinin kayıtlı olduğu kursları getir
    const studentsWithCourses = await Promise.all(
      students.map(async (student) => {
        const courses = await Course.find({ students: student._id })
          .select('title');
        
        return {
          ...student.toObject(),
          courses: courses.map(c => c.title)
        };
      })
    );

    res.json(studentsWithCourses);
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// YENİ: Öğrenci güncelle
exports.updateStudent = async (req, res) => {
  const { studentId } = req.params;
  const { name, email, phone, courses } = req.body;

  try {
    const student = await User.findById(studentId);
    if (!student || student.role !== 'student') {
      return res.status(404).json({ msg: 'Öğrenci bulunamadı' });
    }

    student.name = name || student.name;
    student.email = email || student.email;
    student.phone = phone || student.phone;

    await student.save();

    res.json({ 
      msg: 'Öğrenci bilgileri güncellendi',
      student 
    });
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// YENİ: Öğrenci sil
exports.deleteStudent = async (req, res) => {
  const { studentId } = req.params;

  try {
    const student = await User.findById(studentId);
    if (!student || student.role !== 'student') {
      return res.status(404).json({ msg: 'Öğrenci bulunamadı' });
    }

    // Öğrenciyi kurslardan çıkar
    await Course.updateMany(
      { students: studentId },
      { $pull: { students: studentId } }
    );

    // Öğrenciyi sil
    await student.deleteOne();

    res.json({ msg: 'Öğrenci başarıyla silindi' });
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// YENİ: Tüm öğretmenleri getir
exports.getAllTeachers = async (req, res) => {
  try {
    const teachers = await User.find({ role: 'teacher' })
      .select('-password')
      .sort({ createdAt: -1 });

    res.json(teachers);
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// Helper fonksiyonlar
function getStatusIcon(status) {
  switch(status) {
    case 'pending': return '⏳';
    case 'approved': return '✅';
    case 'rejected': return '❌';
    default: return '📝';
  }
}

function getUserIcon(role) {
  switch(role) {
    case 'admin': return '🛠️';
    case 'teacher': return '👨‍🏫';
    case 'student': return '🎓';
    default: return '👤';
  }
}

function formatTimeAgo(date) {
  const now = new Date();
  const diff = now - new Date(date);
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (minutes < 1) return 'şimdi';
  if (minutes < 60) return `${minutes} dakika önce`;
  if (hours < 24) return `${hours} saat önce`;
  return `${days} gün önce`;
}