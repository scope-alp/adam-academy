const Course = require('../models/Course');
const Lesson = require('../models/Lesson');
const Quiz = require('../models/Quiz');
const Assignment = require('../models/Assignment');
const QuizAttempt = require('../models/QuizAttempt');
const Submission = require('../models/Submission');
const Progress = require('../models/Progress');

// Öğrencinin kayıtlı olduğu kursları getir
exports.getStudentCourses = async (req, res) => {
  try {
    const studentId = req.user.id;
    const courses = await Course.find({ students: studentId })
      .populate('teacher', 'name')
      .select('title description teacher imageUrl');

    res.json(courses);
  } catch (err) {
    console.error('❌ Get student courses error:', err);
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
};

// Yaklaşan dersleri getir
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
    console.error('❌ Get upcoming lessons error:', err);
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
};

// ========== YENİ: Öğrencinin bekleyen görevlerini getir ==========
exports.getPendingTasks = async (req, res) => {
  try {
    const studentId = req.user.id;

    console.log('📚 Getting pending tasks for student:', studentId);

    // Öğrencinin kayıtlı olduğu kursları bul
    const courses = await Course.find({ students: studentId }).select('_id');
    const courseIds = courses.map(c => c._id);

    if (courseIds.length === 0) {
      return res.json({ pendingQuizzes: 0, pendingAssignments: 0 });
    }

    // Bu kurslardaki tüm dersleri bul
    const lessons = await Lesson.find({
      course: { $in: courseIds }
    }).select('quiz assignment');

    // Quiz ve assignment ID'lerini topla
    const quizIds = lessons.filter(l => l.quiz).map(l => l.quiz);
    const assignmentIds = lessons.filter(l => l.assignment).map(l => l.assignment);

    console.log('📚 Quiz IDs:', quizIds.length);
    console.log('📚 Assignment IDs:', assignmentIds.length);

    // Tamamlanmamış quizleri bul
    let pendingQuizzes = 0;
    if (quizIds.length > 0) {
      const completedQuizzes = await QuizAttempt.find({
        quiz: { $in: quizIds },
        student: studentId
      }).select('quiz');

      const completedQuizIds = completedQuizzes.map(q => q.quiz.toString());
      pendingQuizzes = quizIds.filter(id => !completedQuizIds.includes(id.toString())).length;
    }

    // Tamamlanmamış assignmentları bul
    let pendingAssignments = 0;
    if (assignmentIds.length > 0) {
      const submittedAssignments = await Submission.find({
        assignment: { $in: assignmentIds },
        student: studentId
      }).select('assignment');

      const submittedAssignmentIds = submittedAssignments.map(s => s.assignment.toString());
      pendingAssignments = assignmentIds.filter(id => !submittedAssignmentIds.includes(id.toString())).length;
    }

    console.log('✅ Pending quizzes:', pendingQuizzes);
    console.log('✅ Pending assignments:', pendingAssignments);

    res.json({
      pendingQuizzes,
      pendingAssignments
    });

  } catch (err) {
    console.error('❌ Get pending tasks error:', err);
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
};

// Öğrencinin progress'ini getir
exports.getStudentProgress = async (req, res) => {
  try {
    const studentId = req.user.id;

    const progresses = await Progress.find({ student: studentId })
      .populate('course', 'title')
      .sort('-updatedAt');

    res.json(progresses);
  } catch (err) {
    console.error('❌ Get student progress error:', err);
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
};