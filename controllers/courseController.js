
// backend/controllers/courseController.js

const mongoose = require('mongoose');

const Course = require('../models/Course');
const User = require('../models/User');
const Module = require('../models/Module');
const Lesson = require('../models/Lesson');
const Progress = require('../models/Progress');

const isValidObjectId = (id) => {
  return mongoose.Types.ObjectId.isValid(id);
};

// Öğretmenin yeni kurs oluşturması
exports.createCourse = async (req, res) => {
  try {
    if (req.user.role !== 'teacher') {
      return res.status(403).json({
        msg: 'Only teachers can create courses'
      });
    }

    const {
      title,
      description,
      category,
      imageUrl,
      zoomLink,
      level,
      price
    } = req.body;

    if (!title || !description || !category) {
      return res.status(400).json({
        msg: 'Title, description and category are required'
      });
    }

    const newCourse = new Course({
      title: title.trim(),
      description: description.trim(),
      category: category.trim(),
      imageUrl: imageUrl || '',
      zoomLink: zoomLink || '',
      level: level || 'beginner',
      price: price !== undefined ? price : 0,
      teacher: req.user.id
    });

    await newCourse.save();

    return res.status(201).json(newCourse);

  } catch (err) {
    console.error('Create course error:', err);

    return res.status(500).json({
      msg: 'Server error'
    });
  }
};


// Öğretmenin kendi kurslarını getir
exports.getMyCourses = async (req, res) => {
  try {
    if (req.user.role !== 'teacher') {
      return res.status(403).json({
        msg: 'Only teachers can view their courses'
      });
    }

    const courses = await Course.find({
      teacher: req.user.id
    })
      .populate('students', 'name email')
      .populate({
        path: 'modules',
        populate: {
          path: 'lessons',
          select: 'title duration durationMinutes scheduledAt'
        }
      })
      .sort({ createdAt: -1 });

    return res.status(200).json(courses);

  } catch (err) {
    console.error('Get my courses error:', err);

    return res.status(500).json({
      msg: 'Server error'
    });
  }
};


// Kursa öğrenci ekle
exports.addStudentToCourse = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { studentEmail } = req.body;

    if (req.user.role !== 'teacher') {
      return res.status(403).json({
        msg: 'Only teachers can add students'
      });
    }

    if (!isValidObjectId(courseId)) {
      return res.status(400).json({
        msg: 'Invalid course ID'
      });
    }

    if (!studentEmail || typeof studentEmail !== 'string') {
      return res.status(400).json({
        msg: 'Student email is required'
      });
    }

    const normalizedEmail = studentEmail.trim().toLowerCase();

    const course = await Course.findById(courseId);

    if (!course) {
      return res.status(404).json({
        msg: 'Course not found'
      });
    }

    if (course.teacher.toString() !== req.user.id) {
      return res.status(403).json({
        msg: 'This course does not belong to you'
      });
    }

    const student = await User.findOne({
      email: normalizedEmail,
      role: 'student'
    });

    if (!student) {
      return res.status(404).json({
        msg: 'Student account not found. The student must complete account registration first.'
      });
    }

    const alreadyEnrolled = course.students.some(
      id => id.toString() === student._id.toString()
    );

    if (alreadyEnrolled) {
      return res.status(409).json({
        msg: 'Student is already enrolled in this course'
      });
    }

    course.students.push(student._id);

    await course.save();

    return res.status(200).json({
      msg: 'Student added successfully',
      student: {
        id: student._id,
        name: student.name,
        email: student.email
      },
      courseId: course._id
    });

  } catch (err) {
    console.error('Add student error:', err);

    return res.status(500).json({
      msg: 'Server error'
    });
  }
};


// Öğrencinin kayıtlı olduğu kursları getir
exports.getMyEnrollments = async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({
        msg: 'Only students can view enrollments'
      });
    }

    const courses = await Course.find({
      students: req.user.id
    })
      .populate('teacher', 'name')
      .populate({
        path: 'modules',
        populate: {
          path: 'lessons'
        }
      })
      .sort({ createdAt: -1 });

    return res.status(200).json(courses);

  } catch (err) {
    console.error('Get enrollments error:', err);

    return res.status(500).json({
      msg: 'Server error'
    });
  }
};


// Tek kursu ID ile getir
exports.getCourseById = async (req, res) => {
  try {
    const { courseId } = req.params;

    if (!isValidObjectId(courseId)) {
      return res.status(400).json({
        msg: 'Invalid course ID format'
      });
    }

    const course = await Course.findById(courseId)
      .populate('teacher', 'name email')
      .populate('students', 'name email')
      .populate({
        path: 'modules',
        populate: {
          path: 'lessons',
          select: 'title description duration durationMinutes scheduledAt isFree content zoomLink'
        }
      });

    if (!course) {
      return res.status(404).json({
        msg: 'Course not found'
      });
    }

    // Yayınlanmış kurslar herkese açık olabilir.
    // Yayınlanmamış kurslar için öğretmen veya admin yetkisi gerekir.
    if (!course.isPublished) {
      if (!req.user) {
        return res.status(401).json({
          msg: 'Authentication required'
        });
      }

      const isOwner =
        course.teacher._id.toString() === req.user.id;

      const isAdmin = req.user.role === 'admin';

      if (!isOwner && !isAdmin) {
        return res.status(403).json({
          msg: 'You are not authorized to view this course'
        });
      }
    }

    return res.status(200).json(course);

  } catch (err) {
    console.error('Get course by ID error:', err);

    return res.status(500).json({
      msg: 'Server error'
    });
  }
};


