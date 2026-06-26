import mongoose from 'mongoose';
import Company from '../models/Company.js';
import JobApplication from '../models/JobApplication.js';
import Interview from '../models/Interview.js';
import AppError from '../utils/AppError.js';
import logger from '../utils/logger.js';

// In-Memory Mock Fallback Database
const mockCompanies = new Map();

const getCompanyModel = () => (mongoose.connection.readyState === 1 ? Company : null);
const getJobModel = () => (mongoose.connection.readyState === 1 ? JobApplication : null);
const getInterviewModel = () => (mongoose.connection.readyState === 1 ? Interview : null);

const getMockCompaniesForUser = (userId) => 
  Array.from(mockCompanies.values()).filter((c) => c.user === userId.toString());

const mockCreate = (data) => {
  const id = 'mock_company_' + Math.random().toString(36).substring(2, 11);
  const now = new Date();
  const company = {
    ...data,
    _id: id,
    createdAt: now,
    updatedAt: now,
  };
  mockCompanies.set(id, company);
  return company;
};

// ── Create Company ───────────────────────────────────────────────────────────
export const createCompany = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const CompanyDb = getCompanyModel();

    const payload = {
      ...req.body,
      user: userId.toString(),
    };

    let company;
    if (CompanyDb) {
      // Check for duplicate company name for this user
      const existing = await CompanyDb.findOne({ user: userId, name: { $regex: new RegExp(`^${payload.name.trim()}$`, 'i') } });
      if (existing) {
        return next(new AppError('You are already tracking a company with this name.', 400));
      }
      company = await CompanyDb.create(payload);
    } else {
      const existingMatch = getMockCompaniesForUser(userId).find(
        (c) => c.name.toLowerCase() === payload.name.trim().toLowerCase()
      );
      if (existingMatch) {
        return next(new AppError('You are already tracking a company with this name.', 400));
      }
      company = mockCreate(payload);
    }

    logger.info(`[CRM] Created Company: "${company.name}" for user ${userId}`);
    return res.status(201).json({ status: 'success', data: { company } });
  } catch (err) {
    next(err);
  }
};

// ── Get All Companies ────────────────────────────────────────────────────────
export const getCompanies = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const { search, hiringStatus } = req.query;
    const CompanyDb = getCompanyModel();

    let companies;
    if (CompanyDb) {
      const query = { user: userId };
      if (search) {
        query.name = { $regex: search, $options: 'i' };
      }
      if (hiringStatus) {
        query.hiringStatus = hiringStatus;
      }
      companies = await CompanyDb.find(query).sort({ name: 1 }).lean();
    } else {
      companies = getMockCompaniesForUser(userId);
      if (search) {
        const s = search.toLowerCase();
        companies = companies.filter((c) => c.name?.toLowerCase().includes(s));
      }
      if (hiringStatus) {
        companies = companies.filter((c) => c.hiringStatus === hiringStatus);
      }
      companies.sort((a, b) => a.name.localeCompare(b.name));
    }

    return res.status(200).json({
      status: 'success',
      data: { companies },
    });
  } catch (err) {
    next(err);
  }
};

// ── Get Single Company with histories ────────────────────────────────────────
export const getCompanyById = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const CompanyDb = getCompanyModel();
    const JobDb = getJobModel();
    const InterviewDb = getInterviewModel();

    let company;
    if (CompanyDb) {
      company = await CompanyDb.findOne({ _id: req.params.id, user: userId }).lean();
    } else {
      const existing = mockCompanies.get(req.params.id);
      if (existing && existing.user === userId.toString()) {
        company = existing;
      }
    }

    if (!company) {
      return next(new AppError('No company record found with that ID', 404));
    }

    // Dynamic relational search matching the company name
    let pastApplications = [];
    let interviewHistory = [];

    const companyRegex = new RegExp(`^${company.name.trim()}$`, 'i');

    if (JobDb) {
      pastApplications = await JobDb.find({ user: userId, company: companyRegex }).sort({ createdAt: -1 }).lean();
    }
    if (InterviewDb) {
      interviewHistory = await InterviewDb.find({ user: userId, company: companyRegex }).sort({ date: -1 }).lean();
    }

    return res.status(200).json({
      status: 'success',
      data: {
        company,
        pastApplications,
        interviewHistory,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ── Update Company ───────────────────────────────────────────────────────────
export const updateCompany = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const CompanyDb = getCompanyModel();

    let company;
    if (CompanyDb) {
      company = await CompanyDb.findOneAndUpdate(
        { _id: req.params.id, user: userId },
        req.body,
        { new: true, runValidators: true }
      ).lean();
    } else {
      const existing = mockCompanies.get(req.params.id);
      if (existing && existing.user === userId.toString()) {
        company = {
          ...existing,
          ...req.body,
          updatedAt: new Date(),
        };
        mockCompanies.set(req.params.id, company);
      }
    }

    if (!company) {
      return next(new AppError('No company record found with that ID to update', 404));
    }

    logger.info(`[CRM] Updated Company: "${company.name}" for user ${userId}`);
    return res.status(200).json({ status: 'success', data: { company } });
  } catch (err) {
    next(err);
  }
};

// ── Delete Company ───────────────────────────────────────────────────────────
export const deleteCompany = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const CompanyDb = getCompanyModel();

    let deleted = false;
    if (CompanyDb) {
      const resDb = await CompanyDb.deleteOne({ _id: req.params.id, user: userId });
      deleted = resDb.deletedCount > 0;
    } else {
      const existing = mockCompanies.get(req.params.id);
      if (existing && existing.user === userId.toString()) {
        mockCompanies.delete(req.params.id);
        deleted = true;
      }
    }

    if (!deleted) {
      return next(new AppError('No company record found with that ID to delete', 404));
    }

    logger.info(`[CRM] Deleted Company ID: ${req.params.id} for user ${userId}`);
    return res.status(204).json({ status: 'success', data: null });
  } catch (err) {
    next(err);
  }
};
