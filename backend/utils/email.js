const nodemailer = require('nodemailer');

let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;

  transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: parseInt(process.env.EMAIL_PORT, 10) || 587,
    secure: parseInt(process.env.EMAIL_PORT, 10) === 465,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  return transporter;
};

/**
 * Sends an email. Never throws - logs and returns { ok, error } so a failed
 * email never breaks the booking/notification flow that triggered it.
 */
const sendEmail = async ({ to, subject, html, text }) => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.warn(`[email] Skipped sending to ${to} - EMAIL_USER/EMAIL_PASS not configured`);
    return { ok: false, error: 'Email not configured' };
  }

  try {
    const fromName = process.env.EMAIL_FROM_NAME || 'MediBook';
    await getTransporter().sendMail({
      from: `"${fromName}" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      text: text || html.replace(/<[^>]+>/g, ''),
      html,
    });
    return { ok: true };
  } catch (error) {
    console.error(`[email] Failed to send to ${to}:`, error.message);
    return { ok: false, error: error.message };
  }
};

module.exports = { sendEmail };
