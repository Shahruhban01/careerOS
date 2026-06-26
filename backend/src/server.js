import dotenv from 'dotenv';
dotenv.config();

import app from './app.js';
import connectDB from './config/db.js';
import { initScheduler } from './services/scheduler.js';
import logger from './utils/logger.js';

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  logger.error(`UNCAUGHT EXCEPTION: ${err.message}. Shutting down...`);
  logger.error(err.stack);
  process.exit(1);
});

// Connect Database
connectDB();

// Initialize Cron Jobs
initScheduler();

const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  logger.info(`Server is running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});

// Handle unhandled rejections
process.on('unhandledRejection', (err) => {
  logger.error(`UNHANDLED REJECTION: ${err.message}. Shutting down...`);
  logger.error(err.stack);
  server.close(() => {
    process.exit(1);
  });
});
