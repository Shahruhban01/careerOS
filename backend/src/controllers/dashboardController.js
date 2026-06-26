import mongoose from 'mongoose';
import JobApplication, { PIPELINE_STAGES } from '../models/JobApplication.js';
import Interview from '../models/Interview.js';
import Resume from '../models/Resume.js';
import AppError from '../utils/AppError.js';

// ─── Get Dashboard Summary ─────────────────────────────────────────────────────
export const getDashboardData = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const isConnected = mongoose.connection.readyState === 1;

    let jobs = [];
    let resumes = [];
    let upcomingInterviews = [];

    if (isConnected) {
      [jobs, resumes, upcomingInterviews] = await Promise.all([
        JobApplication.find({ user: userId }).lean(),
        Resume.find({ user: userId }).select('-fileData').lean(),
        Interview.find({
          user: userId,
          date: { $gte: new Date() },
        }).sort({ date: 1 }).limit(5).lean(),
      ]);
    }

    // ── Job Stats ──────────────────────────────────────────────────
    const totalApplications = jobs.length;
    const byStatus = {};
    PIPELINE_STAGES.forEach((s) => { byStatus[s] = 0; });
    jobs.forEach((j) => { if (byStatus[j.status] !== undefined) byStatus[j.status]++; });

    const pending = (byStatus['Applied'] || 0) + (byStatus['Viewed'] || 0) + (byStatus['Callback'] || 0);
    const interviews = (byStatus['OA'] || 0) + (byStatus['HR'] || 0) + (byStatus['Technical'] || 0) + (byStatus['Manager'] || 0);
    const offers = byStatus['Offer'] || 0;
    const joined = byStatus['Joined'] || 0;
    const rejected = byStatus['Rejected'] || 0;
    const wishlist = (byStatus['Wishlist'] || 0) + (byStatus['Saved'] || 0);

    // ── Monthly Applications (last 6 months) ──────────────────────
    const now = new Date();
    const monthlyData = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const label = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      const count = jobs.filter((j) => {
        const jd = new Date(j.createdAt);
        return jd.getMonth() === d.getMonth() && jd.getFullYear() === d.getFullYear();
      }).length;
      monthlyData.push({ label, count });
    }

    // ── Platform Breakdown ────────────────────────────────────────
    const platformMap = {};
    jobs.forEach((j) => {
      const p = j.platform || 'Other';
      platformMap[p] = (platformMap[p] || 0) + 1;
    });
    const platformData = Object.entries(platformMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([label, count]) => ({ label, count }));

    // ── Stage Distribution ────────────────────────────────────────
    const stageData = PIPELINE_STAGES.map((s) => ({ label: s, count: byStatus[s] || 0 })).filter((s) => s.count > 0);

    // ── Priority Breakdown ────────────────────────────────────────
    const priorityMap = { Low: 0, Medium: 0, High: 0, Dream: 0 };
    jobs.forEach((j) => { if (priorityMap[j.priority] !== undefined) priorityMap[j.priority]++; });

    // ── Resume Stats ──────────────────────────────────────────────
    const totalResumes = resumes.length;
    const analyzedResumes = resumes.filter((r) => r.aiScore !== null && r.aiScore !== undefined);
    const avgAtsScore = analyzedResumes.length
      ? Math.round(analyzedResumes.reduce((s, r) => s + r.aiScore, 0) / analyzedResumes.length)
      : null;

    // ── Recent Activity ───────────────────────────────────────────
    const recentActivity = [];

    // Recent jobs
    const recentJobs = [...jobs].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)).slice(0, 5);
    recentJobs.forEach((j) => {
      const lastHistory = j.statusHistory?.[j.statusHistory.length - 1];
      recentActivity.push({
        type: 'job',
        icon: 'bi-briefcase-fill',
        color: '#6366f1',
        text: `${j.company} — ${j.jobTitle} (${lastHistory?.status || j.status})`,
        time: j.updatedAt,
      });
    });

    // Recent resumes
    const recentResumes = [...resumes].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 3);
    recentResumes.forEach((r) => {
      recentActivity.push({
        type: 'resume',
        icon: 'bi-file-earmark-pdf-fill',
        color: '#ef4444',
        text: `Resume uploaded: "${r.name}"`,
        time: r.createdAt,
      });
    });

    // Sort by time
    recentActivity.sort((a, b) => new Date(b.time) - new Date(a.time));

    // ── Success Rate ──────────────────────────────────────────────
    const successRate = totalApplications > 0
      ? Math.round(((interviews + offers + joined) / totalApplications) * 100)
      : 0;

    // ── Follow-Ups (jobs applied 7+ days ago without status change) ──
    const followUpThreshold = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const followUps = jobs.filter(
      (j) => j.status === 'Applied' && new Date(j.appliedDate || j.createdAt) < followUpThreshold
    ).length;

    // ── AI Summary (quick contextual one-liner) ───────────────────
    let aiSummary = '';
    if (totalApplications === 0) {
      aiSummary = 'Start your career journey by adding your first job application.';
    } else if (followUps > 0) {
      aiSummary = `You have ${followUps} application(s) pending follow-up. Consider reaching out to recruiters today.`;
    } else if (upcomingInterviews.length > 0) {
      aiSummary = `You have ${upcomingInterviews.length} upcoming interview(s). Focus on preparation and review your notes.`;
    } else if (offers > 0) {
      aiSummary = `Congratulations! You have ${offers} active offer(s). Review your options carefully.`;
    } else {
      aiSummary = `You've submitted ${totalApplications} application(s) with a ${successRate}% conversion rate. Keep the momentum going!`;
    }

    return res.status(200).json({
      status: 'success',
      data: {
        // Summary cards
        totalApplications,
        pending,
        interviews,
        offers,
        joined,
        rejected,
        wishlist,
        followUps,
        successRate,
        // Resume
        totalResumes,
        analyzedResumes: analyzedResumes.length,
        avgAtsScore,
        // Charts
        monthlyData,
        platformData,
        stageData,
        priorityData: Object.entries(priorityMap).map(([label, count]) => ({ label, count })),
        byStatus,
        // Feed
        recentActivity: recentActivity.slice(0, 8),
        // Upcoming Interviews
        upcomingInterviews: upcomingInterviews.map(i => ({
          _id: i._id,
          company: i.company,
          jobTitle: i.jobTitle,
          round: i.round,
          date: i.date,
          time: i.time,
          platform: i.platform,
        })),
        // AI Summary
        aiSummary,
      },
    });
  } catch (err) {
    next(err);
  }
};
