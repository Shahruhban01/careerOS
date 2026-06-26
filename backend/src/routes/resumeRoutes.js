import express from 'express';
import { protect } from '../middlewares/auth.js';
import upload from '../middlewares/upload.js';
import {
  uploadResume,
  getResumes,
  getResumeById,
  downloadResume,
  updateResume,
  deleteResume,
  analyzeResume,
} from '../controllers/resumeController.js';

const router = express.Router();

// All resume routes are protected
router.use(protect);

// POST   /api/v1/resumes        - upload new resume
router.post('/', upload.single('resume'), uploadResume);

// GET    /api/v1/resumes        - list all user's resumes
router.get('/', getResumes);

// GET    /api/v1/resumes/:id    - get single resume metadata
router.get('/:id', getResumeById);

// GET    /api/v1/resumes/:id/download - download file
router.get('/:id/download', downloadResume);

// PATCH  /api/v1/resumes/:id    - rename / update tags / set default
router.patch('/:id', updateResume);

// DELETE /api/v1/resumes/:id    - delete resume
router.delete('/:id', deleteResume);

// POST   /api/v1/resumes/:id/analyze - AI analysis
router.post('/:id/analyze', analyzeResume);

export default router;
