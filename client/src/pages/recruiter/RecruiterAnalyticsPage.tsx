import { useState, useEffect, useCallback, useRef } from 'react';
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
} from 'recharts';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Dialog } from '@/components/ui/Dialog';
import { Skeleton } from '@/components/ui/Skeleton';
import { api } from '@/services/api';
import { RecruitmentOverview, Job, AssistantResponse } from '@/types';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  data?: any;
  suggestions?: string[];
  timestamp: string;
}

export function RecruiterAnalyticsPage() {
  const [overview, setOverview] = useState<RecruitmentOverview | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters
  const [preset, setPreset] = useState<string>('30d');
  const [selectedJobId, setSelectedJobId] = useState<string>('all');
  const [tableSearch, setTableSearch] = useState<string>('');

  // AI Assistant drawer / modal state
  const [assistantOpen, setAssistantOpen] = useState<boolean>(false);
  const [assistantInput, setAssistantInput] = useState<string>('');
  const [assistantLoading, setAssistantLoading] = useState<boolean>(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'm-welcome',
      sender: 'assistant',
      text: '👋 Hello! I am your **HireFlow AI Recruiting Copilot**.\n\nI can analyze your candidate pool, pipeline velocity, hiring funnels, and screening evaluations using verified database records.\n\nTry asking me a question or click a prompt below!',
      suggestions: [
        'How many applications did we receive this month?',
        'Which candidates have the highest skill match?',
        'Show candidates for the React developer position',
        'How many candidates are awaiting interviews?',
        'Summarize the hiring funnel',
        'Show applications requiring manual review',
      ],
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // 1. Fetch Analytics Overview
  const fetchOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/analytics/overview', {
        params: {
          preset: preset !== 'all' ? preset : undefined,
          jobId: selectedJobId !== 'all' ? selectedJobId : undefined,
        },
      });
      if (res.data.success) {
        setOverview(res.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch analytics overview:', err);
    } finally {
      setLoading(false);
    }
  }, [preset, selectedJobId]);

  // 2. Fetch Jobs for filter dropdown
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

  // 3. Export CSV Report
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
      alert('Failed to generate export report.');
    }
  };

  // 4. Send Query to AI Assistant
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

  const filteredJobMetrics = (overview?.jobMetrics || []).filter((j) => {
    if (!tableSearch.trim()) return true;
    const term = tableSearch.toLowerCase();
    return (
      j.title.toLowerCase().includes(term) ||
      j.department.toLowerCase().includes(term) ||
      j.location.toLowerCase().includes(term)
    );
  });

  return (
    <div className="space-y-6">
      {/* Top Header & Global Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-[#F5F3F7]">
              Recruitment Analytics & Insights
            </h1>
            <Badge variant="outline" className="border-[#FF6B02]/30 text-[#FF6B02] bg-[#FF6B02]/10">
              Workspace Intelligence
            </Badge>
          </div>
          <p className="text-sm text-[#77717F] mt-1">
            Real-time pipeline throughput, hiring funnel velocity, time-to-hire, and AI candidate matching metrics.
          </p>
        </div>

        {/* Global Toolbar: AI Assistant & Export */}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={() => setAssistantOpen(true)}
            className="bg-[#FF6B02] hover:brightness-110 text-[#020108] font-bold shadow-lg shadow-[#FF6B02]/20 text-xs flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            AI Recruiting Copilot
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            className="border-[#292532] text-[#F5F3F7] hover:border-[#FF6B02]/50 text-xs flex items-center gap-2"
          >
            <Download className="w-3.5 h-3.5 text-[#FF6B02]" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Filter Ribbon: Preset & Job */}
      <div className="p-4 rounded-2xl bg-[#17141F] border border-[#292532] flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Preset Range Pills */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[#77717F] flex items-center gap-1.5 mr-1">
            <Calendar className="w-3.5 h-3.5 text-[#FF6B02]" /> Period:
          </span>
          {[
            { label: 'Last 7 Days', value: '7d' },
            { label: 'Last 30 Days', value: '30d' },
            { label: 'Last 90 Days', value: '90d' },
            { label: '1 Year', value: '1y' },
            { label: 'All Time', value: 'all' },
          ].map((p) => (
            <button
              key={p.value}
              onClick={() => setPreset(p.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                preset === p.value
                  ? 'bg-[#FF6B02] text-[#020108] font-bold shadow-md shadow-[#FF6B02]/20'
                  : 'bg-[#0D0B14] text-[#77717F] hover:text-[#F5F3F7] border border-[#292532]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Job Opening Filter */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[#77717F] flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-[#FF6B02]" /> Opening:
          </span>
          <select
            value={selectedJobId}
            onChange={(e) => setSelectedJobId(e.target.value)}
            className="rounded-xl bg-[#0D0B14] border border-[#292532] px-3 py-1.5 text-xs text-[#F5F3F7] focus:outline-none focus:border-[#FF6B02] max-w-xs"
          >
            <option value="all">All Job Openings ({jobs.length})</option>
            {jobs.map((j) => (
              <option key={j.id || (j as any)._id} value={j.id || (j as any)._id}>
                {j.title} ({j.department})
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <Skeleton key={i} className="h-28 rounded-2xl bg-[#17141F]" />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Skeleton className="h-80 rounded-2xl bg-[#17141F]" />
            <Skeleton className="h-80 rounded-2xl bg-[#17141F]" />
          </div>
        </div>
      ) : overview ? (
        <>
          {/* KPI Stat Cards Grid (8 Core Metrics) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {/* Total Applications */}
            <Card className="bg-[#17141F] border-[#292532] p-4 relative overflow-hidden">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-[#77717F]">Total Applications</span>
                <div className="w-8 h-8 rounded-lg bg-[#FF6B02]/10 border border-[#FF6B02]/20 flex items-center justify-center">
                  <Users className="w-4 h-4 text-[#FF6B02]" />
                </div>
              </div>
              <div className="text-2xl font-bold text-[#F5F3F7]">{overview.totalApplications}</div>
              <div className="text-[11px] text-[#77717F] mt-1">Across all workspace roles</div>
            </Card>

            {/* Active Jobs */}
            <Card className="bg-[#17141F] border-[#292532] p-4 relative overflow-hidden">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-[#77717F]">Active Job Openings</span>
                <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center">
                  <Briefcase className="w-4 h-4 text-cyan-400" />
                </div>
              </div>
              <div className="text-2xl font-bold text-[#F5F3F7]">
                {overview.activeJobs}
                <span className="text-xs font-normal text-[#77717F] ml-1.5">
                  / {overview.totalJobs} total
                </span>
              </div>
              <div className="text-[11px] text-[#77717F] mt-1">
                {overview.draftJobs} drafts, {overview.closedJobs} closed
              </div>
            </Card>

            {/* Shortlisted Candidates */}
            <Card className="bg-[#17141F] border-[#292532] p-4 relative overflow-hidden">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-[#77717F]">Shortlisted</span>
                <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-indigo-400" />
                </div>
              </div>
              <div className="text-2xl font-bold text-[#F5F3F7]">
                {overview.shortlistedCandidates}
              </div>
              <div className="text-[11px] text-indigo-400 font-medium mt-1">
                {overview.totalApplications > 0
                  ? `${Math.round((overview.shortlistedCandidates / overview.totalApplications) * 100)}% of applicants`
                  : '0%'}
              </div>
            </Card>

            {/* Interviews Scheduled */}
            <Card className="bg-[#17141F] border-[#292532] p-4 relative overflow-hidden">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-[#77717F]">Interviews Scheduled</span>
                <div className="w-8 h-8 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
                  <Calendar className="w-4 h-4 text-purple-400" />
                </div>
              </div>
              <div className="text-2xl font-bold text-[#F5F3F7]">
                {overview.interviewsScheduled}
              </div>
              <div className="text-[11px] text-[#77717F] mt-1">Calendar synced events</div>
            </Card>

            {/* Selected / Hired */}
            <Card className="bg-[#17141F] border-[#292532] p-4 relative overflow-hidden">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-[#77717F]">Hired / Selected</span>
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                </div>
              </div>
              <div className="text-2xl font-bold text-emerald-400">
                {overview.selectedCandidates}
              </div>
              <div className="text-[11px] text-[#77717F] mt-1">
                Offer accepted candidates
              </div>
            </Card>

            {/* Rejected Applications */}
            <Card className="bg-[#17141F] border-[#292532] p-4 relative overflow-hidden">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-[#77717F]">Rejected Applications</span>
                <div className="w-8 h-8 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-center">
                  <XCircle className="w-4 h-4 text-rose-400" />
                </div>
              </div>
              <div className="text-2xl font-bold text-rose-400">
                {overview.rejectedApplications}
              </div>
              <div className="text-[11px] text-[#77717F] mt-1">Archived from pipeline</div>
            </Card>

            {/* Application Conversion Rate */}
            <Card className="bg-[#17141F] border-[#292532] p-4 relative overflow-hidden">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-[#77717F]">Application to Hire Rate</span>
                <div className="w-8 h-8 rounded-lg bg-[#FF6B02]/10 border border-[#FF6B02]/20 flex items-center justify-center">
                  <TrendingUp className="w-4 h-4 text-[#FF6B02]" />
                </div>
              </div>
              <div className="text-2xl font-bold text-[#FF6B02]">
                {overview.applicationConversionRate}%
              </div>
              <div className="text-[11px] text-[#77717F] mt-1">
                Interview to offer: {overview.interviewToOfferRate}%
              </div>
            </Card>

            {/* Average Time to Hire */}
            <Card className="bg-[#17141F] border-[#292532] p-4 relative overflow-hidden">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-[#77717F]">Avg Time to Hire</span>
                <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
                  <Clock className="w-4 h-4 text-amber-400" />
                </div>
              </div>
              <div className="text-2xl font-bold text-[#F5F3F7]">
                {overview.timeToHire.averageTimeToHireDays}{' '}
                <span className="text-xs font-normal text-[#77717F]">Days</span>
              </div>
              <div className="text-[11px] text-[#77717F] mt-1">
                Fastest: {overview.timeToHire.minTimeToHireDays}d • Max: {overview.timeToHire.maxTimeToHireDays}d
              </div>
            </Card>
          </div>

          {/* Charts Row: Hiring Funnel & Influx Trends */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 1. Hiring Funnel Chart */}
            <Card className="bg-[#17141F] border-[#292532]">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-base text-[#F5F3F7] flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-[#FF6B02]" /> Hiring Funnel & Conversion
                    </CardTitle>
                    <p className="text-xs text-[#77717F] mt-0.5">
                      Stage candidate counts and drop-off rates across stages
                    </p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={overview.funnel}
                      layout="vertical"
                      margin={{ top: 5, right: 30, left: 40, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#292532" horizontal={false} />
                      <XAxis type="number" stroke="#77717F" fontSize={11} />
                      <YAxis
                        type="category"
                        dataKey="label"
                        stroke="#77717F"
                        fontSize={11}
                        width={90}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#17141F',
                          borderColor: '#292532',
                          borderRadius: '12px',
                          color: '#F5F3F7',
                          fontSize: '12px',
                        }}
                        formatter={(val: any, _name: any, item: any) => [
                          `${val} candidates (${item.payload.conversionFromPrevious}% stage conv, ${item.payload.overallConversion}% overall)`,
                          'Candidates',
                        ]}
                      />
                      <Bar dataKey="count" radius={[0, 8, 8, 0]}>
                        {overview.funnel.map((_entry, index) => {
                          const colors = ['#FF6B02', '#FF8A33', '#FFA35C', '#6366F1', '#10B981'];
                          return <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />;
                        })}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Funnel Stage Breakdown Pills */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-4 pt-4 border-t border-[#292532]/60">
                  {overview.funnel.map((stage) => (
                    <div
                      key={stage.stage}
                      className="p-2 rounded-xl bg-[#0D0B14] border border-[#292532] text-center"
                    >
                      <div className="text-[10px] text-[#77717F] truncate">{stage.label}</div>
                      <div className="text-sm font-bold text-[#F5F3F7] mt-0.5">{stage.count}</div>
                      <div className="text-[10px] text-[#FF6B02] font-semibold mt-0.5">
                        {stage.conversionFromPrevious}%
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* 2. Application Influx Trends Area Chart */}
            <Card className="bg-[#17141F] border-[#292532]">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-base text-[#F5F3F7] flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-[#FF6B02]" /> Application Velocity Trends
                    </CardTitle>
                    <p className="text-xs text-[#77717F] mt-0.5">
                      Daily applicant volume timeline over selected period
                    </p>
                  </div>
                  <Badge variant="outline" className="border-[#FF6B02]/30 text-[#FF6B02]">
                    {overview.applicationTrends.length} data points
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="h-64 w-full">
                  {overview.applicationTrends.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-xs text-[#77717F]">
                      No trend data recorded for this period yet.
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={overview.applicationTrends}
                        margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient id="colorApplications" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#FF6B02" stopOpacity={0.8} />
                            <stop offset="95%" stopColor="#FF6B02" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#292532" vertical={false} />
                        <XAxis
                          dataKey="date"
                          stroke="#77717F"
                          fontSize={11}
                          tickFormatter={(val) => {
                            const d = new Date(val);
                            return `${d.getMonth() + 1}/${d.getDate()}`;
                          }}
                        />
                        <YAxis stroke="#77717F" fontSize={11} allowDecimals={false} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#17141F',
                            borderColor: '#292532',
                            borderRadius: '12px',
                            color: '#F5F3F7',
                            fontSize: '12px',
                          }}
                          labelFormatter={(label) => `Date: ${label}`}
                          formatter={(value: any) => [`${value} applications`, 'Volume']}
                        />
                        <Area
                          type="monotone"
                          dataKey="count"
                          stroke="#FF6B02"
                          strokeWidth={2}
                          fillOpacity={1}
                          fill="url(#colorApplications)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </div>

                <div className="flex items-center justify-between text-xs text-[#77717F] mt-4 pt-4 border-t border-[#292532]/60">
                  <span>Velocity calculated from actual application submission timestamps.</span>
                  <span className="font-semibold text-[#F5F3F7]">
                    Total: {overview.totalApplications}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Job-Wise Performance Table */}
          <Card className="bg-[#17141F] border-[#292532]">
            <CardHeader className="pb-3 border-b border-[#292532]/60">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <CardTitle className="text-base text-[#F5F3F7]">
                    Job-Wise Performance & Sourcing Breakdown
                  </CardTitle>
                  <p className="text-xs text-[#77717F] mt-0.5">
                    Conversion rates, AI match averages, and candidate progression by job opening
                  </p>
                </div>

                {/* Table Search */}
                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-[#77717F] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={tableSearch}
                    onChange={(e) => setTableSearch(e.target.value)}
                    placeholder="Search roles or departments..."
                    className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-[#0D0B14] border border-[#292532] text-xs text-[#F5F3F7] placeholder-[#77717F] focus:outline-none focus:border-[#FF6B02]"
                  />
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#292532] bg-[#0D0B14]/60 text-[#77717F]">
                    <th className="py-3 px-4 font-semibold">Job Opening</th>
                    <th className="py-3 px-4 font-semibold">Department</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-center">Applications</th>
                    <th className="py-3 px-4 font-semibold text-center">Shortlisted</th>
                    <th className="py-3 px-4 font-semibold text-center">Interviewed</th>
                    <th className="py-3 px-4 font-semibold text-center">Hired</th>
                    <th className="py-3 px-4 font-semibold text-center">Hire Rate</th>
                    <th className="py-3 px-4 font-semibold text-center">Avg AI Match</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#292532]/60">
                  {filteredJobMetrics.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-[#77717F]">
                        No matching job performance records found.
                      </td>
                    </tr>
                  ) : (
                    filteredJobMetrics.map((j) => (
                      <tr key={j.jobId} className="hover:bg-[#0D0B14]/40 transition">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#F5F3F7]">{j.title}</div>
                          <div className="text-[11px] text-[#77717F]">{j.location}</div>
                        </td>
                        <td className="py-3 px-4 text-[#F5F3F7]">{j.department}</td>
                        <td className="py-3 px-4">
                          <Badge
                            variant="outline"
                            className={`text-[10px] uppercase ${
                              j.status === 'published'
                                ? 'border-emerald-500/30 text-emerald-400 bg-emerald-500/10'
                                : 'border-[#292532] text-[#77717F]'
                            }`}
                          >
                            {j.status}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-[#F5F3F7]">
                          {j.totalApplications}
                        </td>
                        <td className="py-3 px-4 text-center text-[#F5F3F7]">
                          {j.shortlistedCount}
                        </td>
                        <td className="py-3 px-4 text-center text-[#F5F3F7]">
                          {j.interviewCount}
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-emerald-400">
                          {j.selectedCount}
                        </td>
                        <td className="py-3 px-4 text-center font-semibold text-[#FF6B02]">
                          {j.conversionRate}%
                        </td>
                        <td className="py-3 px-4 text-center">
                          {j.averageAiScore > 0 ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#FF6B02]/10 border border-[#FF6B02]/30 text-[#FF6B02] font-mono font-bold text-[11px]">
                              {j.averageAiScore}%
                            </span>
                          ) : (
                            <span className="text-[#77717F] text-[11px]">N/A</span>
                          )}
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

      {/* AI Recruiting Assistant Modal / Drawer */}
      <Dialog
        open={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        title="HireFlow AI Recruiting Copilot"
        description="Ask natural-language questions about candidates, hiring funnels, screening scores, and interview pipelines."
        maxWidth="xl"
      >
        <div className="flex flex-col h-[600px] -mx-6 -mb-6 bg-[#020108] rounded-b-2xl overflow-hidden border-t border-[#292532]">
          {/* Security & Grounding Banner */}
          <div className="bg-[#17141F] px-4 py-2 border-b border-[#292532] flex items-center justify-between text-xs text-[#77717F]">
            <div className="flex items-center gap-1.5 text-emerald-400 font-medium">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Read-Only Query Mode Active</span>
            </div>
            <span className="text-[11px]">Grounded in verified workspace database records</span>
          </div>

          {/* Chat Messages Feed */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex gap-3 ${
                  m.sender === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                {m.sender === 'assistant' && (
                  <div className="w-8 h-8 rounded-xl bg-[#FF6B02] text-[#020108] flex items-center justify-center shrink-0 font-bold shadow-md shadow-[#FF6B02]/20">
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl p-4 text-xs leading-relaxed ${
                    m.sender === 'user'
                      ? 'bg-[#FF6B02] text-[#020108] font-semibold'
                      : 'bg-[#17141F] border border-[#292532] text-[#F5F3F7]'
                  }`}
                >
                  {/* Message Text formatted with line breaks and markdown basics */}
                  <div className="whitespace-pre-wrap">{m.text}</div>

                  {/* Suggestion Chips */}
                  {m.suggestions && m.suggestions.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-[#292532]/60 flex flex-wrap gap-1.5">
                      <span className="w-full text-[10px] text-[#77717F] font-semibold mb-1">
                        Suggested follow-ups:
                      </span>
                      {m.suggestions.map((sug, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleSendAssistantQuery(sug)}
                          className="px-2.5 py-1 rounded-lg bg-[#0D0B14] hover:bg-[#020108] text-[#FF6B02] hover:text-[#FFA35C] border border-[#292532] text-[11px] font-medium transition text-left"
                        >
                          {sug}
                        </button>
                      ))}
                    </div>
                  )}

                  <div
                    className={`text-[10px] mt-1.5 ${
                      m.sender === 'user' ? 'text-[#020108]/70 text-right' : 'text-[#77717F]'
                    }`}
                  >
                    {m.timestamp}
                  </div>
                </div>

                {m.sender === 'user' && (
                  <div className="w-8 h-8 rounded-xl bg-[#292532] text-[#F5F3F7] flex items-center justify-center shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            ))}

            {assistantLoading && (
              <div className="flex gap-3 justify-start">
                <div className="w-8 h-8 rounded-xl bg-[#FF6B02] text-[#020108] flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4 animate-spin" />
                </div>
                <div className="bg-[#17141F] border border-[#292532] rounded-2xl p-3 text-xs text-[#77717F] flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-[#FF6B02] animate-pulse" />
                  <span>Analyzing workspace records & synthesizing response...</span>
                </div>
              </div>
            )}

            <div ref={chatBottomRef} />
          </div>

          {/* Quick Prompts Carousel Bar */}
          <div className="bg-[#17141F] px-4 py-2 border-t border-[#292532] flex items-center gap-2 overflow-x-auto text-[11px]">
            <span className="text-[#77717F] font-semibold shrink-0">Quick prompts:</span>
            {[
              'How many applications did we receive this month?',
              'Which candidates have the highest skill match?',
              'Show candidates for the React developer position',
              'Summarize the hiring funnel',
            ].map((qp, i) => (
              <button
                key={i}
                onClick={() => handleSendAssistantQuery(qp)}
                className="px-2.5 py-1 rounded-md bg-[#0D0B14] border border-[#292532] text-[#F5F3F7] hover:border-[#FF6B02]/50 hover:text-[#FF6B02] shrink-0 transition"
              >
                {qp}
              </button>
            ))}
          </div>

          {/* Chat Input Bar */}
          <div className="p-3 bg-[#0D0B14] border-t border-[#292532] flex items-center gap-2">
            <input
              type="text"
              value={assistantInput}
              onChange={(e) => setAssistantInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSendAssistantQuery(assistantInput);
              }}
              placeholder="Ask anything about your pipeline (e.g. 'Show candidates for React developer position')..."
              className="flex-1 rounded-xl bg-[#17141F] border border-[#292532] px-3 py-2 text-xs text-[#F5F3F7] placeholder-[#77717F] focus:outline-none focus:border-[#FF6B02]"
            />
            <Button
              size="sm"
              onClick={() => handleSendAssistantQuery(assistantInput)}
              disabled={assistantLoading || !assistantInput.trim()}
              className="bg-[#FF6B02] hover:brightness-110 text-[#020108] font-bold text-xs px-3"
            >
              <Send className="w-3.5 h-3.5 mr-1" />
              Ask
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
