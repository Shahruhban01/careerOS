import express from 'express';
import { protect } from '../middlewares/auth.js';
import {
  createCompany,
  getCompanies,
  getCompanyById,
  updateCompany,
  deleteCompany,
} from '../controllers/companyController.js';

const router = express.Router();

// All company CRM routes are protected by JWT verification
router.use(protect);

router.route('/')
  .get(getCompanies)
  .post(createCompany);

router.route('/:id')
  .get(getCompanyById)
  .patch(updateCompany)
  .delete(deleteCompany);

export default router;
