import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  TrendingUp,
  Users,
  Briefcase,
  Calendar,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  Download,
  Filter,
  Search,
  Send,
  Bot,
  User,
  ShieldCheck,
  RefreshCw,
  AlertCircle,
  ArrowUpDown,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
  LabelList,
} from 'recharts';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Skeleton } from '@/components/ui/Skeleton';
import { api } from '@/services/api';
import {
  RecruitmentOverview,
  Job,
  Application,
  AssistantResponse,
} from '@/types';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  data?: any;
  suggestions?: string[];
  timestamp: string;
}

const PERIOD_OPTIONS = [
  { short: '7D', full: 'Last 7 days', value: '7d' },
  { short: '30D', full: 'Last 30 days', value: '30d' },
  { short: '90D', full: 'Last 90 days', value: '90d' },
  { short: '1Y', full: 'Last 1 year', value: '1y' },
  { short: 'All', full: 'All time', value: 'all' },
] as const;

const FUNNEL_GRAYS = ['#18181B', '#3F3F46', '#52525B', '#71717A', '#A1A1AA', '#D4D4D8'];

const CHART_TOOLTIP_STYLE = {
  backgroundColor: '#FFFFFF',
  borderColor: '#E4E4E7',
  borderRadius: '8px',
  color: '#09090B',
  fontSize: '12px',
  boxShadow: '0 4px 12px rgba(9, 9, 11, 0.08)',
};

type SortColumn =
  | 'title'
  | 'totalApplications'
  | 'shortlistedCount'
  | 'interviewCount'
  | 'selectedCount'
  | 'averageAiScore'
  | 'timeToHireDays';

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
  }).format(d);
}

function formatUpdatedAgo(date: Date | null): string {
  if (!date) return 'Updated just now';
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return 'Updated just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `Updated ${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  return `Updated ${hrs} hr ago`;
}

