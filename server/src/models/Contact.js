import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reason: { type: String, trim: true, default: '' },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const contactSchema = new mongoose.Schema(
  {
    companyName: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    hrEmail: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    website: { type: String, trim: true, default: '' },
    careersUrl: { type: String, trim: true, default: '' },
    sourceUrl: { type: String, required: true, trim: true },
    roleTags: { type: [String], default: [] },
    notes: { type: String, trim: true, default: '' },
    status: {
      type: String,
      enum: ['pending', 'active', 'bounced', 'opted_out'],
      default: 'pending',
      index: true,
    },
    checkResult: {
      type: String,
      enum: ['', 'found', 'not found', 'dead domain'],
      default: '',
    },
    reports: { type: [reportSchema], default: [] },
    lastVerifiedAt: { type: Date },
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    createdAt: { type: Date, default: Date.now },
  },
  {
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

contactSchema.index({ city: 1, status: 1 });
contactSchema.index({ roleTags: 1 });

export const Contact = mongoose.model('Contact', contactSchema);
