
const User = require('../models/User');
const Course = require('../models/Course');
const StudentRequest = require('../models/StudentRequest');
const Lesson = require('../models/Lesson');

const bcrypt = require('bcrypt');
const crypto = require('crypto');

const {
  generatePasswordSetupToken,
  sendPasswordSetupEmail
} = require('../utils/emailService');

const hashSetupToken = (token) => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

// ======================================================
// ADMIN İSTATİSTİKLERİ
// ======================================================

exports.getAdminStats = async (req, res) => {
  try {
    const [
      totalStudents,
      totalTeachers,
      pendingRequests,
      totalUsers,
      totalCourses,
      totalLessons
    ] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'teacher' }),
      StudentRequest.countDocuments({ status: 'pending' }),
      User.countDocuments(),
      Course.countDocuments(),
      Lesson.countDocuments()
    ]);

    return res.json({
      totalStudents,
      totalTeachers,
      pendingRequests,
      totalUsers,
      totalCourses,
      totalLessons
    });
  } catch (err) {
    console.error('Admin istatistik hatası:', err);
    return res.status(500).json({
      msg: 'Sunucu hatası',
      error: err.message
    });
  }
};

// ======================================================
// SON AKTİVİTELER
// ======================================================

exports.getRecentActivity = async (req, res) => {
  try {
    const [recentRequests, recentUsers, recentCourses] = await Promise.all([
      StudentRequest.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .select('name email status createdAt'),

      User.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .select('name email role createdAt'),

      Course.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .select('title teacher createdAt')
        .populate('teacher', 'name')
    ]);

    const activities = [];

    recentRequests.forEach((request) => {
      activities.push({
        icon: getStatusIcon(request.status),
        description: `${request.name} yeni kayıt talebi gönderdi`,
        time: formatTimeAgo(request.createdAt),
        timestamp: request.createdAt,
        type: 'request',
        status: request.status
      });
    });

    recentUsers.forEach((user) => {
      activities.push({
        icon: getUserIcon(user.role),
        description: `${user.name} (${user.role}) sisteme kayıt oldu`,
        time: formatTimeAgo(user.createdAt),
        timestamp: user.createdAt,
        type: 'user',
        role: user.role
      });
    });

    recentCourses.forEach((course) => {
      activities.push({
        icon: '📚',
        description: `${course.title} kursu ${course.teacher?.name || 'bir öğretmen'} tarafından oluşturuldu`,
        time: formatTimeAgo(course.createdAt),
        timestamp: course.createdAt,
        type: 'course'
      });
    });

    // Gerçek tarihe göre sıralama.
    activities.sort(
      (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
    );

    // Frontend'e yardımcı timestamp alanını göndermiyoruz.
    const result = activities.slice(0, 10).map((activity) => {
      const { timestamp, ...publicActivity } = activity;
      return publicActivity;
    });

    return res.json(result);
  } catch (err) {
    console.error('Son aktiviteler hatası:', err);
    return res.status(500).json({
      msg: 'Sunucu hatası',
      error: err.message
    });
  }
};

// ======================================================
// TÜM KURSLARI GETİR
// ======================================================

exports.getAllCourses = async (req, res) => {
  try {
    const courses = await Course.find()
      .populate('teacher', 'name email')
      .populate('students', 'name email')
      .sort({ createdAt: -1 });

    const formattedCourses = courses.map((course) => ({
      _id: course._id,
      title: course.title,
      description: course.description,
      category: course.category,
      imageUrl: course.imageUrl,
      zoomLink: course.zoomLink,
      instructor: course.teacher,
      enrolledStudents: Array.isArray(course.students)
        ? course.students.length
        : 0,
      lessonCount: 0,
      status: course.status || 'active',
      createdAt: course.createdAt,
      updatedAt: course.updatedAt
    }));

    return res.json(formattedCourses);
  } catch (err) {
    console.error('Kursları getirme hatası:', err);
    return res.status(500).json({
      msg: 'Sunucu hatası',
      error: err.message
    });
  }
};

// ======================================================
// KURS DURUMUNU GÜNCELLE
// ======================================================

exports.updateCourseStatus = async (req, res) => {
  const { courseId } = req.params;
  const { status } = req.body;

  const allowedStatuses = ['active', 'inactive', 'draft'];

  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({
      msg: 'Geçersiz kurs durumu.'
    });
  }

  try {
    const course = await Course.findById(courseId);

    if (!course) {
      return res.status(404).json({
        msg: 'Kurs bulunamadı.'
      });
    }

    course.status = status;
    await course.save();

    return res.json({
      msg: `Kurs durumu ${status} olarak güncellendi.`,
      course
    });
  } catch (err) {
    console.error('Kurs durumu güncelleme hatası:', err);
    return res.status(500).json({
      msg: 'Sunucu hatası',
      error: err.message
    });
  }
};

