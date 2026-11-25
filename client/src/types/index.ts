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
  plan: 'starter' | 'growth' | 'enterprise';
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
  status: JobStatus;
  applicationsCount: number;
  viewsCount: number;
  publishedAt?: string;
  closedAt?: string;
  createdAt: string;
  updatedAt: string;
}
