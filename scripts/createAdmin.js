
require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const bcrypt = require('bcrypt');

const createAdmin = async () => {
  try {
    const name = process.env.ADMIN_NAME?.trim();
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;

    if (!name || !email || !password) {
      throw new Error(
        'ADMIN_NAME, ADMIN_EMAIL ve ADMIN_PASSWORD ortam değişkenleri gereklidir.'
      );
    }

    if (password.length < 8) {
      throw new Error('Admin şifresi en az 8 karakter olmalıdır.');
    }

    await connectDB();

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      if (existingUser.role === 'admin') {
        console.log('Bu e-posta adresiyle bir admin hesabı zaten mevcut.');
      } else {
        console.log(
          'Bu e-posta başka bir kullanıcı hesabında kayıtlı. Hiçbir değişiklik yapılmadı.'
        );
      }

      return;
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const admin = await User.create({
      name,
      email,
      password: hashedPassword,
      role: 'admin',
      passwordSetupCompleted: true,
      emailVerified: true
    });

    console.log('Admin hesabı başarıyla oluşturuldu.');
    console.log('Admin ID:', admin._id.toString());
    console.log('Admin e-posta:', admin.email);
  } catch (error) {
    console.error('Admin oluşturma hatası:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

createAdmin();
