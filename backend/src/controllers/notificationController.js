import mongoose from 'mongoose';
import JobApplication from '../models/JobApplication.js';
import Interview from '../models/Interview.js';

export const getNotifications = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const notifications = [];
    const now = new Date();
    
    // 1. Upcoming Interviews (Next 48 Hours)
    const twoDaysFromNow = new Date(now.getTime() + 48 * 60 * 60 * 1000);
    const upcomingInterviews = await Interview.find({
      user: userId,
      date: { $gte: now, $lte: twoDaysFromNow }
    }).populate('application', 'company jobTitle');

    upcomingInterviews.forEach(interview => {
      const companyName = interview.application ? interview.application.company : 'Unknown Company';
      notifications.push({
        _id: `int_${interview._id}`,
        type: 'interview',
        title: `Upcoming Interview: ${companyName}`,
        message: `Your ${interview.roundName || 'interview'} is scheduled for ${new Date(interview.date).toLocaleString()}.`,
        actionUrl: '/interviews',
        read: false,
        createdAt: new Date() // Treat as fresh
      });
    });

    // 2. Pending Follow-ups (Applied > 14 days ago)
    const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
    const staleApplications = await JobApplication.find({
      user: userId,
      status: 'Applied',
      appliedDate: { $lte: fourteenDaysAgo }
    }).limit(5);

    staleApplications.forEach(app => {
      notifications.push({
        _id: `fup_${app._id}`,
        type: 'followup',
        title: `Follow Up Required`,
        message: `It's been over 2 weeks since you applied to ${app.company} for the ${app.jobTitle} role. Consider sending a follow-up email.`,
        actionUrl: '/jobs',
        read: false,
        createdAt: new Date(app.appliedDate) // Base it on when they applied
      });
    });

    // 3. System Alerts (Synthetic)
    notifications.push({
      _id: 'sys_1',
      type: 'system',
      title: 'New AI Features Unlocked',
      message: 'Check out the new AI Intelligence suite to generate tailored cover letters and prepare for interviews.',
      actionUrl: '/ai-intelligence',
      read: false,
      createdAt: new Date(now.getTime() - 2 * 60 * 60 * 1000) // 2 hours ago
    });

    // Sort by createdAt descending
    notifications.sort((a, b) => b.createdAt - a.createdAt);

    return res.status(200).json({
      status: 'success',
      results: notifications.length,
      data: { notifications }
    });
  } catch (err) {
    next(err);
  }
};
