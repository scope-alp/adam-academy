const PDFDocument = require('pdfkit');
const Course = require('../models/Course');
const User = require('../models/User');
const path = require('path');

exports.generateCertificate = async (req, res) => {
  try {
    const courseId = req.params.courseId;
    const course = await Course.findById(courseId).populate('teacher');
    const student = await User.findById(req.user.id);

    if (!course.students.includes(req.user.id)) {
      return res.status(403).json({ msg: 'Bu kursa kayıtlı değilsiniz.' });
    }

    // PDF oluştur
    const doc = new PDFDocument();
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename=certificate.pdf');

    doc.fontSize(24).text('Adam Akademi Sertifikası', { align: 'center' });
    doc.moveDown();
    doc.fontSize(18).text(`Bu belge ${student.name} tarafından`, { align: 'center' });
    doc.text(`${course.title} kursunun başarıyla tamamlandığını onaylar.`, { align: 'center' });
    doc.moveDown();
    doc.text(`Eğitmen: ${course.teacher.name}`, { align: 'center' });
    doc.moveDown();
    doc.text(`Tarih: ${new Date().toLocaleDateString('tr-TR')}`, { align: 'center' });
    doc.text(`Doğrulama Kodu: ${courseId.slice(0, 6)}-${student._id.toString().slice(-6)}`, { align: 'center' });

    doc.end();
    doc.pipe(res);
  } catch (err) {
    res.status(500).json({ msg: 'Sertifika oluşturulurken hata oluştu', error: err.message });
  }
};
