// backend/controllers/studentRequestController.js
const StudentRequest = require('../models/StudentRequest');
const User = require('../models/User');
const bcrypt = require('bcrypt');
const { 
  generateVerificationToken, 
  sendVerificationEmail 
} = require('../utils/emailService');

// Public: Yeni kayıt talebi oluştur
exports.createStudentRequest = async (req, res) => {
  try {
    const { name, email, phone, note, password } = req.body;

    // Zaten kullanıcı var mı kontrol et
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ msg: 'Bu e-posta zaten sistemde kayıtlı.' });
    }

    // Talep varsa tekrar oluşturma
    const existingRequest = await StudentRequest.findOne({ email, status: 'pending' });
    if (existingRequest) {
      return res.status(400).json({ msg: 'Bu e-posta için zaten bir talep mevcut.' });
    }

    // Şifre hashle
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Email doğrulama token'ı oluştur
    const verificationToken = generateVerificationToken();
    const verificationTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 saat

    const request = new StudentRequest({
      name,
      email,
      phone,
      note,
      password: hashedPassword,
      verificationToken,
      verificationTokenExpires,
      emailVerified: false
    });

    await request.save();

    // Email doğrulama gönder
    await sendVerificationEmail(email, name, verificationToken, 'student-request');

    res.status(201).json({ 
      msg: 'Kayıt talebi gönderildi. Lütfen email adresinizi doğrulayın.' 
    });
  } catch (err) {
    console.error('❌ Öğrenci kayıt talebi hatası:', err);
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// YENİ: Email doğrulama (StudentRequest için)
exports.verifyStudentEmail = async (req, res) => {
  const { token } = req.params;

  try {
    const request = await StudentRequest.findOne({ 
      verificationToken: token,
      verificationTokenExpires: { $gt: Date.now() }
    });

    if (!request) {
      return res.status(400).json({ msg: 'Geçersiz veya süresi dolmuş doğrulama linki.' });
    }

    request.emailVerified = true;
    request.verificationToken = undefined;
    request.verificationTokenExpires = undefined;
    await request.save();

    res.json({ 
      msg: 'Email başarıyla doğrulandı. Admin onayından sonra giriş yapabilirsiniz.' 
    });
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// Admin: Tüm kayıt taleplerini getir
exports.getAllStudentRequests = async (req, res) => {
  try {
    const requests = await StudentRequest.find().sort({ createdAt: -1 });
    res.json(requests);
  } catch (err) {
    res.status(500).json({ msg: 'Kayıt talepleri alınamadı', error: err.message });
  }
};

// Admin: Talep durumunu güncelle (onayla veya reddet)
exports.updateStudentRequestStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body; // "approved" | "rejected"

  try {
    const request = await StudentRequest.findById(id);
    if (!request) return res.status(404).json({ msg: 'Talep bulunamadı' });

    // Zaten işlenmişse
    if (request.status !== 'pending') {
      return res.status(400).json({ msg: 'Bu talep zaten işlenmiş.' });
    }

    // Email doğrulanmış mı kontrol et
    if (!request.emailVerified) {
      return res.status(400).json({ 
        msg: 'Öğrenci email adresini doğrulamamış. Önce email doğrulaması yapmalı.' 
      });
    }

    request.status = status;
    await request.save();

    // Onaylandıysa kullanıcı oluştur
    if (status === 'approved') {
      const alreadyExists = await User.findOne({ email: request.email });
      if (alreadyExists) {
        return res.status(400).json({ msg: 'Bu e-posta zaten sistemde mevcut.' });
      }

      const newUser = new User({
        name: request.name,
        email: request.email,
        password: request.password, // Zaten hashli
        role: 'student',
        emailVerified: true // Zaten doğrulandı
      });

      await newUser.save();
    }

    res.status(200).json({
      msg: `Talep başarıyla ${status === 'approved' ? 'onaylandı' : 'reddedildi'}`,
      request,
    });
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};