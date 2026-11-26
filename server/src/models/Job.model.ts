import mongoose, { Document, Schema, Model } from 'mongoose';

export type EmploymentType =
  | 'full-time'
  | 'part-time'
  | 'contract'
  | 'internship'
  | 'temporary';

export type ExperienceLevel =
  | 'entry'
  | 'mid'
  | 'senior'
  | 'lead'
  | 'executive';

export type EducationLevel =
  | 'none'
  | 'high_school'
  | 'bachelor'
  | 'master'
  | 'doctorate';

export type JobStatus = 'draft' | 'published' | 'paused' | 'closed';

export interface IApplicationQuestion {
  id: string;
  question: string;
  type: 'text' | 'boolean' | 'select' | 'number';
  required: boolean;
  options?: string[];
}

export interface IJobScreeningWeights {
  skills: number;
  experience: number;
  projects: number;
  education: number;
  preferredSkills: number;
}

export interface IPipelineStage {
  id: string;
  name: string;
  color?: string;
  isDefault?: boolean;
  order: number;
}

export const DEFAULT_PIPELINE_STAGES: IPipelineStage[] = [
  { id: 'applied', name: 'Applied', color: '#77717F', isDefault: true, order: 0 },
  { id: 'screening', name: 'Screening', color: '#38BDF8', isDefault: true, order: 1 },
  { id: 'shortlisted', name: 'Shortlisted', color: '#FF6B02', isDefault: true, order: 2 },
  { id: 'interview', name: 'Interview', color: '#A855F7', isDefault: true, order: 3 },
  { id: 'selected', name: 'Selected', color: '#22C55E', isDefault: true, order: 4 },
  { id: 'rejected', name: 'Rejected', color: '#EF4444', isDefault: true, order: 5 },
];

export interface IJob extends Document {
  workspaceId: mongoose.Types.ObjectId;
  title: string;
  slug: string;
  department: string;
  description: string;
  responsibilities: string[];
  requiredSkills: string[];
  preferredSkills: string[];
  location: string;
  isRemote: boolean;
  workplaceType: 'remote' | 'hybrid' | 'on-site';
  vacancies: number;
  deadline?: Date;
  employmentType: EmploymentType;
  experienceLevel: ExperienceLevel;
  yearsExperience: {
    min: number;
    max?: number;
  };
  educationLevel: EducationLevel;
  salary?: {
    min: number;
    max: number;
    currency: string;
    period: 'yearly' | 'monthly' | 'hourly';
    isNegotiable: boolean;
  };
  screeningWeights: IJobScreeningWeights;
  applicationQuestions: IApplicationQuestion[];
  pipelineStages: IPipelineStage[];
  status: JobStatus;
  applicationsCount: number;
  viewsCount: number;
  createdBy: mongoose.Types.ObjectId;
  publishedAt?: Date;
  closedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ApplicationQuestionSchema = new Schema<IApplicationQuestion>(
  {
    id: { type: String, required: true },
    question: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['text', 'boolean', 'select', 'number'],
      default: 'text',
    },
    required: { type: Boolean, default: false },
    options: [{ type: String, trim: true }],
  },
  { _id: false }
);

const PipelineStageSchema = new Schema<IPipelineStage>(
  {
    id: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    color: { type: String, default: '#FF6B02' },
    isDefault: { type: Boolean, default: false },
    order: { type: Number, required: true },
  },
  { _id: false }
);

const JobSchema = new Schema<IJob>(
  {
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    department: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    description: {
      type: String,
      required: true,
    },
    responsibilities: [{ type: String, trim: true }],
    requiredSkills: [{ type: String, trim: true, index: true }],
    preferredSkills: [{ type: String, trim: true }],
    location: {
      type: String,
      required: true,
      trim: true,
    },
    isRemote: {
      type: Boolean,
      default: false,
      index: true,
    },
    workplaceType: {
      type: String,
      enum: ['remote', 'hybrid', 'on-site'],
      default: 'remote',
      index: true,
    },
    vacancies: {
      type: Number,
      default: 1,
      min: 1,
    },
    deadline: {
      type: Date,
    },
    employmentType: {
      type: String,
      enum: ['full-time', 'part-time', 'contract', 'internship', 'temporary'],
      default: 'full-time',
      index: true,
    },
    experienceLevel: {
      type: String,
      enum: ['entry', 'mid', 'senior', 'lead', 'executive'],
      default: 'mid',
      index: true,
    },
    yearsExperience: {
      min: { type: Number, default: 0, min: 0 },
      max: { type: Number, min: 0 },
    },
    educationLevel: {
      type: String,
      enum: ['none', 'high_school', 'bachelor', 'master', 'doctorate'],
      default: 'bachelor',
    },
    salary: {
      min: { type: Number, default: 0 },
      max: { type: Number, default: 0 },
      currency: { type: String, default: 'USD' },
      period: {
        type: String,
        enum: ['yearly', 'monthly', 'hourly'],
        default: 'yearly',
      },
      isNegotiable: { type: Boolean, default: true },
    },
    screeningWeights: {
      skills: { type: Number, default: 35 },
      experience: { type: Number, default: 25 },
      projects: { type: Number, default: 20 },
      education: { type: Number, default: 10 },
      preferredSkills: { type: Number, default: 10 },
    },
    applicationQuestions: [ApplicationQuestionSchema],
    pipelineStages: {
      type: [PipelineStageSchema],
      default: DEFAULT_PIPELINE_STAGES,
    },
    status: {
      type: String,
      enum: ['draft', 'published', 'paused', 'closed'],
      default: 'draft',
      index: true,
    },
    applicationsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    viewsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    publishedAt: {
      type: Date,
    },
    closedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for high-performance querying
JobSchema.index({ workspaceId: 1, status: 1, createdAt: -1 });
JobSchema.index({ status: 1, createdAt: -1 });
JobSchema.index(
  {
    title: 'text',
    department: 'text',
    description: 'text',
    requiredSkills: 'text',
    location: 'text',
  },
  {
    weights: {
      title: 10,
      requiredSkills: 6,
      department: 4,
      location: 2,
      description: 1,
    },
  }
);

export const Job: Model<IJob> =
  mongoose.models.Job || mongoose.model<IJob>('Job', JobSchema);
