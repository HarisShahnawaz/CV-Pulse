import mongoose from 'mongoose';

const applicationSchema = new mongoose.Schema(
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
    },
    contactId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Contact',
      required: true,
    },
    role: { type: String, required: true, trim: true },
    subject: { type: String, required: true, trim: true },
    coverLetter: { type: String, default: '' },
    status: {
      type: String,
      enum: ['draft', 'sending', 'sent', 'failed'],
      default: 'draft',
      index: true,
    },
    gmailMessageId: { type: String, default: '' },
    error: { type: String, default: '' },
    sentAt: { type: Date },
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

applicationSchema.index({ userId: 1, contactId: 1, role: 1 }, { unique: true });

export const Application = mongoose.model('Application', applicationSchema);
