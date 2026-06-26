import mongoose from 'mongoose';
import Interview, { INTERVIEW_ROUNDS, INTERVIEW_RESULTS } from '../models/Interview.js';
import AppError from '../utils/AppError.js';
import logger from '../utils/logger.js';

// ── In-memory mock ────────────────────────────────────────────────────────────
const mockInterviews = new Map();
const getDb = () => (mongoose.connection.readyState === 1 ? Interview : null);
const mockForUser = (uid) => Array.from(mockInterviews.values()).filter((i) => i.user === uid.toString());
const mockCreate = (data) => {
  const id = 'mock_iv_' + Math.random().toString(36).substring(2, 10);
  const now = new Date();
  const iv = { ...data, _id: id, createdAt: now, updatedAt: now };
  mockInterviews.set(id, iv);
  return iv;
};

// ── Create Interview ──────────────────────────────────────────────────────────
export const createInterview = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const Db = getDb();
    const payload = { ...req.body, user: userId.toString() };
    let iv;
    if (Db) {
      iv = await Db.create(payload);
      iv = await Db.findById(iv._id).populate('job', 'company jobTitle status').lean();
    } else {
      iv = mockCreate(payload);
    }
    logger.info(`[INTERVIEW] Created: ${iv.company} R${iv.roundNumber} for user ${userId}`);
    return res.status(201).json({ status: 'success', data: { interview: iv } });
  } catch (err) { next(err); }
};

// ── Get All Interviews ────────────────────────────────────────────────────────
export const getInterviews = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const { upcoming, result, company, sort = 'date' } = req.query;
    const Db = getDb();
    let interviews;
    const now = new Date();

    if (Db) {
      const query = { user: userId };
      if (result) query.result = result;
      if (company) query.company = { $regex: company, $options: 'i' };
      if (upcoming === 'true') query.date = { $gte: now };
      interviews = await Db.find(query)
        .populate('job', 'company jobTitle status')
        .sort(sort === 'date' ? { date: upcoming === 'true' ? 1 : -1 } : { createdAt: -1 })
        .lean();
    } else {
      interviews = mockForUser(userId);
      if (result) interviews = interviews.filter((i) => i.result === result);
      if (company) interviews = interviews.filter((i) => i.company.toLowerCase().includes(company.toLowerCase()));
      if (upcoming === 'true') interviews = interviews.filter((i) => new Date(i.date) >= now);
      interviews.sort((a, b) => (upcoming === 'true' ? new Date(a.date) - new Date(b.date) : new Date(b.date) - new Date(a.date)));
    }

    // Group upcoming vs past
    const upcomingList = interviews.filter((i) => new Date(i.date) >= now);
    const pastList = interviews.filter((i) => new Date(i.date) < now);

    return res.status(200).json({
      status: 'success',
      results: interviews.length,
      data: { interviews, upcoming: upcomingList, past: pastList },
    });
  } catch (err) { next(err); }
};

// ── Get Single Interview ──────────────────────────────────────────────────────
export const getInterviewById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id || req.user.id;
    const Db = getDb();
    let iv;
    if (Db) {
      iv = await Db.findOne({ _id: id, user: userId }).populate('job', 'company jobTitle status').lean();
    } else {
      const m = mockInterviews.get(id);
      if (m && m.user === userId.toString()) iv = m;
    }
    if (!iv) return next(new AppError('Interview not found', 404));
    return res.status(200).json({ status: 'success', data: { interview: iv } });
  } catch (err) { next(err); }
};

