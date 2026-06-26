import express from 'express';
import { protect } from '../middlewares/auth.js';
import {
  getSettings,
  updateSettings,
  exportData,
  deleteAccount,
} from '../controllers/settingsController.js';

const router = express.Router();

router.use(protect);

router.get('/', getSettings);
router.put('/', updateSettings);
router.post('/export', exportData);
router.delete('/account', deleteAccount);

export default router;
