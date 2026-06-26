import express from 'express';
import Joi from 'joi';
import { requestOtp, loginWithOtp, refreshToken, getMe, updateProfile, register, loginWithPassword, forgotPassword, resetPassword, googleLogin } from '../controllers/authController.js';
import { protect } from '../middlewares/auth.js';
import validate from '../middlewares/validator.js';

const router = express.Router();

const sendOtpSchema = Joi.object({
  email: Joi.string().email().required(),
});

const verifyOtpSchema = Joi.object({
  email: Joi.string().email().required(),
  otp: Joi.string().length(6).pattern(/^\d+$/).required(),
});

const refreshSchema = Joi.object({
  token: Joi.string().required(),
});

const registerSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
});

const loginPasswordSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

const forgotPasswordSchema = Joi.object({
  email: Joi.string().email().required(),
});

const resetPasswordSchema = Joi.object({
  token: Joi.string().required(),
  password: Joi.string().min(6).required(),
});

const googleLoginSchema = Joi.object({
  credential: Joi.string().required(),
});

router.post('/send-otp', validate(sendOtpSchema), requestOtp);
router.post('/verify-otp', validate(verifyOtpSchema), loginWithOtp);
router.post('/refresh', validate(refreshSchema), refreshToken);
router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginPasswordSchema), loginWithPassword);
router.post('/forgot-password', validate(forgotPasswordSchema), forgotPassword);
router.post('/reset-password', validate(resetPasswordSchema), resetPassword);
router.post('/google-login', validate(googleLoginSchema), googleLogin);

// Protected routes
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);

export default router;
