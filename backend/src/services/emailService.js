import nodemailer from 'nodemailer';
import logger from '../utils/logger.js';

let transporter;

const initTransporter = () => {
  if (transporter) return transporter;

  const host = process.env.SMTP_HOST;
  const port = process.env.SMTP_PORT;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass || host === 'smtp.mailtrap.io' && user === 'mockuser') {
    logger.warn('SMTP settings are missing or mock. Email service running in MOCK mode (logging emails to console).');
    transporter = {
      sendMail: async (options) => {
        logger.info(`[MOCK EMAIL] Sent to: ${options.to} | Subject: ${options.subject}\nBody: ${options.text || options.html}`);
        return { messageId: 'mock-id-' + Date.now() };
      }
    };
  } else {
    transporter = nodemailer.createTransport({
      host,
      port: Number(port) || 587,
      auth: {
        user,
        pass,
      },
    });
    logger.info(`Email service initialized with SMTP host: ${host}`);
  }
  return transporter;
};

export const sendEmail = async ({ to, subject, text, html }) => {
  const t = initTransporter();
  const mailOptions = {
    from: process.env.SMTP_FROM || 'noreply@careeros.com',
    to,
    subject,
    text,
    html,
  };

  try {
    const info = await t.sendMail(mailOptions);
    logger.info(`Email sent successfully: ${info.messageId}`);
    return info;
  } catch (error) {
    logger.error(`Error sending email: ${error.message}`);
    throw error;
  }
};
