import User from '../models/User.js';
import JobApplication from '../models/JobApplication.js';
import Interview from '../models/Interview.js';
import Resume from '../models/Resume.js';

// ── List All Users ─────────────────────────────────────────────────────────
export const getUsers = async (req, res, next) => {
  try {
    const users = await User.find()
      .select('email profile.name role createdAt isVerified')
      .sort({ createdAt: -1 });

    res.status(200).json({
      status: 'success',
      results: users.length,
      data: { users },
    });
  } catch (err) {
    next(err);
  }
};

// ── System-Wide Stats ──────────────────────────────────────────────────────
export const getSystemStats = async (req, res, next) => {
  try {
    const [totalUsers, totalApplications, totalInterviews, totalResumes] = await Promise.all([
      User.countDocuments(),
      JobApplication.countDocuments(),
      Interview.countDocuments(),
      Resume.countDocuments(),
    ]);

    res.status(200).json({
      status: 'success',
      data: {
        stats: {
          totalUsers,
          totalApplications,
          totalInterviews,
          totalResumes,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

// ── Recent Activity Logs (Simulated) ───────────────────────────────────────
export const getLogs = async (req, res, next) => {
  try {
    // Pull the 20 most recent applications as an activity log proxy
    const recentActivity = await JobApplication.find()
      .sort({ createdAt: -1 })
      .limit(20)
      .populate('user', 'email profile.name')
      .select('company jobTitle status createdAt user');

    const logs = recentActivity.map(a => ({
      _id: a._id,
      action: `${a.user?.profile?.name || a.user?.email || 'User'} added "${a.jobTitle}" at ${a.company}`,
      status: a.status,
      timestamp: a.createdAt,
    }));

    res.status(200).json({
      status: 'success',
      results: logs.length,
      data: { logs },
    });
  } catch (err) {
    next(err);
  }
};
