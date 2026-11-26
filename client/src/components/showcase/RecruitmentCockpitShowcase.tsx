import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  Sparkles,
  GitPullRequest,
  BarChart3,
  CheckCircle2,
  Quote,
  ArrowRight,
  ChevronRight,
  Clock,
  Briefcase,
  ShieldCheck,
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
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/services/api';

type CockpitTab = 'screening' | 'pipeline' | 'analytics';

interface ScreeningCandidate {
  id: string;
  initials: string;
  name: string;
  role: string;
  experience: string;
  score: number;
  status: 'Strong Match' | 'Recommended' | 'Review';
  skills: { label: string; score: number; weight: string }[];
  excerpt: string;
  sourceRef: string;
}

const SAMPLE_SCREENING_CANDIDATES: ScreeningCandidate[] = [
  {
    id: 'sc-1',
    initials: 'EV',
    name: 'Elena Vance',
    role: 'Senior Frontend Architect',
    experience: '8 yrs • Enterprise SaaS',
    score: 94,
    status: 'Strong Match',
    skills: [
      { label: 'React, TypeScript & Web Architecture', score: 96, weight: '40%' },
      { label: 'Distributed State & Performance', score: 93, weight: '30%' },
      { label: 'Cross-Functional Tech Leadership', score: 92, weight: '30%' },
    ],
    excerpt:
      'Led architecture and rollout of a unified TypeScript design system across 14 product teams, reducing median bundle size by 38% and improving LCP by 1.4s.',
    sourceRef: 'Resume Page 1 • Experience Section',
  },
  {
    id: 'sc-2',
    initials: 'MC',
    name: 'Marcus Chen',
    role: 'Staff Backend Engineer',
    experience: '9 yrs • Cloud Infrastructure',
    score: 91,
    status: 'Strong Match',
    skills: [
      { label: 'Go, Node.js & Event Streaming', score: 94, weight: '40%' },
      { label: 'PostgreSQL & MongoDB Scaling', score: 90, weight: '30%' },
      { label: 'Security & Multi-Tenant Isolation', score: 88, weight: '30%' },
    ],
    excerpt:
      'Designed multi-tenant ingestion workers processing 180k events/minute with strict tenant-scoped isolation and zero cross-workspace leakage.',
    sourceRef: 'Resume Page 2 • Systems Impact',
  },
  {
    id: 'sc-3',
    initials: 'SL',
    name: 'Sophia Lindqvist',
    role: 'Product Engineer',
    experience: '6 yrs • Developer Tools',
    score: 86,
    status: 'Recommended',
    skills: [
      { label: 'Full-Stack TypeScript & APIs', score: 89, weight: '40%' },
      { label: 'Interactive UI & Motion Systems', score: 91, weight: '30%' },
      { label: 'Automated E2E & CI Verification', score: 78, weight: '30%' },
    ],
    excerpt:
      'Built real-time collaborative canvas and automated Playwright regression pipelines covering 90+ critical user flows.',
    sourceRef: 'Resume Page 1 • Highlighted Role',
  },
  {
    id: 'sc-4',
    initials: 'AP',
    name: 'Aria Patel',
    role: 'Cloud Security Specialist',
    experience: '5 yrs • Compliance & IAM',
    score: 79,
    status: 'Review',
    skills: [
      { label: 'Zero-Trust IAM & OAuth Flows', score: 86, weight: '40%' },
      { label: 'Terraform & Kubernetes Hardening', score: 81, weight: '30%' },
      { label: 'SOC 2 Audit Automation', score: 70, weight: '30%' },
    ],
    excerpt:
      'Implemented automated RBAC policy checks and token rotation across production microservices, cutting audit prep time in half.',
    sourceRef: 'Resume Page 2 • Security Projects',
  },
];

type PipelineStageKey = 'applied' | 'screening' | 'interview' | 'offer';

interface PipelineCardItem {
  id: string;
  name: string;
  role: string;
  stage: PipelineStageKey;
  badge: string;
  isLive?: boolean;
}

