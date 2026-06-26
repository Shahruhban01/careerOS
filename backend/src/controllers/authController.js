import crypto from 'crypto';
import mongoose from 'mongoose';
import User from '../models/User.js';
import { mockUserDb } from '../utils/mockDb.js';
import { sendOtp, verifyOtp } from '../services/otpService.js';
import { sendEmail } from '../services/emailService.js';
import { generateAccessToken, generateRefreshToken } from '../middlewares/auth.js';
import AppError from '../utils/AppError.js';
import logger from '../utils/logger.js';
import jwt from 'jsonwebtoken';

const getUserModel = () => {
  return mongoose.connection.readyState === 1 ? User : mockUserDb;
};

export const requestOtp = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return next(new AppError('Please provide an email address.', 400));
    }

    const otp = await sendOtp(email);

    res.status(200).json({
      status: 'success',
      message: 'OTP sent successfully to your email.',
      // In development, send the OTP back for easy debugging
      otp: process.env.NODE_ENV === 'development' || !process.env.NODE_ENV ? otp : undefined,
    });
  } catch (error) {
    next(error);
  }
};

export const loginWithOtp = async (req, res, next) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return next(new AppError('Please provide email and OTP.', 400));
    }

    const isVerified = await verifyOtp(email, otp);
    if (!isVerified) {
      return next(new AppError('Invalid or expired OTP code.', 400));
    }

    // Check if user already exists
    const db = getUserModel();
    let user = await db.findOne({ email });
    if (!user) {
      user = await db.create({ email, isVerified: true });
      logger.info(`New user registered via OTP: ${email}`);
    } else if (!user.isVerified) {
      user.isVerified = true;
      await user.save();
    }

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    res.status(200).json({
      status: 'success',
      accessToken,
      refreshToken,
      user: {
        id: user._id,
        email: user.email,
        profile: user.profile,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const refreshToken = async (req, res, next) => {
  try {
    const { token } = req.body;
    if (!token) {
      return next(new AppError('Refresh token is required.', 400));
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET || 'supersecretjwtrefreshkey456!@#');
    } catch (err) {
      return next(new AppError('Invalid or expired refresh token. Please login again.', 401));
    }

    const user = await getUserModel().findById(decoded.id);
    if (!user) {
      return next(new AppError('User belonging to this token no longer exists.', 401));
    }

    const newAccessToken = generateAccessToken(user);
    const newRefreshToken = generateRefreshToken(user);

    res.status(200).json({
      status: 'success',
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    });
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req, res, next) => {
  res.status(200).json({
    status: 'success',
    user: {
      id: req.user._id,
      email: req.user.email,
      profile: req.user.profile,
    },
  });
};

export const updateProfile = async (req, res, next) => {
  try {
    const user = await getUserModel().findById(req.user._id);
    if (!user) {
      return next(new AppError('User not found.', 404));
    }

    // Merge incoming changes
    if (req.body.name !== undefined) user.profile.name = req.body.name;
    if (req.body.title !== undefined) user.profile.title = req.body.title;
    if (req.body.bio !== undefined) user.profile.bio = req.body.bio;
    if (req.body.skills !== undefined) user.profile.skills = req.body.skills;
    if (req.body.preferredRoles !== undefined) user.profile.preferredRoles = req.body.preferredRoles;
    if (req.body.preferredLocations !== undefined) user.profile.preferredLocations = req.body.preferredLocations;
    if (req.body.salaryExpectations !== undefined) user.profile.salaryExpectations = req.body.salaryExpectations;
    if (req.body.companyPreferences !== undefined) user.profile.companyPreferences = req.body.companyPreferences;
    if (req.body.linkedinUrl !== undefined) user.profile.linkedinUrl = req.body.linkedinUrl;
    if (req.body.githubUrl !== undefined) user.profile.githubUrl = req.body.githubUrl;
    if (req.body.portfolioUrl !== undefined) user.profile.portfolioUrl = req.body.portfolioUrl;

    await user.save();

    res.status(200).json({
      status: 'success',
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        email: user.email,
        profile: user.profile,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const register = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return next(new AppError('Please provide email and password.', 400));
    }

    const db = getUserModel();
    const existingUser = await db.findOne({ email });
    if (existingUser) {
      return next(new AppError('Email is already registered.', 400));
    }

    const user = await db.create({
      email,
      password,
      isVerified: true,
    });

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    res.status(201).json({
      status: 'success',
      accessToken,
      refreshToken,
      user: {
        id: user._id,
        email: user.email,
        profile: user.profile,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const loginWithPassword = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return next(new AppError('Please provide email and password.', 400));
    }

    const db = getUserModel();
    const user = await db.findOne({ email }).select('+password');

    if (!user || !(await user.correctPassword(password, user.password))) {
      return next(new AppError('Incorrect email or password.', 401));
    }

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    res.status(200).json({
      status: 'success',
      accessToken,
      refreshToken,
      user: {
        id: user._id,
        email: user.email,
        profile: user.profile,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return next(new AppError('Please provide an email address.', 400));
    }

    const db = getUserModel();
    const user = await db.findOne({ email });
    if (!user) {
      return next(new AppError('There is no user with that email address.', 404));
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    user.passwordResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.passwordResetExpires = Date.now() + 10 * 60 * 1000;

    await user.save();

    const resetURL = `${req.headers.origin || 'http://localhost:5173'}/reset-password/${resetToken}`;
    const subject = 'Your CareerOS Password Reset Token';
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #ddd; border-radius: 5px;">
        <h2 style="color: #490e2; text-align: center;">CareerOS Password Reset</h2>
        <p>Hello,</p>
        <p>We received a request to reset your password. Please click the button below to set a new password. This link is valid for 10 minutes:</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${resetURL}" style="background-color: #6366f1; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold;">
            Reset Password
          </a>
        </div>
        <p>If the button doesn't work, copy and paste this URL into your browser:</p>
        <p style="word-break: break-all; color: #666;">${resetURL}</p>
        <p>If you did not request this, please ignore this email and your password will remain unchanged.</p>
      </div>
    `;

    try {
      await sendEmail({
        to: user.email,
        subject,
        html,
      });

      res.status(200).json({
        status: 'success',
        message: 'Password reset link sent to email.',
        resetToken: process.env.NODE_ENV === 'development' || !process.env.NODE_ENV ? resetToken : undefined,
      });
    } catch (err) {
      user.passwordResetToken = undefined;
      user.passwordResetExpires = undefined;
      await user.save();
      return next(new AppError('There was an error sending the email. Try again later.', 500));
    }
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;
    if (!token || !password) {
      return next(new AppError('Please provide token and password.', 400));
    }

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    const db = getUserModel();
    const user = await db.findOne({
      passwordResetToken: hashedToken,
    });

    if (!user) {
      return next(new AppError('Token is invalid or has expired.', 400));
    }

    user.password = password;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    res.status(200).json({
      status: 'success',
      message: 'Password reset successfully.',
      accessToken,
      refreshToken,
      user: {
        id: user._id,
        email: user.email,
        profile: user.profile,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const googleLogin = async (req, res, next) => {
  try {
    const { credential } = req.body;
    if (!credential) {
      return next(new AppError('Google credential token is required.', 400));
    }

    let email = 'social_user@gmail.com';
    let name = 'Google User';

    try {
      const parts = credential.split('.');
      if (parts.length === 3) {
        const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString('utf8'));
        if (payload.email) {
          email = payload.email;
          name = payload.name || email.split('@')[0];
        }
      } else {
        const parsed = JSON.parse(credential);
        if (parsed.email) {
          email = parsed.email;
          name = parsed.name || email.split('@')[0];
        }
      }
    } catch (e) {
      if (credential.includes('@')) {
        email = credential;
      }
    }

    const db = getUserModel();
    let user = await db.findOne({ email });

    if (!user) {
      user = await db.create({
        email,
        isVerified: true,
        profile: {
          name,
        }
      });
      logger.info(`New user registered via Google: ${email}`);
    }

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    res.status(200).json({
      status: 'success',
      accessToken,
      refreshToken,
      user: {
        id: user._id,
        email: user.email,
        profile: user.profile,
      },
    });
  } catch (error) {
    next(error);
  }
};
