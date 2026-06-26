import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: [true, 'Document name is required'],
      trim: true,
      maxlength: [100, 'Document name cannot exceed 100 characters'],
    },
    category: {
      type: String,
      required: [true, 'Document category is required'],
      enum: [
        'Resume',
        'Offer Letter',
        'Payslip',
        'Certificates',
        'Degree',
        'Aadhaar',
        'PAN',
        'Assignments'
      ],
    },
    filename: {
      type: String,
      required: true,
    },
    originalName: {
      type: String,
      required: true,
    },
    mimetype: {
      type: String,
      required: true,
    },
    size: {
      type: Number,
      required: true,
    },
    fileData: {
      type: Buffer,
      required: true,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Index for fast user-based queries
documentSchema.index({ user: 1, category: 1, createdAt: -1 });

const Document = mongoose.model('Document', documentSchema);
export default Document;
