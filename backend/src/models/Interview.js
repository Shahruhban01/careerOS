import mongoose from 'mongoose';

const INTERVIEW_ROUNDS = ['HR', 'Technical', 'System Design', 'OA', 'Manager', 'Culture Fit', 'Group Discussion', 'Case Study', 'Other'];
const INTERVIEW_RESULTS = ['Pending', 'Passed', 'Failed', 'No Show', 'Cancelled', 'Rescheduled'];
const INTERVIEW_PLATFORMS = ['Google Meet', 'Zoom', 'Microsoft Teams', 'Phone', 'In-Person', 'HackerRank', 'CoderPad', 'LeetCode', 'Other'];

const codingProblemSchema = new mongoose.Schema({
  title: { type: String, trim: true },
  difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard', ''], default: '' },
  link: { type: String, trim: true, default: '' },
  solved: { type: Boolean, default: false },
  notes: { type: String, default: '' },
}, { _id: true });

const questionSchema = new mongoose.Schema({
  question: { type: String, trim: true },
  answer: { type: String, trim: true, default: '' },
  category: { type: String, enum: ['Behavioural', 'Technical', 'System Design', 'HR', 'Other', ''], default: '' },
}, { _id: true });

const interviewSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  job: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'JobApplication',
    default: null,
  },

  // ── Core Info ──────────────────────────────────────────────────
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
    enum: INTERVIEW_ROUNDS,
    required: [true, 'Interview round is required'],
    default: 'HR',
  },
  roundNumber: {
    type: Number,
    default: 1,
  },

  // ── Schedule ──────────────────────────────────────────────────
  date: {
    type: Date,
    required: [true, 'Interview date is required'],
  },
  duration: {
    type: Number, // minutes
    default: 60,
  },
  platform: {
    type: String,
    enum: INTERVIEW_PLATFORMS,
    default: 'Google Meet',
  },
  meetingLink: {
    type: String,
    trim: true,
    default: '',
  },

  // ── People ─────────────────────────────────────────────────────
  interviewer: {
    name: { type: String, trim: true, default: '' },
    role: { type: String, trim: true, default: '' },
    linkedin: { type: String, trim: true, default: '' },
  },

  // ── Content ───────────────────────────────────────────────────
  questions: [questionSchema],
  codingProblems: [codingProblemSchema],

  // ── Outcome ───────────────────────────────────────────────────
  result: {
    type: String,
    enum: INTERVIEW_RESULTS,
    default: 'Pending',
  },
  feedback: {
    type: String,
    trim: true,
    default: '',
  },
  selfRating: {
    type: Number,
    min: 1,
    max: 5,
    default: null,
  },

  // ── Notes ─────────────────────────────────────────────────────
  notes: {
    type: String,
    trim: true,
    default: '',
  },
  reminderSent: {
    type: Boolean,
    default: false,
  },
}, {
  timestamps: true,
});

interviewSchema.index({ user: 1, date: 1 });
interviewSchema.index({ user: 1, company: 1 });

const Interview = mongoose.model('Interview', interviewSchema);
export { INTERVIEW_ROUNDS, INTERVIEW_RESULTS, INTERVIEW_PLATFORMS };
export default Interview;
