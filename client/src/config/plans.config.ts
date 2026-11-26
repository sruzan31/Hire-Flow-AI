export interface PlanLimits {
  recruiterAccounts: number;
  activeJobs: number;
  aiAnalysesPerMonth: number;
  candidateProfiles: number;
  aiResumeScreening: boolean;
  aiCandidateMatching: boolean;
  interviewScheduling: boolean;
  advancedAnalytics: boolean;
  teamCollaboration: boolean;
  workflowAutomation: boolean;
  roleBasedAccess: boolean;
  auditLogs: boolean;
  customIntegrations: boolean;
  dedicatedSupport: boolean;
}

export interface PlanDefinition {
  id: 'starter' | 'growth' | 'business' | 'enterprise';
  name: string;
  tagline: string;
  badge?: string;
  monthlyPriceINR: number;
  yearlyMonthlyEquivalentINR: number;
  annualBillingTotalINR: number;
  annualSavingsINR: number;
  annualSavingsPercent: number;
  isPopular?: boolean;
  limits: PlanLimits;
  features: string[];
}

export const ANNUAL_DISCOUNT_PERCENT = 15;

export function calculateAnnualPricing(monthlyPriceINR: number) {
  if (monthlyPriceINR < 0) {
    return {
      yearlyMonthlyEquivalentINR: -1,
      annualBillingTotalINR: -1,
      annualSavingsINR: 0,
      annualSavingsPercent: 0,
    };
  }
  const yearlyMonthlyEquivalentINR = Math.round(
    monthlyPriceINR * (1 - ANNUAL_DISCOUNT_PERCENT / 100)
  );
  const annualBillingTotalINR = yearlyMonthlyEquivalentINR * 12;
  const annualSavingsINR = monthlyPriceINR * 12 - annualBillingTotalINR;
  return {
    yearlyMonthlyEquivalentINR,
    annualBillingTotalINR,
    annualSavingsINR,
    annualSavingsPercent: ANNUAL_DISCOUNT_PERCENT,
  };
}

export const HIREFLOW_PLANS: Record<
  'starter' | 'growth' | 'business' | 'enterprise',
  PlanDefinition
> = {
  starter: {
    id: 'starter',
    name: 'Starter',
    tagline: 'Essential AI resume parsing and pipeline tracking for lean hiring teams.',
    monthlyPriceINR: 999,
    ...calculateAnnualPricing(999),
    limits: {
      recruiterAccounts: 1,
      activeJobs: 3,
      aiAnalysesPerMonth: 100,
      candidateProfiles: 500,
      aiResumeScreening: true,
      aiCandidateMatching: true,
      interviewScheduling: false,
      advancedAnalytics: false,
      teamCollaboration: false,
      workflowAutomation: false,
      roleBasedAccess: false,
      auditLogs: false,
      customIntegrations: false,
      dedicatedSupport: false,
    },
    features: [
      '1 recruiter account',
      '3 active jobs',
      '100 AI resume analyses/month',
      'Resume parsing',
      'Candidate management',
      'Basic hiring pipeline',
      'Basic candidate matching',
      'Standard support',
    ],
  },
  growth: {
    id: 'growth',
    name: 'Growth',
    tagline: 'Advanced candidate matching, screening matrix, and team collaboration for growing teams.',
    badge: 'MOST POPULAR',
    isPopular: true,
    monthlyPriceINR: 2499,
    ...calculateAnnualPricing(2499),
    limits: {
      recruiterAccounts: 3,
      activeJobs: 10,
      aiAnalysesPerMonth: 500,
      candidateProfiles: 2500,
      aiResumeScreening: true,
      aiCandidateMatching: true,
      interviewScheduling: true,
      advancedAnalytics: false,
      teamCollaboration: true,
      workflowAutomation: false,
      roleBasedAccess: false,
      auditLogs: false,
      customIntegrations: false,
      dedicatedSupport: false,
    },
    features: [
      '3 recruiter accounts',
      '10 active jobs',
      '500 AI resume analyses/month',
      'Everything in Starter',
      'Advanced candidate matching',
      'AI screening matrix',
      'Interview management',
      'Team collaboration',
      'Recruitment reports',
      'Priority email support',
    ],
  },
  business: {
    id: 'business',
    name: 'Business',
    tagline: 'High-volume automation, advanced analytics, RBAC, and audit governance at scale.',
    monthlyPriceINR: 5999,
    ...calculateAnnualPricing(5999),
    limits: {
      recruiterAccounts: 10,
      activeJobs: 30,
      aiAnalysesPerMonth: 2000,
      candidateProfiles: 10000,
      aiResumeScreening: true,
      aiCandidateMatching: true,
      interviewScheduling: true,
      advancedAnalytics: true,
      teamCollaboration: true,
      workflowAutomation: true,
      roleBasedAccess: true,
      auditLogs: true,
      customIntegrations: false,
      dedicatedSupport: true,
    },
    features: [
      '10 recruiter accounts',
      '30 active jobs',
      '2,000 AI resume analyses/month',
      'Everything in Growth',
      'Hiring workflow automation',
      'Advanced recruitment analytics',
      'Role-based access',
      'Audit logs',
      'Advanced reporting',
      'Priority support',
    ],
  },
  enterprise: {
    id: 'enterprise',
    name: 'Enterprise',
    tagline: 'Custom capacity, dedicated onboarding, and enterprise security controls tailored to your org.',
    badge: 'CUSTOM',
    monthlyPriceINR: -1,
    ...calculateAnnualPricing(-1),
    limits: {
      recruiterAccounts: 999999,
      activeJobs: 999999,
      aiAnalysesPerMonth: 999999,
      candidateProfiles: 999999,
      aiResumeScreening: true,
      aiCandidateMatching: true,
      interviewScheduling: true,
      advancedAnalytics: true,
      teamCollaboration: true,
      workflowAutomation: true,
      roleBasedAccess: true,
      auditLogs: true,
      customIntegrations: true,
      dedicatedSupport: true,
    },
    features: [
      'Custom recruiter capacity',
      'Custom job limits',
      'Custom AI processing allowance',
      'Advanced workspace configuration',
      'Custom integrations',
      'Enterprise security controls',
      'Dedicated onboarding',
      'Custom support arrangements',
    ],
  },
};

