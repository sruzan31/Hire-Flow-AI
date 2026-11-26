export type UserRole = 'recruiter' | 'applicant' | 'admin';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatarUrl?: string;
  phone?: string;
  bio?: string;
  isEmailVerified: boolean;
  activeWorkspaceId?: string;
  createdAt?: string;
}

export interface Workspace {
  id: string;
  _id?: string;
  name: string;
  slug: string;
  companyName: string;
  logoUrl?: string;
  website?: string;
  industry?: string;
  companySize?: string;
  location?: string;
  plan: 'free' | 'starter' | 'growth' | 'business' | 'professional' | 'enterprise';
  billingCycle?: 'monthly' | 'yearly';
  defaultScreeningWeights?: {
    skills: number;
    experience: number;
    projects: number;
    education: number;
    preferredSkills: number;
  };
}

export type JobStatus = 'draft' | 'published' | 'paused' | 'closed';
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

export interface ApplicationQuestion {
  id: string;
  question: string;
  type: 'text' | 'boolean' | 'select' | 'number';
  required: boolean;
  options?: string[];
}

export interface ScreeningWeights {
  skills: number;
  experience: number;
  projects: number;
  education: number;
  preferredSkills: number;
}

export interface PipelineStage {
  id: string;
  name: string;
  color?: string;
  isDefault?: boolean;
  order: number;
}

