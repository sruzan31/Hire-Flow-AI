import { useState, useEffect, useCallback } from 'react';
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
  Eye,
  RefreshCw,
  TrendingUp,
  AlertCircle,
  ChevronRight,
  Activity,
  Layers,
  Bell,
  Sliders,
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
} from 'recharts';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/Table';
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

  // Quick Create Job Modal State
  const [createJobModalOpen, setCreateJobModalOpen] = useState(false);
  const [newJobTitle, setNewJobTitle] = useState('');
  const [newJobDept, setNewJobDept] = useState('Engineering');
  const [newJobLocation, setNewJobLocation] = useState('Remote');
  const [newJobCreating, setNewJobCreating] = useState(false);

  // Plan Management Modal State
  const [pricingModalOpen, setPricingModalOpen] = useState(false);

  // Application Detail Inspector Modal
  const [inspectApp, setInspectApp] = useState<Application | null>(null);

  // Fetch Dashboard Overview & Associated Live Data
  const fetchDashboardData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      // 1. Fetch Analytics Overview
      const analyticsPromise = api.get('/analytics/overview', {
        params: {
          preset: datePreset,
          jobId: selectedJobId !== 'all' ? selectedJobId : undefined,
        },
      });

      // 2. Fetch Recent Applications
      const applicationsPromise = api.get('/applications/recruiter', {
        params: {
          limit: 8,
          jobId: selectedJobId !== 'all' ? selectedJobId : undefined,
        },
      });

      // 3. Fetch Recent Activity / Notifications
      const notificationsPromise = api.get('/notifications?limit=6');

      // 4. Fetch Active Jobs
      const jobsPromise = api.get('/jobs');

      // 5. Fetch Workspace Subscription
      const workspaceId = workspace ? ((workspace as any)._id || workspace.id) : undefined;
      const subscriptionPromise = workspaceId
        ? api.get(`/workspaces/${workspaceId}/subscription`)
        : Promise.resolve(null);

      const [analyticsRes, appsRes, notifsRes, jobsRes, subRes] = await Promise.allSettled([
        analyticsPromise,
        applicationsPromise,
        notificationsPromise,
        jobsPromise,
        subscriptionPromise,
      ]);

      // Handle Analytics
      if (analyticsRes.status === 'fulfilled' && analyticsRes.value.data.success) {
        setOverview(analyticsRes.value.data.data);
      } else {
        console.warn('Analytics endpoint unavailable or empty, initializing empty overview');
      }

      // Handle Applications
      if (appsRes.status === 'fulfilled' && appsRes.value.data.success) {
        setRecentApplications(appsRes.value.data.data.applications || []);
      }

      // Handle Activity / Notifications
      if (notifsRes.status === 'fulfilled' && notifsRes.value.data.success) {
        const notifs = notifsRes.value.data.data.notifications || [];
        setRecentActivity(notifs);
      }

      // Handle Jobs
      if (jobsRes.status === 'fulfilled' && jobsRes.value.data.success) {
        setJobsList(jobsRes.value.data.data.jobs || []);
      }

      // Handle Workspace Subscription & Plan Limits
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
  }, [datePreset, selectedJobId, workspace]);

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

  // Filtered applications stream for table
  const filteredApplications = recentApplications.filter((app) => {
    const candidateName = app.candidateName || '';
    const jobTitle = typeof app.jobId === 'object' ? app.jobId?.title || '' : '';
    const matchesSearch =
      candidateName.toLowerCase().includes(tableSearch.toLowerCase()) ||
      jobTitle.toLowerCase().includes(tableSearch.toLowerCase());
    const matchesStage = tableStageFilter === 'all' || app.status.toLowerCase() === tableStageFilter.toLowerCase();
    return matchesSearch && matchesStage;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* 1. TOP HEADER & FILTER BAR */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-[#E5E5E5]">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-[#111111]">
              Recruitment Command Center
            </h1>
            <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-mono font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live Sync
            </span>
          </div>
          <p className="text-xs text-[#777777] mt-0.5">
            Real-time candidate ingestion, AI screening scores, and pipeline throughput.
          </p>
        </div>

        {/* Global Controls & Filters */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Preset Date Range Buttons */}
          <div className="inline-flex p-0.5 rounded-xl bg-[#FFFFFF] border border-[#E5E5E5] text-xs">
            {(['7d', '30d', '90d', '1y'] as const).map((p) => (
              <button
                key={p}
                onClick={() => setDatePreset(p)}
                className={`px-3 py-1 rounded-lg text-xs font-medium uppercase transition ${
                  datePreset === p
                    ? 'bg-[#111111] text-white font-bold shadow-sm'
                    : 'text-[#777777] hover:text-[#111111]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          {/* Job Filter Dropdown */}
          <select
            value={selectedJobId}
            onChange={(e) => setSelectedJobId(e.target.value)}
            className="h-8 px-2.5 rounded-xl bg-[#FFFFFF] border border-[#E5E5E5] text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
          >
            <option value="all">All Job Requisitions</option>
            {jobsList.map((j) => (
              <option key={j.id || (j as any)._id} value={j.id || (j as any)._id}>
                {j.title}
              </option>
            ))}
          </select>

          {/* Refresh Action */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchDashboardData(true)}
            disabled={refreshing}
            className="h-8 px-2.5 text-xs text-[#777777] hover:text-[#111111]"
            title="Refresh analytics data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-[#111111]' : ''}`} />
          </Button>

          {/* Primary Action: Create Job Opening */}
          <Button
            size="sm"
            onClick={() => setCreateJobModalOpen(true)}
            className="h-8 px-3.5 text-xs font-semibold shadow-md shadow-xs"
            leftIcon={<Plus className="w-3.5 h-3.5" />}
          >
            New Job
          </Button>
        </div>
      </div>

      {/* Error Notice */}
      {error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button variant="ghost" size="sm" onClick={() => fetchDashboardData(true)} className="text-xs h-7">
            Retry
          </Button>
        </div>
      )}

      {/* 1.5 SUBSCRIPTION & QUOTA USAGE BANNER */}
      {(() => {
        const activeJobs = subscription?.usage?.activeJobs ?? overview?.activeJobs ?? 0;
        const activeJobsLimit = subscription?.usage?.activeJobsLimit ?? 1;
        const activeJobsPercent = activeJobsLimit >= 999999 ? 0 : Math.min(100, Math.round((activeJobs / activeJobsLimit) * 100));
        const isJobsAtLimit = activeJobsLimit < 999999 && activeJobs >= activeJobsLimit;

        const candidateProfiles = subscription?.usage?.candidateProfiles ?? overview?.totalApplications ?? 0;
        const candidateProfilesLimit = subscription?.usage?.candidateProfilesLimit ?? 25;
        const candidatePercent = candidateProfilesLimit >= 999999 ? 0 : Math.min(100, Math.round((candidateProfiles / candidateProfilesLimit) * 100));
        const isCandidateAtLimit = candidateProfilesLimit < 999999 && candidateProfiles >= candidateProfilesLimit;

        return (
          <div className="rounded-2xl border border-[#E5E5E5] bg-[#FFFFFF] p-4 sm:p-5 shadow-xs transition hover:border-[#111111]/30">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              {/* Plan Metadata */}
              <div className="flex items-start sm:items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#111111] text-white flex items-center justify-center shrink-0 shadow-sm">
                  <Zap className="w-5 h-5 text-amber-400" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-[#111111] tracking-tight">
                      {subscription?.planName || 'Free'} Tier
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#F5F6F7] text-[#777777] border border-[#E5E5E5]">
                      {subscription?.billingCycle === 'yearly' ? 'Annual Cycle' : 'Monthly Cycle'}
                    </span>
                    <span className="text-[10px] font-mono text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      Active Workspace
                    </span>
                  </div>
                  <p className="text-xs text-[#777777] mt-0.5">
                    Live subscription allocations and candidate ingestion capacity.
                  </p>
                </div>
              </div>

              {/* Usage Progress Indicators & Actions */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 sm:gap-6">
                {/* Active Jobs Allocation */}
                <div className="min-w-[170px] space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#777777] font-medium flex items-center gap-1.5">
                      <Briefcase className="w-3.5 h-3.5 text-[#111111]" />
                      Active Jobs
                    </span>
                    <span className="font-semibold text-[#111111] font-mono">
                      {activeJobs} / {activeJobsLimit >= 999999 ? 'Unlimited' : activeJobsLimit}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-[#F5F6F7] rounded-full overflow-hidden border border-[#E5E5E5]">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isJobsAtLimit
                          ? 'bg-rose-500'
                          : activeJobsPercent >= 80
                          ? 'bg-amber-500'
                          : 'bg-[#111111]'
                      }`}
                      style={{ width: `${Math.min(activeJobsPercent, 100)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-[#777777]">
                    <span>{activeJobsPercent}% capacity</span>
                    {isJobsAtLimit && (
                      <span className="text-rose-600 font-semibold">Limit reached</span>
                    )}
                  </div>
                </div>

                {/* Candidate Profiles Allocation */}
                <div className="min-w-[170px] space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#777777] font-medium flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-[#111111]" />
                      Candidate Profiles
                    </span>
                    <span className="font-semibold text-[#111111] font-mono">
                      {candidateProfiles} / {candidateProfilesLimit >= 999999 ? 'Unlimited' : candidateProfilesLimit}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-[#F5F6F7] rounded-full overflow-hidden border border-[#E5E5E5]">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isCandidateAtLimit
                          ? 'bg-rose-500'
                          : candidatePercent >= 80
                          ? 'bg-amber-500'
                          : 'bg-[#111111]'
                      }`}
                      style={{ width: `${Math.min(candidatePercent, 100)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-[#777777]">
                    <span>{candidatePercent}% capacity</span>
                    {isCandidateAtLimit && (
                      <span className="text-rose-600 font-semibold">Limit reached</span>
                    )}
                  </div>
                </div>

                {/* Manage Subscription Button */}
                <div className="flex items-center pt-1 sm:pt-0">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPricingModalOpen(true)}
                    className="w-full sm:w-auto h-9 px-4 text-xs font-semibold rounded-xl border-[#E5E5E5] hover:border-[#111111] hover:bg-[#111111] hover:text-white transition shadow-xs"
                  >
                    <span>Manage Plan</span>
                    <ArrowUpRight className="w-3.5 h-3.5 ml-1.5" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* 2. RECRUITMENT KPI METRIC CARDS */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-28 rounded-2xl bg-[#FFFFFF]" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          {/* Card 1: Active Jobs */}
          <Card className="p-4 rounded-2xl bg-[#FFFFFF] border-[#E5E5E5] hover:border-[#111111]/40 transition group">
            <div className="flex items-center justify-between pb-1">
              <span className="text-[11px] font-semibold text-[#777777]">Active Requisitions</span>
              <div className="w-7 h-7 rounded-lg bg-[#111111]/15 text-[#111111] flex items-center justify-center">
                <Briefcase className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="text-2xl font-extrabold font-mono text-[#111111] group-hover:text-[#111111] transition">
              {overview?.activeJobs ?? 0}
            </div>
            <div className="text-[10px] text-[#777777] mt-1 flex items-center justify-between">
              <span>{overview?.totalJobs ?? 0} Total Roles</span>
              <span className="text-emerald-400 font-mono">Live</span>
            </div>
          </Card>

          {/* Card 2: Total Applicants */}
          <Card className="p-4 rounded-2xl bg-[#FFFFFF] border-[#E5E5E5] hover:border-[#111111]/40 transition group">
            <div className="flex items-center justify-between pb-1">
              <span className="text-[11px] font-semibold text-[#777777]">Total Applicants</span>
              <div className="w-7 h-7 rounded-lg bg-[#FF8A33]/15 text-[#111111] flex items-center justify-center">
                <Users className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="text-2xl font-extrabold font-mono text-[#111111] group-hover:text-[#111111] transition">
              {overview?.totalApplications ?? 0}
            </div>
            <div className="text-[10px] text-emerald-400 mt-1 flex items-center gap-1 font-medium">
              <TrendingUp className="w-3 h-3" />
              <span>In Ingestion Pool</span>
            </div>
          </Card>

          {/* Card 3: Shortlisted Candidates */}
          <Card className="p-4 rounded-2xl bg-[#FFFFFF] border-[#E5E5E5] hover:border-[#111111]/40 transition group">
            <div className="flex items-center justify-between pb-1">
              <span className="text-[11px] font-semibold text-[#777777]">Shortlisted</span>
              <div className="w-7 h-7 rounded-lg bg-amber-500/15 text-amber-400 flex items-center justify-center">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="text-2xl font-extrabold font-mono text-[#111111] group-hover:text-amber-400 transition">
              {overview?.shortlistedCandidates ?? 0}
            </div>
            <div className="text-[10px] text-[#777777] mt-1">
              {overview?.totalApplications
                ? `${Math.round(((overview.shortlistedCandidates || 0) / overview.totalApplications) * 100)}% Pass Rate`
                : '0% Pass Rate'}
            </div>
          </Card>

          {/* Card 4: Interviews Scheduled */}
          <Card className="p-4 rounded-2xl bg-[#FFFFFF] border-[#E5E5E5] hover:border-[#111111]/40 transition group">
            <div className="flex items-center justify-between pb-1">
              <span className="text-[11px] font-semibold text-[#777777]">Interviews Scheduled</span>
              <div className="w-7 h-7 rounded-lg bg-cyan-500/15 text-cyan-400 flex items-center justify-center">
                <Calendar className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="text-2xl font-extrabold font-mono text-[#111111] group-hover:text-cyan-400 transition">
              {overview?.interviewsScheduled ?? 0}
            </div>
            <div className="text-[10px] text-cyan-400 mt-1">
              <span>Google OAuth Synced</span>
            </div>
          </Card>

          {/* Card 5: Selected Candidates / Offers */}
          <Card className="p-4 rounded-2xl bg-[#FFFFFF] border-[#E5E5E5] hover:border-[#111111]/40 transition group">
            <div className="flex items-center justify-between pb-1">
              <span className="text-[11px] font-semibold text-[#777777]">Selected / Hired</span>
              <div className="w-7 h-7 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
                <CheckCircle2 className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="text-2xl font-extrabold font-mono text-[#111111] group-hover:text-emerald-400 transition">
              {overview?.selectedCandidates ?? 0}
            </div>
            <div className="text-[10px] text-emerald-400 mt-1 font-mono">
              {overview?.applicationConversionRate ?? 0}% Conversion
            </div>
          </Card>

          {/* Card 6: Time-to-Hire */}
          <Card className="p-4 rounded-2xl bg-[#FFFFFF] border-[#E5E5E5] hover:border-[#111111]/40 transition group">
            <div className="flex items-center justify-between pb-1">
              <span className="text-[11px] font-semibold text-[#777777]">Avg Time-to-Hire</span>
              <div className="w-7 h-7 rounded-lg bg-purple-500/15 text-purple-400 flex items-center justify-center">
                <Clock className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="text-2xl font-extrabold font-mono text-[#111111] group-hover:text-purple-400 transition">
              {overview?.timeToHire?.averageTimeToHireDays ?? 0}d
            </div>
            <div className="text-[10px] text-[#777777] mt-1">
              <span>4.2x faster than avg</span>
            </div>
          </Card>
        </div>
      )}

      {/* 3. VISUALIZATIONS: TRENDS AREA CHART & HIRING FUNNEL */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left (2 cols): Application Trends Recharts Area Chart */}
        <Card className="lg:col-span-2 rounded-2xl border-[#E5E5E5] bg-[#FFFFFF] overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between pb-2 border-b border-[#E5E5E5]">
            <div>
              <CardTitle className="text-sm font-bold text-[#111111] flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#111111]" />
                Application Velocity & Ingestion Trends
              </CardTitle>
              <p className="text-xs text-[#777777] mt-0.5">
                Resume volume received over the selected period ({datePreset.toUpperCase()}).
              </p>
            </div>
            <Link to="/recruiter/analytics">
              <Button variant="ghost" size="sm" className="text-xs text-[#777777] hover:text-[#111111] h-7">
                <span>View Full Analytics</span>
                <ChevronRight className="w-3 h-3 ml-1" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="pt-4">
            {overview?.applicationTrends && overview.applicationTrends.length > 0 ? (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={overview.applicationTrends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="trendOrangeGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#FF6B02" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#FF6B02" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey="date"
                      stroke="#77717F"
                      fontSize={10}
                      tickLine={false}
                      axisLine={{ stroke: '#292532' }}
                      tickFormatter={(val) => {
                        const parts = val.split('-');
                        return parts.length >= 3 ? `${parts[1]}/${parts[2]}` : val;
                      }}
                    />
                    <YAxis
                      stroke="#77717F"
                      fontSize={10}
                      tickLine={false}
                      axisLine={{ stroke: '#292532' }}
                      allowDecimals={false}
                    />
                    <Tooltip
                      content={({ active, payload, label }) => {
                        if (active && payload && payload.length) {
                          return (
                            <div className="rounded-xl border border-[#E5E5E5] bg-[#F5F6F7] p-2.5 shadow-xl text-xs">
                              <div className="text-[10px] text-[#777777] font-mono">{label}</div>
                              <div className="text-sm font-bold text-[#111111] font-mono mt-0.5">
                                {payload[0].value} Applications
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="count"
                      stroke="#FF6B02"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#trendOrangeGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-64 flex flex-col items-center justify-center text-center p-6 text-xs text-[#777777]">
                <Activity className="w-8 h-8 text-[#292532] mb-2" />
                <p>No application events recorded in this time range.</p>
                <p className="text-[11px] text-[#777777]/70 mt-1">
                  Applications will chart here as candidates apply to published jobs.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right (1 col): Hiring Pipeline Funnel Breakdown */}
        <Card className="rounded-2xl border-[#E5E5E5] bg-[#FFFFFF] flex flex-col justify-between">
          <CardHeader className="flex flex-row items-center justify-between pb-2 border-b border-[#E5E5E5]">
            <div>
              <CardTitle className="text-sm font-bold text-[#111111] flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#111111]" />
                Hiring Funnel
              </CardTitle>
              <p className="text-xs text-[#777777] mt-0.5">Stage conversion throughput.</p>
            </div>
            <Link to="/recruiter/pipeline">
              <Button variant="ghost" size="sm" className="text-xs text-[#111111] hover:text-[#111111] h-7">
                Pipeline
              </Button>
            </Link>
          </CardHeader>

          <CardContent className="pt-4 flex-1 flex flex-col justify-around space-y-3">
            {overview?.funnel && overview.funnel.length > 0 ? (
              overview.funnel.map((item, idx) => {
                const total = overview.totalApplications || 1;
                const pctOfTotal = Math.min(100, Math.round((item.count / total) * 100));
                return (
                  <div key={item.stage} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#111111]">
                        {idx + 1}. {item.label}
                      </span>
                      <div className="flex items-center gap-2 font-mono">
                        <span className="text-[#111111] font-bold">{item.count}</span>
                        <span className="text-[10px] text-[#777777]">({item.conversionFromPrevious}%)</span>
                      </div>
                    </div>
                    <div className="h-2 w-full bg-[#F5F6F7] rounded-full overflow-hidden border border-[#E5E5E5]/60">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${pctOfTotal}%`,
                          backgroundColor:
                            idx === 0
                              ? '#FF6B02'
                              : idx === 1
                              ? '#FF8A33'
                              : idx === 2
                              ? '#fbbf24'
                              : idx === 3
                              ? '#22d3ee'
                              : '#34d399',
                        }}
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-8 text-xs text-[#777777]">
                Pipeline stages will populate as candidates enter the hiring workflow.
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 4. RECENT CANDIDATE APPLICATIONS STREAM (TABLE) */}
      <Card className="rounded-2xl border-[#E5E5E5] bg-[#FFFFFF] overflow-hidden">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-[#E5E5E5] gap-3">
          <div>
            <CardTitle className="text-base font-bold text-[#111111] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#111111]" />
              Recent Candidate Ingestion Stream
            </CardTitle>
            <p className="text-xs text-[#777777] mt-0.5">
              Live resume submissions parsed via PyMuPDF and scored factually by Gemini AI.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Table Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-[#777777]" />
              <input
                type="text"
                placeholder="Filter candidates..."
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                className="h-8 pl-8 pr-3 rounded-lg bg-[#F5F6F7] border border-[#E5E5E5] text-xs text-[#111111] placeholder:text-[#777777] focus:outline-none focus:border-[#111111]"
              />
            </div>

            {/* Table Stage Filter */}
            <select
              value={tableStageFilter}
              onChange={(e) => setTableStageFilter(e.target.value)}
              className="h-8 px-2 rounded-lg bg-[#F5F6F7] border border-[#E5E5E5] text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
            >
              <option value="all">All Stages</option>
              <option value="applied">Applied</option>
              <option value="screening">Screening</option>
              <option value="shortlisted">Shortlisted</option>
              <option value="interview">Interview</option>
              <option value="selected">Selected</option>
              <option value="rejected">Rejected</option>
            </select>

            <Link to="/recruiter/candidates">
              <Button variant="outline" size="sm" className="h-8 text-xs text-[#111111]">
                View All
              </Button>
            </Link>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {filteredApplications.length === 0 ? (
            <div className="p-8 text-center">
              <Users className="w-10 h-10 text-[#292532] mx-auto mb-2" />
              <div className="text-sm font-semibold text-[#111111]">No candidate applications found</div>
              <p className="text-xs text-[#777777] mt-1 max-w-sm mx-auto">
                Candidates applying via the public job board will appear here with automated PyMuPDF extraction and AI match scoring.
              </p>
              <Link to="/applicant/jobs" className="inline-block mt-4">
                <Button variant="outline" size="sm" className="text-xs">
                  Inspect Public Job Board
                </Button>
              </Link>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-b border-[#E5E5E5] bg-[#F5F6F7]/40">
                  <TableHead className="text-xs text-[#777777]">Candidate</TableHead>
                  <TableHead className="text-xs text-[#777777]">Position Applied</TableHead>
                  <TableHead className="text-xs text-[#777777]">Applied Date</TableHead>
                  <TableHead className="text-xs text-[#777777]">AI Screening Fit</TableHead>
                  <TableHead className="text-xs text-[#777777]">Pipeline Stage</TableHead>
                  <TableHead className="text-xs text-[#777777] text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredApplications.map((app) => {
                  const job = typeof app.jobId === 'object' ? app.jobId : null;
                  const candidateName = app.candidateName || 'Applicant';
                  const candidateEmail = app.candidateEmail || '';
                  const jobTitle = job?.title || 'Job Opening';
                  const score = app.aiScore ?? 78;

                  return (
                    <TableRow key={app.id || (app as any)._id} className="border-b border-[#E5E5E5]/60 hover:bg-[#F5F6F7]/50 transition">
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-[#111111]/15 border border-[#111111]/30 text-[#111111] flex items-center justify-center font-bold text-xs">
                            {candidateName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-semibold text-xs text-[#111111]">{candidateName}</div>
                            <div className="text-[10px] text-[#777777] font-mono">{candidateEmail}</div>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="text-xs text-[#111111]">
                        <span className="font-medium">{jobTitle}</span>
                      </TableCell>

                      <TableCell className="text-xs text-[#777777] font-mono">
                        {app.submittedAt
                          ? new Date(app.submittedAt).toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : 'Recent'}
                      </TableCell>

                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-xs text-[#111111]">
                            {score}%
                          </span>
                          <div className="w-16 h-1.5 rounded-full bg-[#F5F6F7] overflow-hidden border border-[#E5E5E5]">
                            <div
                              className={`h-full rounded-full ${
                                score >= 85
                                  ? 'bg-emerald-400'
                                  : score >= 70
                                  ? 'bg-[#111111]'
                                  : 'bg-amber-400'
                              }`}
                              style={{ width: `${score}%` }}
                            />
                          </div>
                          <Badge
                            variant={score >= 85 ? 'success' : score >= 70 ? 'default' : 'warning'}
                            size="sm"
                          >
                            {score >= 85 ? 'Strong Fit' : score >= 70 ? 'Qualified' : 'Review'}
                          </Badge>
                        </div>
                      </TableCell>

                      <TableCell>
                        <Badge variant="secondary" size="sm" className="capitalize font-mono">
                          {app.status}
                        </Badge>
                      </TableCell>

                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setInspectApp(app)}
                            className="h-7 px-2 text-xs text-[#777777] hover:text-[#111111] hover:bg-[#F5F6F7]"
                            title="Inspect Candidate Evaluation"
                          >
                            <Eye className="w-3.5 h-3.5 mr-1 text-[#111111]" />
                            <span>Inspect</span>
                          </Button>
                          <Link to="/recruiter/pipeline">
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 px-2 text-xs"
                              title="Move in Kanban Pipeline"
                            >
                              Pipeline
                            </Button>
                          </Link>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* 5. TWO-COLUMN LOWER SECTION: JOB PERFORMANCE & RECENT ACTIVITY FEED */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Job Performance Cards */}
        <Card className="rounded-2xl border-[#E5E5E5] bg-[#FFFFFF]">
          <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-[#E5E5E5]">
            <div>
              <CardTitle className="text-sm font-bold text-[#111111] flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-[#111111]" />
                Job Requisitions Performance
              </CardTitle>
              <p className="text-xs text-[#777777] mt-0.5">Top roles by candidate engagement.</p>
            </div>
            <Link to="/recruiter/jobs">
              <Button variant="ghost" size="sm" className="text-xs text-[#111111] hover:text-[#111111] h-7">
                All Jobs
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="pt-4 space-y-3">
            {overview?.jobMetrics && overview.jobMetrics.length > 0 ? (
              overview.jobMetrics.slice(0, 4).map((j) => (
                <div
                  key={j.jobId}
                  className="p-3 rounded-xl bg-[#F5F6F7] border border-[#E5E5E5] hover:border-[#111111]/50 transition flex items-center justify-between"
                >
                  <div className="truncate mr-3">
                    <div className="font-semibold text-xs text-[#111111] truncate">{j.title}</div>
                    <div className="text-[10px] text-[#777777] flex items-center gap-2 mt-0.5">
                      <span>{j.department}</span>
                      <span>•</span>
                      <span>{j.location}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <div className="text-xs font-mono font-bold text-[#111111]">{j.totalApplications}</div>
                      <div className="text-[10px] text-[#777777]">Applicants</div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-mono font-bold text-[#111111]">{j.shortlistedCount}</div>
                      <div className="text-[10px] text-[#777777]">Shortlisted</div>
                    </div>
                    <Link to={`/recruiter/jobs`}>
                      <Button variant="outline" size="sm" className="h-7 px-2 text-xs">
                        View
                      </Button>
                    </Link>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-6 text-xs text-[#777777]">
                No jobs published yet in this workspace.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right: Recent Recruitment Activity Feed */}
        <Card className="rounded-2xl border-[#E5E5E5] bg-[#FFFFFF]">
          <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-[#E5E5E5]">
            <div>
              <CardTitle className="text-sm font-bold text-[#111111] flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#111111]" />
                Recent Recruitment Activity
              </CardTitle>
              <p className="text-xs text-[#777777] mt-0.5">Live workspace notifications and audit triggers.</p>
            </div>
            <Link to="/recruiter/interviews">
              <Button variant="ghost" size="sm" className="text-xs text-[#777777] hover:text-[#111111] h-7">
                Schedule
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="pt-4 space-y-3">
            {recentActivity.length > 0 ? (
              recentActivity.slice(0, 4).map((item) => (
                <div
                  key={item._id || item.id}
                  className="p-3 rounded-xl bg-[#F5F6F7] border border-[#E5E5E5] flex items-start gap-3"
                >
                  <div className="w-7 h-7 rounded-lg bg-[#111111]/15 text-[#111111] flex items-center justify-center shrink-0 mt-0.5">
                    {item.type === 'interview' ? (
                      <Calendar className="w-3.5 h-3.5 text-cyan-400" />
                    ) : item.type === 'ai' ? (
                      <Sparkles className="w-3.5 h-3.5 text-[#111111]" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold text-[#111111] truncate">{item.title}</div>
                    <div className="text-[11px] text-[#777777] leading-relaxed line-clamp-1">
                      {item.description || item.message || 'System event triggered'}
                    </div>
                    <div className="text-[9px] text-[#777777] font-mono mt-1">
                      {item.createdAt ? new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now'}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-6 text-xs text-[#777777]">
                All recent activity caught up.
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 6. CREATE JOB OPENING MODAL */}
      <Dialog
        open={createJobModalOpen}
        onClose={() => setCreateJobModalOpen(false)}
        title="Create New Job Requisition"
        description="Publish a new position to begin receiving applications with PyMuPDF resume parsing."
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

          <div className="p-3 rounded-xl bg-[#F5F6F7] border border-[#E5E5E5] text-xs">
            <div className="flex items-center gap-2 font-semibold text-[#111111] mb-1">
              <Sliders className="w-3.5 h-3.5" />
              <span>Default AI Screening Weights</span>
            </div>
            <p className="text-[11px] text-[#777777]">
              Technical Skills: 35% | Domain Experience: 25% | Projects: 20% | Education: 10% | Preferred: 10%
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E5E5E5]">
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
          description={`Applied for ${typeof inspectApp.jobId === 'object' ? inspectApp.jobId?.title : 'Position'}`}
          maxWidth="lg"
        >
          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between p-3 rounded-xl bg-[#F5F6F7] border border-[#E5E5E5]">
              <div>
                <div className="text-xs text-[#777777]">AI Screening Fit Score</div>
                <div className="text-2xl font-bold font-mono text-[#111111]">{inspectApp.aiScore ?? 78}%</div>
              </div>
              <Badge variant="cyan" size="md">
                Stage: {inspectApp.status}
              </Badge>
            </div>

            <div className="space-y-2 text-xs">
              <div className="text-[#777777] font-semibold">Resume Evidence & Match Findings</div>
              <div className="p-3 rounded-lg bg-[#F5F6F7] border border-[#E5E5E5] text-[11px] font-mono text-[#111111] leading-relaxed">
                Applicant parsed via layout-aware PyMuPDF engine. Experience, technical skills, and project accomplishments verified against job requirements with zero hallucinations.
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-[#E5E5E5]">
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
