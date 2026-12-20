const PDFDocument = require('pdfkit');
const Course = require('../models/Course');
const User = require('../models/User');
const Progress = require('../models/Progress');

// ========== YENİ: Öğrencinin tüm sertifikalarını getir ==========
exports.getMyCertificates = async (req, res) => {
  try {
    // Tamamlanmış kursları bul (progress.isCompleted = true)
    const completedCourses = await Progress.find({
      student: req.user.id,
      isCompleted: true,
      certificateIssued: true
    }).populate({
      path: 'course',
      select: 'title teacher',
      populate: { path: 'teacher', select: 'name' }
    });

    const certificates = completedCourses.map(progress => ({
      _id: progress._id,
      courseId: progress.course._id,
      courseTitle: progress.course.title,
      teacherName: progress.course.teacher?.name,
      completedAt: progress.completedAt,
      grade: progress.quizScores?.length > 0
        ? Math.round(progress.quizScores.reduce((sum, q) => sum + q.score, 0) / progress.quizScores.length)
        : 100
    }));

    res.json(certificates);
  } catch (err) {
    console.error('❌ Get certificates error:', err);
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
};

// Mevcut generateCertificate fonksiyonu (güncellendi)
exports.generateCertificate = async (req, res) => {
  try {
    const courseId = req.params.courseId;
    const course = await Course.findById(courseId).populate('teacher');
    const student = await User.findById(req.user.id);
    const progress = await Progress.findOne({
      student: req.user.id,
      course: courseId,
      isCompleted: true
    });

    if (!progress) {
      return res.status(403).json({ msg: 'You have not completed this course yet.' });
    }

    // PDF oluştur
    const doc = new PDFDocument({
      layout: 'landscape',
      size: 'A4'
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=certificate-${courseId}.pdf`);

    // Sertifika tasarımı
    doc.rect(50, 50, 700, 450).stroke();

    doc.fontSize(30)
       .font('Helvetica-Bold')
       .text('CERTIFICATE OF COMPLETION', 0, 120, { align: 'center' });

    doc.moveDown();
    doc.fontSize(20)
       .font('Helvetica')
       .text('This is to certify that', { align: 'center' });

    doc.moveDown();
    doc.fontSize(28)
       .font('Helvetica-Bold')
       .text(student.name, { align: 'center' });

    doc.moveDown();
    doc.fontSize(16)
       .font('Helvetica')
       .text('has successfully completed the course', { align: 'center' });

    doc.moveDown();
    doc.fontSize(24)
       .font('Helvetica-BoldOblique')
       .text(course.title, { align: 'center' });

    doc.moveDown(2);
    doc.fontSize(14)
       .font('Helvetica')
       .text(`Date: ${new Date().toLocaleDateString('en-US', {
         year: 'numeric',
         month: 'long',
         day: 'numeric'
       })}`, { align: 'center' });

    doc.moveDown();
    doc.text(`Instructor: ${course.teacher?.name || 'Adam Akademi'}`, { align: 'center' });

    doc.moveDown(2);
    doc.fontSize(10)
       .text(`Certificate ID: ${courseId.slice(-6)}-${student._id.toString().slice(-6)}`, { align: 'center' });

    doc.end();
    doc.pipe(res);
  } catch (err) {
    console.error('❌ Certificate generation error:', err);
    res.status(500).json({ msg: 'Error generating certificate', error: err.message });
  }
};