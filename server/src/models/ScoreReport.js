import mongoose from 'mongoose';

const breakdownItemSchema = new mongoose.Schema(
  {
    category: { type: String, required: true },
    score: { type: Number, required: true, min: 0 },
    max: { type: Number, required: true, min: 1 },
    notes: { type: String, default: '' },
  },
  { _id: false }
);

const fixItemSchema = new mongoose.Schema(
  {
    priority: {
      type: String,
      enum: ['high', 'medium', 'low'],
      default: 'medium',
    },
    text: { type: String, required: true },
  },
  { _id: false }
);

const scoreReportSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    resumeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resume',
      required: true,
      index: true,
    },
    targetRole: { type: String, required: true, trim: true },
    textHash: { type: String, required: true, index: true },
    profileHash: { type: String, required: true },
    overall: { type: Number, required: true, min: 1, max: 100 },
    breakdown: { type: [breakdownItemSchema], default: [] },
    strengths: { type: [String], default: [] },
    gaps: { type: [String], default: [] },
    fixes: { type: [fixItemSchema], default: [] },
    modelUsed: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now },
  },
  {
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        delete ret.textHash;
        delete ret.profileHash;
        return ret;
      },
    },
  }
);

scoreReportSchema.index({ resumeId: 1, targetRole: 1, textHash: 1 });

export const ScoreReport = mongoose.model('ScoreReport', scoreReportSchema);
