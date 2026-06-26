import mongoose from 'mongoose';
import JobApplication from '../models/JobApplication.js';
import AppError from '../utils/AppError.js';

// --- MOCK DATA FOR JOB DISCOVERY ---
const MOCK_JOBS = [
  {
    _id: 'job_1',
    company: 'Stripe',
    jobTitle: 'Frontend Engineer, Checkout',
    location: 'San Francisco, CA',
    locationType: 'Hybrid',
    salaryMin: 140000,
    salaryMax: 180000,
    salaryCurrency: 'USD',
    tags: ['Trending', 'Fintech'],
    description: 'Build the future of payments UI with React and TypeScript.',
  },
  {
    _id: 'job_2',
    company: 'Vercel',
    jobTitle: 'Senior React Developer',
    location: 'Remote',
    locationType: 'Remote',
    salaryMin: 150000,
    salaryMax: 200000,
    salaryCurrency: 'USD',
    tags: ['Remote', 'Next.js'],
    description: 'Help improve the Next.js ecosystem and core web vitals.',
  },
  {
    _id: 'job_3',
    company: 'Anthropic',
    jobTitle: 'Machine Learning Engineer',
    location: 'Seattle, WA',
    locationType: 'Onsite',
    salaryMin: 180000,
    salaryMax: 250000,
    salaryCurrency: 'USD',
    tags: ['AI', 'High Growth'],
    description: 'Work on cutting-edge LLMs and alignment algorithms.',
  },
  {
    _id: 'job_4',
    company: 'Linear',
    jobTitle: 'Full Stack Engineer',
    location: 'Remote',
    locationType: 'Remote',
    salaryMin: 130000,
    salaryMax: 170000,
    salaryCurrency: 'USD',
    tags: ['Remote', 'Design-focused'],
    description: 'Craft beautiful and high-performance issue tracking tools.',
  },
  {
    _id: 'job_5',
    company: 'Meta',
    jobTitle: 'Software Engineer, React Native',
    location: 'Menlo Park, CA',
    locationType: 'Hybrid',
    salaryMin: 160000,
    salaryMax: 220000,
    salaryCurrency: 'USD',
    tags: ['Mass Hiring', 'Mobile'],
    description: 'Join the core React Native infrastructure team.',
  },
  {
    _id: 'job_6',
    company: 'GitHub',
    jobTitle: 'Backend Engineer, Copilot',
    location: 'Remote',
    locationType: 'Remote',
    salaryMin: 150000,
    salaryMax: 195000,
    salaryCurrency: 'USD',
    tags: ['Remote', 'AI'],
    description: 'Scale the backend systems that power GitHub Copilot.',
  }
];

const MOCK_COMPANIES = [
  { _id: 'c_1', name: 'Stripe', industry: 'Fintech', hiringStatus: 'Hiring' },
  { _id: 'c_2', name: 'Vercel', industry: 'Developer Tools', hiringStatus: 'Hiring' },
  { _id: 'c_3', name: 'Anthropic', industry: 'AI', hiringStatus: 'Hiring' },
  { _id: 'c_4', name: 'Linear', industry: 'Productivity', hiringStatus: 'Hiring' },
  { _id: 'c_5', name: 'Meta', industry: 'Social Media', hiringStatus: 'Mass Hiring' },
  { _id: 'c_6', name: 'GitHub', industry: 'Developer Tools', hiringStatus: 'Hiring' }
];

// ── Get Jobs Feed ─────────────────────────────────────────────────────────────
export const getDiscoveryJobs = async (req, res, next) => {
  try {
    const { search, remote, tag } = req.query;
    let filteredJobs = [...MOCK_JOBS];

    if (search) {
      const q = search.toLowerCase();
      filteredJobs = filteredJobs.filter(
        j => j.jobTitle.toLowerCase().includes(q) || j.company.toLowerCase().includes(q)
      );
    }
    if (remote === 'true') {
      filteredJobs = filteredJobs.filter(j => j.locationType === 'Remote');
    }
    if (tag) {
      filteredJobs = filteredJobs.filter(j => j.tags.includes(tag));
    }

    return res.status(200).json({
      status: 'success',
      results: filteredJobs.length,
      data: { jobs: filteredJobs },
    });
  } catch (err) {
    next(err);
  }
};

// ── Get Companies Feed ─────────────────────────────────────────────────────────
export const getDiscoveryCompanies = async (req, res, next) => {
  try {
    return res.status(200).json({
      status: 'success',
      results: MOCK_COMPANIES.length,
      data: { companies: MOCK_COMPANIES },
    });
  } catch (err) {
    next(err);
  }
};

// ── Bookmark Job (Save to Tracker) ─────────────────────────────────────────────
export const bookmarkJob = async (req, res, next) => {
  try {
    const { jobId } = req.body;
    const userId = req.user._id || req.user.id;

    if (!jobId) {
      return next(new AppError('Job ID is required to bookmark', 400));
    }

    const job = MOCK_JOBS.find(j => j._id === jobId);
    if (!job) {
      return next(new AppError('Job not found in discovery feed', 404));
    }

    // Determine if we have a real DB connection
    if (mongoose.connection.readyState !== 1) {
      // In mock mode, we just pretend it succeeded
      return res.status(201).json({
        status: 'success',
        message: 'Mock Job bookmarked successfully',
        data: { application: { ...job, status: 'Saved', _id: 'mock_app_id' } }
      });
    }

    // Check if already bookmarked
    const existing = await JobApplication.findOne({
      user: userId,
      company: job.company,
      jobTitle: job.jobTitle
    });

    if (existing) {
      return next(new AppError('You have already saved or applied to this role.', 400));
    }

    // Create new application in "Saved" status
    const application = await JobApplication.create({
      user: userId,
      company: job.company,
      jobTitle: job.jobTitle,
      location: job.location,
      locationType: job.locationType,
      description: job.description,
      salaryMin: job.salaryMin,
      salaryMax: job.salaryMax,
      salaryCurrency: job.salaryCurrency,
      status: 'Saved',
      platform: 'CareerOS Discovery',
      tags: job.tags,
      statusHistory: [{ status: 'Saved', note: 'Bookmarked from Job Discovery API' }]
    });

    return res.status(201).json({
      status: 'success',
      data: { application }
    });
  } catch (err) {
    next(err);
  }
};
