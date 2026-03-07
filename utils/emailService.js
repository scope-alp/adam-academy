// backend/utils/emailService.js
const nodemailer = require('nodemailer');
const crypto = require('crypto');

// Email transporter
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// Doğrulama token'ı oluştur
exports.generateVerificationToken = () => {
  return crypto.randomBytes(32).toString('hex');
};

// Email doğrulama emaili gönder (type parametresi eklendi)
exports.sendVerificationEmail = async (email, name, token, type = 'user') => {
  let verificationUrl;
  
  if (type === 'student-request') {
    verificationUrl = `${process.env.FRONTEND_URL}/verify-student-email/${token}`;
  } else {
    verificationUrl = `${process.env.FRONTEND_URL}/verify-email/${token}`;
  }
  
  const mailOptions = {
    from: process.env.EMAIL_FROM,
    to: email,
    subject: 'Adam Akademi - Email Doğrulama',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #0B2A4A, #1E4A7A); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
          <h1 style="color: white; margin: 0;">Adam Akademi</h1>
        </div>
        
        <div style="background: white; padding: 30px; border-radius: 0 0 10px 10px; box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
          <h2 style="color: #0B2A4A;">Merhaba ${name},</h2>
          <p style="color: #64748B; line-height: 1.6;">
            Adam Akademi'ye hoş geldiniz! Hesabınızı aktifleştirmek için email adresinizi doğrulamanız gerekiyor.
          </p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${verificationUrl}" 
               style="background: #B22234; color: white; padding: 12px 30px; 
                      text-decoration: none; border-radius: 25px; font-weight: bold;
                      display: inline-block;">
              Email Adresimi Doğrula
            </a>
          </div>
          
          <p style="color: #94A3B8; font-size: 14px;">
            Bu link 24 saat geçerlidir. Eğer bu işlemi siz yapmadıysanız, bu emaili görmezden gelebilirsiniz.
          </p>
          
          <hr style="border: none; border-top: 1px solid #E2E8F0; margin: 20px 0;">
          
          <p style="color: #94A3B8; font-size: 12px; text-align: center;">
            © 2024 Adam Akademi. Tüm hakları saklıdır.
          </p>
        </div>
      </div>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`📧 Doğrulama emaili gönderildi: ${email} (tip: ${type})`);
  } catch (error) {
    console.error('Email gönderme hatası:', error);
    throw error;
  }
};

// Şifre sıfırlama emaili gönder
exports.sendPasswordResetEmail = async (email, name, token) => {
  const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${token}`;
  
  const mailOptions = {
    from: process.env.EMAIL_FROM,
    to: email,
    subject: 'Adam Akademi - Şifre Sıfırlama',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #0B2A4A, #1E4A7A); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
          <h1 style="color: white; margin: 0;">Adam Akademi</h1>
        </div>
        
        <div style="background: white; padding: 30px; border-radius: 0 0 10px 10px; box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
          <h2 style="color: #0B2A4A;">Merhaba ${name},</h2>
          <p style="color: #64748B; line-height: 1.6;">
            Hesabınız için şifre sıfırlama talebi aldık. Şifrenizi sıfırlamak için aşağıdaki butona tıklayın.
          </p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}" 
               style="background: #B22234; color: white; padding: 12px 30px; 
                      text-decoration: none; border-radius: 25px; font-weight: bold;
                      display: inline-block;">
              Şifremi Sıfırla
            </a>
          </div>
          
          <p style="color: #94A3B8; font-size: 14px;">
            Bu link 1 saat geçerlidir. Eğer şifre sıfırlama talebinde bulunmadıysanız, bu emaili görmezden gelebilirsiniz.
          </p>
          
          <hr style="border: none; border-top: 1px solid #E2E8F0; margin: 20px 0;">
          
          <p style="color: #94A3B8; font-size: 12px; text-align: center;">
            © 2024 Adam Akademi. Tüm hakları saklıdır.
          </p>
        </div>
      </div>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`📧 Şifre sıfırlama emaili gönderildi: ${email}`);
  } catch (error) {
    console.error('Email gönderme hatası:', error);
    throw error;
  }
};