import express from 'express';
import { protect } from '../middlewares/auth.js';
import documentUpload from '../middlewares/documentUpload.js';
import {
  uploadDocument,
  getDocuments,
  getDocumentById,
  downloadDocument,
  previewDocument,
  updateDocument,
  deleteDocument,
} from '../controllers/documentController.js';

const router = express.Router();

// All document routes are protected
router.use(protect);

// POST   /api/v1/documents        - upload new document
router.post('/', documentUpload.single('file'), uploadDocument);

// GET    /api/v1/documents        - list user's documents
router.get('/', getDocuments);

// GET    /api/v1/documents/:id    - get single document metadata
router.get('/:id', getDocumentById);

// GET    /api/v1/documents/:id/download - download binary file
router.get('/:id/download', downloadDocument);

// GET    /api/v1/documents/:id/preview  - preview binary file inline
router.get('/:id/preview', previewDocument);

// PATCH  /api/v1/documents/:id    - update/rename/recategorize
router.patch('/:id', updateDocument);

// DELETE /api/v1/documents/:id    - delete document
router.delete('/:id', deleteDocument);

export default router;
