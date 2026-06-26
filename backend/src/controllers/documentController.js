import mongoose from 'mongoose';
import Document from '../models/Document.js';
import AppError from '../utils/AppError.js';
import logger from '../utils/logger.js';

// In-memory mock for fallback
const mockDocs = new Map();

const getDocumentModel = () => {
  if (mongoose.connection.readyState === 1) return Document;
  return null;
};

const getMockDocsForUser = (userId) => {
  return Array.from(mockDocs.values()).filter(
    (d) => d.user === userId.toString()
  );
};

const sanitizeDocument = (doc) => {
  const d = doc.toObject ? doc.toObject() : { ...doc };
  delete d.fileData;
  return d;
};

// ── Upload Document ─────────────────────────────────────────────────────────────
export const uploadDocument = async (req, res, next) => {
  try {
    if (!req.file) {
      return next(new AppError('Please upload a file', 400));
    }

    const { category, name, notes } = req.body;
    if (!category) {
      return next(new AppError('Document category is required', 400));
    }

    const userId = req.user._id || req.user.id;

    const docData = {
      user: userId.toString(),
      category,
      name: name || req.file.originalname.replace(/\.[^.]+$/, ''),
      filename: `doc_${Date.now()}_${req.file.originalname}`,
      originalName: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
      fileData: req.file.buffer,
      notes: notes || '',
    };

    const DocDb = getDocumentModel();

    if (DocDb) {
      const document = await DocDb.create(docData);
      logger.info(`[DOCUMENT] Uploaded: ${document.name} under ${category} for user ${userId}`);
      return res.status(201).json({
        status: 'success',
        data: { document: sanitizeDocument(document) },
      });
    } else {
      docData._id = 'mock_doc_' + Math.random().toString(36).substring(2, 9);
      docData.createdAt = new Date();
      docData.updatedAt = new Date();
      mockDocs.set(docData._id, docData);
      logger.info(`[MOCK DB] Uploaded document: ${docData.name}`);
      return res.status(201).json({
        status: 'success',
        data: { document: sanitizeDocument(docData) },
      });
    }
  } catch (err) {
    next(err);
  }
};

// ── Get All Documents ───────────────────────────────────────────────────────────
export const getDocuments = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const { category, search } = req.query;
    const DocDb = getDocumentModel();

    let docs;
    if (DocDb) {
      const query = { user: userId };
      if (category) {
        query.category = category;
      }
      if (search) {
        query.name = { $regex: search, $options: 'i' };
      }
      docs = await DocDb.find(query)
        .select('-fileData')
        .sort({ createdAt: -1 });
      docs = docs.map(sanitizeDocument);
    } else {
      docs = getMockDocsForUser(userId);
      if (category) {
        docs = docs.filter((d) => d.category === category);
      }
      if (search) {
        const regex = new RegExp(search, 'i');
        docs = docs.filter((d) => regex.test(d.name));
      }
      docs = docs.map(sanitizeDocument).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    return res.status(200).json({
      status: 'success',
      results: docs.length,
      data: { documents: docs },
    });
  } catch (err) {
    next(err);
  }
};

// ── Get Document By Id ──────────────────────────────────────────────────────────
export const getDocumentById = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const DocDb = getDocumentModel();

    let doc;
    if (DocDb) {
      doc = await DocDb.findOne({ _id: req.params.id, user: userId }).select('-fileData');
    } else {
      doc = mockDocs.get(req.params.id);
      if (doc && doc.user !== userId.toString()) doc = null;
    }

    if (!doc) {
      return next(new AppError('Document not found', 404));
    }

    return res.status(200).json({
      status: 'success',
      data: { document: DocDb ? sanitizeDocument(doc) : sanitizeDocument(doc) },
    });
  } catch (err) {
    next(err);
  }
};

// ── Download Document ───────────────────────────────────────────────────────────
export const downloadDocument = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const DocDb = getDocumentModel();

    let doc;
    if (DocDb) {
      doc = await DocDb.findOne({ _id: req.params.id, user: userId });
    } else {
      doc = mockDocs.get(req.params.id);
      if (doc && doc.user !== userId.toString()) doc = null;
    }

    if (!doc) {
      return next(new AppError('Document not found', 404));
    }

    res.set({
      'Content-Type': doc.mimetype,
      'Content-Disposition': `attachment; filename="${doc.originalName}"`,
      'Content-Length': doc.fileData.length,
    });

    return res.send(doc.fileData);
  } catch (err) {
    next(err);
  }
};

// ── Preview Document ────────────────────────────────────────────────────────────
export const previewDocument = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const DocDb = getDocumentModel();

    let doc;
    if (DocDb) {
      doc = await DocDb.findOne({ _id: req.params.id, user: userId });
    } else {
      doc = mockDocs.get(req.params.id);
      if (doc && doc.user !== userId.toString()) doc = null;
    }

    if (!doc) {
      return next(new AppError('Document not found', 404));
    }

    res.set({
      'Content-Type': doc.mimetype,
      'Content-Disposition': `inline; filename="${doc.originalName}"`,
      'Content-Length': doc.fileData.length,
    });

    return res.send(doc.fileData);
  } catch (err) {
    next(err);
  }
};

// ── Update/Rename Document ──────────────────────────────────────────────────────
export const updateDocument = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const { name, category, notes } = req.body;
    const DocDb = getDocumentModel();

    let doc;
    if (DocDb) {
      doc = await DocDb.findOneAndUpdate(
        { _id: req.params.id, user: userId },
        { name, category, notes },
        { new: true, runValidators: true }
      ).select('-fileData');
    } else {
      doc = mockDocs.get(req.params.id);
      if (doc && doc.user === userId.toString()) {
        if (name) doc.name = name;
        if (category) doc.category = category;
        if (notes !== undefined) doc.notes = notes;
        doc.updatedAt = new Date();
        mockDocs.set(req.params.id, doc);
      } else {
        doc = null;
      }
    }

    if (!doc) {
      return next(new AppError('Document not found', 404));
    }

    return res.status(200).json({
      status: 'success',
      data: { document: DocDb ? sanitizeDocument(doc) : sanitizeDocument(doc) },
    });
  } catch (err) {
    next(err);
  }
};

// ── Delete Document ─────────────────────────────────────────────────────────────
export const deleteDocument = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const DocDb = getDocumentModel();

    let success = false;
    if (DocDb) {
      const result = await DocDb.deleteOne({ _id: req.params.id, user: userId });
      success = result.deletedCount > 0;
    } else {
      if (mockDocs.has(req.params.id)) {
        const doc = mockDocs.get(req.params.id);
        if (doc.user === userId.toString()) {
          mockDocs.delete(req.params.id);
          success = true;
        }
      }
    }

    if (!success) {
      return next(new AppError('Document not found', 404));
    }

    return res.status(200).json({
      status: 'success',
      message: 'Document deleted successfully',
    });
  } catch (err) {
    next(err);
  }
};
