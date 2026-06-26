import express from 'express';
import { protect } from '../middlewares/auth.js';
import { getDashboardData } from '../controllers/dashboardController.js';

const router = express.Router();

router.use(protect);

// GET /api/v1/dashboard
router.get('/', getDashboardData);

export default router;
