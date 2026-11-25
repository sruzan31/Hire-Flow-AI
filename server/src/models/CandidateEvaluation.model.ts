import mongoose, { Document, Schema } from 'mongoose';

export type EvaluationStatus =
  | 'pending'
  | 'evaluating'
  | 'completed'
  | 'failed'
  | 'overridden';

export type CandidateRecommendation =
  | 'strong_match'
  | 'potential_match'
  | 'manual_review_required';

export interface ICriterionScore {
  score: number;       // 0 to 100
  weight: number;      // e.g. 35
  rationale: string;
  evidence: string[];  // Direct quotes or factual citations from resume
}

export interface ICriteriaScores {
  skills: ICriterionScore;
  experience: ICriterionScore;
  education: ICriterionScore;
  projects: ICriterionScore;
  preferredSkills: ICriterionScore;
}

export interface IEvidenceItem {
  criterion: string;
  quoteOrFact: string;
}

export interface IOverrideDetails {
  originalScore: number;
  originalRecommendation: CandidateRecommendation;
  overriddenBy: mongoose.Types.ObjectId;
  overriddenAt: Date;
  reason: string;
}

export interface ICandidateEvaluation extends Document {
  applicationId: mongoose.Types.ObjectId;
  jobId: mongoose.Types.ObjectId;
  candidateId: mongoose.Types.ObjectId;
  workspaceId: mongoose.Types.ObjectId;
  parsedResumeId?: mongoose.Types.ObjectId;
  status: EvaluationStatus;
  overallScore: number; // 0 to 100
  recommendation: CandidateRecommendation;
  weightsUsed: {
    skills: number;
    experience: number;
    education: number;
    projects: number;
    preferredSkills: number;
  };
  criteriaScores: ICriteriaScores;
  strengths: string[];
  missingRequirements: string[];
  uncertainties: string[];
  evidence: IEvidenceItem[];
  limitations: string[];
  aiModel: string;
  promptVersion: string;
  rawResponse?: string;
  errorDetails?: string;
  evaluationTimeMs: number;
  retryCount: number;
  overridden: boolean;
  overrideDetails?: IOverrideDetails;
  createdAt: Date;
  updatedAt: Date;
}

const CriterionScoreSchema = new Schema<ICriterionScore>(
  {
    score: { type: Number, default: 0, min: 0, max: 100 },
    weight: { type: Number, default: 0, min: 0, max: 100 },
    rationale: { type: String, default: '' },
    evidence: { type: [String], default: [] },
  },
  { _id: false }
);

const CandidateEvaluationSchema = new Schema<ICandidateEvaluation>(
  {
    applicationId: {
      type: Schema.Types.ObjectId,
      ref: 'Application',
      required: true,
      index: true,
    },
    jobId: {
      type: Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
      index: true,
    },
    candidateId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
      index: true,
    },
    parsedResumeId: {
      type: Schema.Types.ObjectId,
      ref: 'ParsedResume',
    },
    status: {
      type: String,
      enum: ['pending', 'evaluating', 'completed', 'failed', 'overridden'],
      default: 'pending',
      index: true,
    },
    overallScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
      index: true,
    },
    recommendation: {
      type: String,
      enum: ['strong_match', 'potential_match', 'manual_review_required'],
      default: 'manual_review_required',
      index: true,
    },
    weightsUsed: {
      skills: { type: Number, default: 35 },
      experience: { type: Number, default: 25 },
      education: { type: Number, default: 10 },
      projects: { type: Number, default: 20 },
      preferredSkills: { type: Number, default: 10 },
    },
    criteriaScores: {
      skills: { type: CriterionScoreSchema, required: true },
      experience: { type: CriterionScoreSchema, required: true },
      education: { type: CriterionScoreSchema, required: true },
      projects: { type: CriterionScoreSchema, required: true },
      preferredSkills: { type: CriterionScoreSchema, required: true },
    },
    strengths: {
      type: [String],
      default: [],
    },
    missingRequirements: {
      type: [String],
      default: [],
    },
    uncertainties: {
      type: [String],
      default: [],
    },
    evidence: [
      {
        criterion: { type: String, required: true },
        quoteOrFact: { type: String, required: true },
      },
    ],
    limitations: {
      type: [String],
      default: [
        'Evaluation is grounded strictly in evidence extracted from the provided resume.',
        'No demographic or protected characteristics are inferred.',
        'AI recommendations are advisory and designed for human recruiter review.',
      ],
    },
    aiModel: {
      type: String,
      default: 'gemini-1.5-flash',
    },
    promptVersion: {
      type: String,
      default: 'v1.0',
    },
    rawResponse: {
      type: String,
      select: false,
    },
    errorDetails: {
      type: String,
    },
    evaluationTimeMs: {
      type: Number,
      default: 0,
    },
    retryCount: {
      type: Number,
      default: 0,
    },
    overridden: {
      type: Boolean,
      default: false,
    },
    overrideDetails: {
      originalScore: { type: Number },
      originalRecommendation: { type: String },
      overriddenBy: { type: Schema.Types.ObjectId, ref: 'User' },
      overriddenAt: { type: Date },
      reason: { type: String },
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for fast recruiter ranking and candidate lookup
CandidateEvaluationSchema.index({ jobId: 1, overallScore: -1 });
CandidateEvaluationSchema.index({ jobId: 1, recommendation: 1 });
CandidateEvaluationSchema.index({ applicationId: 1, jobId: 1 }, { unique: true });

export const CandidateEvaluation = mongoose.model<ICandidateEvaluation>(
  'CandidateEvaluation',
  CandidateEvaluationSchema
);