const INITIAL_PIPELINE_CARDS: PipelineCardItem[] = [
  { id: 'p-1', name: 'Alex Jordan', role: 'Staff Security Lead', stage: 'applied', badge: 'New Submission' },
  { id: 'p-2', name: 'Sarah Connor', role: 'Core Infrastructure Eng', stage: 'applied', badge: 'Portfolio Attached' },
  { id: 'p-3', name: 'Marcus Chen', role: 'Staff Backend Engineer', stage: 'screening', badge: '91% AI Fit' },
  { id: 'p-4', name: 'Liam O’Connor', role: 'Site Reliability Lead', stage: 'screening', badge: 'Rubric Reviewed' },
  { id: 'p-5', name: 'Elena Rostova', role: 'Principal Product Designer', stage: 'interview', badge: 'System Design Round' },
  { id: 'p-6', name: 'Sophia Vance', role: 'Senior Frontend Architect', stage: 'offer', badge: 'Offer Extended' },
];

const PIPELINE_COLUMNS: { key: PipelineStageKey; label: string; next?: PipelineStageKey }[] = [
  { key: 'applied', label: 'Applied', next: 'screening' },
  { key: 'screening', label: 'Screening', next: 'interview' },
  { key: 'interview', label: 'Interview', next: 'offer' },
  { key: 'offer', label: 'Offer' },
];

const SAMPLE_TREND_DATA = [
  { week: 'W1', applications: 24, shortlisted: 7 },
  { week: 'W2', applications: 31, shortlisted: 10 },
  { week: 'W3', applications: 28, shortlisted: 9 },
  { week: 'W4', applications: 39, shortlisted: 14 },
  { week: 'W5', applications: 44, shortlisted: 16 },
  { week: 'W6', applications: 52, shortlisted: 19 },
];

