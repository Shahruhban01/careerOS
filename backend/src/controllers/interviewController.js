import mongoose from 'mongoose';
import Interview from '../models/Interview.js';
import JobApplication from '../models/JobApplication.js';
import AppError from '../utils/AppError.js';
import logger from '../utils/logger.js';

// In-Memory Mock Fallback Database
const mockInterviews = new Map();

const getInterviewModel = () => (mongoose.connection.readyState === 1 ? Interview : null);

const getMockInterviewsForUser = (userId) => 
  Array.from(mockInterviews.values()).filter((i) => i.user === userId.toString());

const mockCreate = (data) => {
  const id = 'mock_interview_' + Math.random().toString(36).substring(2, 11);
  const now = new Date();
  const interview = {
    ...data,
    _id: id,
    createdAt: now,
    updatedAt: now,
  };
  mockInterviews.set(id, interview);
  return interview;
};

// ── Create Interview ─────────────────────────────────────────────────────────
export const createInterview = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const InterviewDb = getInterviewModel();

    const payload = {
      ...req.body,
      user: userId.toString(),
    };

    let interview;
    if (InterviewDb) {
      interview = await InterviewDb.create(payload);
      interview = await InterviewDb.findById(interview._id).populate('jobApplication', 'company jobTitle status');
    } else {
      interview = mockCreate(payload);
    }

    logger.info(`[INTERVIEW] Created: "${interview.company} - ${interview.round}" for user ${userId}`);
    return res.status(201).json({ status: 'success', data: { interview } });
  } catch (err) {
    next(err);
  }
};

// ── Get All Interviews ───────────────────────────────────────────────────────
export const getInterviews = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const { company, result } = req.query;
    const InterviewDb = getInterviewModel();

    let interviews;
    if (InterviewDb) {
      const query = { user: userId };
      if (company) query.company = { $regex: company, $options: 'i' };
      if (result) query.result = result;

      interviews = await InterviewDb.find(query)
        .populate('jobApplication', 'company jobTitle status')
        .sort({ date: 1 })
        .lean();
    } else {
      interviews = getMockInterviewsForUser(userId);
      if (company) {
        const c = company.toLowerCase();
        interviews = interviews.filter((i) => i.company?.toLowerCase().includes(c));
      }
      if (result) {
        interviews = interviews.filter((i) => i.result === result);
      }
      interviews.sort((a, b) => new Date(a.date) - new Date(b.date));
    }

    return res.status(200).json({
      status: 'success',
      data: { interviews },
    });
  } catch (err) {
    next(err);
  }
};

// ── Get Single Interview ─────────────────────────────────────────────────────
export const getInterviewById = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const InterviewDb = getInterviewModel();

    let interview;
    if (InterviewDb) {
      interview = await InterviewDb.findOne({ _id: req.params.id, user: userId })
        .populate('jobApplication', 'company jobTitle status');
    } else {
      interview = mockInterviews.get(req.params.id);
      if (interview && interview.user !== userId.toString()) {
        interview = null;
      }
    }

    if (!interview) {
      return next(new AppError('No interview record found with that ID', 404));
    }

    return res.status(200).json({ status: 'success', data: { interview } });
  } catch (err) {
    next(err);
  }
};

// ── Update Interview ─────────────────────────────────────────────────────────
export const updateInterview = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const InterviewDb = getInterviewModel();

    let interview;
    if (InterviewDb) {
      interview = await InterviewDb.findOneAndUpdate(
        { _id: req.params.id, user: userId },
        req.body,
        { new: true, runValidators: true }
      ).populate('jobApplication', 'company jobTitle status');
    } else {
      const existing = mockInterviews.get(req.params.id);
      if (existing && existing.user === userId.toString()) {
        interview = {
          ...existing,
          ...req.body,
          updatedAt: new Date(),
        };
        mockInterviews.set(req.params.id, interview);
      }
    }

    if (!interview) {
      return next(new AppError('No interview record found with that ID to update', 404));
    }

    logger.info(`[INTERVIEW] Updated: "${interview.company} - ${interview.round}" for user ${userId}`);
    return res.status(200).json({ status: 'success', data: { interview } });
  } catch (err) {
    next(err);
  }
};

// ── Delete Interview ─────────────────────────────────────────────────────────
export const deleteInterview = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const InterviewDb = getInterviewModel();

    let deleted = false;
    if (InterviewDb) {
      const resDb = await InterviewDb.deleteOne({ _id: req.params.id, user: userId });
      deleted = resDb.deletedCount > 0;
    } else {
      const existing = mockInterviews.get(req.params.id);
      if (existing && existing.user === userId.toString()) {
        mockInterviews.delete(req.params.id);
        deleted = true;
      }
    }

    if (!deleted) {
      return next(new AppError('No interview record found with that ID to delete', 404));
    }

    logger.info(`[INTERVIEW] Deleted: ID ${req.params.id} for user ${userId}`);
    return res.status(204).json({ status: 'success', data: null });
  } catch (err) {
    next(err);
  }
};
