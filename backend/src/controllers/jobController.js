import mongoose from 'mongoose';
import JobApplication, { PIPELINE_STAGES } from '../models/JobApplication.js';
import AppError from '../utils/AppError.js';
import logger from '../utils/logger.js';

// ── In-Memory Mock ────────────────────────────────────────────────────────────
const mockJobs = new Map();

const getJobModel = () => (mongoose.connection.readyState === 1 ? JobApplication : null);

const getMockJobsForUser = (userId) =>
  Array.from(mockJobs.values()).filter((j) => j.user === userId.toString());

const mockCreate = (data) => {
  const id = 'mock_job_' + Math.random().toString(36).substring(2, 11);
  const now = new Date();
  const job = {
    ...data,
    _id: id,
    createdAt: now,
    updatedAt: now,
    statusHistory: [{ status: data.status || 'Wishlist', changedAt: now }],
  };
  mockJobs.set(id, job);
  return job;
};

// ── Create Application ────────────────────────────────────────────────────────
export const createJob = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const JobDb = getJobModel();

    const payload = {
      ...req.body,
      user: userId.toString(),
      statusHistory: [{ status: req.body.status || 'Wishlist', changedAt: new Date() }],
    };

    let job;
    if (JobDb) {
      job = await JobDb.create(payload);
      job = await JobDb.findById(job._id).populate('resumeUsed', 'name _id');
    } else {
      job = mockCreate(payload);
    }

    logger.info(`[JOB] Created: "${job.company} - ${job.jobTitle}" for user ${userId}`);
    return res.status(201).json({ status: 'success', data: { job } });
  } catch (err) {
    next(err);
  }
};

// ── Get All Applications ──────────────────────────────────────────────────────
export const getJobs = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const { status, priority, search, sort = '-createdAt' } = req.query;
    const JobDb = getJobModel();

    let jobs;
    if (JobDb) {
      const query = { user: userId };
      if (status) query.status = status;
      if (priority) query.priority = priority;
      if (search) {
        query.$or = [
          { company: { $regex: search, $options: 'i' } },
          { jobTitle: { $regex: search, $options: 'i' } },
          { location: { $regex: search, $options: 'i' } },
        ];
      }
      jobs = await JobDb.find(query)
        .populate('resumeUsed', 'name _id')
        .sort(sort)
        .lean();
    } else {
      jobs = getMockJobsForUser(userId);
      if (status) jobs = jobs.filter((j) => j.status === status);
      if (priority) jobs = jobs.filter((j) => j.priority === priority);
      if (search) {
        const s = search.toLowerCase();
        jobs = jobs.filter(
          (j) =>
            j.company?.toLowerCase().includes(s) ||
            j.jobTitle?.toLowerCase().includes(s) ||
            j.location?.toLowerCase().includes(s)
        );
      }
      jobs.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    // Group by pipeline stage for kanban
    const pipeline = {};
    PIPELINE_STAGES.forEach((stage) => { pipeline[stage] = []; });
    jobs.forEach((job) => { if (pipeline[job.status]) pipeline[job.status].push(job); });

    return res.status(200).json({
      status: 'success',
      results: jobs.length,
      data: { jobs, pipeline },
    });
  } catch (err) {
    next(err);
  }
};

// ── Get Single Application ────────────────────────────────────────────────────
export const getJobById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id || req.user.id;
    const JobDb = getJobModel();

    let job;
    if (JobDb) {
      job = await JobDb.findOne({ _id: id, user: userId }).populate('resumeUsed', 'name _id');
    } else {
      const j = mockJobs.get(id);
      if (j && j.user === userId.toString()) job = j;
    }

    if (!job) return next(new AppError('Job application not found', 404));
    return res.status(200).json({ status: 'success', data: { job } });
  } catch (err) {
    next(err);
  }
};

