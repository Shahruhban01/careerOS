import crypto from 'crypto';
import mongoose from 'mongoose';
import Otp from '../models/Otp.js';
import { mockOtpDb } from '../utils/mockDb.js';
import { sendEmail } from './emailService.js';
import logger from '../utils/logger.js';

const getOtpModel = () => {
  return mongoose.connection.readyState === 1 ? Otp : mockOtpDb;
};

export const generateOtp = () => {
  // Generate cryptographically secure 6-digit number
  return crypto.randomInt(100000, 999999).toString();
};

export const sendOtp = async (email) => {
  const otp = generateOtp();
  const db = getOtpModel();

  // Clear any existing OTP for this email
  await db.deleteMany({ email });

  // Store new OTP
  await db.create({ email, otp });

  logger.info(`Generated OTP for ${email}: ${otp}`);

  // Send Email
  const subject = 'Your CareerOS Verification Code';
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #ddd; border-radius: 5px;">
      <h2 style="color: #4A90E2; text-align: center;">CareerOS Authentication</h2>
      <p>Hello,</p>
      <p>Use the following one-time password (OTP) to log in or complete your registration. This code is valid for 10 minutes:</p>
      <div style="font-size: 24px; font-weight: bold; text-align: center; margin: 30px 0; letter-spacing: 5px; color: #333;">
        ${otp}
      </div>
      <p>If you did not request this verification, please ignore this email.</p>
      <p>Best regards,<br/>The CareerOS Team</p>
    </div>
  `;

  await sendEmail({
    to: email,
    subject,
    html,
  });

  return otp;
};

export const verifyOtp = async (email, inputOtp) => {
  const db = getOtpModel();
  const record = await db.findOne({ email });
  if (!record) {
    return false;
  }

  // OTP match check
  const isMatch = record.otp === inputOtp;

  if (isMatch) {
    // Delete OTP record after successful validation
    await db.deleteOne({ _id: record._id });
  }

  return isMatch;
};
