import mongoose, { Document, Schema, Model } from 'mongoose';

export type InterviewRoundType =
  | 'screening'
  | 'technical'
  | 'behavioral'
  | 'system_design'
  | 'culture_fit'
  | 'executive';

export type InterviewStatus =
  | 'scheduled'
  | 'rescheduled'
  | 'completed'
  | 'cancelled';

export type CandidateInterviewResponse =
  | 'pending'
  | 'accepted'
  | 'declined'
  | 'reschedule_requested';

export type InterviewRecommendation =
  | 'strong_hire'
  | 'hire'
  | 'no_hire'
  | 'strong_no_hire';

export type InterviewFinalOutcome = 'passed' | 'failed' | 'on_hold';

export interface IInterviewer {
  userId: mongoose.Types.ObjectId;
  name: string;
  email: string;
}

export interface IInterviewFeedback {
  interviewerId: mongoose.Types.ObjectId;
  interviewerName: string;
  submittedAt: Date;
  ratings: {
    technicalSkills: number;  // 1 to 5
    communication: number;    // 1 to 5
    roleSuitability: number;  // 1 to 5
  };
  strengths: string[];
  concerns: string[];
  writtenFeedback: string;
  recommendation: InterviewRecommendation;
}

export interface IInterview extends Document {
  applicationId: mongoose.Types.ObjectId;
  jobId: mongoose.Types.ObjectId;
  candidateId: mongoose.Types.ObjectId;
  workspaceId: mongoose.Types.ObjectId;
  title: string;
  roundType: InterviewRoundType;
  status: InterviewStatus;
  scheduledAt: Date;
  durationMinutes: number;
  meetingLink: string;
  location?: string;
  interviewers: IInterviewer[];
  instructions?: string;
  candidateResponse: CandidateInterviewResponse;
  candidateResponseNote?: string;
  calendarEventId?: string;
  calendarSyncStatus: 'synced' | 'failed' | 'not_connected';
  feedback: IInterviewFeedback[];
  finalOutcome?: InterviewFinalOutcome;
  finalOutcomeNote?: string;
  cancellationReason?: string;
  cancelledBy?: mongoose.Types.ObjectId;
  cancelledAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const InterviewerSchema = new Schema<IInterviewer>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true },
    email: { type: String, required: true },
  },
  { _id: false }
);

const FeedbackSchema = new Schema<IInterviewFeedback>(
  {
    interviewerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    interviewerName: { type: String, required: true },
    submittedAt: { type: Date, default: Date.now },
    ratings: {
      technicalSkills: { type: Number, min: 1, max: 5, required: true },
      communication: { type: Number, min: 1, max: 5, required: true },
      roleSuitability: { type: Number, min: 1, max: 5, required: true },
    },
    strengths: [{ type: String, trim: true }],
    concerns: [{ type: String, trim: true }],
    writtenFeedback: { type: String, required: true, trim: true },
    recommendation: {
      type: String,
      enum: ['strong_hire', 'hire', 'no_hire', 'strong_no_hire'],
      required: true,
    },
  },
  { _id: true }
);

const InterviewSchema = new Schema<IInterview>(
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
    title: {
      type: String,
      required: true,
      trim: true,
    },
    roundType: {
      type: String,
      enum: [
        'screening',
        'technical',
        'behavioral',
        'system_design',
        'culture_fit',
        'executive',
      ],
      default: 'technical',
    },
    status: {
      type: String,
      enum: ['scheduled', 'rescheduled', 'completed', 'cancelled'],
      default: 'scheduled',
      index: true,
    },
    scheduledAt: {
      type: Date,
      required: true,
      index: true,
    },
    durationMinutes: {
      type: Number,
      default: 45,
      min: 15,
      max: 240,
    },
    meetingLink: {
      type: String,
      required: true,
      trim: true,
    },
    location: {
      type: String,
      default: 'Google Meet',
    },
    interviewers: [InterviewerSchema],
    instructions: {
      type: String,
      default: '',
    },
    candidateResponse: {
      type: String,
      enum: ['pending', 'accepted', 'declined', 'reschedule_requested'],
      default: 'pending',
    },
    candidateResponseNote: {
      type: String,
      default: '',
    },
    calendarEventId: {
      type: String,
    },
    calendarSyncStatus: {
      type: String,
      enum: ['synced', 'failed', 'not_connected'],
      default: 'not_connected',
    },
    feedback: [FeedbackSchema],
    finalOutcome: {
      type: String,
      enum: ['passed', 'failed', 'on_hold'],
    },
    finalOutcomeNote: {
      type: String,
      default: '',
    },
    cancellationReason: {
      type: String,
      default: '',
    },
    cancelledBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    cancelledAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for fast lookup
InterviewSchema.index({ workspaceId: 1, scheduledAt: 1 });
InterviewSchema.index({ candidateId: 1, scheduledAt: 1 });
InterviewSchema.index({ 'interviewers.userId': 1, scheduledAt: 1 });

export const Interview: Model<IInterview> =
  mongoose.models.Interview || mongoose.model<IInterview>('Interview', InterviewSchema);
