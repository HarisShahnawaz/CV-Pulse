import mongoose from 'mongoose';

const parsedEducationSchema = new mongoose.Schema(
  {
    degree: { type: String, default: '' },
    institution: { type: String, default: '' },
    year: { type: String, default: '' },
    grade: { type: String, default: '' },
  },
  { _id: false }
);

const parsedExperienceSchema = new mongoose.Schema(
  {
    title: { type: String, default: '' },
    company: { type: String, default: '' },
    duration: { type: String, default: '' },
    highlights: { type: [String], default: [] },
  },
  { _id: false }
);

const parsedProjectSchema = new mongoose.Schema(
  {
    name: { type: String, default: '' },
    tech: { type: [String], default: [] },
    description: { type: String, default: '' },
    link: { type: String, default: '' },
  },
  { _id: false }
);

const parsedResumeSchema = new mongoose.Schema(
  {
    summary: { type: String, default: '' },
    skills: { type: [String], default: [] },
    education: { type: [parsedEducationSchema], default: [] },
    experience: { type: [parsedExperienceSchema], default: [] },
    projects: { type: [parsedProjectSchema], default: [] },
    certifications: { type: [String], default: [] },
    links: { type: [String], default: [] },
  },
  { _id: false }
);

const resumeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    filename: { type: String, required: true, trim: true },
    mimeType: { type: String, required: true },
    gridFsFileId: {
      type: mongoose.Schema.Types.ObjectId,
      select: false,
    },
    filePath: { type: String, default: '', select: false },
    rawText: { type: String, required: true, select: false },
    parsed: { type: parsedResumeSchema, default: () => ({}) },
    isPrimary: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
  },
  {
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        delete ret.gridFsFileId;
        delete ret.filePath;
        delete ret.rawText;
        return ret;
      },
    },
  }
);

export const Resume = mongoose.model('Resume', resumeSchema);
