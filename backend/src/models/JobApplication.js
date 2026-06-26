import mongoose from 'mongoose';

const PIPELINE_STAGES = [
  'Wishlist',
  'Saved',
  'Applied',
  'Viewed',
  'Callback',
  'OA',
  'HR',
  'Technical',
  'Manager',
  'Offer',
  'Joined',
  'Rejected',
];

const jobApplicationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // ── Core Info ──────────────────────────────────────────────────
    company: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      maxlength: [100, 'Company name too long'],
    },
    jobTitle: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
      maxlength: [150, 'Job title too long'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },

    // ── Location & Logistics ───────────────────────────────────────
    location: {
      type: String,
      trim: true,
      default: '',
    },
    locationType: {
      type: String,
      enum: ['Remote', 'Hybrid', 'Onsite', ''],
      default: '',
    },
    platform: {
      type: String,
      trim: true,
      default: '',
    },
    jobUrl: {
      type: String,
      trim: true,
      default: '',
    },

    // ── Company Details ────────────────────────────────────────────
    industry: {
      type: String,
      trim: true,
      default: '',
    },
    companyType: {
      type: String,
      enum: ['Startup', 'MNC', 'SME', 'Product', 'Service', 'Government', 'NGO', ''],
      default: '',
    },

    // ── Compensation ───────────────────────────────────────────────
    salaryMin: {
      type: Number,
      default: null,
    },
    salaryMax: {
      type: Number,
      default: null,
    },
    salaryCurrency: {
      type: String,
      default: 'USD',
    },

    // ── Requirements ───────────────────────────────────────────────
    experienceRequired: {
      type: String,
      trim: true,
      default: '',
    },

    // ── Documents ─────────────────────────────────────────────────
    resumeUsed: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resume',
      default: null,
    },
    coverLetter: {
      type: String,
      trim: true,
      default: '',
    },

    // ── Pipeline ──────────────────────────────────────────────────
    status: {
      type: String,
      enum: PIPELINE_STAGES,
      default: 'Wishlist',
    },

    // ── Metadata ──────────────────────────────────────────────────
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Dream'],
      default: 'Medium',
    },
    appliedDate: {
      type: Date,
      default: null,
    },
    deadline: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    tags: {
      type: [String],
      default: [],
    },

    // ── History ───────────────────────────────────────────────────
    statusHistory: [
      {
        status: String,
        changedAt: { type: Date, default: Date.now },
        note: String,
      },
    ],
  },
  {
    timestamps: true,
  }
);

jobApplicationSchema.index({ user: 1, status: 1 });
jobApplicationSchema.index({ user: 1, createdAt: -1 });

const JobApplication = mongoose.model('JobApplication', jobApplicationSchema);
export { PIPELINE_STAGES };
export default JobApplication;