export function RecruiterAnalyticsPage() {
  const [overview, setOverview] = useState<RecruitmentOverview | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  // Filters
  const [preset, setPreset] = useState<string>('30d');
  const [selectedJobId, setSelectedJobId] = useState<string>('all');
  const [tableSearch, setTableSearch] = useState<string>('');
  const [sortCol, setSortCol] = useState<SortColumn>('totalApplications');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  // AI Copilot Modal
  const [assistantOpen, setAssistantOpen] = useState<boolean>(false);
  const [assistantInput, setAssistantInput] = useState<string>('');
  const [assistantLoading, setAssistantLoading] = useState<boolean>(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'm-welcome',
      sender: 'assistant',
      text: 'Hello. I am your HireFlow AI Recruiting Copilot.\n\nAsk about your candidate pool, pipeline velocity, hiring funnel, or AI match evaluations using verified workspace records.',
      suggestions: [
        'How many applications did we receive this month?',
        'Which candidates have the highest skill match?',
        'Show candidates for the React developer position',
        'How many candidates are awaiting interviews?',
        'Summarize the hiring funnel',
      ],
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [overviewRes, appsRes] = await Promise.all([
        api.get('/analytics/overview', {
          params: {
            preset: preset !== 'all' ? preset : undefined,
            jobId: selectedJobId !== 'all' ? selectedJobId : undefined,
          },
        }),
        api
          .get('/applications/recruiter', {
            params: {
              jobId: selectedJobId !== 'all' ? selectedJobId : undefined,
              limit: 200,
            },
          })
          .catch(() => ({ data: { success: false, data: { applications: [] } } })),
      ]);

      if (overviewRes.data.success) {
        setOverview(overviewRes.data.data);
        setLastUpdated(new Date());
      } else {
        setError('Unable to load analytics overview.');
      }

      if (appsRes.data?.success) {
        setApplications(appsRes.data.data?.applications || []);
      }
    } catch (err: any) {
      console.error('Failed to fetch analytics overview:', err);
      setError(err?.message || 'Failed to load analytics data. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [preset, selectedJobId]);

  const fetchJobs = useCallback(async () => {
    try {
      const res = await api.get('/jobs');
      if (res.data.success) {
        setJobs(res.data.data.jobs || []);
      }
    } catch (err) {
      console.error('Failed to fetch jobs:', err);
    }
  }, []);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  useEffect(() => {
    if (assistantOpen) {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, assistantOpen]);

  const handleExportCsv = async () => {
    try {
      const res = await api.get('/analytics/export', {
        params: {
          preset: preset !== 'all' ? preset : undefined,
          jobId: selectedJobId !== 'all' ? selectedJobId : undefined,
          format: 'csv',
        },
        responseType: 'blob',
      });

      const blob = new Blob([res.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `recruitment-analytics-${preset}-${Date.now()}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to export CSV report:', err);
    }
  };

  const handleSendAssistantQuery = async (queryText: string) => {
    const q = queryText.trim();
    if (!q || assistantLoading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: q,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setAssistantInput('');
    setAssistantLoading(true);

    try {
      const res = await api.post('/assistant/query', { query: q });
      if (res.data.success) {
        const resp: AssistantResponse = res.data.data;
        const botMsg: ChatMessage = {
          id: `b-${Date.now()}`,
          sender: 'assistant',
          text: resp.message,
          data: resp.data,
          suggestions: resp.suggestions,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, botMsg]);
      }
    } catch (err: any) {
      const errorMsg: ChatMessage = {
        id: `e-${Date.now()}`,
        sender: 'assistant',
        text:
          err.response?.data?.message ||
          'Sorry, I encountered an issue processing your query. Please try again.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setAssistantLoading(false);
    }
  };

  // Derive per-job time-to-hire from real hired applications
  const timeToHireByJob = useMemo(() => {
    const map = new Map<string, number[]>();
    for (const app of applications) {
      if (app.status !== 'selected' && app.status !== 'offer') continue;
      const jId = typeof app.jobId === 'string' ? app.jobId : app.jobId?.id || (app.jobId as any)?._id;
      if (!jId) continue;
      const start = new Date(app.submittedAt || app.createdAt).getTime();
      const end = new Date(app.updatedAt).getTime();
      if (Number.isNaN(start) || Number.isNaN(end) || end < start) continue;
      const days = Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)));
      if (!map.has(jId)) map.set(jId, []);
      map.get(jId)!.push(days);
    }
    const avgMap = new Map<string, number>();
    for (const [jobId, arr] of map.entries()) {
      avgMap.set(jobId, Math.round(arr.reduce((a, b) => a + b, 0) / arr.length));
    }
    return avgMap;
  }, [applications]);

  // Source of applicants derived from real application profile links
  const sourceBreakdown = useMemo(() => {
    const total = applications.length;
    if (total === 0) return [];
    let linkedIn = 0;
    let gitHub = 0;
    let portfolio = 0;
    let direct = 0;

    for (const app of applications) {
      if (app.linkedInUrl) linkedIn += 1;
      else if (app.gitHubUrl) gitHub += 1;
      else if (app.portfolioUrl) portfolio += 1;
      else direct += 1;
    }

    return [
      { source: 'Direct Portal', count: direct },
      { source: 'LinkedIn', count: linkedIn },
      { source: 'GitHub', count: gitHub },
      { source: 'Portfolio', count: portfolio },
    ]
      .filter((s) => s.count > 0)
      .map((s) => ({
        ...s,
        percent: Math.round((s.count / total) * 100),
      }))
      .sort((a, b) => b.count - a.count);
  }, [applications]);

  // AI match score histogram derived from real applications
  const scoreHistogram = useMemo(() => {
    const buckets = [
      { range: '0–39%', min: 0, max: 39, count: 0 },
      { range: '40–59%', min: 40, max: 59, count: 0 },
      { range: '60–74%', min: 60, max: 74, count: 0 },
      { range: '75–89%', min: 75, max: 89, count: 0 },
      { range: '90–100%', min: 90, max: 100, count: 0 },
    ];
    let scoredCount = 0;
    for (const app of applications) {
      if (typeof app.aiScore !== 'number') continue;
      scoredCount += 1;
      const bucket = buckets.find((b) => app.aiScore! >= b.min && app.aiScore! <= b.max);
      if (bucket) bucket.count += 1;
    }
    return { buckets, scoredCount };
  }, [applications]);

  // Funnel data with right-hand formatted label
  const funnelData = useMemo(() => {
    return (overview?.funnel || []).map((stage) => ({
      ...stage,
      displayLabel: stage.label === 'AI Screening' ? 'AI Screened' : stage.label,
      summaryText: `${stage.count} · ${stage.conversionFromPrevious}%`,
    }));
  }, [overview?.funnel]);

  // Application trend change calculation (first half vs second half of returned period)
  const trendSummary = useMemo(() => {
    const pts = overview?.applicationTrends || [];
    if (pts.length < 2) return '—';
    const mid = Math.floor(pts.length / 2);
    const first = pts.slice(0, mid).reduce((acc, p) => acc + p.count, 0);
    const second = pts.slice(mid).reduce((acc, p) => acc + p.count, 0);
    if (first === 0) return second > 0 ? `↑ ${second} new` : '—';
    const pct = Math.round(((second - first) / first) * 100);
    if (pct === 0) return '0%';
    return pct > 0 ? `↑ ${pct}%` : `↓ ${Math.abs(pct)}%`;
  }, [overview?.applicationTrends]);

  // Sortable Openings performance table
  const sortedJobMetrics = useMemo(() => {
    const base = (overview?.jobMetrics || []).map((j) => ({
      ...j,
      timeToHireDays:
        timeToHireByJob.get(j.jobId) ??
        (j.selectedCount > 0 ? overview?.timeToHire.averageTimeToHireDays ?? null : null),
    }));

    const filtered = base.filter((j) => {
      if (!tableSearch.trim()) return true;
      const term = tableSearch.toLowerCase();
      return (
        j.title.toLowerCase().includes(term) ||
        j.department.toLowerCase().includes(term) ||
        j.location.toLowerCase().includes(term)
      );
    });

    return filtered.sort((a, b) => {
      const av = a[sortCol] ?? -1;
      const bv = b[sortCol] ?? -1;
      if (typeof av === 'string' && typeof bv === 'string') {
        return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
      }
      return sortDir === 'asc'
        ? Number(av) - Number(bv)
        : Number(bv) - Number(av);
    });
  }, [overview?.jobMetrics, overview?.timeToHire.averageTimeToHireDays, timeToHireByJob, tableSearch, sortCol, sortDir]);

  const handleSort = (col: SortColumn) => {
    if (sortCol === col) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortCol(col);
      setSortDir('desc');
    }
  };

  const shortlistPercent =
    overview && overview.totalApplications > 0
      ? Math.round((overview.shortlistedCandidates / overview.totalApplications) * 100)
      : null;

  return (
    <div className="space-y-4 pb-8">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-[#E4E4E7]">
        <div className="min-w-0">
          <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[#09090B] leading-tight whitespace-nowrap">
            Analytics
          </h1>
          <p className="text-xs text-[#52525B] mt-0.5 truncate md:whitespace-normal">
            Pipeline throughput, funnel conversion, time-to-hire and AI match quality.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            className="h-8 px-3 text-xs font-medium whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 mr-1.5 text-[#52525B]" strokeWidth={1.75} />
            Export CSV
          </Button>
          <Button
            size="sm"
            onClick={() => setAssistantOpen(true)}
            className="h-8 px-3 text-xs font-medium whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} />
            Ask Copilot
          </Button>
        </div>
      </div>

      {/* FILTER BAR */}
      <div className="bg-[#FFFFFF] border border-[#E4E4E7] rounded-[12px] p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Segmented Period Control */}
          <div
            role="tablist"
            aria-label="Analytics time period"
            className="inline-flex items-center p-0.5 rounded-[8px] bg-[#F4F4F5] border border-[#E4E4E7]"
          >
            {PERIOD_OPTIONS.map((p) => {
              const selected = preset === p.value;
              return (
                <button
                  key={p.value}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  title={p.full}
                  onClick={() => setPreset(p.value)}
                  className={`h-8 px-3 rounded-[6px] text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1] ${
                    selected
                      ? 'bg-[#6366F1] text-[#FFFFFF]'
                      : 'bg-transparent text-[#6B7280] hover:text-[#171923]'
                  }`}
                >
                  {p.short}
                </button>
              );
            })}
          </div>

          {/* Opening Select with inline Filter icon */}
          <div className="relative w-full sm:w-auto">
            <Filter
              className="w-4 h-4 text-[#52525B] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.75}
            />
            <select
              value={selectedJobId}
              onChange={(e) => setSelectedJobId(e.target.value)}
              aria-label="Filter by job opening"
              className="h-8 w-full sm:min-w-[220px] sm:max-w-[320px] pl-8 pr-7 rounded-[8px] bg-[#FFFFFF] border border-[#E4E4E7] text-xs text-[#09090B] focus:outline-none focus:border-[#09090B]"
            >
              <option value="all">All openings ({jobs.length})</option>
              {jobs.map((j) => (
                <option key={j.id || (j as any)._id} value={j.id || (j as any)._id}>
                  {j.title} ({j.department})
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchOverview}
          className="inline-flex items-center gap-1.5 text-xs text-[#52525B] hover:text-[#09090B] transition-colors whitespace-nowrap px-2 py-1 rounded-[6px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#09090B]"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} strokeWidth={1.75} />
          <span>{formatUpdatedAgo(lastUpdated)} · Refresh</span>
        </button>
      </div>

      {/* CONTENT STATES */}
      {loading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <Skeleton key={i} className="h-28 rounded-[12px] bg-[#FFFFFF]" />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Skeleton className="h-80 rounded-[12px] bg-[#FFFFFF]" />
            <Skeleton className="h-80 rounded-[12px] bg-[#FFFFFF]" />
          </div>
        </div>
      ) : error ? (
        <Card className="p-8 bg-[#FFFFFF] border border-[#E4E4E7] rounded-[12px] flex flex-col items-center justify-center text-center gap-3">
          <AlertCircle className="w-6 h-6 text-[#52525B]" strokeWidth={1.75} />
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-[#09090B]">Failed to load analytics</h2>
            <p className="text-xs text-[#52525B]">{error}</p>
          </div>
          <Button size="sm" variant="outline" onClick={fetchOverview} className="h-8 text-xs">
            Retry
          </Button>
        </Card>
      ) : overview ? (
        <>
          {/* UNIFIED 8-METRIC SEGMENTED GRID */}
          <div className="rounded-[10px] border border-[#E4E4E7] bg-[#FFFFFF] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-x divide-y divide-[#E4E4E7] overflow-hidden">
            <div
              title="Total applications submitted in the selected period and opening filter."
              className="p-3.5 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[#52525B] whitespace-nowrap">
                  Total applications
                </span>
                <Users className="w-3.5 h-3.5 text-[#A1A1AA] shrink-0" strokeWidth={1.75} />
              </div>
              <div className="flex items-baseline justify-between gap-2 mt-1.5">
                <span className="text-xl font-semibold text-[#09090B] tabular-nums leading-none">
                  {overview.totalApplications}
                </span>
                <span className="text-[11px] text-[#52525B] truncate">
                  {trendSummary !== '—' ? `${trendSummary} vs prev.` : '—'}
                </span>
              </div>
            </div>

            <div
              title="Published openings out of total requisitions in the workspace."
              className="p-3.5 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[#52525B] whitespace-nowrap">
                  Active openings
                </span>
                <Briefcase className="w-3.5 h-3.5 text-[#A1A1AA] shrink-0" strokeWidth={1.75} />
              </div>
              <div className="flex items-baseline justify-between gap-2 mt-1.5">
                <span className="text-xl font-semibold text-[#09090B] tabular-nums leading-none">
                  {overview.activeJobs}{' '}
                  <span className="text-xs font-normal text-[#52525B]">/ {overview.totalJobs}</span>
                </span>
                <span className="text-[11px] text-[#52525B] truncate">
                  {overview.draftJobs}d · {overview.closedJobs}c
                </span>
              </div>
            </div>

            <div
              title="Count of scheduled and rescheduled interview rounds."
              className="p-3.5 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2 min-w-0">
                <span className="text-[11px] font-medium text-[#52525B] truncate">
                  Interviews scheduled
                </span>
                <Calendar className="w-3.5 h-3.5 text-[#A1A1AA] shrink-0" strokeWidth={1.75} />
              </div>
              <div className="flex items-baseline justify-between gap-2 mt-1.5">
                <span className="text-xl font-semibold text-[#09090B] tabular-nums leading-none">
                  {overview.interviewsScheduled}
                </span>
                <span className="text-[11px] text-[#52525B] truncate">Calendar synced</span>
              </div>
            </div>

            <div
              title="Candidates marked as selected / offer accepted."
              className="p-3.5 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[#52525B] whitespace-nowrap">
                  Hires
                </span>
                <CheckCircle2 className="w-3.5 h-3.5 text-[#A1A1AA] shrink-0" strokeWidth={1.75} />
              </div>
              <div className="flex items-baseline justify-between gap-2 mt-1.5">
                <span className="text-xl font-semibold text-[#09090B] tabular-nums leading-none">
                  {overview.selectedCandidates}
                </span>
                <span className="text-[11px] text-[#52525B] truncate">Offer accepted</span>
              </div>
            </div>

            <div
              title="Shortlisted candidates divided by total applications."
              className="p-3.5 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[#52525B] whitespace-nowrap">
                  Shortlisted
                </span>
                <Sparkles className="w-3.5 h-3.5 text-[#A1A1AA] shrink-0" strokeWidth={1.75} />
              </div>
              <div className="flex items-baseline justify-between gap-2 mt-1.5">
                <span className="text-xl font-semibold text-[#09090B] tabular-nums leading-none">
                  {overview.shortlistedCandidates}{' '}
                  <span className="text-xs font-normal text-[#52525B]">
                    {shortlistPercent !== null ? `(${shortlistPercent}%)` : '—'}
                  </span>
                </span>
                <span className="text-[11px] text-[#52525B] truncate">Share of total</span>
              </div>
            </div>

            <div
              title="Applications moved to rejected status."
              className="p-3.5 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[#52525B] whitespace-nowrap">
                  Rejected
                </span>
                <XCircle className="w-3.5 h-3.5 text-[#A1A1AA] shrink-0" strokeWidth={1.75} />
              </div>
              <div className="flex items-baseline justify-between gap-2 mt-1.5">
                <span className="text-xl font-semibold text-[#09090B] tabular-nums leading-none">
                  {overview.rejectedApplications}
                </span>
                <span className="text-[11px] text-[#52525B] truncate">Archived</span>
              </div>
            </div>

            <div
              title="Formula: (Hires / Total applications) × 100."
              className="p-3.5 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[#52525B] whitespace-nowrap">
                  Application → hire
                </span>
                <TrendingUp className="w-3.5 h-3.5 text-[#A1A1AA] shrink-0" strokeWidth={1.75} />
              </div>
              <div className="flex items-baseline justify-between gap-2 mt-1.5">
                <span className="text-xl font-semibold text-[#09090B] tabular-nums leading-none">
                  {overview.totalApplications > 0 ? `${overview.applicationConversionRate}%` : '—'}
                </span>
                <span className="text-[11px] text-[#52525B] truncate">
                  Offer: {overview.interviewsScheduled > 0 ? `${overview.interviewToOfferRate}%` : '—'}
                </span>
              </div>
            </div>

            <div
              title="Average days from application submission to hire decision."
              className="p-3.5 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[#52525B] whitespace-nowrap">
                  Avg. time to hire
                </span>
                <Clock className="w-3.5 h-3.5 text-[#A1A1AA] shrink-0" strokeWidth={1.75} />
              </div>
              <div className="flex items-baseline justify-between gap-2 mt-1.5">
                <span className="text-xl font-semibold text-[#09090B] tabular-nums leading-none">
                  {overview.timeToHire.totalHiredCount > 0
                    ? `${overview.timeToHire.averageTimeToHireDays}d`
                    : '—'}
                </span>
                <span className="text-[11px] text-[#52525B] truncate">
                  {overview.timeToHire.totalHiredCount > 0
                    ? `${overview.timeToHire.minTimeToHireDays}d–${overview.timeToHire.maxTimeToHireDays}d`
                    : 'No hires'}
                </span>
              </div>
            </div>
          </div>

          {/* PRIMARY CHARTS ROW (SIDE BY SIDE, EQUAL HEIGHT >= 320px) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 1. Hiring Funnel */}
            <Card className="bg-[#FFFFFF] border-[#E4E4E7] rounded-[12px] flex flex-col">
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-semibold text-[#09090B]">
                  Hiring funnel
                </CardTitle>
                <p className="text-xs text-[#52525B] mt-0.5">Conversion between stages</p>
              </CardHeader>
              <CardContent className="pt-4 flex-1 flex flex-col justify-between">
                {funnelData.length === 0 ? (
                  <div className="min-h-[280px] flex items-center justify-center text-xs text-[#52525B]">
                    Not enough data for this period
                  </div>
                ) : (
                  <>
                    <div
                      className="h-[280px] w-full"
                      role="img"
                      aria-label="Hiring funnel horizontal bar chart showing candidate counts and stage conversion rates"
                    >
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={funnelData}
                          layout="vertical"
                          margin={{ top: 8, right: 86, left: 4, bottom: 8 }}
                        >
                          <CartesianGrid stroke="#E4E4E7" horizontal={false} />
                          <XAxis
                            type="number"
                            allowDecimals={false}
                            stroke="#A1A1AA"
                            fontSize={12}
                            tickLine={false}
                            axisLine={{ stroke: '#E4E4E7' }}
                          />
                          <YAxis
                            type="category"
                            dataKey="displayLabel"
                            width={116}
                            stroke="#52525B"
                            fontSize={12}
                            tickLine={false}
                            axisLine={false}
                          />
                          <Tooltip
                            contentStyle={CHART_TOOLTIP_STYLE}
                            formatter={(val: any, _name: any, item: any) => [
                              `${val} candidates (${item.payload.conversionFromPrevious}% from prev. stage)`,
                              item.payload.displayLabel,
                            ]}
                          />
                          <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={22} isAnimationActive={false}>
                            {funnelData.map((_entry, index) => (
                              <Cell
                                key={`funnel-${index}`}
                                fill={FUNNEL_GRAYS[index % FUNNEL_GRAYS.length]}
                              />
                            ))}
                            <LabelList
                              dataKey="summaryText"
                              position="right"
                              content={(props: any) => {
                                const { x = 0, y = 0, width = 0, height = 0, value } = props;
                                return (
                                  <text
                                    x={Number(x) + Number(width) + 8}
                                    y={Number(y) + Number(height) / 2}
                                    fill="#52525B"
                                    fontSize={12}
                                    dominantBaseline="central"
                                  >
                                    {value}
                                  </text>
                                );
                              }}
                            />
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>

                    {/* Visually hidden accessible data table */}
                    <div className="sr-only">
                      <table>
                        <caption>Hiring funnel conversion data</caption>
                        <thead>
                          <tr>
                            <th>Stage</th>
                            <th>Count</th>
                            <th>Conversion from previous stage</th>
                          </tr>
                        </thead>
                        <tbody>
                          {funnelData.map((s) => (
                            <tr key={s.stage}>
                              <td>{s.displayLabel}</td>
                              <td>{s.count}</td>
                              <td>{s.conversionFromPrevious}%</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* 2. Application Trend */}
            <Card className="bg-[#FFFFFF] border-[#E4E4E7] rounded-[12px] flex flex-col">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle className="text-base font-semibold text-[#09090B]">
                      Application trend
                    </CardTitle>
                    <p className="text-xs text-[#52525B] mt-0.5">
                      Daily applicant submissions over selected period
                    </p>
                  </div>
                  <span className="text-xs font-medium text-[#52525B] tabular-nums whitespace-nowrap">
                    {overview.totalApplications} applications · {trendSummary}
                  </span>
                </div>
              </CardHeader>
              <CardContent className="pt-4 flex-1 flex flex-col justify-between">
                <div
                  className="h-[280px] w-full"
                  role="img"
                  aria-label="Application trend chart showing daily applicant submissions"
                >
                  {overview.applicationTrends.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-xs text-[#52525B]">
                      Not enough data for this period
                    </div>
                  ) : overview.applicationTrends.length <= 2 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={overview.applicationTrends}
                        margin={{ top: 10, right: 16, left: -16, bottom: 0 }}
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
                          allowDecimals={false}
                          tickLine={false}
                          axisLine={false}
                        />
                        <Tooltip
                          contentStyle={CHART_TOOLTIP_STYLE}
                          labelFormatter={(label) => formatShortDate(String(label))}
                          formatter={(value: any) => [`${value} applications`, 'Volume']}
                        />
                        <Bar dataKey="count" fill="#18181B" radius={[6, 6, 0, 0]} barSize={36} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={overview.applicationTrends}
                        margin={{ top: 10, right: 16, left: -16, bottom: 0 }}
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
                          allowDecimals={false}
                          tickLine={false}
                          axisLine={false}
                        />
                        <Tooltip
                          contentStyle={CHART_TOOLTIP_STYLE}
                          labelFormatter={(label) => formatShortDate(String(label))}
                          formatter={(value: any) => [`${value} applications`, 'Volume']}
                        />
                        <Area
                          type="monotone"
                          dataKey="count"
                          stroke="#6366F1"
                          strokeWidth={2}
                          fill="#6366F1"
                          fillOpacity={0.1}
                          dot={false}
                          activeDot={{ r: 4, fill: '#6366F1', stroke: '#FFFFFF', strokeWidth: 2 }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </div>

                {/* Visually hidden accessible data table */}
                <div className="sr-only">
                  <table>
                    <caption>Application trend data</caption>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Applications</th>
                      </tr>
                    </thead>
                    <tbody>
                      {overview.applicationTrends.map((pt) => (
                        <tr key={pt.date}>
                          <td>{formatShortDate(pt.date)}</td>
                          <td>{pt.count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* SECONDARY ANALYTICS ROW: Time to hire by job, Source of applicants, AI match score distribution */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Time to hire by job */}
            <Card className="bg-[#FFFFFF] border-[#E4E4E7] rounded-[12px]">
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-semibold text-[#09090B]">
                  Time to hire by job
                </CardTitle>
                <p className="text-xs text-[#52525B] mt-0.5">Average days to hire per opening</p>
              </CardHeader>
              <CardContent className="pt-2">
                {sortedJobMetrics.length === 0 ? (
                  <div className="py-10 text-center text-xs text-[#52525B]">
                    Not enough data for this period
                  </div>
                ) : (
                  <div className="divide-y divide-[#E4E4E7]">
                    {sortedJobMetrics.slice(0, 6).map((j) => (
                      <div key={j.jobId} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                        <span className="font-medium text-[#09090B] truncate">{j.title}</span>
                        <span className="text-[#52525B] tabular-nums whitespace-nowrap">
                          {j.timeToHireDays !== null ? `${j.timeToHireDays}d` : '—'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Source of applicants */}
            <Card className="bg-[#FFFFFF] border-[#E4E4E7] rounded-[12px]">
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-semibold text-[#09090B]">
                  Source of applicants
                </CardTitle>
                <p className="text-xs text-[#52525B] mt-0.5">Distribution by candidate profile channel</p>
              </CardHeader>
              <CardContent className="pt-2">
                {sourceBreakdown.length === 0 ? (
                  <div className="py-10 text-center text-xs text-[#52525B]">
                    Not enough data for this period
                  </div>
                ) : (
                  <div className="space-y-3 pt-1">
                    {sourceBreakdown.map((item) => (
                      <div key={item.source} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[#09090B]">{item.source}</span>
                          <span className="text-[#52525B] tabular-nums">
                            {item.count} ({item.percent}%)
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-[#F4F4F5] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#18181B]"
                            style={{ width: `${item.percent}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* AI match score distribution */}
            <Card className="bg-[#FFFFFF] border-[#E4E4E7] rounded-[12px]">
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-semibold text-[#09090B]">
                  AI match score distribution
                </CardTitle>
                <p className="text-xs text-[#52525B] mt-0.5">
                  Histogram across screened applicants
                </p>
              </CardHeader>
              <CardContent className="pt-2">
                {scoreHistogram.scoredCount === 0 ? (
                  <div className="h-[180px] flex items-center justify-center text-xs text-[#52525B]">
                    Not enough data for this period
                  </div>
                ) : (
                  <div
                    className="h-[180px] w-full"
                    role="img"
                    aria-label="Histogram of AI match scores across applicants"
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={scoreHistogram.buckets}
                        margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
                      >
                        <CartesianGrid stroke="#E4E4E7" vertical={false} />
                        <XAxis
                          dataKey="range"
                          stroke="#A1A1AA"
                          fontSize={11}
                          tickLine={false}
                          axisLine={{ stroke: '#E4E4E7' }}
                        />
                        <YAxis
                          stroke="#A1A1AA"
                          fontSize={11}
                          allowDecimals={false}
                          tickLine={false}
                          axisLine={false}
                        />
                        <Tooltip
                          contentStyle={CHART_TOOLTIP_STYLE}
                          formatter={(val: any) => [`${val} applicants`, 'Count']}
                        />
                        <Bar dataKey="count" radius={[4, 4, 0, 0]} barSize={24}>
                          {scoreHistogram.buckets.map((_b, i) => (
                            <Cell key={i} fill={FUNNEL_GRAYS[4 - Math.min(i, 4)]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* OPENINGS PERFORMANCE TABLE */}
          <Card className="bg-[#FFFFFF] border-[#E4E4E7] rounded-[12px] overflow-hidden">
            <CardHeader className="pb-3 border-b border-[#E4E4E7]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <CardTitle className="text-base font-semibold text-[#09090B]">
                    Openings performance
                  </CardTitle>
                  <p className="text-xs text-[#52525B] mt-0.5">
                    Conversion rates, AI match averages, and time-to-hire by job opening
                  </p>
                </div>

                <div className="relative w-full sm:w-64">
                  <Search
                    className="w-4 h-4 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2"
                    strokeWidth={1.75}
                  />
                  <input
                    type="text"
                    value={tableSearch}
                    onChange={(e) => setTableSearch(e.target.value)}
                    placeholder="Search roles or departments..."
                    className="w-full h-8 pl-9 pr-3 rounded-[8px] bg-[#FFFFFF] border border-[#E4E4E7] text-xs text-[#09090B] placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#09090B]"
                  />
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-[#52525B]">
                    {(
                      [
                        { key: 'title', label: 'Job', align: 'text-left' },
                        { key: 'totalApplications', label: 'Applicants', align: 'text-right' },
                        { key: 'shortlistedCount', label: 'Shortlisted', align: 'text-right' },
                        { key: 'interviewCount', label: 'Interviews', align: 'text-right' },
                        { key: 'selectedCount', label: 'Hires', align: 'text-right' },
                        { key: 'averageAiScore', label: 'Avg. score', align: 'text-right' },
                        { key: 'timeToHireDays', label: 'Time to hire', align: 'text-right' },
                      ] as const
                    ).map((col) => (
                      <th key={col.key} className={`py-3 px-4 font-medium ${col.align}`}>
                        <button
                          type="button"
                          onClick={() => handleSort(col.key)}
                          className={`inline-flex items-center gap-1 hover:text-[#09090B] transition-colors whitespace-nowrap ${
                            col.align === 'text-right' ? 'flex-row-reverse' : ''
                          }`}
                        >
                          <span>{col.label}</span>
                          <ArrowUpDown className="w-3 h-3 text-[#A1A1AA]" strokeWidth={1.75} />
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E4E7]">
                  {sortedJobMetrics.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-[#52525B]">
                        No matching job performance records found.
                      </td>
                    </tr>
                  ) : (
                    sortedJobMetrics.map((j) => (
                      <tr key={j.jobId} className="hover:bg-[#FAFAFA] transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-medium text-[#09090B]">{j.title}</div>
                          <div className="text-[11px] text-[#52525B]">
                            {j.department} · {j.location}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-medium text-[#09090B] tabular-nums">
                          {j.totalApplications}
                        </td>
                        <td className="py-3 px-4 text-right text-[#09090B] tabular-nums">
                          {j.shortlistedCount}
                        </td>
                        <td className="py-3 px-4 text-right text-[#09090B] tabular-nums">
                          {j.interviewCount}
                        </td>
                        <td className="py-3 px-4 text-right font-medium text-[#09090B] tabular-nums">
                          {j.selectedCount}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums">
                          {j.averageAiScore > 0 ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#F4F4F5] border border-[#E4E4E7] text-[#09090B] font-medium text-[11px]">
                              {j.averageAiScore}%
                            </span>
                          ) : (
                            <span className="text-[#A1A1AA]">—</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right text-[#52525B] tabular-nums">
                          {j.timeToHireDays !== null ? `${j.timeToHireDays}d` : '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </>
      ) : null}

      {/* AI Recruiting Copilot Modal */}
      <Dialog
        open={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        title="HireFlow AI Recruiting Copilot"
        description="Ask natural-language questions about candidates, hiring funnels, screening scores, and interview pipelines."
        maxWidth="xl"
      >
        <div className="flex flex-col h-[600px] -mx-6 -mb-6 bg-[#FFFFFF] rounded-b-[12px] overflow-hidden border-t border-[#E4E4E7]">
          <div className="bg-[#FAFAFA] px-4 py-2 border-b border-[#E4E4E7] flex items-center justify-between text-xs text-[#52525B]">
            <div className="flex items-center gap-1.5 text-[#09090B] font-medium">
              <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Read-Only Query Mode Active</span>
            </div>
            <span className="text-[11px]">Grounded in verified workspace database records</span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex gap-3 ${
                  m.sender === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                {m.sender === 'assistant' && (
                  <div className="w-8 h-8 rounded-[8px] bg-[#18181B] text-[#FFFFFF] flex items-center justify-center shrink-0">
                    <Bot className="w-4 h-4" strokeWidth={1.75} />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-[12px] p-4 text-xs leading-relaxed ${
                    m.sender === 'user'
                      ? 'bg-[#18181B] text-[#FFFFFF]'
                      : 'bg-[#FFFFFF] border border-[#E4E4E7] text-[#09090B]'
                  }`}
                >
                  <div className="whitespace-pre-wrap">{m.text}</div>

                  {m.suggestions && m.suggestions.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-[#E4E4E7] flex flex-wrap gap-1.5">
                      <span className="w-full text-[10px] text-[#52525B] font-medium mb-1">
                        Suggested follow-ups:
                      </span>
                      {m.suggestions.map((sug, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleSendAssistantQuery(sug)}
                          className="px-2.5 py-1 rounded-[8px] bg-[#F4F4F5] hover:bg-[#E4E4E7]/60 text-[#09090B] border border-[#E4E4E7] text-[11px] font-medium transition-colors text-left"
                        >
                          {sug}
                        </button>
                      ))}
                    </div>
                  )}

                  <div
                    className={`text-[10px] mt-1.5 ${
                      m.sender === 'user' ? 'text-[#FFFFFF]/70 text-right' : 'text-[#52525B]'
                    }`}
                  >
                    {m.timestamp}
                  </div>
                </div>

                {m.sender === 'user' && (
                  <div className="w-8 h-8 rounded-[8px] bg-[#F4F4F5] border border-[#E4E4E7] text-[#09090B] flex items-center justify-center shrink-0">
                    <User className="w-4 h-4" strokeWidth={1.75} />
                  </div>
                )}
              </div>
            ))}

            {assistantLoading && (
              <div className="flex gap-3 justify-start">
                <div className="w-8 h-8 rounded-[8px] bg-[#18181B] text-[#FFFFFF] flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4 animate-spin" strokeWidth={1.75} />
                </div>
                <div className="bg-[#FFFFFF] border border-[#E4E4E7] rounded-[12px] p-3 text-xs text-[#52525B] flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-[#09090B]" strokeWidth={1.75} />
                  <span>Analyzing workspace records...</span>
                </div>
              </div>
            )}

            <div ref={chatBottomRef} />
          </div>

          <div className="bg-[#FAFAFA] px-4 py-2 border-t border-[#E4E4E7] flex items-center gap-2 overflow-x-auto text-[11px]">
            <span className="text-[#52525B] font-medium shrink-0">Quick prompts:</span>
            {[
              'How many applications did we receive this month?',
              'Which candidates have the highest skill match?',
              'Show candidates for the React developer position',
              'Summarize the hiring funnel',
            ].map((qp, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleSendAssistantQuery(qp)}
                className="px-2.5 py-1 rounded-[6px] bg-[#FFFFFF] border border-[#E4E4E7] text-[#09090B] hover:bg-[#F4F4F5] shrink-0 transition-colors"
              >
                {qp}
              </button>
            ))}
          </div>

          <div className="p-3 bg-[#F4F4F5] border-t border-[#E4E4E7] flex items-center gap-2">
            <input
              type="text"
              value={assistantInput}
              onChange={(e) => setAssistantInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSendAssistantQuery(assistantInput);
              }}
              placeholder="Ask anything about your pipeline..."
              className="flex-1 h-9 rounded-[8px] bg-[#FFFFFF] border border-[#E4E4E7] px-3 text-xs text-[#09090B] placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#09090B]"
            />
            <Button
              size="sm"
              onClick={() => handleSendAssistantQuery(assistantInput)}
              disabled={assistantLoading || !assistantInput.trim()}
              className="h-9 bg-[#18181B] hover:bg-[#18181B]/90 text-[#FFFFFF] text-xs font-medium px-3"
            >
              <Send className="w-3.5 h-3.5 mr-1" strokeWidth={1.75} />
              Ask
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