export interface Job {
  id: string;
  _id?: string;
  workspaceId: string | Workspace;
  title: string;
  slug: string;
  department: string;
  description: string;
  responsibilities: string[];
  requiredSkills: string[];
  preferredSkills: string[];
  location: string;
  isRemote: boolean;
  workplaceType?: 'remote' | 'hybrid' | 'on-site';
  vacancies?: number;
  deadline?: string;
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
  screeningWeights: ScreeningWeights;
  applicationQuestions: ApplicationQuestion[];
  pipelineStages?: PipelineStage[];
  status: JobStatus;
  applicationsCount: number;
  viewsCount: number;
  publishedAt?: string;
  closedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface JobPerformanceMetrics {
  totalApplications: number;
  shortlistedCount: number;
  interviewCount: number;
  selectedCount: number;
  interviewConversion: number;
  offerConversion: number;
  pipelineSummary: Record<string, number>;
  applicationTrends: Array<{ date: string; count: number }>;
}

export type ApplicationStage =
  | 'applied'
  | 'screening'
  | 'shortlisted'
  | 'interview'
  | 'selected'
  | 'rejected'
  | 'withdrawn'
  | string;

export interface CustomAnswer {
  questionId: string;
  question: string;
  answer: string | number | boolean;
}

export interface StatusTimelineItem {
  stage: ApplicationStage;
  timestamp: string;
  note?: string;
}

export interface ActivityTimelineItem {
  action: string;
  performedBy?: string | User;
  performerName?: string;
  timestamp: string;
  details: string;
  metadata?: Record<string, any>;
}

export interface InternalNote {
  _id?: string;
  authorId: string;
  authorName: string;
  note: string;
  createdAt: string;
}

export interface Application {
  id: string;
  _id?: string;
  jobId: string | Job;
  workspaceId: string | Workspace;
  candidateId: string | User;
  candidateName: string;
  candidateEmail: string;
  candidatePhone?: string;
  resumeUrl: string;
  resumeFilename: string;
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
  customAnswers: CustomAnswer[];
  status: ApplicationStage;
  statusTimeline: StatusTimelineItem[];
  activityTimeline?: ActivityTimelineItem[];
  internalNotes?: InternalNote[];
  tags?: string[];
  assignedTo?: string | User;
  parsedResumeId?: string;
  aiScore?: number;
  aiRecommendation?: string;
  submittedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface CandidateExperience {
  title: string;
  company: string;
  location?: string;
  startDate?: string;
  endDate?: string;
  current?: boolean;
  description?: string;
}

export interface CandidateEducation {
  institution: string;
  degree: string;
  fieldOfStudy?: string;
  graduationYear?: number;
}

export interface CandidateProfile {
  id?: string;
  userId: string;
  headline?: string;
  summary?: string;
  phone?: string;
  location?: string;
  portfolioUrl?: string;
  linkedInUrl?: string;
  gitHubUrl?: string;
  skills: string[];
  experience: CandidateExperience[];
  education: CandidateEducation[];
  resumeUrl?: string;
  resumeFilename?: string;
}

export type ParsingStatus =
  | 'uploaded'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'manual_review_required';

export interface ParsedResume {
  _id: string;
  candidateId?: string;
  workspaceId?: string;
  applicationId?: string;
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
  parsedData: {
    name: { value: string; confidence: number };
    email: { value: string; confidence: number };
    phone: { value: string; confidence: number };
    location: { value: string; confidence: number };
    skills: string[];
    experience: Array<{
      title: string;
      company: string;
      location?: string;
      startDate?: string;
      endDate?: string;
      isCurrent?: boolean;
      bullets?: string[];
    }>;
    education: Array<{
      institution: string;
      degree?: string;
      fieldOfStudy?: string;
      graduationYear?: number;
      gpa?: string;
    }>;
    projects: Array<{
      name: string;
      description: string;
      technologies?: string[];
      url?: string;
    }>;
    certifications: Array<{
      name: string;
      issuer?: string;
      year?: number;
    }>;
    links: {
      linkedIn?: string;
      gitHub?: string;
      portfolio?: string;
    };
  };
  uncertainFields: string[];
  processingTimeMs: number;
  manuallyEdited: boolean;
  createdAt: string;
  updatedAt: string;
}

export type CandidateRecommendation = 'strong_match' | 'potential_match' | 'manual_review_required';
export type EvaluationStatus = 'pending' | 'evaluating' | 'completed' | 'failed' | 'overridden';

export interface CriterionScore {
  score: number;
  weight: number;
  rationale: string;
  evidence: string[];
}

export interface CriteriaScores {
  skills: CriterionScore;
  experience: CriterionScore;
  education: CriterionScore;
  projects: CriterionScore;
  preferredSkills: CriterionScore;
}

export interface CandidateEvaluation {
  _id: string;
  id?: string;
  applicationId: any;
  jobId: any;
  candidateId: string;
  workspaceId: string;
  status: EvaluationStatus;
  overallScore: number;
  recommendation: CandidateRecommendation;
  weightsUsed: {
    skills: number;
    experience: number;
    education: number;
    projects: number;
    preferredSkills: number;
  };
  criteriaScores: CriteriaScores;
  strengths: string[];
  missingRequirements: string[];
  uncertainties: string[];
  evidence: Array<{ criterion: string; quoteOrFact: string }>;
  limitations: string[];
  aiModel: string;
  promptVersion: string;
  evaluationTimeMs: number;
  overridden: boolean;
  overrideDetails?: {
    originalScore: number;
    originalRecommendation: CandidateRecommendation;
    overriddenBy: string;
    overriddenAt: string;
    reason: string;
  };
  createdAt: string;
  updatedAt: string;
}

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

export interface Interviewer {
  userId: string;
  name: string;
  email: string;
}

export interface InterviewFeedback {
  _id?: string;
  interviewerId: string;
  interviewerName: string;
  submittedAt: string;
  ratings: {
    technicalSkills: number;
    communication: number;
    roleSuitability: number;
  };
  strengths: string[];
  concerns: string[];
  writtenFeedback: string;
  recommendation: InterviewRecommendation;
}

export interface Interview {
  _id: string;
  id?: string;
  applicationId: any;
  jobId: any;
  candidateId: any;
  workspaceId: string;
  title: string;
  roundType: InterviewRoundType;
  status: InterviewStatus;
  scheduledAt: string;
  durationMinutes: number;
  meetingLink: string;
  location?: string;
  interviewers: Interviewer[];
  instructions?: string;
  candidateResponse: CandidateInterviewResponse;
  candidateResponseNote?: string;
  calendarEventId?: string;
  calendarSyncStatus: 'synced' | 'failed' | 'not_connected';
  feedback: InterviewFeedback[];
  finalOutcome?: 'passed' | 'failed' | 'on_hold';
  finalOutcomeNote?: string;
  cancellationReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppNotification {
  _id: string;
  id?: string;
  userId: string;
  workspaceId?: string;
  type: string;
  title: string;
  message: string;
  link?: string;
  read: boolean;
  readAt?: string;
  emailDelivery?: {
    attempted: boolean;
    status: 'delivered' | 'failed' | 'skipped' | 'pending';
    provider?: string;
    messageId?: string;
    error?: string;
    sentAt?: string;
  };
  createdAt: string;
}

export interface FunnelStageData {
  stage: string;
  label: string;
  count: number;
  conversionFromPrevious: number;
  overallConversion: number;
  dropOffCount: number;
}

export interface JobWiseMetric {
  jobId: string;
  title: string;
  department: string;
  status: string;
  location: string;
  totalApplications: number;
  shortlistedCount: number;
  interviewCount: number;
  selectedCount: number;
  rejectedCount: number;
  conversionRate: number;
  averageAiScore: number;
}

export interface TimeToHireStats {
  averageTimeToHireDays: number;
  minTimeToHireDays: number;
  maxTimeToHireDays: number;
  totalHiredCount: number;
}

export interface ApplicationTrendPoint {
  date: string;
  count: number;
}

export interface RecruitmentOverview {
  totalJobs: number;
  activeJobs: number;
  draftJobs: number;
  closedJobs: number;
  totalApplications: number;
  shortlistedCandidates: number;
  interviewsScheduled: number;
  selectedCandidates: number;
  rejectedApplications: number;
  applicationConversionRate: number;
  interviewToOfferRate: number;
  timeToHire: TimeToHireStats;
  funnel: FunnelStageData[];
  jobMetrics: JobWiseMetric[];
  applicationTrends: ApplicationTrendPoint[];
}

export interface AssistantResponse {
  message: string;
  intent: string;
  data?: any;
  suggestions: string[];
  safetyGuardrailTriggered?: boolean;
}


