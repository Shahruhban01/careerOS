import express from 'express';
import { protect } from '../middlewares/auth.js';
import {
  createInterview,
  getInterviews,
  getInterviewById,
  updateInterview,
  deleteInterview,
} from '../controllers/interviewController.js';

const router = express.Router();

// All interview routes are protected by JWT verification
router.use(protect);

router.route('/')
  .get(getInterviews)
  .post(createInterview);

router.route('/:id')
  .get(getInterviewById)
  .patch(updateInterview)
  .delete(deleteInterview);

export default router;
