// backend/controllers/assignmentController.js
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const Lesson = require('../models/Lesson');

// Ödev oluştur
exports.createAssignment = async (req, res) => {
  const { lessonId, title, description, dueDate, totalPoints, attachments } = req.body;

  try {
    const lesson = await Lesson.findById(lessonId).populate({
      path: 'module',
      populate: { path: 'course' }
    });

    if (!lesson) {
      return res.status(404).json({ msg: 'Ders bulunamadı' });
    }

    // Yetki kontrolü
    if (lesson.module.course.teacher.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'Bu ders size ait değil' });
    }

    const assignment = new Assignment({
      title,
      description,
      course: lesson.module.course._id,
      module: lesson.module._id,
      lesson: lessonId,
      dueDate,
      totalPoints,
      attachments
    });

    await assignment.save();

    // Derse ödevi ekle
    lesson.assignment = assignment._id;
    await lesson.save();

    res.status(201).json(assignment);
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// Ödevi getir
exports.getAssignment = async (req, res) => {
  const { assignmentId } = req.params;

  try {
    const assignment = await Assignment.findById(assignmentId);
    if (!assignment) {
      return res.status(404).json({ msg: 'Ödev bulunamadı' });
    }

    res.json(assignment);
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// Ödev güncelle
exports.updateAssignment = async (req, res) => {
  const { assignmentId } = req.params;
  const updates = req.body;

  try {
    const assignment = await Assignment.findById(assignmentId).populate({
      path: 'lesson',
      populate: {
        path: 'module',
        populate: { path: 'course' }
      }
    });

    if (!assignment) {
      return res.status(404).json({ msg: 'Ödev bulunamadı' });
    }

    // Yetki kontrolü
    if (assignment.lesson.module.course.teacher.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'Bu ödev size ait değil' });
    }

    Object.keys(updates).forEach(key => {
      assignment[key] = updates[key];
    });

    await assignment.save();
    res.json(assignment);
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// Ödev sil
exports.deleteAssignment = async (req, res) => {
  const { assignmentId } = req.params;

  try {
    const assignment = await Assignment.findById(assignmentId).populate('lesson');
    if (!assignment) {
      return res.status(404).json({ msg: 'Ödev bulunamadı' });
    }

    // Dersin assignment referansını kaldır
    if (assignment.lesson) {
      assignment.lesson.assignment = null;
      await assignment.lesson.save();
    }

    await assignment.deleteOne();
    res.json({ msg: 'Ödev başarıyla silindi' });
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// Ödev teslim et (öğrenci)
exports.submitAssignment = async (req, res) => {
  const { assignmentId } = req.params;
  const { files, notes } = req.body;

  try {
    const assignment = await Assignment.findById(assignmentId);
    if (!assignment) {
      return res.status(404).json({ msg: 'Ödev bulunamadı' });
    }

    // Daha önce teslim edilmiş mi?
    const existingSubmission = await Submission.findOne({
      assignment: assignmentId,
      student: req.user.id
    });

    if (existingSubmission) {
      return res.status(400).json({ msg: 'Bu ödevi daha önce teslim ettiniz' });
    }

    const submission = new Submission({
      assignment: assignmentId,
      student: req.user.id,
      course: assignment.course,
      files,
      notes,
      status: new Date() > assignment.dueDate ? 'late' : 'submitted'
    });

    await submission.save();
    res.status(201).json(submission);
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// Ödev teslimlerini getir (öğretmen)
exports.getSubmissions = async (req, res) => {
  const { assignmentId } = req.params;

  try {
    const submissions = await Submission.find({ assignment: assignmentId })
      .populate('student', 'name email')
      .sort('-submittedAt');

    res.json(submissions);
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// Ödev değerlendir (öğretmen)
exports.gradeSubmission = async (req, res) => {
  const { submissionId } = req.params;
  const { grade, feedback } = req.body;

  try {
    const submission = await Submission.findById(submissionId).populate({
      path: 'assignment',
      populate: {
        path: 'lesson',
        populate: {
          path: 'module',
          populate: { path: 'course' }
        }
      }
    });

    if (!submission) {
      return res.status(404).json({ msg: 'Teslim bulunamadı' });
    }

    // Yetki kontrolü
    if (submission.assignment.lesson.module.course.teacher.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'Bu ödev size ait değil' });
    }

    submission.grade = grade;
    submission.feedback = feedback;
    submission.status = 'graded';
    submission.gradedAt = new Date();

    await submission.save();
    res.json(submission);
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};