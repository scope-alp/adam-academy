const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const Lesson = require('../models/Lesson');
const path = require('path');
const cloudinary = require('../config/cloudinary');

// Ödev oluştur
exports.createAssignment = async (req, res) => {
  const { lessonId, title, description, dueDate, totalPoints, attachments } = req.body;

  try {
    const lesson = await Lesson.findById(lessonId).populate({
      path: 'module',
      populate: { path: 'course' }
    });

    if (!lesson) {
      return res.status(404).json({ msg: 'Lesson not found' });
    }

    // Yetki kontrolü
    if (lesson.module.course.teacher.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'This lesson does not belong to you' });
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
    console.error('❌ Create assignment error:', err);
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
};

// Ödevi getir
exports.getAssignment = async (req, res) => {
  const { assignmentId } = req.params;

  try {
    const assignment = await Assignment.findById(assignmentId);
    if (!assignment) {
      return res.status(404).json({ msg: 'Assignment not found' });
    }

    res.json(assignment);
  } catch (err) {
    console.error('❌ Get assignment error:', err);
    res.status(500).json({ msg: 'Server error', error: err.message });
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
      return res.status(404).json({ msg: 'Assignment not found' });
    }

    // Yetki kontrolü
    if (assignment.lesson.module.course.teacher.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'This assignment does not belong to you' });
    }

    Object.keys(updates).forEach(key => {
      assignment[key] = updates[key];
    });

    await assignment.save();
    res.json(assignment);
  } catch (err) {
    console.error('❌ Update assignment error:', err);
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
};

// Ödev sil
exports.deleteAssignment = async (req, res) => {
  const { assignmentId } = req.params;

  try {
    const assignment = await Assignment.findById(assignmentId).populate('lesson');
    if (!assignment) {
      return res.status(404).json({ msg: 'Assignment not found' });
    }

    // Dersin assignment referansını kaldır
    if (assignment.lesson) {
      assignment.lesson.assignment = null;
      await assignment.lesson.save();
    }

    await assignment.deleteOne();
    res.json({ msg: 'Assignment deleted successfully' });
  } catch (err) {
    console.error('❌ Delete assignment error:', err);
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
};

// Ödev teslim et (öğrenci) - CLOUDINARY İLE
exports.submitAssignment = async (req, res) => {
  const { assignmentId } = req.params;
  const { notes } = req.body;

  try {
    console.log('📚 Submitting assignment:', { assignmentId, studentId: req.user.id });
    console.log('📚 Files received from Cloudinary:', req.files);

    const assignment = await Assignment.findById(assignmentId);
    if (!assignment) {
      return res.status(404).json({ msg: 'Assignment not found' });
    }

    // Daha önce teslim edilmiş mi?
    const existingSubmission = await Submission.findOne({
      assignment: assignmentId,
      student: req.user.id
    });

    if (existingSubmission) {
      return res.status(400).json({ msg: 'You have already submitted this assignment' });
    }

    // Cloudinary'den gelen dosya bilgilerini formatla
    const files = req.files ? req.files.map(file => ({
      fileName: file.originalname,
      fileUrl: file.path, // Cloudinary URL'i
      fileSize: file.size,
      publicId: file.filename, // Cloudinary public ID
      uploadedAt: new Date()
    })) : [];

    console.log('📚 Files uploaded to Cloudinary:', files.map(f => ({
      fileName: f.fileName,
      fileUrl: f.fileUrl,
      publicId: f.publicId
    })));

    const submission = new Submission({
      assignment: assignmentId,
      student: req.user.id,
      course: assignment.course,
      files: files,
      notes: notes || '',
      status: assignment.dueDate && new Date() > new Date(assignment.dueDate) ? 'late' : 'submitted'
    });

    await submission.save();
    console.log('✅ Assignment submitted:', submission._id);
    console.log('✅ Files saved:', files.length);

    res.status(201).json(submission);
  } catch (err) {
    console.error('❌ Submit assignment error:', err);
    console.error('❌ Error stack:', err.stack);
    res.status(500).json({ msg: 'Server error', error: err.message });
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
    console.error('❌ Get submissions error:', err);
    res.status(500).json({ msg: 'Server error', error: err.message });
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
      return res.status(404).json({ msg: 'Submission not found' });
    }

    // Yetki kontrolü
    if (submission.assignment.lesson.module.course.teacher.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'This assignment does not belong to you' });
    }

    submission.grade = grade;
    submission.feedback = feedback;
    submission.status = 'graded';
    submission.gradedAt = new Date();

    await submission.save();
    res.json(submission);
  } catch (err) {
    console.error('❌ Grade submission error:', err);
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
};

// Öğrencinin kendi teslimini getir
exports.getMySubmission = async (req, res) => {
  try {
    const { assignmentId } = req.params;

    console.log('📚 Getting my submission for assignment:', assignmentId);

    const submission = await Submission.findOne({
      assignment: assignmentId,
      student: req.user.id
    }).populate('assignment');

    if (!submission) {
      console.log('📚 No submission found for student:', req.user.id);
      return res.status(404).json({ msg: 'No submission found' });
    }

    console.log('✅ Submission found:', submission._id);
    res.json(submission);
  } catch (err) {
    console.error('❌ Get my submission error:', err);
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
};

// ========== GÜNCELLENMİŞ: Dosya indir ==========
exports.downloadSubmissionFile = async (req, res) => {
  try {
    const { submissionId, fileIndex } = req.params;

    const submission = await Submission.findById(submissionId)
      .populate({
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
      return res.status(404).json({ msg: 'Submission not found' });
    }

    // Yetki kontrolü (öğretmen veya admin)
    const course = submission.assignment.lesson.module.course;
    if (course.teacher.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ msg: 'Not authorized' });
    }

    const file = submission.files[fileIndex];
    if (!file) {
      return res.status(404).json({ msg: 'File not found' });
    }

    console.log('📥 Downloading file:', {
      submissionId,
      fileIndex,
      fileName: file.fileName,
      fileUrl: file.fileUrl,
      publicId: file.publicId
    });

    // Cloudinary URL'ini ve orijinal dosya adını döndür
    res.json({
      fileUrl: file.fileUrl,
      fileName: file.fileName, // Orijinal adı gönder
      publicId: file.publicId,
      downloadUrl: file.fileUrl // Direkt indirme için
    });

  } catch (err) {
    console.error('❌ Download file error:', err);
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
};

// ========== OPSİYONEL: Cloudinary'den dosya sil ==========
exports.deleteFileFromCloudinary = async (req, res) => {
  try {
    const { publicId } = req.params;

    const result = await cloudinary.uploader.destroy(publicId);

    console.log('🗑️ File deleted from Cloudinary:', result);
    res.json({ msg: 'File deleted successfully', result });
  } catch (err) {
    console.error('❌ Delete file error:', err);
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
};