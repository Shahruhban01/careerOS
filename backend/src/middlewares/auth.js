import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import AppError from '../utils/AppError.js';
import User from '../models/User.js';
import { mockUserDb } from '../utils/mockDb.js';
import logger from '../utils/logger.js';

const getUserModel = () => {
  return mongoose.connection.readyState === 1 ? User : mockUserDb;
};

export const generateAccessToken = (user) => {
  return jwt.sign(
    { id: user._id, email: user.email },
    process.env.JWT_SECRET || 'supersecretjwtkey123!@#',
    { expiresIn: process.env.JWT_EXPIRE || '15m' }
  );
};

export const generateRefreshToken = (user) => {
  return jwt.sign(
    { id: user._id, email: user.email },
    process.env.JWT_REFRESH_SECRET || 'supersecretjwtrefreshkey456!@#',
    { expiresIn: process.env.JWT_REFRESH_EXPIRE || '7d' }
  );
};

export const protect = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return next(new AppError('You are not logged in. Please log in to get access.', 401));
    }

    // Verify token
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET || 'supersecretjwtkey123!@#');
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return next(new AppError('Your session has expired. Please log in again.', 401));
      }
      return next(new AppError('Invalid token. Please log in again.', 401));
    }

    // Check if user still exists
    const currentUser = await getUserModel().findById(decoded.id);
    if (!currentUser) {
      return next(new AppError('The user belonging to this token no longer exists.', 401));
    }

    // Grant access to protected route
    req.user = currentUser;
    next();
  } catch (error) {
    logger.error(`Auth Middleware Error: ${error.message}`);
    next(error);
  }
};