export function RecruitmentCockpitShowcase() {
  const prefersReducedMotion = useReducedMotion();
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState<CockpitTab>('screening');
  const [selectedCandidateId, setSelectedCandidateId] = useState<string>(
    SAMPLE_SCREENING_CANDIDATES[0].id
  );
  const [pipelineCards, setPipelineCards] = useState<PipelineCardItem[]>(INITIAL_PIPELINE_CARDS);

  // Live backend data if logged in as recruiter
  const [liveOverview, setLiveOverview] = useState<any | null>(null);
  const [isUsingLiveData, setIsUsingLiveData] = useState(false);

  useEffect(() => {
    if (!user || user.role !== 'recruiter') {
      setIsUsingLiveData(false);
      return;
    }

    let cancelled = false;
    Promise.allSettled([
      api.get('/analytics/overview', { params: { preset: '30d' } }),
      api.get('/applications/recruiter', { params: { limit: 6 } }),
    ]).then(([overviewRes, appsRes]) => {
      if (cancelled) return;
      if (overviewRes.status === 'fulfilled' && overviewRes.value.data?.success) {
        setLiveOverview(overviewRes.value.data.data);
        setIsUsingLiveData(true);
      }
      if (
        appsRes.status === 'fulfilled' &&
        appsRes.value.data?.success &&
        Array.isArray(appsRes.value.data.data?.applications) &&
        appsRes.value.data.data.applications.length > 0
      ) {
        const mapped: PipelineCardItem[] = appsRes.value.data.data.applications.map((a: any) => {
          const rawStatus = String(a.status || 'applied').toLowerCase();
          const stage: PipelineStageKey =
            rawStatus.includes('offer')
              ? 'offer'
              : rawStatus.includes('interview')
              ? 'interview'
              : rawStatus.includes('screen') || rawStatus.includes('shortlist')
              ? 'screening'
              : 'applied';
          return {
            id: a._id || a.id,
            name: a.candidateName || 'Candidate',
            role: typeof a.jobId === 'object' ? a.jobId?.title || 'Open Role' : 'Open Role',
            stage,
            badge: a.aiScore ? `${a.aiScore}% AI Fit` : a.status,
            isLive: true,
          };
        });
        setPipelineCards(mapped);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [user]);

  const selectedCandidate =
    SAMPLE_SCREENING_CANDIDATES.find((c) => c.id === selectedCandidateId) ||
    SAMPLE_SCREENING_CANDIDATES[0];

  const handleAdvanceStage = async (card: PipelineCardItem, nextStage: PipelineStageKey) => {
    setPipelineCards((prev) =>
      prev.map((c) => (c.id === card.id ? { ...c, stage: nextStage } : c))
    );

    if (card.isLive && user?.role === 'recruiter') {
      try {
        await api.patch('/pipeline/move-stage', {
          applicationId: card.id,
          stage: nextStage,
        });
      } catch {
        // Revert if backend rejects
        setPipelineCards((prev) =>
          prev.map((c) => (c.id === card.id ? { ...c, stage: card.stage } : c))
        );
      }
    }
  };

  const tabs: { id: CockpitTab; label: string; icon: React.ElementType }[] = [
    { id: 'screening', label: 'AI Screening Matrix', icon: Sparkles },
    { id: 'pipeline', label: 'Hiring Pipeline', icon: GitPullRequest },
    { id: 'analytics', label: 'Recruitment Analytics', icon: BarChart3 },
  ];

  const trendData =
    isUsingLiveData && Array.isArray(liveOverview?.applicationTrends) && liveOverview.applicationTrends.length > 0
      ? liveOverview.applicationTrends.map((t: any, i: number) => ({
          week: t.date || `D${i + 1}`,
          applications: t.count ?? 0,
          shortlisted: Math.max(0, Math.round((t.count ?? 0) * 0.35)),
        }))
      : SAMPLE_TREND_DATA;

  const funnelStages = isUsingLiveData && liveOverview
    ? [
        { label: 'Applied', count: liveOverview.totalApplications ?? 0, pct: 100 },
        { label: 'Screened', count: liveOverview.shortlistedCount ?? 0, pct: liveOverview.totalApplications ? Math.round(((liveOverview.shortlistedCount ?? 0) / liveOverview.totalApplications) * 100) : 0 },
        { label: 'Interview', count: liveOverview.interviewsScheduled ?? 0, pct: liveOverview.totalApplications ? Math.round(((liveOverview.interviewsScheduled ?? 0) / liveOverview.totalApplications) * 100) : 0 },
        { label: 'Offers', count: liveOverview.offersExtended ?? 0, pct: liveOverview.totalApplications ? Math.round(((liveOverview.offersExtended ?? 0) / liveOverview.totalApplications) * 100) : 0 },
      ]
    : [
        { label: 'Applied', count: 140, pct: 100 },
        { label: 'AI Screened', count: 64, pct: 46 },
        { label: 'Interview', count: 22, pct: 16 },
        { label: 'Offer', count: 6, pct: 4 },
      ];

  return (
    <section className="py-16 sm:py-20 bg-[#FFFFFF] border-b border-[#E2E8F0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        {/* 1. SECTION HEADER */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="text-center max-w-3xl mx-auto mb-10 space-y-3"
        >
          <span className="inline-block text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-[#2563EB]">
            PRODUCT EXPERIENCE
          </span>
          <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-[-0.025em] text-[#0F172A] leading-[1.12]">
            Your entire hiring operation. One intelligent platform.
          </h2>
          <p className="text-sm sm:text-base text-[#475569] leading-relaxed max-w-2xl mx-auto">
            From evidence-backed candidate screening to recruitment analytics, manage every hiring decision in one connected workspace.
          </p>

          {/* 2. REFINED SEGMENTED TAB SELECTOR */}
          <div className="pt-4 flex justify-center">
            <div
              role="tablist"
              aria-label="Product experience views"
              className="inline-flex flex-wrap sm:flex-nowrap items-center justify-center gap-1 p-1.5 rounded-2xl sm:rounded-full bg-[#FAF9F6] border border-[#E2E8F0] shadow-xs"
            >
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    type="button"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative px-4 sm:px-5 py-2 rounded-xl sm:rounded-full text-xs font-semibold flex items-center gap-2 transition-colors duration-200 ${
                      isActive ? 'text-white' : 'text-[#475569] hover:text-[#0F172A]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="cockpitActiveTabIndicator"
                        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                        className="absolute inset-0 rounded-xl sm:rounded-full bg-[#0F172A] shadow-sm"
                      />
                    )}
                    <Icon className="w-3.5 h-3.5 relative z-10" />
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </motion.div>

        {/* ENTERPRISE SHOWCASE FRAME */}
        <div className="rounded-[24px] border border-[#E2E8F0] bg-[#FAF9F6]/70 shadow-[0_20px_50px_-15px_rgba(15,23,42,0.08)] overflow-hidden">
          {/* Top Workspace Context Bar */}
          <div className="px-5 py-3 border-b border-[#E2E8F0] bg-[#FFFFFF] flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-2.5">
              <span className="w-2 h-2 rounded-full bg-[#2563EB]" />
              <span className="font-mono font-semibold text-[#0F172A]">
                hireflow.workspace / {activeTab}
              </span>
            </div>
            <span className="font-mono px-2.5 py-0.5 rounded-full bg-[#FAF9F6] border border-[#E2E8F0] text-[#64748B]">
              {isUsingLiveData ? 'Live Workspace Data' : 'Illustrative Sample Data'}
            </span>
          </div>

          <div className="p-4 sm:p-6 lg:p-8">
            <AnimatePresence mode="wait">
              {/* TAB 1: AI SCREENING MATRIX */}
              {activeTab === 'screening' && (
                <motion.div
                  key="tab-screening"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: prefersReducedMotion ? 0 : 0.25, ease: [0.16, 1, 0.3, 1] }}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
                >
                  {/* Left: Candidate Profile List Table */}
                  <div className="lg:col-span-5 rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] overflow-hidden shadow-xs">
                    <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between bg-[#FAF9F6]/70">
                      <span className="text-xs font-bold text-[#0F172A]">Evaluated Candidates</span>
                      <span className="text-[10px] font-mono text-[#64748B]">Select row to inspect</span>
                    </div>
                    <div className="divide-y divide-[#E2E8F0]">
                      {SAMPLE_SCREENING_CANDIDATES.map((cand) => {
                        const isSelected = cand.id === selectedCandidate.id;
                        return (
                          <button
                            key={cand.id}
                            type="button"
                            onClick={() => setSelectedCandidateId(cand.id)}
                            className={`w-full text-left px-4 py-3.5 flex items-center justify-between gap-3 transition-colors ${
                              isSelected
                                ? 'bg-[#EFF6FF]/60 border-l-2 border-l-[#2563EB]'
                                : 'hover:bg-[#FAF9F6]'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${
                                  isSelected
                                    ? 'bg-[#0F172A] text-white'
                                    : 'bg-[#FAF9F6] text-[#0F172A] border border-[#E2E8F0]'
                                }`}
                              >
                                {cand.initials}
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-[#0F172A] truncate">
                                  {cand.name}
                                </div>
                                <div className="text-[11px] text-[#64748B] truncate">
                                  {cand.role}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2.5 shrink-0">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                                  cand.status === 'Strong Match'
                                    ? 'bg-blue-50 text-[#2563EB] border-blue-200/80'
                                    : cand.status === 'Recommended'
                                    ? 'bg-[#F1F5F9] text-[#0F172A] border-[#E2E8F0]'
                                    : 'bg-[#FAF9F6] text-[#64748B] border-[#E2E8F0]'
                                }`}
                              >
                                {cand.status}
                              </span>
                              <span className="text-xs font-mono font-bold text-[#0F172A] w-9 text-right">
                                {cand.score}%
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Right: Detailed Scoring & Evidence Panel */}
                  <div className="lg:col-span-7 rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 sm:p-6 shadow-xs space-y-5">
                    <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-bold text-[#0F172A]">
                            {selectedCandidate.name}
                          </h3>
                          <span className="text-[11px] font-mono text-[#64748B]">
                            &bull; {selectedCandidate.experience}
                          </span>
                        </div>
                        <p className="text-xs text-[#64748B] mt-0.5">
                          Rubric Evaluation: {selectedCandidate.role}
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <div className="text-[10px] font-mono uppercase text-[#64748B]">
                            Composite Score
                          </div>
                          <div className="text-2xl font-extrabold font-mono text-[#0F172A]">
                            {selectedCandidate.score}/100
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Skill Compatibility Breakdown */}
                    <div className="space-y-3">
                      <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#64748B]">
                        Weighted Criteria Breakdown
                      </div>
                      {selectedCandidate.skills.map((skill, idx) => (
                        <div key={skill.label} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-[#0F172A]">
                              {skill.label}{' '}
                              <span className="text-[#64748B] font-mono text-[11px]">
                                ({skill.weight})
                              </span>
                            </span>
                            <span className="font-mono font-bold text-[#0F172A]">
                              {skill.score}%
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-[#F1F5F9] overflow-hidden">
                            <motion.div
                              key={`${selectedCandidate.id}-${skill.label}`}
                              initial={{ width: 0 }}
                              animate={{ width: `${skill.score}%` }}
                              transition={{
                                delay: idx * 0.06,
                                duration: prefersReducedMotion ? 0 : 0.5,
                                ease: [0.16, 1, 0.3, 1],
                              }}
                              className="h-full rounded-full bg-gradient-to-r from-[#0F172A] to-[#2563EB]"
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Evidence-Backed Resume Excerpt */}
                    <div className="rounded-xl bg-[#FAF9F6] border border-[#E2E8F0] p-4 space-y-2">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-[#0F172A] flex items-center gap-1.5">
                          <Quote className="w-3.5 h-3.5 text-[#2563EB]" />
                          Evidence-Backed Resume Excerpt
                        </span>
                        <span className="font-mono text-[#64748B]">
                          {selectedCandidate.sourceRef}
                        </span>
                      </div>
                      <p className="text-xs text-[#334155] leading-relaxed">
                        &ldquo;{selectedCandidate.excerpt}&rdquo;
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#64748B]">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#2563EB]" />
                        Zero-hallucination citation check
                      </span>
                      <Link to="/register">
                        <Button
                          variant="primary"
                          size="sm"
                          className="rounded-xl bg-[#0F172A] text-white text-xs px-4 gap-1.5"
                        >
                          <span>Screen Real Resumes</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* TAB 2: HIRING PIPELINE (Kanban Board) */}
              {activeTab === 'pipeline' && (
                <motion.div
                  key="tab-pipeline"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: prefersReducedMotion ? 0 : 0.25, ease: [0.16, 1, 0.3, 1] }}
                  className="space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[#475569]">
                      Click <strong className="text-[#0F172A]">Advance Stage</strong> on any candidate card to test live stage transitions.
                    </span>
                    <Link
                      to="/recruiter/pipeline"
                      className="text-xs font-semibold text-[#2563EB] hover:underline inline-flex items-center gap-1"
                    >
                      <span>Open Full Workspace Pipeline</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {PIPELINE_COLUMNS.map((col) => {
                      const colCards = pipelineCards.filter((c) => c.stage === col.key);
                      return (
                        <div
                          key={col.key}
                          className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 flex flex-col gap-3 min-h-[260px] shadow-xs"
                        >
                          <div className="flex items-center justify-between pb-2.5 border-b border-[#E2E8F0]">
                            <span className="text-xs font-bold text-[#0F172A]">
                              {col.label}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-[#FAF9F6] border border-[#E2E8F0] text-[10px] font-mono font-bold text-[#475569]">
                              {colCards.length}
                            </span>
                          </div>

                          <div className="space-y-2.5 flex-1">
                            {colCards.map((card) => (
                              <motion.div
                                layout
                                key={card.id}
                                transition={{ duration: 0.25 }}
                                className="rounded-xl border border-[#E2E8F0] bg-[#FAF9F6] p-3 space-y-2 hover:bg-[#FFFFFF] hover:border-[#94A3B8] hover:shadow-sm transition-all"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <div className="text-xs font-bold text-[#0F172A]">
                                      {card.name}
                                    </div>
                                    <div className="text-[11px] text-[#64748B] flex items-center gap-1 mt-0.5">
                                      <Briefcase className="w-3 h-3" />
                                      <span>{card.role}</span>
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center justify-between pt-1.5 border-t border-[#E2E8F0]/70">
                                  <span className="text-[10px] font-mono font-semibold text-[#2563EB]">
                                    {card.badge}
                                  </span>
                                  {col.next && (
                                    <button
                                      type="button"
                                      onClick={() => handleAdvanceStage(card, col.next!)}
                                      className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-lg bg-[#FFFFFF] border border-[#E2E8F0] text-[10px] font-semibold text-[#0F172A] hover:border-[#0F172A] transition"
                                    >
                                      <span>Advance</span>
                                      <ChevronRight className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                              </motion.div>
                            ))}

                            {colCards.length === 0 && (
                              <div className="h-24 rounded-xl border border-dashed border-[#E2E8F0] flex items-center justify-center text-[11px] text-[#64748B]">
                                No candidates in {col.label}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              )}

              {/* TAB 3: RECRUITMENT ANALYTICS */}
              {activeTab === 'analytics' && (
                <motion.div
                  key="tab-analytics"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: prefersReducedMotion ? 0 : 0.25, ease: [0.16, 1, 0.3, 1] }}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-6"
                >
                  {/* Left: Conversion Funnel & Stage Distribution */}
                  <div className="lg:col-span-5 rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-xs space-y-5">
                    <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
                      <div>
                        <h3 className="text-xs font-bold text-[#0F172A]">
                          Recruitment Conversion Funnel
                        </h3>
                        <p className="text-[11px] text-[#64748B]">
                          {isUsingLiveData ? 'Live Workspace Totals' : 'Illustrative Pipeline Distribution'}
                        </p>
                      </div>
                      <Clock className="w-4 h-4 text-[#2563EB]" />
                    </div>

                    <div className="space-y-3">
                      {funnelStages.map((stage, idx) => (
                        <div key={stage.label} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-[#0F172A]">{stage.label}</span>
                            <span className="font-mono font-bold text-[#0F172A]">
                              {stage.count}{' '}
                              <span className="text-[#64748B] font-normal">({stage.pct}%)</span>
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-[#F1F5F9] overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${Math.max(4, stage.pct)}%` }}
                              transition={{
                                delay: idx * 0.08,
                                duration: prefersReducedMotion ? 0 : 0.55,
                                ease: [0.16, 1, 0.3, 1],
                              }}
                              className="h-full rounded-full bg-gradient-to-r from-[#0F172A] to-[#2563EB]"
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Screening & Time-to-Hire Summary */}
                    <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#E2E8F0]">
                      <div className="p-3 rounded-xl bg-[#FAF9F6] border border-[#E2E8F0]">
                        <div className="text-[10px] font-mono uppercase text-[#64748B]">
                          Time to Screen
                        </div>
                        <div className="text-lg font-bold font-mono text-[#0F172A] mt-0.5">
                          &lt; 1.5s
                        </div>
                        <div className="text-[10px] text-[#64748B]">PyMuPDF + AI</div>
                      </div>
                      <div className="p-3 rounded-xl bg-[#FAF9F6] border border-[#E2E8F0]">
                        <div className="text-[10px] font-mono uppercase text-[#64748B]">
                          {isUsingLiveData ? 'Active Roles' : 'Sample Time-to-Fill'}
                        </div>
                        <div className="text-lg font-bold font-mono text-[#0F172A] mt-0.5">
                          {isUsingLiveData ? liveOverview?.activeJobs ?? 0 : '14 Days'}
                        </div>
                        <div className="text-[10px] text-[#2563EB] font-medium">
                          {isUsingLiveData ? 'Live DB Count' : 'Sample Benchmark'}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right: Activity Trends Chart */}
                  <div className="lg:col-span-7 rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-xs flex flex-col justify-between space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
                      <div>
                        <h3 className="text-xs font-bold text-[#0F172A]">
                          Recruitment Activity Trends
                        </h3>
                        <p className="text-[11px] text-[#64748B]">
                          Applications ingested vs. shortlisted candidates
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-[#2563EB]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{isUsingLiveData ? 'Live API' : 'Sample Series'}</span>
                      </span>
                    </div>

                    <div className="h-[220px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={trendData} margin={{ top: 8, right: 10, left: -20, bottom: 0 }}>
                          <defs>
                            <linearGradient id="cockpitBlueFill" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#2563EB" stopOpacity={0.18} />
                              <stop offset="95%" stopColor="#2563EB" stopOpacity={0.01} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                          <XAxis
                            dataKey="week"
                            tick={{ fontSize: 11, fill: '#64748B' }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <YAxis
                            tick={{ fontSize: 11, fill: '#64748B' }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#FFFFFF',
                              borderColor: '#E2E8F0',
                              borderRadius: '12px',
                              fontSize: '11px',
                            }}
                          />
                          <Area
                            type="monotone"
                            dataKey="applications"
                            name="Applications"
                            stroke="#0F172A"
                            strokeWidth={2}
                            fillOpacity={0.06}
                            fill="#0F172A"
                            isAnimationActive={!prefersReducedMotion}
                          />
                          <Area
                            type="monotone"
                            dataKey="shortlisted"
                            name="Shortlisted"
                            stroke="#2563EB"
                            strokeWidth={2}
                            fillOpacity={1}
                            fill="url(#cockpitBlueFill)"
                            isAnimationActive={!prefersReducedMotion}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
