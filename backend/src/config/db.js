import mongoose from 'mongoose';
import logger from '../utils/logger.js';

// Disable buffering so queries fail immediately if offline
mongoose.set('bufferCommands', false);

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/careeros', {
      serverSelectionTimeoutMS: 3000,
    });
    logger.info(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    logger.warn(`Database Connection Failed: ${error.message}`);
    logger.warn('Running backend in MOCK DATABASE mode (session data will persist in-memory).');
  }
};

export default connectDB;
