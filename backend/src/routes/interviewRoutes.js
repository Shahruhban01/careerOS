import express from 'express';
import { protect } from '../middlewares/auth.js';
import {
  createInterview,
  getInterviews,
  getInterviewById,
  updateInterview,
  deleteInterview,
  addQuestion,
  addCodingProblem,
  getInterviewStats,
} from '../controllers/interviewController.js';

const router = express.Router();
router.use(protect);

// GET /stats — must be before /:id
router.get('/stats', getInterviewStats);

// GET /  POST /
router.route('/').get(getInterviews).post(createInterview);

// GET /:id  PATCH /:id  DELETE /:id
router.route('/:id').get(getInterviewById).patch(updateInterview).delete(deleteInterview);

// POST /:id/questions  — add a question
router.post('/:id/questions', addQuestion);

// POST /:id/coding  — add a coding problem
router.post('/:id/coding', addCodingProblem);

export default router;
