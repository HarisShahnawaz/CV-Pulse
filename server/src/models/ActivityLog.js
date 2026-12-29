import mongoose from 'mongoose';

const NINETY_DAYS_SECONDS = 90 * 24 * 60 * 60;

export const ACTIVITY_TYPES = [
  'login',
  'login_failed',
  'cv_upload',
  'cv_score',
  'email_sent',
  'email_failed',
  'admin_approve',
  'admin_reject',
  'admin_opt_out',
  'admin_dismiss_reports',
  'admin_edit_contact',
  'admin_delete_contact',
  'admin_role_change',
  'admin_suspend_user',
  'admin_restore_user',
  'admin_feedback_resolve',
];

const activityLogSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ACTIVITY_TYPES,
    required: true,
    index: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    index: true,
  },
  userEmail: {
    type: String,
    lowercase: true,
    trim: true,
    default: '',
    index: true,
  },
  result: {
    type: String,
    enum: ['success', 'failed'],
    default: 'success',
  },
  ipAddress: {
    type: String,
    trim: true,
    default: undefined,
  },
  device: {
    type: {
      deviceType: { type: String, enum: ['mobile', 'tablet', 'desktop'] },
      os: { type: String },
      browser: { type: String },
    },
    default: undefined,
  },
  meta: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

activityLogSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: NINETY_DAYS_SECONDS }
);
activityLogSchema.index({ type: 1, createdAt: -1 });

export const ActivityLog = mongoose.model('ActivityLog', activityLogSchema);
