const StudentRequest = require('../models/StudentRequest');
const User = require('../models/User');
const bcrypt = require('bcrypt');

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

    const request = new StudentRequest({
      name,
      email,
      phone,
      note,
      password: hashedPassword,
    });

    await request.save();
    res.status(201).json({ msg: 'Kayıt talebi gönderildi.' });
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
