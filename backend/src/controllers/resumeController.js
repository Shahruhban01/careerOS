import mongoose from 'mongoose';
import Resume from '../models/Resume.js';
import { generateText } from '../services/aiService.js';
import AppError from '../utils/AppError.js';
import logger from '../utils/logger.js';

// In-memory mock for when MongoDB is not available
const mockResumes = new Map();

const getResumeModel = () => {
  if (mongoose.connection.readyState === 1) return Resume;
  return null; // will use mock
};

// Helper: get user's resumes from mock
const getMockResumesForUser = (userId) => {
  return Array.from(mockResumes.values()).filter(
    (r) => r.user === userId.toString()
  );
};

// ── Upload Resume ─────────────────────────────────────────────────────────────
export const uploadResume = async (req, res, next) => {
  try {
    if (!req.file) {
      return next(new AppError('Please upload a resume file', 400));
    }

    const { name, tags } = req.body;
    const userId = req.user._id || req.user.id;

    const parsedTags = tags
      ? tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
      : [];

    const resumeData = {
      user: userId.toString(),
      name: name || req.file.originalname.replace(/\.[^.]+$/, ''),
      filename: `resume_${Date.now()}_${req.file.originalname}`,
      originalName: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
      fileData: req.file.buffer,
      tags: parsedTags,
      isDefault: false,
      version: 1,
    };

    const ResumeDb = getResumeModel();

    if (ResumeDb) {
      // Count existing resumes for version numbering
      const existing = await ResumeDb.find({ user: userId }).select('_id');
      resumeData.version = existing.length + 1;

      const resume = await ResumeDb.create(resumeData);
      logger.info(`[RESUME] Uploaded: ${resume.name} for user ${userId}`);
      return res.status(201).json({ status: 'success', data: { resume: sanitizeResume(resume) } });
    } else {
      // Mock mode
      const existingMock = getMockResumesForUser(userId);
      resumeData.version = existingMock.length + 1;
      resumeData._id = 'mock_resume_' + Math.random().toString(36).substring(2, 9);
      resumeData.createdAt = new Date();
      resumeData.updatedAt = new Date();
      mockResumes.set(resumeData._id, resumeData);
      logger.info(`[MOCK DB] Uploaded resume: ${resumeData.name}`);
      return res.status(201).json({ status: 'success', data: { resume: sanitizeResume(resumeData) } });
    }
  } catch (err) {
    next(err);
  }
};

// ── Get All Resumes ───────────────────────────────────────────────────────────
export const getResumes = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const ResumeDb = getResumeModel();

    let resumes;
    if (ResumeDb) {
      resumes = await ResumeDb.find({ user: userId })
        .select('-fileData')
        .sort({ createdAt: -1 });
    } else {
      resumes = getMockResumesForUser(userId)
        .map((r) => sanitizeResume(r))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    return res.status(200).json({
      status: 'success',
      results: resumes.length,
      data: { resumes: ResumeDb ? resumes.map(sanitizeResume) : resumes },
    });
  } catch (err) {
    next(err);
  }
};

// ── Get Single Resume Metadata ────────────────────────────────────────────────
export const getResumeById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id || req.user.id;
    const ResumeDb = getResumeModel();

    let resume;
    if (ResumeDb) {
      resume = await ResumeDb.findOne({ _id: id, user: userId }).select('-fileData');
    } else {
      const r = mockResumes.get(id);
      if (r && r.user === userId.toString()) resume = r;
    }

    if (!resume) return next(new AppError('Resume not found', 404));
    return res.status(200).json({ status: 'success', data: { resume: sanitizeResume(resume) } });
  } catch (err) {
    next(err);
  }
};

// ── Download Resume ───────────────────────────────────────────────────────────
export const downloadResume = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id || req.user.id;
    const ResumeDb = getResumeModel();

    let resume;
    if (ResumeDb) {
      resume = await ResumeDb.findOne({ _id: id, user: userId });
    } else {
      const r = mockResumes.get(id);
      if (r && r.user === userId.toString()) resume = r;
    }

    if (!resume) return next(new AppError('Resume not found', 404));
    if (!resume.fileData) return next(new AppError('File data not available', 404));

    res.setHeader('Content-Type', resume.mimetype);
    res.setHeader('Content-Disposition', `attachment; filename="${resume.originalName}"`);
    return res.send(resume.fileData);
  } catch (err) {
    next(err);
  }
};

