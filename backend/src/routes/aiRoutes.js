import express from 'express';
import Joi from 'joi';
import { testAi } from '../controllers/aiController.js';
import { protect } from '../middlewares/auth.js';
import validate from '../middlewares/validator.js';

const router = express.Router();

const aiPromptSchema = Joi.object({
  prompt: Joi.string().required(),
  systemInstruction: Joi.string().allow('').optional(),
});

// Protected AI endpoint
router.post('/test', protect, validate(aiPromptSchema), testAi);

export default router;
