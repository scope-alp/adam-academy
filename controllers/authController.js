
const User = require('../models/User');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const {
  generateVerificationToken,
  sendPasswordResetEmail
} = require('../utils/emailService');

const generateToken = (user) => {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
};

const hashToken = (token) => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

const isValidPassword = (password) => {
  return typeof password === 'string' && password.length >= 8;
};

// Giriş yapmış kullanıcının bilgilerini getir
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');

    if (!user) {
      return res.status(404).json({ msg: 'Kullanıcı bulunamadı.' });
    }

    res.status(200).json({ user });
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası.' });
  }
};

// Giriş
exports.login = async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const { password } = req.body;

  try {
    if (!email || !password) {
      return res.status(400).json({
        msg: 'E-posta ve şifre gereklidir.'
      });
    }

    const user = await User.findOne({ email }).select('+password');

    if (!user) {
      return res.status(401).json({
        msg: 'E-posta veya şifre hatalı.'
      });
    }

    // Yeni oluşturulan hesaplar ilk parolalarını belirlemelidir.
    if (user.passwordSetupCompleted === false) {
      return res.status(403).json({
        msg: 'Giriş yapmadan önce e-posta ile gönderilen bağlantı üzerinden parolanızı belirlemelisiniz.',
        needsPasswordSetup: true
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        msg: 'E-posta veya şifre hatalı.'
      });
    }

    const token = generateToken(user);
    const safeUser = user.toObject();

    delete safeUser.password;
    delete safeUser.passwordSetupToken;
    delete safeUser.passwordSetupTokenExpires;
    delete safeUser.resetPasswordToken;
    delete safeUser.resetPasswordTokenExpires;
    delete safeUser.verificationToken;
    delete safeUser.verificationTokenExpires;

    res.status(200).json({
      user: safeUser,
      token
    });
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası.' });
  }
};

// İlk parola belirleme
exports.setPassword = async (req, res) => {
  const { token } = req.params;
  const { password } = req.body;

  try {
    if (!token || !isValidPassword(password)) {
      return res.status(400).json({
        msg: 'Geçerli bir token ve en az 8 karakterli bir parola giriniz.'
      });
    }

    const hashedToken = hashToken(token);

    const user = await User.findOne({
      passwordSetupToken: hashedToken,
      passwordSetupTokenExpires: { $gt: new Date() },
      passwordSetupCompleted: false
    }).select('+passwordSetupToken +passwordSetupTokenExpires');

    if (!user) {
      return res.status(400).json({
        msg: 'Parola belirleme bağlantısı geçersiz, kullanılmış veya süresi dolmuş.'
      });
    }

    user.password = await bcrypt.hash(password, 10);
    user.passwordSetupToken = undefined;
    user.passwordSetupTokenExpires = undefined;
    user.passwordSetupCompleted = true;

    await user.save();

    res.json({
      msg: 'Parolanız başarıyla oluşturuldu. Artık giriş yapabilirsiniz.'
    });
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası.' });
  }
};

// Şifre sıfırlama isteği
exports.forgotPassword = async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();

  try {
    if (!email) {
      return res.status(400).json({
        msg: 'E-posta adresi gereklidir.'
      });
    }

    const user = await User.findOne({ email });

    // Hesap varlığını dışarıya açıklamıyoruz.
    if (!user) {
      return res.json({
        msg: 'Eğer bu e-posta adresi sistemimizde kayıtlıysa parola sıfırlama bağlantısı gönderilecektir.'
      });
    }

    const resetToken = generateVerificationToken();

    user.resetPasswordToken = hashToken(resetToken);
    user.resetPasswordTokenExpires = new Date(
      Date.now() + 60 * 60 * 1000
    );

    await user.save();

    await sendPasswordResetEmail(
      user.email,
      user.name,
      resetToken
    );

    res.json({
      msg: 'Eğer bu e-posta adresi sistemimizde kayıtlıysa parola sıfırlama bağlantısı gönderilecektir.'
    });
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası.' });
  }
};

// Şifre sıfırlama
exports.resetPassword = async (req, res) => {
  const { token } = req.params;
  const { password } = req.body;

  try {
    if (!token || !isValidPassword(password)) {
      return res.status(400).json({
        msg: 'Geçerli bir bağlantı ve en az 8 karakterli yeni parola gereklidir.'
      });
    }

    const user = await User.findOne({
      resetPasswordToken: hashToken(token),
      resetPasswordTokenExpires: { $gt: new Date() }
    }).select('+resetPasswordToken +resetPasswordTokenExpires');

    if (!user) {
      return res.status(400).json({
        msg: 'Parola sıfırlama bağlantısı geçersiz veya süresi dolmuş.'
      });
    }

    user.password = await bcrypt.hash(password, 10);
    user.resetPasswordToken = undefined;
    user.resetPasswordTokenExpires = undefined;

    // Şifre sıfırlama eski hesapların girişini engellemez.
    user.passwordSetupCompleted = true;

    await user.save();

    res.json({
      msg: 'Parolanız başarıyla güncellendi. Şimdi giriş yapabilirsiniz.'
    });
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası.' });
  }
};

// Profil bilgilerini getir
exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select(
      '-password -verificationToken -resetPasswordToken -passwordSetupToken'
    );

    if (!user) {
      return res.status(404).json({ msg: 'Kullanıcı bulunamadı.' });
    }

    res.json(user);
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası.' });
  }
};

// Profil güncelle
exports.updateProfile = async (req, res) => {
  const { name, phone, branch, experience, bio } = req.body;

  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ msg: 'Kullanıcı bulunamadı.' });
    }

    if (typeof name === 'string' && name.trim()) {
      user.name = name.trim();
    }

    if (typeof phone === 'string') {
      user.phone = phone.trim();
    }

    if (typeof branch === 'string') {
      user.branch = branch.trim();
    }

    if (typeof experience === 'string') {
      user.experience = experience.trim();
    }

    if (typeof bio === 'string') {
      user.bio = bio.trim();
    }

    await user.save();

    res.json({
      msg: 'Profil başarıyla güncellendi.',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        branch: user.branch,
        experience: user.experience,
        bio: user.bio
      }
    });
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası.' });
  }
};