// ======================================================
// KURS VE İLİŞKİLİ DERSLERİ SİL
// ======================================================

exports.deleteCourse = async (req, res) => {
  const { courseId } = req.params;

  try {
    const course = await Course.findById(courseId);

    if (!course) {
      return res.status(404).json({
        msg: 'Kurs bulunamadı.'
      });
    }

    await Lesson.deleteMany({ course: courseId });
    await course.deleteOne();

    return res.json({
      msg: 'Kurs ve ilişkili dersler başarıyla silindi.'
    });
  } catch (err) {
    console.error('Kurs silme hatası:', err);
    return res.status(500).json({
      msg: 'Sunucu hatası',
      error: err.message
    });
  }
};

// ======================================================
// TÜM ÖĞRENCİLERİ GETİR
// ======================================================

exports.getAllStudents = async (req, res) => {
  try {
    const students = await User.find({ role: 'student' })
      .select('-password -passwordSetupToken -passwordSetupTokenExpires -resetPasswordToken -resetPasswordTokenExpires -verificationToken -verificationTokenExpires')
      .sort({ createdAt: -1 });

    const studentsWithCourses = await Promise.all(
      students.map(async (student) => {
        const courses = await Course.find({
          students: student._id
        }).select('title');

        return {
          ...student.toObject(),
          courses: courses.map((course) => course.title)
        };
      })
    );

    return res.json(studentsWithCourses);
  } catch (err) {
    console.error('Öğrencileri getirme hatası:', err);
    return res.status(500).json({
      msg: 'Sunucu hatası',
      error: err.message
    });
  }
};

// ======================================================
// ÖĞRENCİ BİLGİLERİNİ GÜNCELLE
// ======================================================

exports.updateStudent = async (req, res) => {
  const { studentId } = req.params;
  const { name, email, phone } = req.body;

  try {
    const student = await User.findOne({
      _id: studentId,
      role: 'student'
    });

    if (!student) {
      return res.status(404).json({
        msg: 'Öğrenci bulunamadı.'
      });
    }

    if (name !== undefined) {
      const normalizedName = String(name).trim();

      if (!normalizedName) {
        return res.status(400).json({
          msg: 'Öğrenci adı boş bırakılamaz.'
        });
      }

      student.name = normalizedName;
    }

    if (email !== undefined) {
      const normalizedEmail = String(email).trim().toLowerCase();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!emailRegex.test(normalizedEmail)) {
        return res.status(400).json({
          msg: 'Geçerli bir e-posta adresi giriniz.'
        });
      }

      student.email = normalizedEmail;
    }

    if (phone !== undefined) {
      student.phone = String(phone).trim();
    }

    await student.save();

    return res.json({
      msg: 'Öğrenci bilgileri güncellendi.',
      student: {
        _id: student._id,
        name: student.name,
        email: student.email,
        phone: student.phone,
        role: student.role,
        passwordSetupCompleted: student.passwordSetupCompleted
      }
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        msg: 'Bu e-posta adresi başka bir kullanıcı tarafından kullanılıyor.'
      });
    }

    console.error('Öğrenci güncelleme hatası:', err);
    return res.status(500).json({
      msg: 'Sunucu hatası',
      error: err.message
    });
  }
};

// ======================================================
// ÖĞRENCİYİ SİL
// ======================================================

