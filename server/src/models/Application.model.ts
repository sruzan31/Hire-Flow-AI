import mongoose, { Document, Schema, Model } from 'mongoose';

export type ApplicationStage =
  | 'applied'
  | 'screening'
  | 'shortlisted'
  | 'interview'
  | 'selected'
  | 'rejected'
  | 'withdrawn'
  | (string & {});

export interface ICustomAnswer {
  questionId: string;
  question: string;
  answer: string | number | boolean;
}

export interface IInternalNote {
  _id?: mongoose.Types.ObjectId;
  authorId: mongoose.Types.ObjectId;
  authorName: string;
  note: string;
  createdAt: Date;
}

export interface IStatusTimelineItem {
  stage: ApplicationStage;
  timestamp: Date;
  note?: string;
}

export interface IActivityTimelineItem {
  action: string;
  performedBy?: mongoose.Types.ObjectId;
  performerName?: string;
  timestamp: Date;
  details: string;
  metadata?: Record<string, any>;
}

export interface IApplication extends Document {
  jobId: mongoose.Types.ObjectId;
  workspaceId: mongoose.Types.ObjectId;
  candidateId: mongoose.Types.ObjectId;
  candidateName: string;
  candidateEmail: string;
  candidatePhone?: string;
  resumeUrl: string;
  resumeFilename: string;
  resumeParsedText?: string;
  parsedResumeId?: mongoose.Types.ObjectId;
  skills: string[];
  experienceYears?: number;
  portfolioUrl?: string;
  linkedInUrl?: string;
  gitHubUrl?: string;
  education?: {
    degree?: string;
    institution?: string;
    fieldOfStudy?: string;
    graduationYear?: number;
  };
  customAnswers: ICustomAnswer[];
  status: ApplicationStage;
  statusTimeline: IStatusTimelineItem[];
  activityTimeline: IActivityTimelineItem[];
  internalNotes: IInternalNote[];
  tags: string[];
  assignedTo?: mongoose.Types.ObjectId;
  aiScore?: number;
  aiRecommendation?: string;
  submittedAt: Date;
  updatedAt: Date;
}

const CustomAnswerSchema = new Schema<ICustomAnswer>(
  {
    questionId: { type: String, required: true },
    question: { type: String, required: true },
    answer: { type: Schema.Types.Mixed, required: true },
  },
  { _id: false }
);

const InternalNoteSchema = new Schema<IInternalNote>(
  {
    authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    authorName: { type: String, required: true },
    note: { type: String, required: true, trim: true },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

const StatusTimelineSchema = new Schema<IStatusTimelineItem>(
  {
    stage: {
      type: String,
      required: true,
    },
    timestamp: { type: Date, default: Date.now },
    note: { type: String, default: '' },
  },
  { _id: false }
);

const ActivityTimelineSchema = new Schema<IActivityTimelineItem>(
  {
    action: { type: String, required: true },
    performedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    performerName: { type: String, default: 'System' },
    timestamp: { type: Date, default: Date.now },
    details: { type: String, required: true },
    metadata: { type: Schema.Types.Mixed },
  },
  { _id: false }
);

const ApplicationSchema = new Schema<IApplication>(
  {
    jobId: {
      type: Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
      index: true,
    },
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
      index: true,
    },
    candidateId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    candidateName: {
      type: String,
      required: true,
      trim: true,
    },
    candidateEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    candidatePhone: {
      type: String,
      default: '',
    },
    resumeUrl: {
      type: String,
      required: true,
    },
    resumeFilename: {
      type: String,
      required: true,
    },
    resumeParsedText: {
      type: String,
      select: false, // Internal text parsed from PyMuPDF
    },
    parsedResumeId: {
      type: Schema.Types.ObjectId,
      ref: 'ParsedResume',
      index: true,
    },
    skills: [{ type: String, trim: true }],
    experienceYears: {
      type: Number,
      default: 0,
      min: 0,
    },
    portfolioUrl: { type: String, default: '' },
    linkedInUrl: { type: String, default: '' },
    gitHubUrl: { type: String, default: '' },
    education: {
      degree: { type: String, default: '' },
      institution: { type: String, default: '' },
      fieldOfStudy: { type: String, default: '' },
      graduationYear: { type: Number },
    },
    customAnswers: [CustomAnswerSchema],
    status: {
      type: String,
      default: 'applied',
      index: true,
    },
    statusTimeline: [StatusTimelineSchema],
    activityTimeline: [ActivityTimelineSchema],
    internalNotes: [InternalNoteSchema],
    tags: [{ type: String, trim: true, index: true }],
    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    aiScore: {
      type: Number,
      min: 0,
      max: 100,
    },
    aiRecommendation: {
      type: String,
    },
    submittedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound unique index prevents duplicate applications for the same job by the same candidate
ApplicationSchema.index({ jobId: 1, candidateId: 1 }, { unique: true });

// Compound index for fast recruiter queries
ApplicationSchema.index({ workspaceId: 1, status: 1, submittedAt: -1 });

export const Application: Model<IApplication> =
  mongoose.models.Application ||
  mongoose.model<IApplication>('Application', ApplicationSchema);