// ── Update Application ────────────────────────────────────────────────────────
export const updateJob = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id || req.user.id;
    const JobDb = getJobModel();

    const updates = { ...req.body };
    delete updates.user; // prevent user reassignment
    delete updates.statusHistory; // managed separately

    let job;
    if (JobDb) {
      // If status is changing, append to history
      const existing = await JobDb.findOne({ _id: id, user: userId });
      if (!existing) return next(new AppError('Job application not found', 404));

      if (updates.status && updates.status !== existing.status) {
        updates.$push = {
          statusHistory: {
            status: updates.status,
            changedAt: new Date(),
            note: updates.statusNote || '',
          },
        };
      }
      delete updates.statusNote;

      job = await JobDb.findOneAndUpdate({ _id: id, user: userId }, updates, {
        new: true,
        runValidators: true,
      }).populate('resumeUsed', 'name _id');
    } else {
      const j = mockJobs.get(id);
      if (!j || j.user !== userId.toString()) return next(new AppError('Job application not found', 404));
      if (updates.status && updates.status !== j.status) {
        j.statusHistory = [...(j.statusHistory || []), { status: updates.status, changedAt: new Date() }];
      }
      Object.assign(j, updates, { updatedAt: new Date() });
      mockJobs.set(id, j);
      job = j;
    }

    logger.info(`[JOB] Updated ${id}: ${JSON.stringify(Object.keys(updates))}`);
    return res.status(200).json({ status: 'success', data: { job } });
  } catch (err) {
    next(err);
  }
};

// ── Update Status Only ────────────────────────────────────────────────────────
export const updateJobStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, note } = req.body;
    const userId = req.user._id || req.user.id;
    const JobDb = getJobModel();

    if (!PIPELINE_STAGES.includes(status)) {
      return next(new AppError(`Invalid status. Valid values: ${PIPELINE_STAGES.join(', ')}`, 400));
    }

    let job;
    if (JobDb) {
      job = await JobDb.findOneAndUpdate(
        { _id: id, user: userId },
        {
          status,
          $push: { statusHistory: { status, changedAt: new Date(), note: note || '' } },
        },
        { new: true }
      ).populate('resumeUsed', 'name _id');
    } else {
      const j = mockJobs.get(id);
      if (!j || j.user !== userId.toString()) return next(new AppError('Job not found', 404));
      j.status = status;
      j.statusHistory = [...(j.statusHistory || []), { status, changedAt: new Date(), note: note || '' }];
      j.updatedAt = new Date();
      mockJobs.set(id, j);
      job = j;
    }

    if (!job) return next(new AppError('Job application not found', 404));
    logger.info(`[JOB] Status updated: ${id} → ${status}`);
    return res.status(200).json({ status: 'success', data: { job } });
  } catch (err) {
    next(err);
  }
};

// ── Delete Application ────────────────────────────────────────────────────────
export const deleteJob = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id || req.user.id;
    const JobDb = getJobModel();

    let deleted = false;
    if (JobDb) {
      const result = await JobDb.findOneAndDelete({ _id: id, user: userId });
      deleted = !!result;
    } else {
      const j = mockJobs.get(id);
      if (j && j.user === userId.toString()) {
        mockJobs.delete(id);
        deleted = true;
      }
    }

    if (!deleted) return next(new AppError('Job application not found', 404));
    logger.info(`[JOB] Deleted: ${id}`);
    return res.status(204).json({ status: 'success', data: null });
  } catch (err) {
    next(err);
  }
};

// ── Get Pipeline Stats ────────────────────────────────────────────────────────
export const getJobStats = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const JobDb = getJobModel();

    let jobs;
    if (JobDb) {
      jobs = await JobDb.find({ user: userId }).select('status priority createdAt').lean();
    } else {
      jobs = getMockJobsForUser(userId);
    }

    const byStatus = {};
    PIPELINE_STAGES.forEach((s) => { byStatus[s] = 0; });
    jobs.forEach((j) => { byStatus[j.status] = (byStatus[j.status] || 0) + 1; });

    const byPriority = { Low: 0, Medium: 0, High: 0, Dream: 0 };
    jobs.forEach((j) => { if (byPriority[j.priority] !== undefined) byPriority[j.priority]++; });

    const interviewStages = ['HR', 'Technical', 'Manager', 'OA'];
    const interviews = interviewStages.reduce((s, st) => s + (byStatus[st] || 0), 0);

    return res.status(200).json({
      status: 'success',
      data: {
        total: jobs.length,
        byStatus,
        byPriority,
        interviews,
        offers: byStatus['Offer'] || 0,
        joined: byStatus['Joined'] || 0,
        rejected: byStatus['Rejected'] || 0,
      },
    });
  } catch (err) {
    next(err);
  }
};

export { PIPELINE_STAGES as stages };
