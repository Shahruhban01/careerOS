import express from 'express';
import { protect } from '../middlewares/auth.js';
import {
  createJob,
  getJobs,
  getJobById,
  updateJob,
  updateJobStatus,
  deleteJob,
  getJobStats,
} from '../controllers/jobController.js';

const router = express.Router();

// All job routes are protected
router.use(protect);

// GET  /api/v1/jobs/stats   - pipeline stats (MUST be before /:id)
router.get('/stats', getJobStats);

// GET    /api/v1/jobs         - list all with optional ?status=&priority=&search=
// POST   /api/v1/jobs         - create new application
router.route('/').get(getJobs).post(createJob);

// GET    /api/v1/jobs/:id     - single application
// PATCH  /api/v1/jobs/:id     - update fields
// DELETE /api/v1/jobs/:id     - delete
router.route('/:id').get(getJobById).patch(updateJob).delete(deleteJob);

// PATCH  /api/v1/jobs/:id/status - update only status (for kanban drag)
router.patch('/:id/status', updateJobStatus);

export default router;
