import mongoose, { Document, Schema, Model } from 'mongoose';

export interface ICandidateExperience {
  title: string;
  company: string;
  location?: string;
  startDate?: string;
  endDate?: string;
  current?: boolean;
  description?: string;
}

export interface ICandidateEducation {
  institution: string;
  degree: string;
  fieldOfStudy?: string;
  graduationYear?: number;
}

export interface ICandidateProfile extends Document {
  userId: mongoose.Types.ObjectId;
  headline?: string;
  summary?: string;
  phone?: string;
  location?: string;
  portfolioUrl?: string;
  linkedInUrl?: string;
  gitHubUrl?: string;
  skills: string[];
  experience: ICandidateExperience[];
  education: ICandidateEducation[];
  resumeUrl?: string;
  resumeFilename?: string;
  createdAt: Date;
  updatedAt: Date;
}

const CandidateProfileSchema = new Schema<ICandidateProfile>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    headline: { type: String, default: '' },
    summary: { type: String, default: '' },
    phone: { type: String, default: '' },
    location: { type: String, default: '' },
    portfolioUrl: { type: String, default: '' },
    linkedInUrl: { type: String, default: '' },
    gitHubUrl: { type: String, default: '' },
    skills: [{ type: String, trim: true }],
    experience: [
      {
        title: { type: String, required: true },
        company: { type: String, required: true },
        location: { type: String, default: '' },
        startDate: { type: String, default: '' },
        endDate: { type: String, default: '' },
        current: { type: Boolean, default: false },
        description: { type: String, default: '' },
      },
    ],
    education: [
      {
        institution: { type: String, required: true },
        degree: { type: String, required: true },
        fieldOfStudy: { type: String, default: '' },
        graduationYear: { type: Number },
      },
    ],
    resumeUrl: { type: String, default: '' },
    resumeFilename: { type: String, default: '' },
  },
  {
    timestamps: true,
  }
);

export const CandidateProfile: Model<ICandidateProfile> =
  mongoose.models.CandidateProfile ||
  mongoose.model<ICandidateProfile>('CandidateProfile', CandidateProfileSchema);
