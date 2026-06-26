import mongoose from 'mongoose';
import { generateText } from '../services/aiService.js';
import JobApplication from '../models/JobApplication.js';
import Interview from '../models/Interview.js';
import AppError from '../utils/AppError.js';

export const testAi = async (req, res, next) => {
  try {
    const { prompt, systemInstruction } = req.body;
    if (!prompt) return next(new AppError('Please provide a prompt.', 400));

    const responseText = await generateText(prompt, systemInstruction);
    res.status(200).json({ status: 'success', data: { response: responseText } });
  } catch (error) {
    next(error);
  }
};

export const generateCoverLetter = async (req, res, next) => {
  try {
    const { jobTitle, company, jobDescription, tone } = req.body;
    if (!jobTitle || !company) return next(new AppError('Job Title and Company are required.', 400));

    const prompt = `Write a professional cover letter for the role of ${jobTitle} at ${company}.
    ${jobDescription ? `Here is the job description context: ${jobDescription}` : ''}
    Please write it in a ${tone || 'professional'} tone. Format it properly with placeholders for my name and contact info.`;
    
    const systemInstruction = 'You are an expert career coach and technical writer.';
    const responseText = await generateText(prompt, systemInstruction);

    res.status(200).json({ status: 'success', data: { response: responseText } });
  } catch (error) {
    next(error);
  }
};

export const generateInterviewPrep = async (req, res, next) => {
  try {
    const { jobTitle, company } = req.body;
    if (!jobTitle) return next(new AppError('Job Title is required.', 400));

    const prompt = `I am preparing for an interview for the position of ${jobTitle} ${company ? `at ${company}` : ''}. 
    Please provide 5 highly relevant interview questions (a mix of technical and behavioral) and brief tips on how to answer them.
    Format the output nicely using Markdown.`;
    
    const systemInstruction = 'You are an expert technical interviewer.';
    const responseText = await generateText(prompt, systemInstruction);

    res.status(200).json({ status: 'success', data: { response: responseText } });
  } catch (error) {
    next(error);
  }
};

export const generateSalaryEstimate = async (req, res, next) => {
  try {
    const { jobTitle, location, experience } = req.body;
    if (!jobTitle) return next(new AppError('Job Title is required.', 400));

    const prompt = `Estimate the typical salary band for a ${jobTitle} ${location ? `in ${location}` : ''} with ${experience || 'mid-level'} experience. 
    Provide the base salary range, likely equity/bonus structure, and a brief explanation of market trends. Format the output in Markdown.`;
    
    const systemInstruction = 'You are a technical recruiter and compensation expert.';
    const responseText = await generateText(prompt, systemInstruction);

    res.status(200).json({ status: 'success', data: { response: responseText } });
  } catch (error) {
    next(error);
  }
};

export const generateResumeMatch = async (req, res, next) => {
  try {
    const { jobDescription, resumeText } = req.body;
    if (!jobDescription || !resumeText) return next(new AppError('Both Job Description and Resume Text are required.', 400));

    const prompt = `I want you to act as an ATS (Applicant Tracking System).
    Here is a Job Description:
    ${jobDescription}

    Here is my Resume Text:
    ${resumeText}

    Please provide:
    1. A match score out of 100%.
    2. A list of key missing skills or keywords.
    3. 3 specific bullet points on how to improve the resume for this role.
    Format your response in Markdown.`;
    
    const systemInstruction = 'You are an expert ATS algorithm and resume reviewer.';
    const responseText = await generateText(prompt, systemInstruction);

    res.status(200).json({ status: 'success', data: { response: responseText } });
  } catch (error) {
    next(error);
  }
};

// ── Phase 12: AI Career Coach ──────────────────────────────────────────────

export const generateCareerReport = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const { period } = req.body; // 'daily' | 'weekly' | 'monthly'
    if (!period) return next(new AppError('Report period is required (daily, weekly, monthly).', 400));

    const periodDays = { daily: 1, weekly: 7, monthly: 30 };
    const days = periodDays[period] || 7;
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    // Aggregate recent activity
    const recentApps = await JobApplication.countDocuments({ user: userId, createdAt: { $gte: since } });
    const recentInterviews = await Interview.countDocuments({ user: userId, date: { $gte: since } });
    const statusBreakdown = await JobApplication.aggregate([
      { $match: { user: new mongoose.Types.ObjectId(userId) } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);
    const totalApps = statusBreakdown.reduce((sum, s) => sum + s.count, 0);
    const statusSummary = statusBreakdown.map(s => `${s._id}: ${s.count}`).join(', ');

    const prompt = `Generate a ${period} career search progress report for a job seeker.
Here are their real stats:
- New applications in the last ${days} day(s): ${recentApps}
- Interviews scheduled in the last ${days} day(s): ${recentInterviews}
- Total applications to date: ${totalApps}
- Current pipeline breakdown: ${statusSummary || 'No applications yet'}

Provide:
1. A brief performance summary
2. Key wins and areas of concern
3. 3 actionable recommendations for the next ${period} period
Format in clean Markdown with headers.`;

    const systemInstruction = 'You are a senior career strategist reviewing a job seeker\'s progress. Be data-driven, encouraging but honest.';
    const responseText = await generateText(prompt, systemInstruction);

    res.status(200).json({ status: 'success', data: { response: responseText } });
  } catch (error) {
    next(error);
  }
};

export const generateCareerAdvice = async (req, res, next) => {
  try {
    const { topic } = req.body;
    const validTopics = ['Skill Gap Analysis', 'Learning Recommendations', 'Application Strategy', 'Interview Strategy', 'Resume Improvements', 'Career Advice'];
    if (!topic || !validTopics.includes(topic)) {
      return next(new AppError(`Topic must be one of: ${validTopics.join(', ')}`, 400));
    }

    const prompt = `I am an active job seeker in the tech industry. Please provide detailed, actionable advice on the topic: "${topic}".
Include specific examples, tools, and steps I can take immediately. Format your response in Markdown with clear sections.`;

    const systemInstruction = 'You are a world-class career coach with deep expertise in tech hiring.';
    const responseText = await generateText(prompt, systemInstruction);

    res.status(200).json({ status: 'success', data: { response: responseText } });
  } catch (error) {
    next(error);
  }
};
