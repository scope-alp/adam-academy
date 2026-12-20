
const nodemailer = require('nodemailer');
const crypto = require('crypto');

// Email transporter
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: Number(process.env.EMAIL_PORT) || 587,
  secure: Number(process.env.EMAIL_PORT) === 465,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// Frontend URL
const getFrontendUrl = () => {
  const url = process.env.FRONTEND_URL;

  if (!url) {
    throw new Error('FRONTEND_URL environment variable tanımlanmamış.');
  }

  return url.replace(/\/+$/, '');
};

// HTML güvenliği
const escapeHtml = (value = '') => {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    };

    return entities[character];
  });
};

// Güvenli token oluştur
exports.generateVerificationToken = () => {
  return crypto.randomBytes(32).toString('hex');
};

// İlk parola belirleme token'ı oluştur
exports.generatePasswordSetupToken = () => {
  return crypto.randomBytes(32).toString('hex');
};

// Eski e-posta doğrulama sistemi
// Eski controller bağlantıları bozulmasın diye korunuyor.
exports.sendVerificationEmail = async (
  email,
  name,
  token,
  type = 'user'
) => {
  let verificationUrl;

  if (type === 'student-request') {
    verificationUrl = `${getFrontendUrl()}/verify-student-email/${token}`;
  } else {
    verificationUrl = `${getFrontendUrl()}/verify-email/${token}`;
  }

  const safeName = escapeHtml(name);

  const mailOptions = {
    from: process.env.EMAIL_FROM,
    to: email,
    subject: 'Adam International Academy - Email Verification',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #0B2A4A, #1E4A7A); padding: 30px; text-align: center;">
          <h1 style="color: white; margin: 0;">Adam International Academy</h1>
        </div>

        <div style="background: white; padding: 30px;">
          <h2 style="color: #0B2A4A;">Hello ${safeName},</h2>

          <p style="color: #64748B; line-height: 1.6;">
            Please verify your email address by clicking the button below.
          </p>

          <div style="text-align: center; margin: 30px 0;">
            <a href="${verificationUrl}"
               style="background: #B22234; color: white; padding: 12px 30px;
                      text-decoration: none; border-radius: 25px; font-weight: bold;
                      display: inline-block;">
              Verify Email Address
            </a>
          </div>

          <p style="color: #94A3B8; font-size: 14px;">
            This link is valid for 24 hours.
          </p>

          <p style="color: #94A3B8; font-size: 12px; text-align: center;">
            © ${new Date().getFullYear()} Adam International Academy.
          </p>
        </div>
      </div>
    `
  };

  await transporter.sendMail(mailOptions);
  console.log(`Verification email sent: ${email}`);
};

// Yeni hesaplar için ilk parola belirleme e-postası
exports.sendPasswordSetupEmail = async (email, name, token) => {
  const setupUrl = `${getFrontendUrl()}/set-password/${encodeURIComponent(token)}`;
  const safeName = escapeHtml(name);

  const mailOptions = {
    from: process.env.EMAIL_FROM,
    to: email,
    subject: 'Adam International Academy - Set Your Password',

    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #E2E8F0; border-radius: 10px; overflow: hidden;">

        <div style="background: linear-gradient(135deg, #0B2A4A, #1E4A7A); padding: 30px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 25px;">
            Adam International Academy
          </h1>
          <p style="color: #E2E8F0; margin-bottom: 0;">
            Your academic journey starts here.
          </p>
        </div>

        <div style="background: #FFFFFF; padding: 30px;">

          <h2 style="color: #0B2A4A;">
            Welcome, ${safeName}!
          </h2>

          <p style="color: #475569; line-height: 1.7;">
            Your Adam International Academy account has been created.
            To access your account, please set your password using the button below.
          </p>

          <div style="text-align: center; margin: 35px 0;">
            <a href="${setupUrl}"
               style="background: #B22234; color: #FFFFFF; padding: 14px 32px;
                      text-decoration: none; border-radius: 6px; font-weight: bold;
                      display: inline-block;">
              Set Your Password
            </a>
          </div>

          <p style="color: #64748B; line-height: 1.6; font-size: 14px;">
            This link is valid for 24 hours and can only be used once.
            If it expires, please contact the Academy administrator to request a new link.
          </p>

          <p style="color: #64748B; line-height: 1.6; font-size: 14px;">
            If you were not expecting this email, please contact the Academy.
          </p>

          <hr style="border: none; border-top: 1px solid #E2E8F0; margin: 25px 0;">

          <p style="color: #94A3B8; font-size: 12px; text-align: center;">
            © ${new Date().getFullYear()} Adam International Academy.
            All rights reserved.
          </p>

        </div>
      </div>
    `
  };

  await transporter.sendMail(mailOptions);

  console.log(`Password setup email sent: ${email}`);
};

// Mevcut şifre sıfırlama sistemi
exports.sendPasswordResetEmail = async (email, name, token) => {
  const resetUrl = `${getFrontendUrl()}/reset-password/${encodeURIComponent(token)}`;
  const safeName = escapeHtml(name);

  const mailOptions = {
    from: process.env.EMAIL_FROM,
    to: email,
    subject: 'Adam International Academy - Password Reset',

    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #0B2A4A, #1E4A7A); padding: 30px; text-align: center;">
          <h1 style="color: white; margin: 0;">Adam International Academy</h1>
        </div>

        <div style="background: white; padding: 30px;">
          <h2 style="color: #0B2A4A;">Hello ${safeName},</h2>

          <p style="color: #64748B; line-height: 1.6;">
            We received a request to reset your account password.
            Click the button below to choose a new password.
          </p>

          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}"
               style="background: #B22234; color: white; padding: 12px 30px;
                      text-decoration: none; border-radius: 25px; font-weight: bold;
                      display: inline-block;">
              Reset Password
            </a>
          </div>

          <p style="color: #94A3B8; font-size: 14px;">
            This link is valid for 1 hour.
          </p>

          <p style="color: #94A3B8; font-size: 12px; text-align: center;">
            © ${new Date().getFullYear()} Adam International Academy.
          </p>
        </div>
      </div>
    `
  };

  await transporter.sendMail(mailOptions);
  console.log(`Password reset email sent: ${email}`);
};
