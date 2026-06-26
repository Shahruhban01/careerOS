import { generateText } from '../services/aiService.js';
import AppError from '../utils/AppError.js';

export const testAi = async (req, res, next) => {
  try {
    const { prompt, systemInstruction } = req.body;
    if (!prompt) {
      return next(new AppError('Please provide a prompt for the AI.', 400));
    }

    const responseText = await generateText(prompt, systemInstruction);

    res.status(200).json({
      status: 'success',
      data: {
        response: responseText,
      },
    });
  } catch (error) {
    next(error);
  }
};
