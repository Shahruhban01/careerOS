import express from 'express';
import { protect } from '../middlewares/auth.js';
import adminOnly from '../middlewares/adminOnly.js';
import { getUsers, getSystemStats, getLogs } from '../controllers/adminController.js';

const router = express.Router();

router.use(protect);
router.use(adminOnly);

router.get('/users', getUsers);
router.get('/stats', getSystemStats);
router.get('/logs', getLogs);

export default router;
