import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Users,
  Sparkles,
  Calendar,
  CheckCircle2,
  Clock,
  Plus,
  Search,
  RefreshCw,
  AlertCircle,
  Activity,
  Bell,
  Sliders,
  Video,
  ClipboardCheck,
  FileCheck2,
  GitPullRequest,
  BarChart3,
  ShieldAlert,
  Settings,
  UserCheck,
  Zap,
  ArrowUpRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Dialog } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { api } from '@/services/api';
import { RecruitmentOverview, Application, Job } from '@/types';
import { useAuth } from '@/context/AuthContext';
import { PricingSection } from '@/components/pricing/PricingSection';

interface NotificationItem {
  _id?: string;
  id?: string;
  title: string;
  message?: string;
  description?: string;
  type: string;
  read: boolean;
  createdAt?: string;
}

interface InterviewItem {
  _id?: string;
  id?: string;
  title?: string;
  roundType?: string;
  scheduledAt?: string;
  status?: string;
  meetingLink?: string;
  candidateName?: string;
  applicationId?: { candidateName?: string; candidateEmail?: string } | any;
  candidateId?: { name?: string; email?: string } | string;
  jobId?: { title?: string } | string;
  interviewers?: Array<{ name?: string; email?: string }>;
}

const WORKSPACE_MODULES = [
  {
    name: 'Jobs',
    description: 'Job creation, publishing, editing and synchronization.',
    to: '/recruiter/jobs',
    icon: Briefcase,
  },
  {
    name: 'Candidate Management',
    description: 'Candidate profiles, search, filters and management.',
    to: '/recruiter/candidates',
    icon: Users,
  },
  {
    name: 'Candidate Applications',
    description: 'Application tracking and status management.',
    to: '/recruiter/applications',
    icon: FileCheck2,
  },
  {
    name: 'AI Screening',
    description: 'Screening results, scores and recommendations.',
    to: '/recruiter/ai-screening',
    icon: Sparkles,
  },
  {
    name: 'Hiring Pipeline Kanban',
    description: 'Live drag-and-drop candidate workflow.',
    to: '/recruiter/pipeline',
    icon: GitPullRequest,
  },
  {
    name: 'Interviews',
    description: 'Interview scheduling and feedback.',
    to: '/recruiter/interviews',
    icon: Calendar,
  },
  {
    name: 'Analytics',
    description: 'Recruitment performance and reports.',
    to: '/recruiter/analytics',
    icon: BarChart3,
  },
  {
    name: 'Team Members & Permissions',
    description: 'Team access and roles.',
    to: '/recruiter/team',
    icon: ShieldAlert,
  },
  {
    name: 'Workspace Settings & Customization',
    description: 'Company branding, email templates, screening weights and integration API keys.',
    to: '/recruiter/settings',
    icon: Settings,
  },
] as const;

function formatShortDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
  }).format(d);
}

interface SubscriptionData {
  planId: string;
  planName: string;
  billingCycle: 'monthly' | 'yearly';
  usage: {
    activeJobs: number;
    activeJobsLimit: number;
    candidateProfiles: number;
    candidateProfilesLimit: number;
  };
}

