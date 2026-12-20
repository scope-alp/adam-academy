
const mongoose = require('mongoose');
const StudentRequest = require('../models/StudentRequest');
const User = require('../models/User');

// Public: Yeni öğrenci talebi oluştur.
// Bu işlem kesinlikle User hesabı oluşturmaz.
exports.createStudentRequest = async (req, res) => {
  try {
    const { name, email, phone, note } = req.body || {};

    // Veri tipi ve zorunlu alan kontrolü.
    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof phone !== 'string'
    ) {
      return res.status(400).json({
        msg: 'Ad, e-posta ve telefon alanları zorunludur.'
      });
    }

    const normalizedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPhone = phone.trim();

    if (!normalizedName || !normalizedEmail || !normalizedPhone) {
      return res.status(400).json({
        msg: 'Lütfen geçerli iletişim bilgileri girin.'
      });
    }

    if (typeof note !== 'undefined' && typeof note !== 'string') {
      return res.status(400).json({
        msg: 'Not alanı geçersiz.'
      });
    }

    // E-posta format kontrolü.
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        msg: 'Geçerli bir e-posta adresi girin.'
      });
    }

    // Aynı e-posta ile mevcut kullanıcı hesabı var mı?
    const existingUser = await User.findOne({
      email: normalizedEmail
    }).select('_id');

    if (existingUser) {
      return res.status(409).json({
        msg: 'Bu e-posta adresi sistemde zaten kayıtlı.'
      });
    }

    // Bekleyen veya onaylanmış talep var mı?
    const existingRequest = await StudentRequest.findOne({
      email: normalizedEmail,
      status: { $in: ['pending', 'approved'] }
    }).select('_id');

    if (existingRequest) {
      return res.status(409).json({
        msg: 'Bu e-posta adresi için zaten aktif bir öğrenci talebi mevcut.'
      });
    }

    // Yeni talep oluştur.
    const request = await StudentRequest.create({
      name: normalizedName,
      email: normalizedEmail,
      phone: normalizedPhone,
      note: typeof note === 'string' ? note.trim() : '',
      status: 'pending',
      accountCreated: false
    });

    return res.status(201).json({
      msg: 'Your student request has been submitted successfully. Our team will review your request.',
      request: {
        _id: request._id,
        name: request.name,
        email: request.email,
        phone: request.phone,
        status: request.status,
        createdAt: request.createdAt
      }
    });

  } catch (err) {
    console.error('Student request creation error:', err);

    // Unique index çakışması.
    if (err.code === 11000) {
      return res.status(409).json({
        msg: 'Bu e-posta adresi için zaten aktif bir öğrenci talebi mevcut.'
      });
    }

    return res.status(500).json({
      msg: 'Öğrenci talebi oluşturulamadı.'
    });
  }
};


// Admin: Bütün öğrenci taleplerini getir.
exports.getAllStudentRequests = async (req, res) => {
  try {
    const requests = await StudentRequest.find()
      .select('-password -verificationToken -verificationTokenExpires')
      .populate('createdUser', 'name email role')
      .sort({ createdAt: -1 });

    return res.status(200).json(requests);

  } catch (err) {
    console.error('Student request listing error:', err);

    return res.status(500).json({
      msg: 'Kayıt talepleri alınamadı.'
    });
  }
};


// Admin: Talebi onayla veya reddet.
// Bu işlem kullanıcı hesabı oluşturmaz.
exports.updateStudentRequestStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        msg: 'Geçersiz öğrenci talebi kimliği.'
      });
    }

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({
        msg: 'Geçersiz talep durumu. approved veya rejected kullanılmalıdır.'
      });
    }

    // Atomik güncelleme: Yalnızca pending talepler değiştirilebilir.
    const updatedRequest = await StudentRequest.findOneAndUpdate(
      {
        _id: id,
        status: 'pending'
      },
      {
        $set: { status }
      },
      {
        new: true,
        runValidators: true
      }
    )
      .select('-password -verificationToken -verificationTokenExpires')
      .populate('createdUser', 'name email role');

    if (!updatedRequest) {
      const existingRequest = await StudentRequest.findById(id).select('_id status');

      if (!existingRequest) {
        return res.status(404).json({
          msg: 'Öğrenci talebi bulunamadı.'
        });
      }

      return res.status(409).json({
        msg: 'Bu talep daha önce işleme alınmış.'
      });
    }

    return res.status(200).json({
      msg: status === 'approved'
        ? 'Öğrenci talebi onaylandı. Hesap henüz oluşturulmadı.'
        : 'Öğrenci talebi reddedildi.',
      request: updatedRequest
    });

  } catch (err) {
    console.error('Student request status update error:', err);

    return res.status(500).json({
      msg: 'Öğrenci talebinin durumu güncellenemedi.'
    });
  }
};
