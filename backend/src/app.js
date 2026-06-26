import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import mongoose from 'mongoose';
import logger from './utils/logger.js';
import AppError from './utils/AppError.js';
import errorHandler from './middlewares/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import resumeRoutes from './routes/resumeRoutes.js';
import jobRoutes from './routes/jobRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';

const app = express();

// Security Headers
app.use(helmet());

// CORS config
const corsOptions = {
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
};
app.use(cors(corsOptions));

// Logging requests
app.use(morgan('dev', {
  stream: {
    write: (message) => logger.http(message.trim()),
  },
}));

// Body Parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health Check Endpoint
app.get('/api/v1/health', (req, res) => {
  const dbState = mongoose.connection.readyState;
  let statusText = 'Disconnected';
  if (dbState === 1) statusText = 'Connected';
  else if (dbState === 2) statusText = 'Connecting';
  else if (dbState === 3) statusText = 'Disconnecting';

  res.status(200).json({
    status: 'success',
    timestamp: new Date(),
    uptime: process.uptime(),
    dbConnection: statusText,
  });
});

// Main Route Mounts
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/ai', aiRoutes);
app.use('/api/v1/resumes', resumeRoutes);
app.use('/api/v1/jobs', jobRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);

// Fallback 404
app.all('*', (req, res, next) => {
  next(new AppError(`Can't find ${req.originalUrl} on this server!`, 404));
});

// Central Error Handler
app.use(errorHandler);

export default app;
