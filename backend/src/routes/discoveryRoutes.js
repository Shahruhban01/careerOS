import express from 'express';
import { protect } from '../middlewares/auth.js';
import {
  getDiscoveryJobs,
  getDiscoveryCompanies,
  bookmarkJob,
} from '../controllers/jobDiscoveryController.js';

const router = express.Router();

// All discovery routes are protected
router.use(protect);

router.get('/jobs', getDiscoveryJobs);
router.get('/companies', getDiscoveryCompanies);
router.post('/bookmark', bookmarkJob);

export default router;