export interface ComparisonFeatureRow {
  name: string;
  starter: string | boolean;
  growth: string | boolean;
  business: string | boolean;
  enterprise: string | boolean;
}

export interface ComparisonCategory {
  category: string;
  features: ComparisonFeatureRow[];
}

export const COMPARISON_CATEGORIES: ComparisonCategory[] = [
  {
    category: 'Workspace & Processing Quotas',
    features: [
      {
        name: 'Recruiter Accounts',
        starter: '1 account',
        growth: '3 accounts',
        business: '10 accounts',
        enterprise: 'Custom capacity',
      },
      {
        name: 'Active Job Postings',
        starter: '3 active jobs',
        growth: '10 active jobs',
        business: '30 active jobs',
        enterprise: 'Custom limits',
      },
      {
        name: 'AI Resume Analyses / Month',
        starter: '100 / month',
        growth: '500 / month',
        business: '2,000 / month',
        enterprise: 'Custom allowance',
      },
    ],
  },
  {
    category: 'AI Screening & Candidate Intelligence',
    features: [
      {
        name: 'Layout-Aware Resume Parsing',
        starter: true,
        growth: true,
        business: true,
        enterprise: true,
      },
      {
        name: 'Candidate Matching',
        starter: 'Basic',
        growth: 'Advanced',
        business: 'Advanced',
        enterprise: 'Custom Rubrics',
      },
      {
        name: 'AI Screening Matrix',
        starter: false,
        growth: true,
        business: true,
        enterprise: true,
      },
    ],
  },
  {
    category: 'Pipeline, Collaboration & Analytics',
    features: [
      {
        name: 'Hiring Pipeline & Candidate Management',
        starter: 'Basic',
        growth: 'Full Kanban',
        business: 'Automated Workflows',
        enterprise: 'Custom Configuration',
      },
      {
        name: 'Interview Management',
        starter: false,
        growth: true,
        business: true,
        enterprise: true,
      },
      {
        name: 'Team Collaboration',
        starter: false,
        growth: true,
        business: true,
        enterprise: true,
      },
      {
        name: 'Recruitment Analytics & Reports',
        starter: false,
        growth: 'Recruitment Reports',
        business: 'Advanced Analytics',
        enterprise: 'Custom Reporting',
      },
    ],
  },
  {
    category: 'Security, Governance & Support',
    features: [
      {
        name: 'Role-Based Access Control (RBAC)',
        starter: false,
        growth: false,
        business: true,
        enterprise: true,
      },
      {
        name: 'Audit Logs',
        starter: false,
        growth: false,
        business: true,
        enterprise: true,
      },
      {
        name: 'Custom Integrations',
        starter: false,
        growth: false,
        business: false,
        enterprise: true,
      },
      {
        name: 'Support & Onboarding',
        starter: 'Standard',
        growth: 'Priority Email',
        business: 'Priority Support',
        enterprise: 'Dedicated Onboarding',
      },
    ],
  },
];
