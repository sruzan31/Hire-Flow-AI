import mongoose, { Document, Schema } from 'mongoose';

export type ParsingStatus =
  | 'uploaded'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'manual_review_required';

export interface IParsedConfidenceField {
  value: string;
  confidence: number;
}

export interface IParsedExperience {
  title: string;
  company: string;
  location?: string;
  startDate?: string;
  endDate?: string;
  isCurrent?: boolean;
  bullets?: string[];
}

export interface IParsedEducation {
  institution: string;
  degree?: string;
  fieldOfStudy?: string;
  graduationYear?: number;
  gpa?: string;
}

export interface IParsedProject {
  name: string;
  description: string;
  technologies?: string[];
  url?: string;
}

export interface IParsedCertification {
  name: string;
  issuer?: string;
  year?: number;
}

export interface IParsedLinks {
  linkedIn?: string;
  gitHub?: string;
  portfolio?: string;
}

export interface IParsedData {
  name: IParsedConfidenceField;
  email: IParsedConfidenceField;
  phone: IParsedConfidenceField;
  location: IParsedConfidenceField;
  skills: string[];
  experience: IParsedExperience[];
  education: IParsedEducation[];
  projects: IParsedProject[];
  certifications: IParsedCertification[];
  links: IParsedLinks;
}

export interface IParsedResume extends Document {
  candidateId?: mongoose.Types.ObjectId;
  workspaceId?: mongoose.Types.ObjectId;
  applicationId?: mongoose.Types.ObjectId;
  fileUrl: string;
  originalFilename: string;
  storedFilename: string;
  fileSize: number;
  mimeType: string;
  fileHash: string;
  status: ParsingStatus;
  statusMessage?: string;
  pageCount: number;
  wordCount: number;
  charCount: number;
  rawText: string;
  parsedData: IParsedData;
  uncertainFields: string[];
  processingTimeMs: number;
  manuallyEdited: boolean;
  editedAt?: Date;
  editedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const ParsedResumeSchema = new Schema<IParsedResume>(
  {
    candidateId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: 'Workspace',
      index: true,
    },
    applicationId: {
      type: Schema.Types.ObjectId,
      ref: 'Application',
      index: true,
    },
    fileUrl: {
      type: String,
      required: true,
    },
    originalFilename: {
      type: String,
      required: true,
    },
    storedFilename: {
      type: String,
      required: true,
    },
    fileSize: {
      type: Number,
      required: true,
    },
    mimeType: {
      type: String,
      required: true,
    },
    fileHash: {
      type: String,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['uploaded', 'processing', 'completed', 'failed', 'manual_review_required'],
      default: 'uploaded',
      index: true,
    },
    statusMessage: {
      type: String,
      default: '',
    },
    pageCount: {
      type: Number,
      default: 1,
    },
    wordCount: {
      type: Number,
      default: 0,
    },
    charCount: {
      type: Number,
      default: 0,
    },
    rawText: {
      type: String,
      default: '',
    },
    parsedData: {
      name: {
        value: { type: String, default: '' },
        confidence: { type: Number, default: 0 },
      },
      email: {
        value: { type: String, default: '' },
        confidence: { type: Number, default: 0 },
      },
      phone: {
        value: { type: String, default: '' },
        confidence: { type: Number, default: 0 },
      },
      location: {
        value: { type: String, default: '' },
        confidence: { type: Number, default: 0 },
      },
      skills: {
        type: [String],
        default: [],
      },
      experience: [
        {
          title: { type: String, default: '' },
          company: { type: String, default: '' },
          location: { type: String, default: '' },
          startDate: { type: String, default: '' },
          endDate: { type: String, default: '' },
          isCurrent: { type: Boolean, default: false },
          bullets: { type: [String], default: [] },
        },
      ],
      education: [
        {
          institution: { type: String, default: '' },
          degree: { type: String, default: '' },
          fieldOfStudy: { type: String, default: '' },
          graduationYear: { type: Number },
          gpa: { type: String, default: '' },
        },
      ],
      projects: [
        {
          name: { type: String, default: '' },
          description: { type: String, default: '' },
          technologies: { type: [String], default: [] },
          url: { type: String, default: '' },
        },
      ],
      certifications: [
        {
          name: { type: String, default: '' },
          issuer: { type: String, default: '' },
          year: { type: Number },
        },
      ],
      links: {
        linkedIn: { type: String, default: '' },
        gitHub: { type: String, default: '' },
        portfolio: { type: String, default: '' },
      },
    },
    uncertainFields: {
      type: [String],
      default: [],
    },
    processingTimeMs: {
      type: Number,
      default: 0,
    },
    manuallyEdited: {
      type: Boolean,
      default: false,
    },
    editedAt: {
      type: Date,
    },
    editedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for duplicate detection
ParsedResumeSchema.index({ fileHash: 1, candidateId: 1 });

export const ParsedResume = mongoose.model<IParsedResume>('ParsedResume', ParsedResumeSchema);
