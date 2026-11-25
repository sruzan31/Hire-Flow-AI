export type UserRole = 'recruiter' | 'applicant' | 'admin';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatarUrl?: string;
  createdAt: string;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  companyName: string;
  logoUrl?: string;
  website?: string;
  membersCount: number;
}

export interface Job {
  id: string;
  workspaceId: string;
  title: string;
  department: string;
  location: string;
  type: 'full-time' | 'part-time' | 'contract' | 'internship' | 'remote';
  experienceLevel: 'entry' | 'mid' | 'senior' | 'lead' | 'executive';
  status: 'draft' | 'published' | 'closed';
  description: string;
  requirements: string[];
  niceToHave: string[];
  salaryRange?: { min: number; max: number; currency: string };
  applicationsCount: number;
  createdAt: string;
}

export interface SystemHealth {
  success: boolean;
  status: string;
  timestamp: string;
  uptimeSeconds: number;
  database: 'connected' | 'disconnected';
  version: string;
  service: string;
}
