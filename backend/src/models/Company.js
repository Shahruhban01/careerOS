import mongoose from 'mongoose';

const companySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
    },
    website: {
      type: String,
      trim: true,
      default: '',
    },
    careersPage: {
      type: String,
      trim: true,
      default: '',
    },
    hiringStatus: {
      type: String,
      enum: ['Hiring', 'No Openings', 'Freeze', 'Unknown'],
      default: 'Unknown',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    recruiters: [
      {
        name: { type: String, trim: true, default: '' },
        email: { type: String, trim: true, default: '' },
        linkedIn: { type: String, trim: true, default: '' },
        notes: { type: String, trim: true, default: '' },
      }
    ],
    employees: [
      {
        name: { type: String, trim: true, default: '' },
        role: { type: String, trim: true, default: '' },
        linkedIn: { type: String, trim: true, default: '' },
        referralStatus: {
          type: String,
          enum: ['No Referral', 'Requested', 'Received', 'Follow-up Sent'],
          default: 'No Referral',
        },
      }
    ],
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate companies for a single user
companySchema.index({ user: 1, name: 1 }, { unique: true });

const Company = mongoose.model('Company', companySchema);
export default Company;
