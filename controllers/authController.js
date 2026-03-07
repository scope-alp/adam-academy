const User = require('../models/User');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { 
  generateVerificationToken, 
  sendVerificationEmail,
  sendPasswordResetEmail 
} = require('../utils/emailService');

// JWT oluştur
const generateToken = (user) => {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
};

// MEVCUT: Giriş yapmış kullanıcının bilgisini getir
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) return res.status(404).json({ msg: 'Kullanıcı bulunamadı' });

    res.status(200).json({ user });
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// Kayıt
exports.register = async (req, res) => {
  const { name, email, password, role, branch, experience, note } = req.body;

  try {
    const userExists = await User.findOne({ email });
    if (userExists) return res.status(400).json({ msg: 'Email zaten kayıtlı' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const verificationToken = generateVerificationToken();
    const verificationTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 saat

    const user = new User({ 
      name, 
      email, 
      password: hashedPassword, 
      role, 
      branch, 
      experience, 
      note,
      verificationToken,
      verificationTokenExpires
    });
    
    await user.save();

    // Email doğrulama gönder
    await sendVerificationEmail(email, name, verificationToken);

    res.status(201).json({ 
      msg: 'Kayıt başarılı! Lütfen email adresinizi doğrulayın.',
      user: { id: user._id, email: user.email, role: user.role }
    });
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// Giriş
exports.login = async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ msg: 'Kullanıcı bulunamadı' });

    // Email doğrulama kontrolü
    if (!user.emailVerified) {
      return res.status(403).json({ 
        msg: 'Email adresiniz doğrulanmamış. Lütfen emailinizi kontrol edin.',
        needsVerification: true 
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ msg: 'Şifre yanlış' });

    const token = generateToken(user);

    res.status(200).json({ user, token });
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// Email doğrulama
exports.verifyEmail = async (req, res) => {
  const { token } = req.params;

  try {
    const user = await User.findOne({ 
      verificationToken: token,
      verificationTokenExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ msg: 'Geçersiz veya süresi dolmuş doğrulama linki.' });
    }

    user.emailVerified = true;
    user.verificationToken = undefined;
    user.verificationTokenExpires = undefined;
    await user.save();

    res.json({ msg: 'Email başarıyla doğrulandı. Şimdi giriş yapabilirsiniz.' });
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// Doğrulama emaili yeniden gönder
exports.resendVerification = async (req, res) => {
  const { email } = req.body;

  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ msg: 'Kullanıcı bulunamadı' });
    
    if (user.emailVerified) {
      return res.status(400).json({ msg: 'Email zaten doğrulanmış.' });
    }

    const verificationToken = generateVerificationToken();
    user.verificationToken = verificationToken;
    user.verificationTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await user.save();

    await sendVerificationEmail(user.email, user.name, verificationToken);

    res.json({ msg: 'Doğrulama emaili yeniden gönderildi.' });
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// Şifre sıfırlama isteği
exports.forgotPassword = async (req, res) => {
  const { email } = req.body;

  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ msg: 'Bu email ile kayıtlı kullanıcı bulunamadı.' });

    const resetToken = generateVerificationToken();
    user.resetPasswordToken = resetToken;
    user.resetPasswordTokenExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 saat
    await user.save();

    await sendPasswordResetEmail(user.email, user.name, resetToken);

    res.json({ msg: 'Şifre sıfırlama linki email adresinize gönderildi.' });
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// Şifre sıfırlama
exports.resetPassword = async (req, res) => {
  const { token } = req.params;
  const { password } = req.body;

  try {
    const user = await User.findOne({ 
      resetPasswordToken: token,
      resetPasswordTokenExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ msg: 'Geçersiz veya süresi dolmuş şifre sıfırlama linki.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    user.password = hashedPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordTokenExpires = undefined;
    await user.save();

    res.json({ msg: 'Şifreniz başarıyla güncellendi. Şimdi giriş yapabilirsiniz.' });
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// Profil bilgilerini getir
exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password -verificationToken -resetPasswordToken');
    res.json(user);
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// Profil güncelle
exports.updateProfile = async (req, res) => {
  const { name, phone, branch, experience, bio } = req.body;

  try {
    const user = await User.findById(req.user.id);
    
    if (name) user.name = name;
    if (phone) user.phone = phone;
    if (branch) user.branch = branch;
    if (experience) user.experience = experience;
    if (bio) user.bio = bio;

    await user.save();

    res.json({ 
      msg: 'Profil başarıyla güncellendi',
      user: {
        id: user._id,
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
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};