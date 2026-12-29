import mongoose from 'mongoose';

const educationSchema = new mongoose.Schema(
  {
    degree: { type: String, trim: true, default: '' },
    university: { type: String, trim: true, default: '' },
    cgpa: { type: Number, min: 0 },
    cgpaScale: { type: Number, enum: [4, 5, 100], default: 4 },
    graduationYear: { type: Number },
  },
  { _id: false }
);

const gmailSchema = new mongoose.Schema(
  {
    connected: { type: Boolean, default: false },
    refreshTokenEnc: { type: String, select: false },
    connectedAt: { type: Date },
  },
  { _id: false }
);

const sendQuotaSchema = new mongoose.Schema(
  {
    date: { type: String, default: '' },
    count: { type: Number, default: 0 },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    googleId: { type: String, required: true, unique: true },
    avatar: { type: String, default: '' },
    targetRole: { type: String, trim: true, default: '' },
    preferredCities: { type: [String], default: [] },
    education: { type: educationSchema, default: () => ({}) },
    experienceYears: { type: Number, default: 0, min: 0 },
    skills: { type: [String], default: [] },
    gmail: { type: gmailSchema, default: () => ({}) },
    sendQuota: { type: sendQuotaSchema, default: () => ({}) },
    role: {
      type: String,
      enum: ['user', 'moderator', 'super_admin'],
      default: 'user',
    },
    status: {
      type: String,
      enum: ['active', 'suspended'],
      default: 'active',
      index: true,
    },
    lastActiveAt: { type: Date, default: Date.now },
    lastLoginDevice: {
      type: {
        deviceType: { type: String, enum: ['mobile', 'tablet', 'desktop'] },
        os: { type: String },
        browser: { type: String },
        at: { type: Date },
      },
      default: undefined,
    },
    hiddenContacts: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: 'Contact',
      default: [],
    },
    createdAt: { type: Date, default: Date.now },
  },
  {
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        if (ret.gmail) {
          delete ret.gmail.refreshTokenEnc;
        }
        return ret;
      },
    },
  }
);

export const User = mongoose.model('User', userSchema);