exports.deleteStudent = async (req, res) => {
  const { studentId } = req.params;

  try {
    const student = await User.findOne({
      _id: studentId,
      role: 'student'
    });

    if (!student) {
      return res.status(404).json({
        msg: 'Öğrenci bulunamadı.'
      });
    }

    await Course.updateMany(
      { students: studentId },
      { $pull: { students: studentId } }
    );

    await student.deleteOne();

    return res.json({
      msg: 'Öğrenci başarıyla silindi.'
    });
  } catch (err) {
    console.error('Öğrenci silme hatası:', err);
    return res.status(500).json({
      msg: 'Sunucu hatası',
      error: err.message
    });
  }
};

// ======================================================
// TÜM ÖĞRETMENLERİ GETİR
// ======================================================

exports.getAllTeachers = async (req, res) => {
  try {
    const teachers = await User.find({ role: 'teacher' })
      .select('-password -passwordSetupToken -passwordSetupTokenExpires -resetPasswordToken -resetPasswordTokenExpires -verificationToken -verificationTokenExpires')
      .sort({ createdAt: -1 });

    return res.json(teachers);
  } catch (err) {
    console.error('Öğretmenleri getirme hatası:', err);
    return res.status(500).json({
      msg: 'Sunucu hatası',
      error: err.message
    });
  }
};

// ======================================================
// ONAYLANMIŞ BAŞVURUDAN ÖĞRENCİ HESABI OLUŞTUR
// ======================================================

exports.createStudentAccount = async (req, res) => {
  const { requestId } = req.params;

  let createdUser = null;
  let claimedRequest = false;

  try {
    const request = await StudentRequest.findById(requestId);

    if (!request) {
      return res.status(404).json({
        msg: 'Öğrenci başvurusu bulunamadı.'
      });
    }

    if (request.status !== 'approved') {
      return res.status(400).json({
        msg: 'Öğrenci hesabı oluşturmak için başvuru önce onaylanmalıdır.'
      });
    }

    if (request.accountCreated) {
      return res.status(409).json({
        msg: 'Bu başvuru için daha önce öğrenci hesabı oluşturulmuş.',
        accountCreated: true
      });
    }

    const email = String(request.email).trim().toLowerCase();

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(409).json({
        msg: 'Bu e-posta adresiyle zaten bir kullanıcı hesabı mevcut.'
      });
    }

    const rawSetupToken = generatePasswordSetupToken();
    const temporaryPassword = crypto.randomBytes(48).toString('hex');

    createdUser = new User({
      name: request.name,
      email,
      phone: request.phone || '',
      role: 'student',
      password: await bcrypt.hash(temporaryPassword, 10),
      passwordSetupToken: hashSetupToken(rawSetupToken),
      passwordSetupTokenExpires: new Date(
        Date.now() + 24 * 60 * 60 * 1000
      ),
      passwordSetupCompleted: false,
      emailVerified: true
    });

    await createdUser.save();

    const updatedRequest = await StudentRequest.findOneAndUpdate(
      {
        _id: requestId,
        status: 'approved',
        accountCreated: { $ne: true }
      },
      {
        $set: {
          accountCreated: true,
          createdUser: createdUser._id,
          accountCreatedAt: new Date()
        }
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!updatedRequest) {
      await User.deleteOne({ _id: createdUser._id });
      createdUser = null;

      return res.status(409).json({
        msg: 'Başvuru başka bir işlem tarafından güncellenmiş. Listeyi yenileyiniz.'
      });
    }

    claimedRequest = true;

    await sendPasswordSetupEmail(
      createdUser.email,
      createdUser.name,
      rawSetupToken
    );

    return res.status(201).json({
      msg: 'Öğrenci hesabı oluşturuldu. İlk parola belirleme bağlantısı e-posta adresine gönderildi.',
      account: {
        _id: createdUser._id,
        name: createdUser.name,
        email: createdUser.email,
        phone: createdUser.phone,
        role: createdUser.role,
        passwordSetupCompleted: false
      },
      request: {
        _id: updatedRequest._id,
        accountCreated: updatedRequest.accountCreated,
        accountCreatedAt: updatedRequest.accountCreatedAt
      }
    });
  } catch (err) {
    // Başvuru bağlantısını önce geri al.
    // Geri alma başarılıysa oluşturulan kullanıcıyı sil.
    if (claimedRequest && createdUser) {
      try {
        const rollback = await StudentRequest.updateOne(
          {
            _id: requestId,
            createdUser: createdUser._id
          },
          {
            $set: {
              accountCreated: false,
              createdUser: null,
              accountCreatedAt: null
            }
          }
        );

        if (rollback.modifiedCount > 0) {
          await User.deleteOne({ _id: createdUser._id });
        }
      } catch (rollbackError) {
        console.error('Öğrenci hesabı geri alma hatası:', rollbackError);
      }
    } else if (createdUser) {
      await User.deleteOne({ _id: createdUser._id }).catch(() => {});
    }

    if (err.code === 11000) {
      return res.status(409).json({
        msg: 'Bu e-posta adresiyle zaten bir kullanıcı hesabı mevcut.'
      });
    }

    console.error('Öğrenci hesabı oluşturma hatası:', err);

    return res.status(500).json({
      msg: 'Öğrenci hesabı oluşturulamadı. E-posta ayarlarını ve sunucu kayıtlarını kontrol ediniz.'
    });
  }
};

