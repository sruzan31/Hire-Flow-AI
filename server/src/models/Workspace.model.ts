import mongoose, { Document, Schema, Model } from 'mongoose';

export interface IScreeningWeights {
  skills: number;
  experience: number;
  projects: number;
  education: number;
  preferredSkills: number;
}

export interface IWorkspace extends Document {
  name: string;
  slug: string;
  companyName: string;
  logoUrl?: string;
  website?: string;
  industry?: string;
  companySize?: string;
  location?: string;
  ownerId: mongoose.Types.ObjectId;
  plan: 'free' | 'starter' | 'growth' | 'business' | 'professional' | 'enterprise';
  billingCycle?: 'monthly' | 'yearly';
  defaultScreeningWeights: IScreeningWeights;
  settings: {
    allowMemberInvites: boolean;
    careerPageEnabled: boolean;
    emailNotificationOnApplication: boolean;
  };
  createdAt: Date;
  updatedAt: Date;
}

const WorkspaceSchema = new Schema<IWorkspace>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    companyName: {
      type: String,
      required: true,
      trim: true,
    },
    logoUrl: {
      type: String,
      default: '',
    },
    website: {
      type: String,
      default: '',
    },
    industry: {
      type: String,
      default: 'Technology',
    },
    companySize: {
      type: String,
      default: '11-50',
    },
    location: {
      type: String,
      default: '',
    },
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    plan: {
      type: String,
      enum: ['free', 'starter', 'growth', 'business', 'professional', 'enterprise'],
      default: 'growth',
    },
    billingCycle: {
      type: String,
      enum: ['monthly', 'yearly'],
      default: 'monthly',
    },
    defaultScreeningWeights: {
      skills: { type: Number, default: 35 },
      experience: { type: Number, default: 25 },
      projects: { type: Number, default: 20 },
      education: { type: Number, default: 10 },
      preferredSkills: { type: Number, default: 10 },
    },
    settings: {
      allowMemberInvites: { type: Boolean, default: true },
      careerPageEnabled: { type: Boolean, default: true },
      emailNotificationOnApplication: { type: Boolean, default: true },
    },
  },
  {
    timestamps: true,
  }
);

export const Workspace: Model<IWorkspace> =
  mongoose.models.Workspace || mongoose.model<IWorkspace>('Workspace', WorkspaceSchema);
