import express from 'express';
import {
  testAi,
  generateCoverLetter,
  generateInterviewPrep,
  generateSalaryEstimate,
  generateResumeMatch,
  generateCareerReport,
  generateCareerAdvice
} from '../controllers/aiController.js';
import { protect } from '../middlewares/auth.js';

const router = express.Router();

// All AI endpoints are protected
router.use(protect);

router.post('/test', testAi);
router.post('/cover-letter', generateCoverLetter);
router.post('/interview-prep', generateInterviewPrep);
router.post('/salary-estimate', generateSalaryEstimate);
router.post('/resume-match', generateResumeMatch);
router.post('/career-report', generateCareerReport);
router.post('/career-advice', generateCareerAdvice);

export default router;
