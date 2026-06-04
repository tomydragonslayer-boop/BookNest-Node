const nodemailer = require('nodemailer');
const logger = require('../utils/logger');

let transporter;

const getEmailConfig = () => {
  const user = process.env.SMTP_USER || process.env.EMAIL_FROM_ADDRESS;
  const pass = process.env.SMTP_PASS;

  return {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT) || 465,
    secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : true,
    user,
    pass,
    fromName: process.env.EMAIL_FROM_NAME || 'BookNest',
    fromAddress: process.env.EMAIL_FROM_ADDRESS || user
  };
};

const isEmailConfigured = (config) => Boolean(config.user && config.pass && config.fromAddress);

const getTransporter = () => {
  const config = getEmailConfig();

  if (!isEmailConfigured(config)) {
    return null;
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: {
        user: config.user,
        pass: config.pass
      }
    });
  }

  return transporter;
};

const sendMail = async ({ to, subject, text, html }) => {
  const config = getEmailConfig();
  const mailer = getTransporter();

  if (!mailer) {
    logger.info('Email skipped because SMTP is not configured', {
      to,
      subject
    });
    return null;
  }

  const result = await mailer.sendMail({
    from: `"${config.fromName}" <${config.fromAddress}>`,
    to,
    subject,
    text,
    html
  });

  logger.info('Email sent successfully', {
    to,
    subject,
    messageId: result.messageId
  });

  return result;
};

const sendWelcomeEmail = async (user) => {
  const displayName = [user.firstName, user.lastName].filter(Boolean).join(' ').trim() || 'Reader';

  return sendMail({
    to: user.email,
    subject: 'Welcome to BookNest',
    text: `Hi ${displayName}, welcome to BookNest. Your account is ready, and you can now discover, save, upload, and read books in your library.`,
    html: `
      <div style="font-family:Arial,sans-serif;line-height:1.6;color:#25211c">
        <h1 style="color:#b42318">Welcome to BookNest</h1>
        <p>Hi ${displayName},</p>
        <p>Your account is ready. You can now discover books, save favorites, upload your own reads, and continue reading from your library.</p>
        <p>Happy reading,<br />BookNest</p>
      </div>
    `
  });
};

module.exports = {
  sendWelcomeEmail
};