// ── Update Interview ──────────────────────────────────────────────────────────
export const updateInterview = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id || req.user.id;
    const Db = getDb();
    const updates = { ...req.body };
    delete updates.user;
    let iv;
    if (Db) {
      iv = await Db.findOneAndUpdate({ _id: id, user: userId }, updates, { new: true, runValidators: true })
        .populate('job', 'company jobTitle status').lean();
    } else {
      const m = mockInterviews.get(id);
      if (!m || m.user !== userId.toString()) return next(new AppError('Interview not found', 404));
      Object.assign(m, updates, { updatedAt: new Date() });
      mockInterviews.set(id, m);
      iv = m;
    }
    if (!iv) return next(new AppError('Interview not found', 404));
    logger.info(`[INTERVIEW] Updated: ${id}`);
    return res.status(200).json({ status: 'success', data: { interview: iv } });
  } catch (err) { next(err); }
};

// ── Delete Interview ──────────────────────────────────────────────────────────
export const deleteInterview = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id || req.user.id;
    const Db = getDb();
    let deleted = false;
    if (Db) {
      const r = await Db.findOneAndDelete({ _id: id, user: userId });
      deleted = !!r;
    } else {
      const m = mockInterviews.get(id);
      if (m && m.user === userId.toString()) { mockInterviews.delete(id); deleted = true; }
    }
    if (!deleted) return next(new AppError('Interview not found', 404));
    logger.info(`[INTERVIEW] Deleted: ${id}`);
    return res.status(204).json({ status: 'success', data: null });
  } catch (err) { next(err); }
};

// ── Add Question to Interview ─────────────────────────────────────────────────
export const addQuestion = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id || req.user.id;
    const Db = getDb();
    let iv;
    if (Db) {
      iv = await Db.findOneAndUpdate(
        { _id: id, user: userId },
        { $push: { questions: req.body } },
        { new: true }
      ).lean();
    } else {
      const m = mockInterviews.get(id);
      if (!m || m.user !== userId.toString()) return next(new AppError('Not found', 404));
      m.questions = [...(m.questions || []), { ...req.body, _id: Date.now().toString() }];
      mockInterviews.set(id, m);
      iv = m;
    }
    if (!iv) return next(new AppError('Interview not found', 404));
    return res.status(200).json({ status: 'success', data: { interview: iv } });
  } catch (err) { next(err); }
};

// ── Add Coding Problem ────────────────────────────────────────────────────────
export const addCodingProblem = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id || req.user.id;
    const Db = getDb();
    let iv;
    if (Db) {
      iv = await Db.findOneAndUpdate(
        { _id: id, user: userId },
        { $push: { codingProblems: req.body } },
        { new: true }
      ).lean();
    } else {
      const m = mockInterviews.get(id);
      if (!m || m.user !== userId.toString()) return next(new AppError('Not found', 404));
      m.codingProblems = [...(m.codingProblems || []), { ...req.body, _id: Date.now().toString() }];
      mockInterviews.set(id, m);
      iv = m;
    }
    if (!iv) return next(new AppError('Interview not found', 404));
    return res.status(200).json({ status: 'success', data: { interview: iv } });
  } catch (err) { next(err); }
};

// ── Get Stats ─────────────────────────────────────────────────────────────────
export const getInterviewStats = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const Db = getDb();
    const now = new Date();
    let interviews;
    if (Db) {
      interviews = await Db.find({ user: userId }).select('result round date company').lean();
    } else {
      interviews = mockForUser(userId);
    }

    const byResult = {};
    INTERVIEW_RESULTS.forEach((r) => { byResult[r] = 0; });
    interviews.forEach((i) => { if (byResult[i.result] !== undefined) byResult[i.result]++; });

    const byRound = {};
    INTERVIEW_ROUNDS.forEach((r) => { byRound[r] = 0; });
    interviews.forEach((i) => { if (byRound[i.round] !== undefined) byRound[i.round]++; });

    const upcomingCount = interviews.filter((i) => new Date(i.date) >= now).length;
    const total = interviews.length;
    const passRate = total > 0 ? Math.round((byResult['Passed'] / total) * 100) : 0;

    return res.status(200).json({
      status: 'success',
      data: { total, upcomingCount, byResult, byRound, passRate },
    });
  } catch (err) { next(err); }
};