// ======================================================
// ADMIN TARAFINDAN ÖĞRETMEN HESABI OLUŞTUR
// ======================================================

exports.createTeacher = async (req, res) => {
  let teacher = null;

  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const phone = String(req.body.phone || '').trim();
    const branch = String(req.body.branch || '').trim();
    const experience = String(req.body.experience || '').trim();
    const note = String(req.body.note || '').trim();

    if (!name || !email) {
      return res.status(400).json({
        msg: 'Öğretmen adı ve e-posta adresi gereklidir.'
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      return res.status(400).json({
        msg: 'Geçerli bir e-posta adresi giriniz.'
      });
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(409).json({
        msg: 'Bu e-posta adresiyle zaten bir kullanıcı hesabı mevcut.'
      });
    }

    const rawSetupToken = generatePasswordSetupToken();
    const temporaryPassword = crypto.randomBytes(48).toString('hex');

    teacher = new User({
      name,
      email,
      phone,
      branch,
      experience,
      note,
      role: 'teacher',
      password: await bcrypt.hash(temporaryPassword, 10),
      passwordSetupToken: hashSetupToken(rawSetupToken),
      passwordSetupTokenExpires: new Date(
        Date.now() + 24 * 60 * 60 * 1000
      ),
      passwordSetupCompleted: false,
      emailVerified: true
    });

    await teacher.save();

    await sendPasswordSetupEmail(
      teacher.email,
      teacher.name,
      rawSetupToken
    );

    return res.status(201).json({
      msg: 'Öğretmen hesabı oluşturuldu. İlk parola belirleme bağlantısı e-posta adresine gönderildi.',
      teacher: {
        _id: teacher._id,
        name: teacher.name,
        email: teacher.email,
        phone: teacher.phone,
        branch: teacher.branch,
        experience: teacher.experience,
        note: teacher.note,
        role: teacher.role,
        passwordSetupCompleted: false
      }
    });
  } catch (err) {
    if (teacher) {
      await User.deleteOne({ _id: teacher._id }).catch(() => {});
    }

    if (err.code === 11000) {
      return res.status(409).json({
        msg: 'Bu e-posta adresiyle zaten bir kullanıcı hesabı mevcut.'
      });
    }

    console.error('Öğretmen hesabı oluşturma hatası:', err);

    return res.status(500).json({
      msg: 'Öğretmen hesabı oluşturulamadı. E-posta ayarlarını ve sunucu kayıtlarını kontrol ediniz.'
    });
  }
};

// ======================================================
// YARDIMCI FONKSİYONLAR
// ======================================================

function getStatusIcon(status) {
  switch (status) {
    case 'pending':
      return '⏳';
    case 'approved':
      return '✅';
    case 'rejected':
      return '❌';
    default:
      return '📝';
  }
}

function getUserIcon(role) {
  switch (role) {
    case 'admin':
      return '🛠️';
    case 'teacher':
      return '👨‍🏫';
    case 'student':
      return '🎓';
    default:
      return '👤';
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
