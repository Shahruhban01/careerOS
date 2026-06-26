import mongoose from 'mongoose';

const settingsSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },

    // ── Notifications ───────────────────────────────────────────────
    notifications: {
      interviewReminders: { type: Boolean, default: true },
      followUpReminders: { type: Boolean, default: true },
      trendingJobs: { type: Boolean, default: true },
      aiSuggestions: { type: Boolean, default: true },
      systemNotifications: { type: Boolean, default: true },
    },

    // ── AI Configuration ────────────────────────────────────────────
    ai: {
      model: { type: String, default: 'gemini-3.1-flash-lite' },
      apiKey: { type: String, default: '' },
    },

    // ── Appearance ──────────────────────────────────────────────────
    appearance: {
      theme: { type: String, enum: ['light', 'dark', 'system'], default: 'dark' },
      compactMode: { type: Boolean, default: false },
    },

    // ── General ─────────────────────────────────────────────────────
    general: {
      defaultCurrency: { type: String, default: 'USD' },
      timezone: { type: String, default: 'UTC' },
    },
  },
  { timestamps: true }
);

const Settings = mongoose.model('Settings', settingsSchema);
export default Settings;
