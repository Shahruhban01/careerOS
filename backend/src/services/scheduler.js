import cron from 'node-cron';
import mongoose from 'mongoose';
import logger from '../utils/logger.js';
import Otp from '../models/Otp.js';
import { mockOtpDb } from '../utils/mockDb.js';

const getOtpModel = () => {
  return mongoose.connection.readyState === 1 ? Otp : mockOtpDb;
};

export const initScheduler = () => {
  logger.info('Initializing scheduler tasks...');

  // Task 1: Cleanup expired OTPs manually every hour as a safety fallback
  cron.schedule('0 * * * *', async () => {
    try {
      logger.info('Scheduler: Running OTP safety cleanup...');
      const now = new Date();
      const tenMinutesAgo = new Date(now.getTime() - 10 * 60 * 1000);
      const db = getOtpModel();
      const result = await db.deleteMany({ createdAt: { $lt: tenMinutesAgo } });
      logger.info(`Scheduler: Cleaned up ${result.deletedCount} expired OTP documents.`);
    } catch (error) {
      logger.error(`Scheduler Error in OTP cleanup: ${error.message}`);
    }
  });

  // More cron jobs (e.g. reminders, summaries) can be mounted here.
};
