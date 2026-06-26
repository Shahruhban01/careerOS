import Settings from '../models/Settings.js';
import JobApplication from '../models/JobApplication.js';
import Interview from '../models/Interview.js';
import Resume from '../models/Resume.js';
import Document from '../models/Document.js';
import Company from '../models/Company.js';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';

// ── Get or Create Settings ────────────────────────────────────────────────────
export const getSettings = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    let settings = await Settings.findOne({ user: userId });

    if (!settings) {
      settings = await Settings.create({ user: userId });
    }

    res.status(200).json({ status: 'success', data: { settings } });
  } catch (err) {
    next(err);
  }
};

// ── Update Settings ───────────────────────────────────────────────────────────
export const updateSettings = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const { notifications, ai, appearance, general } = req.body;

    let settings = await Settings.findOne({ user: userId });
    if (!settings) {
      settings = await Settings.create({ user: userId });
    }

    if (notifications) settings.notifications = { ...settings.notifications.toObject(), ...notifications };
    if (ai) settings.ai = { ...settings.ai.toObject(), ...ai };
    if (appearance) settings.appearance = { ...settings.appearance.toObject(), ...appearance };
    if (general) settings.general = { ...settings.general.toObject(), ...general };

    await settings.save();

    res.status(200).json({ status: 'success', data: { settings } });
  } catch (err) {
    next(err);
  }
};

// ── Export All User Data ──────────────────────────────────────────────────────
export const exportData = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;

    const [applications, interviews, resumes, documents, companies, settings] = await Promise.all([
      JobApplication.find({ user: userId }).lean(),
      Interview.find({ user: userId }).lean(),
      Resume.find({ user: userId }).select('-fileData').lean(),
      Document.find({ user: userId }).select('-fileData').lean(),
      Company.find({ user: userId }).lean(),
      Settings.findOne({ user: userId }).lean(),
    ]);

    const exportPayload = {
      exportedAt: new Date().toISOString(),
      applications,
      interviews,
      resumes: resumes.map(r => ({ ...r, note: 'Binary file data excluded from export' })),
      documents: documents.map(d => ({ ...d, note: 'Binary file data excluded from export' })),
      companies,
      settings,
    };

    res.status(200).json({ status: 'success', data: exportPayload });
  } catch (err) {
    next(err);
  }
};

// ── Delete Account ────────────────────────────────────────────────────────────
export const deleteAccount = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;

    // Delete all user data
    await Promise.all([
      JobApplication.deleteMany({ user: userId }),
      Interview.deleteMany({ user: userId }),
      Resume.deleteMany({ user: userId }),
      Document.deleteMany({ user: userId }),
      Company.deleteMany({ user: userId }),
      Settings.deleteOne({ user: userId }),
      User.deleteOne({ _id: userId }),
    ]);

    res.status(200).json({ status: 'success', message: 'Account and all associated data deleted.' });
  } catch (err) {
    next(err);
  }
};
