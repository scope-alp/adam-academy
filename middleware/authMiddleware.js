const jwt = require('jsonwebtoken');
const User = require('../models/User');

const authMiddleware = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer '))
    return res.status(401).json({ msg: 'Token gerekli' });

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    if (!user) return res.status(404).json({ msg: 'Kullanıcı bulunamadı' });

    req.user = user;
    next();
  } catch (err) {
    res.status(403).json({ msg: 'Geçersiz token', error: err.message });
  }
};

module.exports = authMiddleware;
