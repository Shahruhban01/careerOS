import mongoose from 'mongoose';

const interviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    jobApplication: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'JobApplication',
      default: null,
    },
    company: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
    },
    jobTitle: {
      type: String,
      trim: true,
      default: '',
    },
    round: {
      type: String,
      required: [true, 'Round name/type is required'],
      trim: true,
    },
    date: {
      type: Date,
      required: [true, 'Interview date is required'],
    },
    time: {
      type: String,
      trim: true,
      default: '',
    },
    platform: {
      type: String,
      trim: true,
      default: 'Google Meet',
    },
    interviewer: {
      type: String,
      trim: true,
      default: '',
    },
    questions: {
      type: [String],
      default: [],
    },
    codingProblems: {
      type: [String],
      default: [],
    },
    feedback: {
      type: String,
      trim: true,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    result: {
      type: String,
      enum: ['Scheduled', 'Passed', 'Failed', 'Cancelled', 'Pending'],
      default: 'Scheduled',
    },
  },
  {
    timestamps: true,
  }
);

interviewSchema.index({ user: 1, date: 1 });
interviewSchema.index({ user: 1, company: 1 });

const Interview = mongoose.model('Interview', interviewSchema);
export default Interview;