// Yayınlanmış tüm kursları getir
exports.getAllCourses = async (req, res) => {
  try {
    const courses = await Course.find({
      isPublished: true
    })
      .populate('teacher', 'name')
      .select(
        'title description category imageUrl level price createdAt teacher'
      )
      .sort({ createdAt: -1 });

    return res.status(200).json(courses);

  } catch (err) {
    console.error('Get all courses error:', err);

    return res.status(500).json({
      msg: 'Server error'
    });
  }
};


// Kurs güncelle
exports.updateCourse = async (req, res) => {
  try {
    const { courseId } = req.params;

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

    const isOwner =
      course.teacher.toString() === req.user.id;

    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        msg: 'Not authorized to update this course'
      });
    }

    // İzin verilen alanlar
    const allowedFields = [
      'title',
      'description',
      'category',
      'imageUrl',
      'zoomLink',
      'level',
      'price',
      'isPublished'
    ];

    const updates = {};

    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    // Öğretmen kursun öğretmenini, öğrencilerini veya modüllerini değiştiremez.
    const updatedCourse = await Course.findByIdAndUpdate(
      courseId,
      { $set: updates },
      {
        new: true,
        runValidators: true
      }
    ).populate('teacher', 'name email');

    return res.status(200).json(updatedCourse);

  } catch (err) {
    console.error('Update course error:', err);

    return res.status(500).json({
      msg: 'Server error'
    });
  }
};


// Kursu ve ilişkili modül/dersleri sil
exports.deleteCourse = async (req, res) => {
  try {
    const { courseId } = req.params;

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

    const isOwner =
      course.teacher.toString() === req.user.id;

    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        msg: 'Not authorized to delete this course'
      });
    }

    // Kursa ait ilerleme kayıtlarını da sil
    await Progress.deleteMany({
      course: courseId
    });

    // Modül ve dersleri sil
    await Module.deleteMany({
      course: courseId
    });

    await Lesson.deleteMany({
      course: courseId
    });

    await course.deleteOne();

    return res.status(200).json({
      msg: 'Course and related data deleted successfully'
    });

  } catch (err) {
    console.error('Delete course error:', err);

    return res.status(500).json({
      msg: 'Server error'
    });
  }
};


// Kurs istatistiklerini getir
exports.getCourseStats = async (req, res) => {
  try {
    const { courseId } = req.params;

    if (!isValidObjectId(courseId)) {
      return res.status(400).json({
        msg: 'Invalid course ID'
      });
    }

    const course = await Course.findById(courseId)
      .populate('students', 'name email');

    if (!course) {
      return res.status(404).json({
        msg: 'Course not found'
      });
    }

    // Yalnızca kursun sahibi öğretmen veya admin erişebilir.
    const isOwner =
      course.teacher.toString() === req.user.id;

    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        msg: 'You are not authorized to view these course statistics'
      });
    }

    const totalLessons = await Lesson.countDocuments({
      course: courseId
    });

    const studentIds = course.students.map(student => student._id);

    const progresses = await Progress.find({
      course: courseId,
      student: { $in: studentIds }
    }).select(
      'student completedLessons progress isCompleted completedAt'
    );

    const progressMap = new Map(
      progresses.map(progress => [
        progress.student.toString(),
        progress
      ])
    );

    const studentProgress = course.students.map(student => {
      const progress = progressMap.get(student._id.toString());

      const completedLessons = progress?.completedLessons?.length || 0;

      return {
        studentId: student._id,
        studentName: student.name,
        studentEmail: student.email,
        completedLessons,
        totalLessons,
        progress: progress?.progress || 0,
        isCompleted: progress?.isCompleted || false,
        completedAt: progress?.completedAt || null
      };
    });

    const averageProgress = studentProgress.length > 0
      ? Math.round(
          studentProgress.reduce(
            (sum, student) => sum + student.progress,
            0
          ) / studentProgress.length
        )
      : 0;

    const completedCount = studentProgress.filter(
      student => student.isCompleted
    ).length;

    return res.status(200).json({
      courseId: course._id,
      courseTitle: course.title,
      totalStudents: course.students.length,
      totalLessons,
      averageProgress,
      completedCount,
      studentProgress
    });

  } catch (err) {
    console.error('Get course stats error:', err);

    return res.status(500).json({
      msg: 'Server error'
    });
  }
};