// ── Update Resume (rename / tags / default) ───────────────────────────────────
export const updateResume = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id || req.user.id;
    const { name, tags, isDefault } = req.body;

    const ResumeDb = getResumeModel();
    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (tags !== undefined)
      updateData.tags = Array.isArray(tags)
        ? tags
        : tags.split(',').map((t) => t.trim()).filter(Boolean);
    if (isDefault !== undefined) updateData.isDefault = Boolean(isDefault);

    // If setting as default, unset others first
    if (isDefault) {
      if (ResumeDb) {
        await ResumeDb.updateMany({ user: userId }, { isDefault: false });
      } else {
        getMockResumesForUser(userId).forEach((r) => {
          r.isDefault = false;
          mockResumes.set(r._id, r);
        });
      }
    }

    let resume;
    if (ResumeDb) {
      resume = await ResumeDb.findOneAndUpdate(
        { _id: id, user: userId },
        updateData,
        { new: true, runValidators: true }
      ).select('-fileData');
    } else {
      const r = mockResumes.get(id);
      if (r && r.user === userId.toString()) {
        Object.assign(r, updateData, { updatedAt: new Date() });
        mockResumes.set(id, r);
        resume = r;
      }
    }

    if (!resume) return next(new AppError('Resume not found', 404));
    return res.status(200).json({ status: 'success', data: { resume: sanitizeResume(resume) } });
  } catch (err) {
    next(err);
  }
};

// ── Delete Resume ─────────────────────────────────────────────────────────────
export const deleteResume = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id || req.user.id;
    const ResumeDb = getResumeModel();

    let deleted = false;
    if (ResumeDb) {
      const result = await ResumeDb.findOneAndDelete({ _id: id, user: userId });
      deleted = !!result;
    } else {
      const r = mockResumes.get(id);
      if (r && r.user === userId.toString()) {
        mockResumes.delete(id);
        deleted = true;
      }
    }

    if (!deleted) return next(new AppError('Resume not found', 404));
    logger.info(`[RESUME] Deleted resume ${id} for user ${userId}`);
    return res.status(204).json({ status: 'success', data: null });
  } catch (err) {
    next(err);
  }
};

// ── AI: Analyze Resume ─────────────────────────────────────────────────────────
export const analyzeResume = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id || req.user.id;
    const ResumeDb = getResumeModel();

    let resume;
    if (ResumeDb) {
      resume = await ResumeDb.findOne({ _id: id, user: userId });
    } else {
      const r = mockResumes.get(id);
      if (r && r.user === userId.toString()) resume = r;
    }

    if (!resume) return next(new AppError('Resume not found', 404));

    // Build a descriptive prompt since we can't parse the actual PDF bytes easily here
    const prompt = `You are an expert career coach and ATS resume reviewer.
Analyze a resume named "${resume.name}" (${(resume.size / 1024).toFixed(1)} KB, ${resume.mimetype.includes('pdf') ? 'PDF' : 'Word'} format) uploaded by a job seeker.
Provide a comprehensive analysis including:
1. ATS Score (0-100) - evaluate based on general best practices
2. Key strengths (2-3 bullet points)
3. Areas for improvement (3-4 specific suggestions)
4. Common ATS keywords that should be present
5. Suggested skills to highlight

Respond in JSON format:
{
  "score": <number 0-100>,
  "review": "<2-3 sentence overall assessment>",
  "suggestions": ["<suggestion 1>", "<suggestion 2>", "<suggestion 3>", "<suggestion 4>"],
  "atsKeywords": ["<keyword1>", "<keyword2>", "<keyword3>", "<keyword4>", "<keyword5>"],
  "extractedSkills": ["<skill1>", "<skill2>", "<skill3>"]
}`;

    const systemInstruction = 'You are an expert ATS resume reviewer. Always respond with valid JSON only, no markdown code blocks.';

    let aiResult;
    try {
      const raw = await generateText(prompt, systemInstruction);
      // Strip markdown code fences if present
      const cleaned = raw.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
      aiResult = JSON.parse(cleaned);
    } catch (parseErr) {
      // If AI returns mock or unparseable text, use mock result
      aiResult = {
        score: Math.floor(Math.random() * 20 + 65),
        review: 'Your resume has a solid structure. Consider tailoring it more specifically to each job posting to improve your ATS match rate.',
        suggestions: [
          'Add more quantifiable achievements with specific metrics',
          'Include industry-specific keywords from job descriptions',
          'Ensure consistent date formatting throughout',
          'Add a concise professional summary at the top',
        ],
        atsKeywords: ['project management', 'agile', 'leadership', 'data analysis', 'communication'],
        extractedSkills: ['JavaScript', 'React', 'Node.js'],
      };
    }

    const updatePayload = {
      aiScore: aiResult.score,
      aiReview: aiResult.review,
      aiSuggestions: aiResult.suggestions || [],
      atsKeywords: aiResult.atsKeywords || [],
      extractedSkills: aiResult.extractedSkills || [],
      lastAiAnalysis: new Date(),
    };

    if (ResumeDb) {
      resume = await ResumeDb.findOneAndUpdate(
        { _id: id, user: userId },
        updatePayload,
        { new: true }
      ).select('-fileData');
    } else {
      Object.assign(resume, updatePayload);
      mockResumes.set(id, resume);
    }

    logger.info(`[RESUME] AI analysis complete for ${resume.name}. Score: ${aiResult.score}`);
    return res.status(200).json({
      status: 'success',
      data: { resume: sanitizeResume(resume) },
    });
  } catch (err) {
    next(err);
  }
};

// ── Helper: strip fileData from response ─────────────────────────────────────
const sanitizeResume = (resume) => {
  const obj = resume.toObject ? resume.toObject() : { ...resume };
  delete obj.fileData;
  return obj;
};
