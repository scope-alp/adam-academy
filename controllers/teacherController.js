
const Course = require('../models/Course');
const Lesson = require('../models/Lesson');
const Quiz = require('../models/Quiz');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const QuizAttempt = require('../models/QuizAttempt');
const Progress = require('../models/Progress');

// Öğretmen dashboard istatistikleri
exports.getTeacherStats = async (req, res) => {
  try {
    const teacherId = req.user.id;

    const courses = await Course.find({ teacher: teacherId })
      .select('_id students');

    const courseIds = courses.map(course => course._id);

    // Öğretmenin bütün kurslarındaki tekil öğrenciler
    const studentsSet = new Set();

    courses.forEach(course => {
      (course.students || []).forEach(studentId => {
        studentsSet.add(studentId.toString());
      });
    });

    // Toplam ders sayısı
    const totalLessons = await Lesson.countDocuments({
      course: { $in: courseIds }
    });

    // Yaklaşan ders sayısı
    const upcomingLessons = await Lesson.countDocuments({
      course: { $in: courseIds },
      scheduledAt: { $gt: new Date() }
    });

    // Öğretmenin quizleri
    const quizzes = await Quiz.find({
      course: { $in: courseIds }
    }).select('_id');

    const quizIds = quizzes.map(quiz => quiz._id);

    // Tamamlanmış fakat değerlendirme sonucu oluşmamış quiz denemeleri
    const pendingQuizzes = await QuizAttempt.countDocuments({
      quiz: { $in: quizIds },
      completedAt: { $exists: true, $ne: null },
      passed: { $exists: false }
    });

    // Öğretmenin ödevleri
    const assignments = await Assignment.find({
      course: { $in: courseIds }
    }).select('_id');

    const assignmentIds = assignments.map(assignment => assignment._id);

    // Notlandırılmayı bekleyen teslimler
    const pendingAssignments = await Submission.countDocuments({
      assignment: { $in: assignmentIds },
      status: { $in: ['submitted', 'late'] }
    });

    // Kurs bazlı ilerleme istatistikleri
    const courseStats = await Promise.all(
      courses.map(async (course) => {
        const progresses = await Progress.find({
          course: course._id
        }).select('progress isCompleted');

        const avgProgress = progresses.length > 0
          ? Math.round(
              progresses.reduce(
                (sum, progress) => sum + (progress.progress || 0),
                0
              ) / progresses.length
            )
          : 0;

        const completedCount = progresses.filter(
          progress => progress.isCompleted
        ).length;

        return {
          courseId: course._id,
          avgProgress,
          completedCount,
          totalStudents: (course.students || []).length
        };
      })
    );

    return res.status(200).json({
      totalCourses: courses.length,
      totalLessons,
      totalStudents: studentsSet.size,
      upcomingLessons,
      pendingQuizzes,
      pendingAssignments,
      courseStats
    });

  } catch (err) {
    console.error('Get teacher stats error:', err);

    return res.status(500).json({
      msg: 'Unable to load teacher statistics.'
    });
  }
};

// Yaklaşan dersleri getir
exports.getUpcomingLessons = async (req, res) => {
  try {
    const teacherId = req.user.id;

    const courses = await Course.find({
      teacher: teacherId
    }).select('_id');

    const courseIds = courses.map(course => course._id);

    if (courseIds.length === 0) {
      return res.status(200).json([]);
    }

    const lessons = await Lesson.find({
      course: { $in: courseIds },
      scheduledAt: { $gt: new Date() }
    })
      .populate('course', 'title')
      .populate('module', 'title')
      .sort({ scheduledAt: 1 })
      .limit(5);

    return res.status(200).json(lessons);

  } catch (err) {
    console.error('Get upcoming lessons error:', err);

    return res.status(500).json({
      msg: 'Unable to load upcoming lessons.'
    });
  }
};

// Son aktiviteler
exports.getRecentActivities = async (req, res) => {
  try {
    const teacherId = req.user.id;

    const courses = await Course.find({
      teacher: teacherId
    }).select('_id');

    const courseIds = courses.map(course => course._id);

    if (courseIds.length === 0) {
      return res.status(200).json([]);
    }

    // Öğretmenin ödevleri
    const assignments = await Assignment.find({
      course: { $in: courseIds }
    }).select('_id');

    const assignmentIds = assignments.map(assignment => assignment._id);

    // Son ödev teslimleri
    const recentSubmissions = await Submission.find({
      assignment: { $in: assignmentIds }
    })
      .populate('student', 'name')
      .populate('assignment', 'title')
      .sort({ submittedAt: -1 })
      .limit(5);

    // Öğretmenin quizleri
    const quizzes = await Quiz.find({
      course: { $in: courseIds }
    }).select('_id');

    const quizIds = quizzes.map(quiz => quiz._id);

    // Son tamamlanmış quiz denemeleri
    const recentQuizAttempts = await QuizAttempt.find({
      quiz: { $in: quizIds },
      completedAt: { $exists: true, $ne: null }
    })
      .populate('student', 'name')
      .populate('quiz', 'title')
      .sort({ completedAt: -1 })
      .limit(5);

    const activities = [
      ...recentSubmissions.map(submission => ({
        type: 'submission',
        title: `${submission.student?.name || 'A student'} submitted ${
          submission.assignment?.title || 'an assignment'
        }`,
        time: submission.submittedAt,
        id: submission._id
      })),

      ...recentQuizAttempts.map(attempt => ({
        type: 'quiz',
        title: `${attempt.student?.name || 'A student'} completed ${
          attempt.quiz?.title || 'a quiz'
        } (${attempt.score ?? 0}%)`,
        time: attempt.completedAt,
        id: attempt._id
      }))
    ]
      .sort((a, b) => new Date(b.time) - new Date(a.time))
      .slice(0, 10);

    return res.status(200).json(activities);

  } catch (err) {
    console.error('Get recent activities error:', err);

    return res.status(500).json({
      msg: 'Unable to load recent activities.'
    });
  }
};
