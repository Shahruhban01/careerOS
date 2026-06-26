import { GoogleGenerativeAI } from '@google/generative-ai';
import logger from '../utils/logger.js';

let genAI = null;

const getGenAIInstance = () => {
  if (genAI) return genAI;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    logger.warn('GEMINI_API_KEY is not configured. AI Service will run in Mock Mode.');
    return null;
  }

  genAI = new GoogleGenerativeAI(apiKey);
  logger.info('Google Generative AI service initialized successfully.');
  return genAI;
};

export const generateText = async (prompt, systemInstruction = '') => {
  const instance = getGenAIInstance();

  if (!instance) {
    logger.info(`[MOCK AI] Prompt: ${prompt}`);
    return `[Mock AI Response for prompt: "${prompt.substring(0, 50)}..."]\n\nThis is a mock response because the GEMINI_API_KEY is not configured in your environment. Once configured, this will call Google's Gemini models dynamically.`;
  }

  try {
    const modelName = process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite';
    const model = instance.getGenerativeModel({
      model: modelName,
      systemInstruction: systemInstruction || undefined,
    });

    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    logger.error(`Gemini AI service error: ${error.message}`);
    throw error;
  }
};