export function RecruiterOverviewPage() {
  const navigate = useNavigate();
  const { workspace } = useAuth();

  // Primary Data States
  const [overview, setOverview] = useState<RecruitmentOverview | null>(null);
  const [recentApplications, setRecentApplications] = useState<Application[]>([]);
  const [recentActivity, setRecentActivity] = useState<NotificationItem[]>([]);
  const [upcomingInterviews, setUpcomingInterviews] = useState<InterviewItem[]>([]);
  const [jobsList, setJobsList] = useState<Job[]>([]);
  const [subscription, setSubscription] = useState<SubscriptionData | null>(null);

  // State Management
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [datePreset, setDatePreset] = useState<'7d' | '30d' | '90d' | '1y'>('30d');
  const [selectedJobId, setSelectedJobId] = useState<string>('all');
  const [tableSearch, setTableSearch] = useState<string>('');
  const [tableStageFilter, setTableStageFilter] = useState<string>('all');

  // Modals
  const [createJobModalOpen, setCreateJobModalOpen] = useState(false);
  const [newJobTitle, setNewJobTitle] = useState('');
  const [newJobDept, setNewJobDept] = useState('Engineering');
  const [newJobLocation, setNewJobLocation] = useState('Remote');
  const [newJobCreating, setNewJobCreating] = useState(false);
  const [pricingModalOpen, setPricingModalOpen] = useState(false);
  const [inspectApp, setInspectApp] = useState<Application | null>(null);

  // Fetch Dashboard Overview & Associated Live Data
  const fetchDashboardData = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const analyticsPromise = api.get('/analytics/overview', {
          params: {
            preset: datePreset,
            jobId: selectedJobId !== 'all' ? selectedJobId : undefined,
          },
        });

        const applicationsPromise = api.get('/applications/recruiter', {
          params: {
            limit: 12,
            jobId: selectedJobId !== 'all' ? selectedJobId : undefined,
          },
        });

        const notificationsPromise = api.get('/notifications?limit=6');
        const jobsPromise = api.get('/jobs');
        const interviewsPromise = api.get('/interviews', {
          params: {
            jobId: selectedJobId !== 'all' ? selectedJobId : undefined,
          },
        });

        const workspaceId = workspace ? (workspace as any)._id || workspace.id : undefined;
        const subscriptionPromise = workspaceId
          ? api.get(`/workspaces/${workspaceId}/subscription`)
          : Promise.resolve(null);

        const [analyticsRes, appsRes, notifsRes, jobsRes, interviewsRes, subRes] =
          await Promise.allSettled([
            analyticsPromise,
            applicationsPromise,
            notificationsPromise,
            jobsPromise,
            interviewsPromise,
            subscriptionPromise,
          ]);

        if (analyticsRes.status === 'fulfilled' && analyticsRes.value.data?.success) {
          setOverview(analyticsRes.value.data.data);
        }

        if (appsRes.status === 'fulfilled' && appsRes.value.data?.success) {
          setRecentApplications(appsRes.value.data.data.applications || []);
        }

        if (notifsRes.status === 'fulfilled' && notifsRes.value.data?.success) {
          setRecentActivity(notifsRes.value.data.data.notifications || []);
        }

        if (jobsRes.status === 'fulfilled' && jobsRes.value.data?.success) {
          setJobsList(jobsRes.value.data.data.jobs || []);
        }

        if (interviewsRes.status === 'fulfilled' && interviewsRes.value.data?.success) {
          const rawInterviews: InterviewItem[] =
            interviewsRes.value.data.data?.interviews || interviewsRes.value.data.data || [];
          const upcoming = rawInterviews
            .filter((iv) => iv.status !== 'cancelled' && iv.status !== 'completed')
            .slice(0, 4);
          setUpcomingInterviews(upcoming);
        }

        if (subRes.status === 'fulfilled' && (subRes.value as any)?.data?.success) {
          setSubscription((subRes.value as any).data.data);
        }
      } catch (err) {
        console.error('Error fetching recruiter dashboard data:', err);
        setError((err as Error).message || 'Failed to load recruitment overview');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [datePreset, selectedJobId, workspace]
  );

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Handle Quick Job Creation
  const handleQuickCreateJob = async () => {
    if (!newJobTitle.trim()) return;
    setNewJobCreating(true);
    try {
      const res = await api.post('/jobs', {
        title: newJobTitle.trim(),
        department: newJobDept,
        location: newJobLocation,
        isRemote: newJobLocation.toLowerCase().includes('remote'),
        employmentType: 'full-time',
        experienceLevel: 'mid',
        yearsExperience: { min: 3 },
        educationLevel: 'bachelor',
        description: `Role requisition for ${newJobTitle.trim()} in ${newJobDept}.`,
        responsibilities: ['Deliver high-velocity engineering solutions', 'Collaborate across teams'],
        requiredSkills: ['Problem Solving', 'Communication'],
        preferredSkills: ['Relevant Industry Domain'],
        status: 'published',
      });
      if (res.data.success) {
        setCreateJobModalOpen(false);
        setNewJobTitle('');
        await fetchDashboardData(true);
      }
    } catch (err) {
      alert(`Could not create job: ${(err as Error).message}`);
    } finally {
      setNewJobCreating(false);
    }
  };

  // Filtered applications stream
  const filteredApplications = useMemo(() => {
    return recentApplications.filter((app) => {
      const candidateName = app.candidateName || '';
      const candidateEmail = app.candidateEmail || '';
      const jobTitle = typeof app.jobId === 'object' ? app.jobId?.title || '' : '';
      const q = tableSearch.toLowerCase();
      const matchesSearch =
        !q ||
        candidateName.toLowerCase().includes(q) ||
        candidateEmail.toLowerCase().includes(q) ||
        jobTitle.toLowerCase().includes(q);
      const matchesStage =
        tableStageFilter === 'all' || app.status.toLowerCase() === tableStageFilter.toLowerCase();
      return matchesSearch && matchesStage;
    });
  }, [recentApplications, tableSearch, tableStageFilter]);

  // Real pending actions derived strictly from live workspace data
  const unreviewedCount = recentApplications.filter(
    (a) => a.status === 'applied' || a.status === 'screening'
  ).length;

  const pendingActions: Array<{
    id: string;
    title: string;
    detail: string;
    cta: string;
    to?: string;
    onClick?: () => void;
  }> = [];

  if ((overview?.totalJobs ?? jobsList.length) === 0) {
    pendingActions.push({
      id: 'create-first-job',
      title: 'Publish your first job requisition',
      detail: 'Open a role so candidates can apply and trigger AI resume screening.',
      cta: 'Create Job',
      onClick: () => setCreateJobModalOpen(true),
    });
  }
  if (unreviewedCount > 0) {
    pendingActions.push({
      id: 'review-applicants',
      title: `${unreviewedCount} candidate${unreviewedCount === 1 ? '' : 's'} awaiting screening`,
      detail: 'Review AI fit scores and move qualified applicants into your pipeline.',
      cta: 'Review',
      to: '/recruiter/applications',
    });
  }
  if ((overview?.shortlistedCandidates ?? 0) > 0 && upcomingInterviews.length === 0) {
    pendingActions.push({
      id: 'schedule-interviews',
      title: 'Schedule interviews for shortlisted talent',
      detail: `${overview?.shortlistedCandidates} shortlisted candidate(s) have no upcoming interview yet.`,
      cta: 'Schedule',
      to: '/recruiter/interviews',
    });
  }

  // Metrics derived from real backend data
  const totalApplications = overview?.totalApplications ?? 0;
  const distinctCandidates = useMemo(() => {
    const emails = new Set(recentApplications.map((a) => a.candidateEmail).filter(Boolean));
    return Math.max(emails.size, totalApplications);
  }, [recentApplications, totalApplications]);

  const aiScreenedCount = useMemo(() => {
    const funnelScreened =
      overview?.funnel?.find((f) => f.stage === 'screening' || f.label.toLowerCase().includes('screen'))
        ?.count;
    if (typeof funnelScreened === 'number') return funnelScreened;
    return recentApplications.filter((a) => typeof a.aiScore === 'number').length;
  }, [overview?.funnel, recentApplications]);

  const shortlisted = overview?.shortlistedCandidates ?? 0;
  const hiredCount = overview?.selectedCandidates ?? 0;
  const avgDays = overview?.timeToHire?.averageTimeToHireDays ?? 0;
  const hasHires = (overview?.timeToHire?.totalHiredCount ?? 0) > 0;

  const workspaceName = workspace?.companyName || workspace?.name || 'Workspace';
  const formattedToday = new Date().toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const kpiCards = [
    {
      label: 'Active Jobs',
      value: String(overview?.activeJobs ?? 0),
      subtext: `${overview?.totalJobs ?? 0} total requisitions`,
      icon: Briefcase,
    },
    {
      label: 'Total Candidates',
      value: String(distinctCandidates),
      subtext: 'In workspace talent pool',
      icon: Users,
    },
    {
      label: 'New Applications',
      value: String(totalApplications),
      subtext: `In ${datePreset.toUpperCase()} period`,
      icon: FileCheck2,
    },
    {
      label: 'AI Screened',
      value: String(aiScreenedCount),
      subtext: 'Evaluated with role weights',
      icon: Sparkles,
    },
    {
      label: 'Shortlisted',
      value: String(shortlisted),
      subtext:
        totalApplications > 0
          ? `${Math.round((shortlisted / totalApplications) * 100)}% of applicants`
          : 'No applicants yet',
      icon: UserCheck,
    },
    {
      label: 'Interviews Scheduled',
      value: String(overview?.interviewsScheduled ?? 0),
      subtext: `${upcomingInterviews.length} upcoming`,
      icon: Calendar,
    },
    {
      label: 'Candidates Hired',
      value: String(hiredCount),
      subtext:
        totalApplications > 0 && overview?.applicationConversionRate !== undefined
          ? `${overview.applicationConversionRate}% conversion`
          : 'Offers accepted',
      icon: CheckCircle2,
    },
    {
      label: 'Avg. Time to Hire',
      value: hasHires ? `${avgDays}d` : '—',
      subtext: hasHires
        ? `Fastest ${overview?.timeToHire?.minTimeToHireDays ?? avgDays}d · Max ${overview?.timeToHire?.maxTimeToHireDays ?? avgDays}d`
        : 'No hires recorded yet',
      icon: Clock,
    },
  ];

  // Subscription metrics
  const activeJobs = subscription?.usage?.activeJobs ?? overview?.activeJobs ?? 0;
  const activeJobsLimit = subscription?.usage?.activeJobsLimit ?? 1;
  const activeJobsPercent =
    activeJobsLimit >= 999999 ? 0 : Math.min(100, Math.round((activeJobs / activeJobsLimit) * 100));
  const isJobsAtLimit = activeJobsLimit < 999999 && activeJobs >= activeJobsLimit;

  const candidateProfiles = subscription?.usage?.candidateProfiles ?? overview?.totalApplications ?? 0;
  const candidateProfilesLimit = subscription?.usage?.candidateProfilesLimit ?? 25;
  const candidatePercent =
    candidateProfilesLimit >= 999999
      ? 0
      : Math.min(100, Math.round((candidateProfiles / candidateProfilesLimit) * 100));
  const isCandidateAtLimit =
    candidateProfilesLimit < 999999 && candidateProfiles >= candidateProfilesLimit;

  return (
    <div className="space-y-5 pb-10">
      {/* 1. COMPACT ENTERPRISE HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-[#E4E4E7]">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap text-xs text-[#52525B]">
            <span className="font-medium text-[#09090B]">{workspaceName}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#F4F4F5] text-[#09090B] border border-[#E4E4E7] text-[11px] font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
              Active Workspace
            </span>
            <span aria-hidden="true">·</span>
            <span>{formattedToday}</span>
          </div>
          <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-[#09090B] leading-tight mt-1">
            Recruitment Overview
          </h1>
          <p className="text-[13px] text-[#52525B] mt-0.5">
            Monitor open positions, AI screening progress, interview schedules, and pipeline conversion.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label="Date range filter"
            className="inline-flex p-0.5 rounded-[8px] bg-[#F4F4F5] border border-[#E4E4E7]"
          >
            {(['7d', '30d', '90d', '1y'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setDatePreset(p)}
                className={`h-8 px-2.5 rounded-[6px] text-xs font-medium uppercase transition-colors ${
                  datePreset === p
                    ? 'bg-[#18181B] text-[#FFFFFF]'
                    : 'text-[#52525B] hover:text-[#09090B]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by job requisition"
            value={selectedJobId}
            onChange={(e) => setSelectedJobId(e.target.value)}
            className="h-9 px-2.5 rounded-[8px] bg-[#FFFFFF] border border-[#E4E4E7] text-xs font-medium text-[#09090B] focus:outline-none focus:border-[#09090B]"
          >
            <option value="all">All Positions</option>
            {jobsList.map((j) => (
              <option key={j.id || (j as any)._id} value={j.id || (j as any)._id}>
                {j.title}
              </option>
            ))}
          </select>

          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchDashboardData(true)}
            disabled={refreshing}
            className="h-9 w-9 p-0"
            title="Refresh dashboard data"
            aria-label="Refresh dashboard data"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} strokeWidth={1.75} />
          </Button>

          <Button
            size="sm"
            onClick={() => setCreateJobModalOpen(true)}
            className="h-9 px-3.5 bg-[#18181B] text-[#FFFFFF] hover:bg-[#18181B]/90 text-xs font-medium whitespace-nowrap"
          >
            <Plus className="w-4 h-4 mr-1.5" strokeWidth={1.75} />
            Create Job
          </Button>
        </div>
      </div>

      {/* Error Notice */}
      {error && (
        <div className="p-3 rounded-[10px] bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => fetchDashboardData(true)}
            className="text-xs h-7 text-rose-800 hover:bg-rose-100"
          >
            Retry
          </Button>
        </div>
      )}

      {/* 2. COMPACT SUBSCRIPTION & CAPACITY BAR */}
      <div className="rounded-[12px] border border-[#E4E4E7] bg-[#FFFFFF] p-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-[8px] bg-[#18181B] text-[#FFFFFF] flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-semibold text-[#09090B]">
                  {subscription?.planName || 'Starter'} Tier
                </span>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#F4F4F5] text-[#52525B] border border-[#E4E4E7]">
                  {subscription?.billingCycle === 'yearly' ? 'Annual Cycle' : 'Monthly Cycle'}
                </span>
              </div>
              <p className="text-xs text-[#52525B] mt-0.5">
                Current plan limits and real-time workspace capacity.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 sm:gap-6">
            <div className="min-w-[170px] space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#52525B] font-medium">Active Jobs</span>
                <span className="font-semibold text-[#09090B] tabular-nums">
                  {activeJobs} / {activeJobsLimit >= 999999 ? 'Unlimited' : activeJobsLimit}
                </span>
              </div>
              <div className="h-1.5 w-full bg-[#F4F4F5] rounded-full overflow-hidden">
                <div
                  style={{ width: `${Math.min(activeJobsPercent, 100)}%` }}
                  className={`h-full rounded-full transition-all duration-300 ${
                    isJobsAtLimit ? 'bg-rose-600' : activeJobsPercent >= 80 ? 'bg-amber-600' : 'bg-[#18181B]'
                  }`}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#52525B]">
                <span>{activeJobsPercent}% used</span>
                {isJobsAtLimit && <span className="text-rose-700 font-medium">Limit reached</span>}
              </div>
            </div>

            <div className="min-w-[170px] space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#52525B] font-medium">Candidate Profiles</span>
                <span className="font-semibold text-[#09090B] tabular-nums">
                  {candidateProfiles} /{' '}
                  {candidateProfilesLimit >= 999999 ? 'Unlimited' : candidateProfilesLimit}
                </span>
              </div>
              <div className="h-1.5 w-full bg-[#F4F4F5] rounded-full overflow-hidden">
                <div
                  style={{ width: `${Math.min(candidatePercent, 100)}%` }}
                  className={`h-full rounded-full transition-all duration-300 ${
                    isCandidateAtLimit
                      ? 'bg-rose-600'
                      : candidatePercent >= 80
                      ? 'bg-amber-600'
                      : 'bg-[#18181B]'
                  }`}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#52525B]">
                <span>{candidatePercent}% used</span>
                {isCandidateAtLimit && (
                  <span className="text-rose-700 font-medium">Limit reached</span>
                )}
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setPricingModalOpen(true)}
              className="h-8 px-3 text-xs font-medium shrink-0 whitespace-nowrap"
            >
              <span>Manage Plan</span>
              <ArrowUpRight className="w-3.5 h-3.5 ml-1" strokeWidth={1.75} />
            </Button>
          </div>
        </div>
      </div>

      {/* 3. EIGHT COMPACT KPI CARDS */}
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <Skeleton key={i} className="h-24 rounded-[12px] bg-[#FFFFFF]" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 auto-rows-fr">
          {kpiCards.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <Card
                key={kpi.label}
                className="p-4 rounded-[12px] bg-[#FFFFFF] border-[#E4E4E7] hover:border-[#D4D4D8] transition-colors flex flex-col justify-between"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-medium text-[#52525B] truncate">
                    {kpi.label}
                  </span>
                  <Icon className="w-4 h-4 text-[#52525B] shrink-0" strokeWidth={1.75} />
                </div>
                <div className="text-2xl font-semibold text-[#09090B] tabular-nums mt-1.5">
                  {kpi.value}
                </div>
                <div className="text-[12px] text-[#52525B] truncate mt-1">{kpi.subtext}</div>
              </Card>
            );
          })}
        </div>
      )}

      {/* 4. TWO-COLUMN MAIN DASHBOARD */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (8/12) */}
        <div className="xl:col-span-8 space-y-5 min-w-0">
          {/* Application Trends Chart */}
          <Card className="rounded-[12px] border-[#E4E4E7] bg-[#FFFFFF]">
            <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-[#E4E4E7]">
              <div>
                <CardTitle className="text-sm font-semibold text-[#09090B]">
                  Application Trends
                </CardTitle>
                <p className="text-xs text-[#52525B] mt-0.5">
                  Submission volume across the selected {datePreset.toUpperCase()} window.
                </p>
              </div>
              <Link to="/recruiter/analytics">
                <Button variant="ghost" size="sm" className="text-xs h-8 whitespace-nowrap">
                  Full Analytics
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="pt-4">
              {loading ? (
                <Skeleton className="h-56 w-full rounded-[8px]" />
              ) : overview?.applicationTrends && overview.applicationTrends.length > 0 ? (
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={overview.applicationTrends}
                      margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                    >
                      <CartesianGrid stroke="#E4E4E7" vertical={false} />
                      <XAxis
                        dataKey="date"
                        stroke="#A1A1AA"
                        fontSize={12}
                        tickLine={false}
                        axisLine={{ stroke: '#E4E4E7' }}
                        tickFormatter={formatShortDate}
                      />
                      <YAxis
                        stroke="#A1A1AA"
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                        allowDecimals={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#FFFFFF',
                          borderColor: '#E4E4E7',
                          borderRadius: '8px',
                          color: '#09090B',
                          fontSize: '12px',
                        }}
                        labelFormatter={(label) => formatShortDate(String(label))}
                        formatter={(val: any) => [`${val} applications`, 'Volume']}
                      />
                      <Area
                        type="monotone"
                        dataKey="count"
                        stroke="#18181B"
                        strokeWidth={2}
                        fill="#18181B"
                        fillOpacity={0.08}
                        dot={false}
                        activeDot={{ r: 4, fill: '#18181B', stroke: '#FFFFFF', strokeWidth: 2 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-48 flex flex-col items-center justify-center text-center">
                  <p className="text-xs font-medium text-[#09090B]">
                    No application activity recorded in this period
                  </p>
                  <p className="text-xs text-[#52525B] mt-1">
                    Publish a role or adjust your date filter to view trends.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Candidate Applications */}
          <Card className="rounded-[12px] border-[#E4E4E7] bg-[#FFFFFF] overflow-hidden">
            <CardHeader className="pb-3 border-b border-[#E4E4E7]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-sm font-semibold text-[#09090B]">
                    Recent Candidate Applications
                  </CardTitle>
                  <p className="text-xs text-[#52525B] mt-0.5">
                    Latest submissions with role, stage, and AI screening score.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search
                      className="w-3.5 h-3.5 text-[#A1A1AA] absolute left-2.5 top-1/2 -translate-y-1/2"
                      strokeWidth={1.75}
                    />
                    <input
                      type="text"
                      value={tableSearch}
                      onChange={(e) => setTableSearch(e.target.value)}
                      placeholder="Search candidate..."
                      className="h-8 w-40 pl-8 pr-2.5 rounded-[8px] bg-[#FFFFFF] border border-[#E4E4E7] text-xs text-[#09090B] placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#09090B]"
                    />
                  </div>
                  <select
                    aria-label="Filter applications by stage"
                    value={tableStageFilter}
                    onChange={(e) => setTableStageFilter(e.target.value)}
                    className="h-8 px-2.5 rounded-[8px] bg-[#FFFFFF] border border-[#E4E4E7] text-xs text-[#09090B] focus:outline-none focus:border-[#09090B]"
                  >
                    <option value="all">All Stages</option>
                    <option value="applied">Applied</option>
                    <option value="screening">Screening</option>
                    <option value="shortlisted">Shortlisted</option>
                    <option value="interview">Interview</option>
                    <option value="offer">Offer</option>
                    <option value="selected">Selected</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              {loading ? (
                <div className="p-4 space-y-2.5">
                  {[1, 2, 3, 4].map((i) => (
                    <Skeleton key={i} className="h-11 w-full rounded-[8px]" />
                  ))}
                </div>
              ) : filteredApplications.length > 0 ? (
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-[#52525B]">
                      <th className="py-2.5 px-4 font-medium">Candidate</th>
                      <th className="py-2.5 px-4 font-medium">Role</th>
                      <th className="py-2.5 px-4 font-medium">Applied</th>
                      <th className="py-2.5 px-4 font-medium">Stage</th>
                      <th className="py-2.5 px-4 font-medium text-right">AI Score</th>
                      <th className="py-2.5 px-4 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E4E7]">
                    {filteredApplications.slice(0, 6).map((app) => {
                      const jobTitle = typeof app.jobId === 'object' ? app.jobId?.title : 'Role';
                      return (
                        <tr key={app._id || app.id} className="hover:bg-[#FAFAFA] transition-colors">
                          <td className="py-2.5 px-4">
                            <div className="font-medium text-[#09090B] truncate max-w-[160px]">
                              {app.candidateName || 'Candidate'}
                            </div>
                            <div className="text-[11px] text-[#52525B] truncate max-w-[160px]">
                              {app.candidateEmail}
                            </div>
                          </td>
                          <td className="py-2.5 px-4 text-[#52525B] truncate max-w-[160px]">
                            {jobTitle}
                          </td>
                          <td className="py-2.5 px-4 text-[#52525B] whitespace-nowrap">
                            {formatShortDate(app.submittedAt || app.createdAt)}
                          </td>
                          <td className="py-2.5 px-4">
                            <Badge variant="outline" size="sm" className="capitalize whitespace-nowrap">
                              {app.status}
                            </Badge>
                          </td>
                          <td className="py-2.5 px-4 text-right font-medium text-[#09090B] tabular-nums">
                            {typeof app.aiScore === 'number' ? `${app.aiScore}%` : '—'}
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setInspectApp(app)}
                              className="h-7 px-2.5 text-xs"
                            >
                              Inspect
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <div className="py-10 text-center text-xs text-[#52525B]">
                  No candidate applications match the current filters.
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Recruitment Activity */}
          <Card className="rounded-[12px] border-[#E4E4E7] bg-[#FFFFFF]">
            <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-[#E4E4E7]">
              <div>
                <CardTitle className="text-sm font-semibold text-[#09090B] flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#52525B]" strokeWidth={1.75} />
                  Recent Recruitment Activity
                </CardTitle>
                <p className="text-xs text-[#52525B] mt-0.5">
                  Latest workspace submissions, evaluations, and interview updates.
                </p>
              </div>
              <Link to="/recruiter/applications">
                <Button variant="ghost" size="sm" className="text-xs h-8">
                  View all
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="pt-3 divide-y divide-[#E4E4E7]">
              {loading ? (
                <div className="space-y-2 py-2">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-10 w-full rounded-[8px]" />
                  ))}
                </div>
              ) : recentActivity.length > 0 ? (
                recentActivity.slice(0, 5).map((item) => (
                  <div
                    key={item._id || item.id}
                    className="py-2.5 flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <Bell className="w-3.5 h-3.5 text-[#52525B] mt-0.5 shrink-0" strokeWidth={1.75} />
                      <div className="min-w-0">
                        <div className="font-medium text-[#09090B] truncate">{item.title}</div>
                        {(item.message || item.description) && (
                          <div className="text-[11px] text-[#52525B] truncate">
                            {item.message || item.description}
                          </div>
                        )}
                      </div>
                    </div>
                    <span className="text-[11px] text-[#52525B] shrink-0 whitespace-nowrap">
                      {formatShortDate(item.createdAt)}
                    </span>
                  </div>
                ))
              ) : (
                <div className="py-8 text-center text-xs text-[#52525B]">
                  No recent recruitment activity recorded yet.
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* RIGHT COLUMN (4/12) */}
        <div className="xl:col-span-4 space-y-5 min-w-0">
          {/* Hiring Funnel */}
          <Card className="rounded-[12px] border-[#E4E4E7] bg-[#FFFFFF]">
            <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-[#E4E4E7]">
              <div>
                <CardTitle className="text-sm font-semibold text-[#09090B]">
                  Hiring Funnel
                </CardTitle>
                <p className="text-xs text-[#52525B] mt-0.5">
                  Stage counts and conversion rates.
                </p>
              </div>
              <Link to="/recruiter/pipeline">
                <Button variant="ghost" size="sm" className="text-xs h-8">
                  Pipeline
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="pt-4 space-y-3">
              {loading ? (
                <div className="space-y-2.5">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Skeleton key={i} className="h-8 w-full rounded-[8px]" />
                  ))}
                </div>
              ) : overview?.funnel && overview.funnel.length > 0 ? (
                overview.funnel.map((stage) => {
                  const maxCount = Math.max(...overview.funnel.map((f) => f.count), 1);
                  const pct = Math.round((stage.count / maxCount) * 100);
                  return (
                    <div key={stage.stage} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#09090B]">{stage.label}</span>
                        <span className="text-[#52525B] tabular-nums">
                          <span className="font-semibold text-[#09090B]">{stage.count}</span> ·{' '}
                          {stage.conversionFromPrevious}%
                        </span>
                      </div>
                      <div className="h-2 w-full bg-[#F4F4F5] rounded-full overflow-hidden">
                        <div
                          style={{ width: `${pct}%` }}
                          className="h-full rounded-full bg-[#18181B]"
                        />
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="py-8 text-center text-xs text-[#52525B]">
                  No funnel stages recorded yet.
                </div>
              )}
            </CardContent>
          </Card>

          {/* Upcoming Interviews */}
          <Card className="rounded-[12px] border-[#E4E4E7] bg-[#FFFFFF]">
            <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-[#E4E4E7]">
              <div>
                <CardTitle className="text-sm font-semibold text-[#09090B] flex items-center gap-2">
                  <Video className="w-4 h-4 text-[#52525B]" strokeWidth={1.75} />
                  Upcoming Interviews
                </CardTitle>
                <p className="text-xs text-[#52525B] mt-0.5">
                  Scheduled candidate sessions.
                </p>
              </div>
              <Link to="/recruiter/interviews">
                <Button variant="ghost" size="sm" className="text-xs h-8">
                  Calendar
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="pt-3 space-y-2.5">
              {loading ? (
                <div className="space-y-2">
                  {[1, 2].map((i) => (
                    <Skeleton key={i} className="h-14 w-full rounded-[8px]" />
                  ))}
                </div>
              ) : upcomingInterviews.length > 0 ? (
                upcomingInterviews.map((iv) => {
                  const candidateName =
                    iv.applicationId?.candidateName ||
                    iv.candidateName ||
                    (typeof iv.candidateId === 'object' ? iv.candidateId?.name : undefined) ||
                    'Candidate';
                  const jobTitle =
                    (typeof iv.jobId === 'object' ? iv.jobId?.title : undefined) ||
                    iv.title ||
                    'Interview';
                  const interviewerNames = iv.interviewers?.map((i) => i.name).filter(Boolean).join(', ');
                  return (
                    <div
                      key={iv._id || iv.id}
                      className="p-3 rounded-[8px] bg-[#FAFAFA] border border-[#E4E4E7] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#09090B] truncate">
                          {candidateName}
                        </div>
                        <div className="text-[11px] text-[#52525B] truncate mt-0.5">
                          {jobTitle}
                          {interviewerNames ? ` · ${interviewerNames}` : ''}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-[11px] font-medium text-[#09090B] tabular-nums">
                          {iv.scheduledAt
                            ? new Date(iv.scheduledAt).toLocaleDateString(undefined, {
                                month: 'short',
                                day: 'numeric',
                              })
                            : 'Scheduled'}
                        </div>
                        <div className="text-[11px] text-[#52525B] tabular-nums">
                          {iv.scheduledAt
                            ? new Date(iv.scheduledAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : ''}
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-6 space-y-2">
                  <div className="text-xs font-medium text-[#09090B]">No interviews scheduled</div>
                  <p className="text-[11px] text-[#52525B]">
                    Upcoming candidate rounds will appear here.
                  </p>
                  <Link to="/recruiter/interviews" className="inline-block">
                    <Button variant="outline" size="sm" className="h-8 text-xs">
                      Schedule Interview
                    </Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Pending Recruiter Actions */}
          <Card className="rounded-[12px] border-[#E4E4E7] bg-[#FFFFFF]">
            <CardHeader className="pb-3 border-b border-[#E4E4E7]">
              <CardTitle className="text-sm font-semibold text-[#09090B] flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-[#52525B]" strokeWidth={1.75} />
                Pending Recruiter Actions
              </CardTitle>
              <p className="text-xs text-[#52525B] mt-0.5">
                Recommended next steps from live workspace data.
              </p>
            </CardHeader>
            <CardContent className="pt-3 space-y-2.5">
              {pendingActions.length > 0 ? (
                pendingActions.map((action) => (
                  <div
                    key={action.id}
                    className="p-3 rounded-[8px] bg-[#FAFAFA] border border-[#E4E4E7] flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#09090B]">{action.title}</div>
                      <div className="text-[11px] text-[#52525B] mt-0.5">{action.detail}</div>
                    </div>
                    {action.to ? (
                      <Link to={action.to} className="shrink-0">
                        <Button variant="outline" size="sm" className="h-8 text-xs">
                          {action.cta}
                        </Button>
                      </Link>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={action.onClick}
                        className="h-8 text-xs shrink-0"
                      >
                        {action.cta}
                      </Button>
                    )}
                  </div>
                ))
              ) : (
                <div className="py-6 text-center text-xs text-[#52525B]">
                  All immediate recruiter actions are up to date.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* 5. WORKSPACE MODULES DIRECTORY (Single, non-duplicated) */}
      <Card className="rounded-[12px] border-[#E4E4E7] bg-[#FFFFFF]">
        <CardHeader className="pb-3 border-b border-[#E4E4E7]">
          <CardTitle className="text-sm font-semibold text-[#09090B]">
            Workspace Modules
          </CardTitle>
          <p className="text-xs text-[#52525B] mt-0.5">
            Direct access to every hiring workflow and configuration module.
          </p>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {WORKSPACE_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <Link
                  key={mod.to}
                  to={mod.to}
                  className="group p-3.5 rounded-[10px] border border-[#E4E4E7] bg-[#FAFAFA] hover:bg-[#FFFFFF] hover:border-[#D4D4D8] transition-colors flex items-start gap-3"
                >
                  <div className="w-8 h-8 rounded-[8px] bg-[#FFFFFF] border border-[#E4E4E7] flex items-center justify-center shrink-0 text-[#52525B] group-hover:text-[#09090B]">
                    <Icon className="w-4 h-4" strokeWidth={1.75} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-semibold text-[#09090B] truncate">
                        {mod.name}
                      </span>
                      <ArrowUpRight
                        className="w-3.5 h-3.5 text-[#A1A1AA] group-hover:text-[#09090B] shrink-0"
                        strokeWidth={1.75}
                      />
                    </div>
                    <p className="text-xs text-[#52525B] mt-0.5 line-clamp-2">{mod.description}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* 6. CREATE JOB OPENING MODAL */}
      <Dialog
        open={createJobModalOpen}
        onClose={() => setCreateJobModalOpen(false)}
        title="Create New Job Requisition"
        description="Publish a new position to begin receiving applications with automated resume parsing."
        maxWidth="md"
      >
        <div className="space-y-4 pt-2">
          <Input
            label="Job Title"
            placeholder="e.g. Senior Distributed Systems Engineer"
            value={newJobTitle}
            onChange={(e) => setNewJobTitle(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Department"
              placeholder="Engineering"
              value={newJobDept}
              onChange={(e) => setNewJobDept(e.target.value)}
            />
            <Input
              label="Location"
              placeholder="Remote / San Francisco"
              value={newJobLocation}
              onChange={(e) => setNewJobLocation(e.target.value)}
            />
          </div>

          <div className="p-3 rounded-[8px] bg-[#FAFAFA] border border-[#E4E4E7] text-xs">
            <div className="flex items-center gap-2 font-semibold text-[#09090B] mb-1">
              <Sliders className="w-3.5 h-3.5 text-[#52525B]" strokeWidth={1.75} />
              <span>Default AI Screening Weights</span>
            </div>
            <p className="text-[11px] text-[#52525B]">
              Technical Skills: 35% | Domain Experience: 25% | Projects: 20% | Education: 10% | Preferred: 10%
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E4E4E7]">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCreateJobModalOpen(false)}
              disabled={newJobCreating}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleQuickCreateJob}
              loading={newJobCreating}
              disabled={!newJobTitle.trim()}
            >
              Publish Job
            </Button>
          </div>
        </div>
      </Dialog>

      {/* 7. INSPECT APPLICATION MODAL */}
      {inspectApp && (
        <Dialog
          open={Boolean(inspectApp)}
          onClose={() => setInspectApp(null)}
          title={`Candidate Evaluation: ${inspectApp.candidateName || 'Applicant'}`}
          description={`Applied for ${
            typeof inspectApp.jobId === 'object' ? inspectApp.jobId?.title : 'Position'
          }`}
          maxWidth="lg"
        >
          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between p-3.5 rounded-[10px] bg-[#FAFAFA] border border-[#E4E4E7]">
              <div>
                <div className="text-xs text-[#52525B]">AI Screening Fit Score</div>
                <div className="text-2xl font-semibold text-[#09090B] tabular-nums">
                  {typeof inspectApp.aiScore === 'number' ? `${inspectApp.aiScore}%` : 'Pending'}
                </div>
              </div>
              <Badge variant="outline" size="md">
                Stage: {inspectApp.status}
              </Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-[10px] bg-[#FAFAFA] border border-[#E4E4E7]">
                <div className="font-semibold text-[#09090B] mb-1">Skills Match</div>
                <p className="text-[#52525B] leading-relaxed">
                  {(inspectApp as any).matchedSkills?.length
                    ? (inspectApp as any).matchedSkills.join(', ')
                    : 'View detailed skill extraction and citations in AI Screening.'}
                </p>
              </div>
              <div className="p-3 rounded-[10px] bg-[#FAFAFA] border border-[#E4E4E7]">
                <div className="font-semibold text-[#09090B] mb-1">Experience Relevance</div>
                <p className="text-[#52525B] leading-relaxed">
                  {(inspectApp as any).experienceSummary ||
                    (typeof inspectApp.aiScore === 'number'
                      ? `Scored ${inspectApp.aiScore}% against role requirements.`
                      : 'Pending evaluation against role experience criteria.')}
                </p>
              </div>
              <div className="p-3 rounded-[10px] bg-[#FAFAFA] border border-[#E4E4E7]">
                <div className="font-semibold text-[#09090B] mb-1">Missing Qualifications</div>
                <p className="text-[#52525B] leading-relaxed">
                  {(inspectApp as any).missingSkills?.length
                    ? (inspectApp as any).missingSkills.join(', ')
                    : 'No missing required qualifications flagged.'}
                </p>
              </div>
              <div className="p-3 rounded-[10px] bg-[#FAFAFA] border border-[#E4E4E7]">
                <div className="font-semibold text-[#09090B] mb-1">Screening Recommendation</div>
                <p className="text-[#52525B] leading-relaxed">
                  {typeof inspectApp.aiScore === 'number'
                    ? inspectApp.aiScore >= 80
                      ? 'Recommended to advance to interview stage.'
                      : inspectApp.aiScore >= 60
                        ? 'Review resume evidence before advancing.'
                        : 'Below target match threshold; review manually if needed.'
                    : 'Run AI screening to generate a structured recommendation.'}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-[#E4E4E7]">
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setInspectApp(null);
                    navigate('/recruiter/ai-screening');
                  }}
                >
                  Open AI Screening
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setInspectApp(null);
                    navigate('/recruiter/pipeline');
                  }}
                >
                  Open in Pipeline
                </Button>
              </div>
              <Button size="sm" onClick={() => setInspectApp(null)}>
                Close
              </Button>
            </div>
          </div>
        </Dialog>
      )}

      {/* 8. SUBSCRIPTION PLANS & UPGRADE MODAL */}
      <Dialog
        open={pricingModalOpen}
        onClose={() => setPricingModalOpen(false)}
        title="Workspace Subscription & Limits"
        description="Choose a subscription tier that matches your recruitment throughput and team scaling requirements."
        maxWidth="6xl"
        className="max-h-[90vh] overflow-y-auto"
      >
        <div className="pt-2 pb-6">
          <PricingSection
            currentPlanId={subscription?.planId}
            onPlanChanged={() => {
              setPricingModalOpen(false);
              fetchDashboardData(true);
            }}
            showComparisonTable={true}
          />
        </div>
      </Dialog>
    </div>
  );
}
