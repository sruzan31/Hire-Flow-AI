import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Search,
  RefreshCw,
  Sliders,
  MoreHorizontal,
  ChevronDown,
  Check,
  X,
  AlertCircle,
  Download,
  Calendar,
  UserCheck,
  UserX,
  Edit3,
  Share2,
  FileText,
  Scale,
  ArrowUpDown,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Skeleton } from '@/components/ui/Skeleton';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/Table';
import { api } from '@/services/api';
import {
  Job,
  CandidateEvaluation,
  CandidateRecommendation,
  Application,
  ScreeningWeights,
} from '@/types';

interface EvaluationStats {
  totalApplications: number;
  totalScreened: number;
  pendingScreening: number;
  averageScore: number;
  strongMatchesCount: number;
  potentialMatchesCount: number;
  manualReviewCount: number;
}

type DrawerTab = 'summary' | 'criteria' | 'evidence' | 'resume' | 'history';

const OVERRIDE_REASONS = [
  'Relevant domain experience not captured by keyword match',
  'Portfolio or project depth exceeds resume summary',
  'Missing mandatory qualification upon manual review',
  'Strong culture and leadership fit',
  'Other (specify below)',
];

function getConfidenceLabel(item: CandidateEvaluation): 'High' | 'Medium' | 'Low' {
  const uncertaintyCount = item.uncertainties?.length || 0;
  const evidenceCount = item.evidence?.length || 0;
  if (uncertaintyCount >= 2 || item.recommendation === 'manual_review_required') return 'Low';
  if (uncertaintyCount === 1 || evidenceCount === 0) return 'Medium';
  return 'High';
}

function formatRelativeTime(iso?: string): string {
  if (!iso) return 'not run yet';
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(1, Math.floor(diffMs / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export function RecruiterAiScreeningPage() {
  const navigate = useNavigate();

  // Jobs & Searchable Combobox
  const [jobs, setJobs] = useState<Job[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string>('');
  const [jobMenuOpen, setJobMenuOpen] = useState(false);
  const [jobSearch, setJobSearch] = useState('');
  const jobMenuRef = useRef<HTMLDivElement>(null);

  // Evaluations, Unscreened Applications & Stats
  const [evaluations, setEvaluations] = useState<CandidateEvaluation[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [stats, setStats] = useState<EvaluationStats | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Screening batch progress
  const [screeningBatch, setScreeningBatch] = useState<boolean>(false);
  const [screeningProgress, setScreeningProgress] = useState<string>('');
  const [screeningSingleAppId, setScreeningSingleAppId] = useState<string | null>(null);

  // Filters & Sort
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [recommendationFilter, setRecommendationFilter] = useState<string>('all');
  const [scoreFilter, setScoreFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'score' | 'name' | 'date'>('score');

  // Row selection & Bulk actions
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [openRowMenuId, setOpenRowMenuId] = useState<string | null>(null);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [comparedEvals, setComparedEvals] = useState<CandidateEvaluation[]>([]);
  const [loadingCompare, setLoadingCompare] = useState(false);

  // Reject with reason modal
  const [rejectTargetAppIds, setRejectTargetAppIds] = useState<string[]>([]);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectSaving, setRejectSaving] = useState(false);

  // Detail Drawer (560px)
  const [selectedEval, setSelectedEval] = useState<CandidateEvaluation | null>(null);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('summary');
  const [highlightedSnippet, setHighlightedSnippet] = useState<string>('');
  const [reevaluatingId, setReevaluatingId] = useState<string | null>(null);

  // Recruiter Override inside drawer
  const [isOverriding, setIsOverriding] = useState<boolean>(false);
  const [overrideScore, setOverrideScore] = useState<number>(0);
  const [overrideRec, setOverrideRec] = useState<CandidateRecommendation>('potential_match');
  const [overridePreset, setOverridePreset] = useState<string>(OVERRIDE_REASONS[0]);
  const [overrideNote, setOverrideNote] = useState<string>('');
  const [overrideSaving, setOverrideSaving] = useState<boolean>(false);

  // Criteria & Weights Modal
  const [criteriaOpen, setCriteriaOpen] = useState(false);
  const [weightsDraft, setWeightsDraft] = useState<ScreeningWeights>({
    skills: 35,
    experience: 25,
    projects: 20,
    education: 10,
    preferredSkills: 10,
  });
  const [mustHaveSkillsText, setMustHaveSkillsText] = useState('');
  const [niceToHaveSkillsText, setNiceToHaveSkillsText] = useState('');
  const [savingCriteria, setSavingCriteria] = useState(false);
  const [copiedShareLink, setCopiedShareLink] = useState(false);

  const selectedJob = useMemo(
    () => jobs.find((j) => (j._id || j.id) === selectedJobId) || null,
    [jobs, selectedJobId]
  );

  // Close menus on outside click
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      setOpenRowMenuId(null);
      if (jobMenuRef.current && !jobMenuRef.current.contains(e.target as Node)) {
        setJobMenuOpen(false);
      }
    };
    window.addEventListener('click', onClick);
    return () => window.removeEventListener('click', onClick);
  }, []);

  // Load jobs
  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const res = await api.get('/jobs');
        if (res.data.success && res.data.data.jobs?.length > 0) {
          const fetchedJobs: Job[] = res.data.data.jobs;
          setJobs(fetchedJobs);
          setSelectedJobId(fetchedJobs[0]._id || fetchedJobs[0].id);
        } else {
          setLoading(false);
        }
      } catch (err) {
        setError((err as Error).message || 'Failed to load job requisitions');
        setLoading(false);
      }
    };
    fetchJobs();
  }, []);

  // Sync criteria draft when selected job changes
  useEffect(() => {
    if (!selectedJob) return;
    setWeightsDraft(
      selectedJob.screeningWeights || {
        skills: 35,
        experience: 25,
        projects: 20,
        education: 10,
        preferredSkills: 10,
      }
    );
    setMustHaveSkillsText((selectedJob.requiredSkills || []).join(', '));
    setNiceToHaveSkillsText((selectedJob.preferredSkills || []).join(', '));
  }, [selectedJob]);

  // Fetch evaluations & applications for selected job
  const fetchScreeningData = useCallback(async () => {
    if (!selectedJobId) return;
    setLoading(true);
    setError(null);
    try {
      const [evalRes, appRes] = await Promise.all([
        api.get(`/evaluations/job/${selectedJobId}`),
        api.get('/applications/recruiter', { params: { jobId: selectedJobId, limit: 100 } }),
      ]);
      if (evalRes.data.success) {
        setEvaluations(evalRes.data.data.evaluations || []);
        setStats(evalRes.data.data.stats || null);
      }
      if (appRes.data.success) {
        setApplications(appRes.data.data.applications || []);
      }
    } catch (err) {
      setError((err as Error).message || 'Failed to load screening results');
    } finally {
      setLoading(false);
    }
  }, [selectedJobId]);

  useEffect(() => {
    fetchScreeningData();
    setSelectedIds([]);
  }, [fetchScreeningData]);

  // Identify unscreened applications for this job
  const unscreenedApps = useMemo(() => {
    const evaluatedAppIds = new Set(
      evaluations.map((e) => (typeof e.applicationId === 'object' ? e.applicationId?._id : e.applicationId))
    );
    return applications.filter((a) => !evaluatedAppIds.has(a._id || a.id));
  }, [applications, evaluations]);

  // Filter & sort evaluated candidates
  const filteredEvaluations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return evaluations
      .filter((item) => {
        const app = typeof item.applicationId === 'object' ? item.applicationId : null;
        const name = (app?.candidateName || '').toLowerCase();
        const email = (app?.candidateEmail || '').toLowerCase();
        if (q && !name.includes(q) && !email.includes(q)) return false;
        if (recommendationFilter !== 'all' && item.recommendation !== recommendationFilter) return false;
        if (scoreFilter === 'high' && item.overallScore < 80) return false;
        if (scoreFilter === 'mid' && (item.overallScore < 60 || item.overallScore >= 80)) return false;
        if (scoreFilter === 'low' && item.overallScore >= 60) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'name') {
          const na = a.applicationId?.candidateName || '';
          const nb = b.applicationId?.candidateName || '';
          return na.localeCompare(nb);
        }
        if (sortBy === 'date') {
          const da = new Date(a.applicationId?.submittedAt || a.createdAt).getTime();
          const db = new Date(b.applicationId?.submittedAt || b.createdAt).getTime();
          return db - da;
        }
        return b.overallScore - a.overallScore;
      });
  }, [evaluations, searchQuery, recommendationFilter, scoreFilter, sortBy]);

  // Run batch screening with live progress text
  const handleRunScreening = async () => {
    if (!selectedJobId) return;
    const totalPending = Math.max(unscreenedApps.length, evaluations.length || 1);
    setScreeningBatch(true);
    setScreeningProgress(`Screening 1 of ${totalPending}…`);
    try {
      const res = await api.post('/evaluations/evaluate-batch', { jobId: selectedJobId });
      if (res.data.success) {
        await fetchScreeningData();
      }
    } catch (err) {
      setError((err as Error).message || 'Batch screening failed');
    } finally {
      setScreeningBatch(false);
      setScreeningProgress('');
    }
  };

  // Screen single unscreened application
  const handleScreenSingleApp = async (applicationId: string) => {
    setScreeningSingleAppId(applicationId);
    try {
      await api.post(`/evaluations/evaluate/${applicationId}`);
      await fetchScreeningData();
    } catch (err) {
      setError((err as Error).message || 'Failed to screen candidate');
    } finally {
      setScreeningSingleAppId(null);
    }
  };

  // Re-evaluate existing evaluation
  const handleReevaluate = async (evalId: string) => {
    setReevaluatingId(evalId);
    try {
      const res = await api.post(`/evaluations/${evalId}/re-evaluate`);
      if (res.data.success) {
        await fetchScreeningData();
        if (selectedEval?._id === evalId) {
          setSelectedEval(res.data.data);
        }
      }
    } catch (err) {
      setError((err as Error).message || 'Re-evaluation failed');
    } finally {
      setReevaluatingId(null);
    }
  };

  // Open detail drawer
  const openDrawer = (item: CandidateEvaluation, initialTab: DrawerTab = 'summary') => {
    setSelectedEval(item);
    setDrawerTab(initialTab);
    setHighlightedSnippet('');
    setIsOverriding(false);
    setOverrideScore(item.overallScore);
    setOverrideRec(item.recommendation);
    setOverrideNote(item.overrideDetails?.reason || '');
  };

  // Save manual override
  const handleSaveOverride = async () => {
    if (!selectedEval) return;
    const combinedReason =
      overridePreset === 'Other (specify below)'
        ? overrideNote.trim()
        : overrideNote.trim()
        ? `${overridePreset}: ${overrideNote.trim()}`
        : overridePreset;
    if (!combinedReason) return;

    setOverrideSaving(true);
    try {
      const res = await api.patch(`/evaluations/${selectedEval._id}/override`, {
        score: overrideScore,
        recommendation: overrideRec,
        reason: combinedReason,
      });
      if (res.data.success) {
        setSelectedEval(res.data.data);
        setIsOverriding(false);
        await fetchScreeningData();
      }
    } catch (err) {
      setError((err as Error).message || 'Failed to save override');
    } finally {
      setOverrideSaving(false);
    }
  };

  // Stage transition helper (Shortlist / Reject / Move)
  const handleMoveStage = async (appIds: string[], stage: string, reason?: string) => {
    try {
      await Promise.all(
        appIds.map((id) =>
          api.patch(`/applications/${id}/stage`, { stage, notes: reason || undefined })
        )
      );
      await fetchScreeningData();
      setSelectedIds([]);
    } catch (err) {
      setError((err as Error).message || 'Failed to update candidate stage');
    }
  };

  const handleConfirmReject = async () => {
    if (rejectTargetAppIds.length === 0) return;
    setRejectSaving(true);
    await handleMoveStage(rejectTargetAppIds, 'rejected', rejectReason.trim() || 'Rejected in screening');
    setRejectSaving(false);
    setRejectTargetAppIds([]);
    setRejectReason('');
  };

  // Export selected rows to CSV
  const handleExportCsv = () => {
    const selectedRows = filteredEvaluations.filter((e) => selectedIds.includes(e._id));
    if (selectedRows.length === 0) return;
    const header = ['Rank', 'Name', 'Email', 'Score', 'Recommendation', 'Confidence'];
    const lines = selectedRows.map((item, idx) => [
      String(idx + 1),
      `"${(item.applicationId?.candidateName || 'Applicant').replace(/"/g, '""')}"`,
      `"${(item.applicationId?.candidateEmail || '').replace(/"/g, '""')}"`,
      String(item.overallScore),
      item.recommendation,
      getConfidenceLabel(item),
    ]);
    const csv = [header.join(','), ...lines.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-screening-${selectedJob?.slug || 'candidates'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Compare selected (2-5)
  const handleOpenCompare = async () => {
    if (selectedIds.length < 2) return;
    setLoadingCompare(true);
    setIsCompareOpen(true);
    try {
      const res = await api.get('/evaluations/compare', {
        params: { ids: selectedIds.slice(0, 5).join(',') },
      });
      if (res.data.success) setComparedEvals(res.data.data || []);
    } catch (err) {
      setError((err as Error).message || 'Failed to compare candidates');
    } finally {
      setLoadingCompare(false);
    }
  };

  // Save Criteria & Weights
  const totalWeight =
    weightsDraft.skills +
    weightsDraft.experience +
    weightsDraft.projects +
    weightsDraft.education +
    weightsDraft.preferredSkills;

  const handleSaveCriteria = async (rerun: boolean) => {
    if (!selectedJob || totalWeight !== 100) return;
    setSavingCriteria(true);
    try {
      const requiredSkills = mustHaveSkillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const preferredSkills = niceToHaveSkillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await api.put(`/jobs/${selectedJob._id || selectedJob.id}`, {
        screeningWeights: weightsDraft,
        requiredSkills,
        preferredSkills,
      });
      if (res.data.success) {
        setJobs((prev) =>
          prev.map((j) =>
            (j._id || j.id) === (selectedJob._id || selectedJob.id) ? res.data.data : j
          )
        );
        setCriteriaOpen(false);
        if (rerun) {
          await handleRunScreening();
        }
      }
    } catch (err) {
      setError((err as Error).message || 'Failed to save screening criteria');
    } finally {
      setSavingCriteria(false);
    }
  };

  const renderRecommendationPill = (rec: CandidateRecommendation, score?: number) => {
    if (rec === 'strong_match') {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#18181B] text-[#FFFFFF] text-[11px] font-medium whitespace-nowrap">
          Strong match
        </span>
      );
    }
    if (rec === 'potential_match') {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full border border-[#D4D4D8] bg-[#FFFFFF] text-[#09090B] text-[11px] font-medium whitespace-nowrap">
          Potential
        </span>
      );
    }
    if (typeof score === 'number' && score < 50) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#F4F4F5] border border-[#E4E4E7] text-[#52525B] text-[11px] font-medium whitespace-nowrap">
          Not a fit
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#F4F4F5] border border-[#E4E4E7] text-[#52525B] text-[11px] font-medium whitespace-nowrap">
        Needs review
      </span>
    );
  };

  const lastRunIso = evaluations[0]?.updatedAt || evaluations[0]?.createdAt;
  const activeModel = evaluations[0]?.aiModel || 'Gemini 1.5 Flash';

  const allSelected =
    filteredEvaluations.length > 0 &&
    filteredEvaluations.every((e) => selectedIds.includes(e._id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredEvaluations.map((e) => e._id));
    }
  };

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const filteredJobOptions = jobs.filter((j) =>
    j.title.toLowerCase().includes(jobSearch.trim().toLowerCase())
  );

  return (
    <div className="space-y-6 pb-10">
      {/* HEADER */}
      <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-4 pb-4 border-b border-[#E4E4E7]">
        <div className="min-w-0 flex-1">
          <h1 className="text-[28px] font-semibold tracking-[-0.02em] text-[#09090B] leading-tight">
            AI Screening
          </h1>
          <p className="text-[14px] text-[#52525B] mt-1">
            Ranked candidates with weighted criteria, resume evidence and recruiter overrides.
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-[13px] text-[#52525B]">
            <span>
              Model: {activeModel} · Last run {formatRelativeTime(lastRunIso)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-[#A1A1AA]">
              AI scores assist decisions; final decisions are made by recruiters.
            </span>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Searchable Job Combobox */}
          <div ref={jobMenuRef} className="relative">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setJobMenuOpen((prev) => !prev);
              }}
              aria-expanded={jobMenuOpen}
              aria-label="Select job position"
              className="h-9 min-w-[280px] max-w-[320px] px-3 rounded-[8px] border border-[#E4E4E7] bg-[#FFFFFF] text-[13px] font-medium text-[#09090B] flex items-center justify-between gap-2 hover:border-[#D4D4D8] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#09090B]"
            >
              <span className="truncate">
                {selectedJob ? selectedJob.title : 'Select a job position'}
              </span>
              <ChevronDown className="w-4 h-4 text-[#52525B] shrink-0" strokeWidth={1.75} />
            </button>

            {jobMenuOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute right-0 mt-1.5 w-[320px] rounded-[10px] border border-[#E4E4E7] bg-[#FFFFFF] shadow-sm p-2 z-40 space-y-1.5"
              >
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-[#A1A1AA]" strokeWidth={1.75} />
                  <input
                    type="text"
                    value={jobSearch}
                    onChange={(e) => setJobSearch(e.target.value)}
                    placeholder="Filter job titles..."
                    aria-label="Filter job titles"
                    className="w-full h-8 pl-8 pr-2.5 rounded-[6px] border border-[#E4E4E7] bg-[#FAFAFA] text-xs text-[#09090B] focus:outline-none focus:border-[#18181B]"
                  />
                </div>
                <div className="max-h-56 overflow-y-auto space-y-0.5">
                  {filteredJobOptions.length === 0 ? (
                    <div className="px-2 py-3 text-xs text-[#52525B] text-center">No matching jobs</div>
                  ) : (
                    filteredJobOptions.map((j) => {
                      const id = j._id || j.id;
                      const active = id === selectedJobId;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => {
                            setSelectedJobId(id);
                            setJobMenuOpen(false);
                            setJobSearch('');
                          }}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-[6px] text-left text-[13px] transition-colors ${
                            active ? 'bg-[#F4F4F5] font-semibold text-[#09090B]' : 'text-[#09090B] hover:bg-[#FAFAFA]'
                          }`}
                        >
                          <span className="truncate">{j.title}</span>
                          {active && <Check className="w-3.5 h-3.5 text-[#09090B] shrink-0" strokeWidth={1.75} />}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          <Button
            variant="outline"
            size="md"
            onClick={() => setCriteriaOpen(true)}
            disabled={!selectedJob}
            leftIcon={<Sliders className="w-4 h-4 text-[#52525B]" strokeWidth={1.75} />}
          >
            Criteria & weights
          </Button>

          <Button
            variant="primary"
            size="md"
            onClick={handleRunScreening}
            loading={screeningBatch}
            disabled={!selectedJobId}
            leftIcon={<Sparkles className="w-4 h-4" strokeWidth={1.75} />}
          >
            {screeningBatch ? screeningProgress || 'Screening…' : 'Run screening'}
          </Button>
        </div>
      </div>

      {/* ERROR STATE */}
      {error && (
        <div className="p-3.5 rounded-[10px] bg-[#FFFFFF] border border-[#D4D4D8] text-[13px] text-[#09090B] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-[#52525B] shrink-0" strokeWidth={1.75} />
            <span>{error}</span>
          </div>
          <Button variant="outline" size="sm" onClick={fetchScreeningData}>
            Retry
          </Button>
        </div>
      )}

      {/* 5 STAT CARDS (Monochrome, auto-rows-fr) */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 auto-rows-fr">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-[108px] rounded-[12px] bg-[#FFFFFF] border border-[#E4E4E7]" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 auto-rows-fr">
          {[
            {
              label: 'Screened',
              value: `${stats?.totalScreened ?? evaluations.length}/${stats?.totalApplications ?? applications.length}`,
              sub: `${stats?.pendingScreening ?? unscreenedApps.length} pending`,
            },
            {
              label: 'Avg. score',
              value: `${stats?.averageScore ?? 0}%`,
              sub: 'Weighted role fit',
            },
            {
              label: 'Strong',
              value: String(stats?.strongMatchesCount ?? 0),
              sub: 'Recommended to advance',
            },
            {
              label: 'Potential',
              value: String(stats?.potentialMatchesCount ?? 0),
              sub: 'Worth recruiter review',
            },
            {
              label: 'Needs review',
              value: String(stats?.manualReviewCount ?? 0),
              sub: 'Low confidence or gaps',
            },
          ].map((stat) => (
            <Card
              key={stat.label}
              className="p-4 rounded-[12px] border-[#E4E4E7] bg-[#FFFFFF] hover:border-[#D4D4D8] hover:shadow-sm flex flex-col justify-between"
            >
              <span
                className="text-[13px] font-medium text-[#52525B] truncate"
                title={stat.label}
              >
                {stat.label}
              </span>
              <div className="text-[28px] font-semibold tracking-tight text-[#09090B] my-1.5 leading-none">
                {stat.value}
              </div>
              <span className="text-[13px] text-[#52525B] truncate">{stat.sub}</span>
            </Card>
          ))}
        </div>
      )}

      {/* TOOLBAR */}
      <div className="p-3 rounded-[12px] bg-[#FFFFFF] border border-[#E4E4E7] flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#52525B] pointer-events-none" strokeWidth={1.75} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search candidate name or email..."
              aria-label="Search candidate name or email"
              className="w-full h-9 pl-9 pr-3 rounded-[8px] border border-[#E4E4E7] bg-[#FAFAFA] text-[13px] text-[#09090B] placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#18181B] focus:bg-[#FFFFFF]"
            />
          </div>

          <select
            aria-label="Filter by recommendation"
            value={recommendationFilter}
            onChange={(e) => setRecommendationFilter(e.target.value)}
            className="h-9 px-3 rounded-[8px] border border-[#E4E4E7] bg-[#FFFFFF] text-[13px] text-[#09090B] focus:outline-none focus:border-[#18181B]"
          >
            <option value="all">All recommendations</option>
            <option value="strong_match">Strong match</option>
            <option value="potential_match">Potential</option>
            <option value="manual_review_required">Needs review</option>
          </select>

          <select
            aria-label="Filter by score range"
            value={scoreFilter}
            onChange={(e) => setScoreFilter(e.target.value)}
            className="h-9 px-3 rounded-[8px] border border-[#E4E4E7] bg-[#FFFFFF] text-[13px] text-[#09090B] focus:outline-none focus:border-[#18181B]"
          >
            <option value="all">All scores</option>
            <option value="high">80% and above</option>
            <option value="mid">60% – 79%</option>
            <option value="low">Below 60%</option>
          </select>

          <div className="inline-flex items-center gap-1.5">
            <ArrowUpDown className="w-3.5 h-3.5 text-[#52525B]" strokeWidth={1.75} />
            <select
              aria-label="Sort candidates"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'score' | 'name' | 'date')}
              className="h-9 px-3 rounded-[8px] border border-[#E4E4E7] bg-[#FFFFFF] text-[13px] text-[#09090B] focus:outline-none focus:border-[#18181B]"
            >
              <option value="score">Sort: Score</option>
              <option value="name">Sort: Name</option>
              <option value="date">Sort: Date applied</option>
            </select>
          </div>
        </div>

        {/* Bulk Actions */}
        {selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#E4E4E7]">
            <span className="text-xs font-medium text-[#52525B] mr-1">
              {selectedIds.length} selected
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const appIds = filteredEvaluations
                  .filter((e) => selectedIds.includes(e._id))
                  .map((e) => e.applicationId?._id || e.applicationId)
                  .filter(Boolean);
                handleMoveStage(appIds, 'shortlisted');
              }}
            >
              Move to stage
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/recruiter/interviews')}
              leftIcon={<Calendar className="w-3.5 h-3.5" strokeWidth={1.75} />}
            >
              Schedule interview
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const appIds = filteredEvaluations
                  .filter((e) => selectedIds.includes(e._id))
                  .map((e) => e.applicationId?._id || e.applicationId)
                  .filter(Boolean);
                setRejectTargetAppIds(appIds);
              }}
            >
              Reject with reason
            </Button>
            {selectedIds.length >= 2 && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleOpenCompare}
                leftIcon={<Scale className="w-3.5 h-3.5" strokeWidth={1.75} />}
              >
                Compare ({selectedIds.length})
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
              leftIcon={<Download className="w-3.5 h-3.5" strokeWidth={1.75} />}
            >
              Export CSV
            </Button>
          </div>
        )}
      </div>

      {/* CANDIDATE TABLE */}
      {loading ? (
        <Card className="rounded-[12px] border-[#E4E4E7] bg-[#FFFFFF] p-4 space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-16 w-full rounded-[8px]" />
          ))}
        </Card>
      ) : filteredEvaluations.length === 0 && unscreenedApps.length === 0 ? (
        <Card className="rounded-[12px] border-[#E4E4E7] bg-[#FFFFFF] p-12 text-center">
          <FileText className="w-8 h-8 text-[#52525B] mx-auto mb-3" strokeWidth={1.75} />
          <h3 className="text-[16px] font-semibold text-[#09090B]">
            No applicants yet for this job
          </h3>
          <p className="text-[14px] text-[#52525B] max-w-md mx-auto mt-1">
            Share the public job link to collect applications and run weighted AI screening.
          </p>
          {selectedJob && (
            <div className="mt-5 flex justify-center">
              <Button
                variant="outline"
                size="md"
                onClick={() => {
                  const link = `${window.location.origin}/jobs/${selectedJob.slug}`;
                  navigator.clipboard.writeText(link).catch(() => {});
                  setCopiedShareLink(true);
                  setTimeout(() => setCopiedShareLink(false), 2000);
                }}
                leftIcon={<Share2 className="w-4 h-4" strokeWidth={1.75} />}
              >
                {copiedShareLink ? 'Link copied' : 'Share job link'}
              </Button>
            </div>
          )}
        </Card>
      ) : (
        <Card className="rounded-[12px] border-[#E4E4E7] bg-[#FFFFFF] overflow-hidden">
          <div className="overflow-x-auto">
            <Table className="min-w-[860px]">
              <TableHeader>
                <TableRow className="border-b border-[#E4E4E7] bg-[#FAFAFA]">
                  <TableHead className="w-10">
                    <input
                      type="checkbox"
                      aria-label="Select all candidates"
                      checked={allSelected}
                      onChange={toggleSelectAll}
                      className="rounded border-[#D4D4D8] text-[#18181B] focus:ring-[#09090B]"
                    />
                  </TableHead>
                  <TableHead className="w-16 text-[12px] font-medium uppercase tracking-[0.04em] text-[#52525B]">
                    Rank
                  </TableHead>
                  <TableHead className="min-w-[200px] text-[12px] font-medium uppercase tracking-[0.04em] text-[#52525B]">
                    Candidate
                  </TableHead>
                  <TableHead className="min-w-[130px] text-[12px] font-medium uppercase tracking-[0.04em] text-[#52525B]">
                    Score
                  </TableHead>
                  <TableHead className="min-w-[260px] text-[12px] font-medium uppercase tracking-[0.04em] text-[#52525B]">
                    Criteria
                  </TableHead>
                  <TableHead className="min-w-[140px] text-[12px] font-medium uppercase tracking-[0.04em] text-[#52525B]">
                    Recommendation
                  </TableHead>
                  <TableHead className="sticky right-0 bg-[#FAFAFA] text-right min-w-[155px] text-[12px] font-medium uppercase tracking-[0.04em] text-[#52525B] border-l border-[#E4E4E7]">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {filteredEvaluations.map((item, idx) => {
                  const app = typeof item.applicationId === 'object' ? item.applicationId : null;
                  const appId = app?._id || item.applicationId;
                  const name = app?.candidateName || 'Applicant';
                  const email = app?.candidateEmail || '';
                  const confidence = getConfidenceLabel(item);
                  const criteriaList = [
                    { key: 'Skills', score: item.criteriaScores?.skills?.score ?? 0 },
                    { key: 'Experience', score: item.criteriaScores?.experience?.score ?? 0 },
                    { key: 'Projects', score: item.criteriaScores?.projects?.score ?? 0 },
                    { key: 'Education', score: item.criteriaScores?.education?.score ?? 0 },
                    { key: 'Preferred', score: item.criteriaScores?.preferredSkills?.score ?? 0 },
                  ];
                  const top3 = criteriaList.slice(0, 3);
                  const extraCount = criteriaList.length - 3;

                  return (
                    <TableRow
                      key={item._id}
                      onClick={() => openDrawer(item)}
                      className="h-16 border-b border-[#E4E4E7] hover:bg-[#F4F4F5] transition-colors cursor-pointer group"
                    >
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          aria-label={`Select ${name}`}
                          checked={selectedIds.includes(item._id)}
                          onChange={() => toggleSelectRow(item._id)}
                          className="rounded border-[#D4D4D8] text-[#18181B] focus:ring-[#09090B]"
                        />
                      </TableCell>

                      <TableCell className="text-[13px] font-medium text-[#52525B] whitespace-nowrap">
                        #{idx + 1}
                      </TableCell>

                      <TableCell>
                        <div className="min-w-0 max-w-[220px]">
                          <div className="text-[14px] font-semibold text-[#09090B] truncate">
                            {name}
                          </div>
                          <div className="text-[12px] text-[#52525B] font-mono truncate">
                            {email}
                          </div>
                          {item.overridden && item.overrideDetails && (
                            <div className="text-[11px] text-[#52525B] mt-0.5 truncate">
                              Overridden by {item.overrideDetails.overriddenBy || 'Recruiter'} · AI:{' '}
                              {item.overrideDetails.originalScore}%
                            </div>
                          )}
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="w-28 space-y-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-[18px] font-semibold text-[#09090B] leading-none">
                              {item.overallScore}%
                            </span>
                            <span className="text-[11px] text-[#52525B]">
                              {confidence}
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-[#F4F4F5] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#18181B]"
                              style={{ width: `${Math.min(100, Math.max(0, item.overallScore))}%` }}
                            />
                          </div>
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="space-y-1 w-56">
                          {top3.map((c) => (
                            <div key={c.key} className="flex items-center gap-2 text-[11px]">
                              <span className="w-16 text-[#52525B] truncate">{c.key}</span>
                              <div className="flex-1 h-1.5 rounded-full bg-[#F4F4F5] overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-[#18181B]"
                                  style={{ width: `${Math.min(100, Math.max(0, c.score))}%` }}
                                />
                              </div>
                              <span className="w-8 text-right font-medium text-[#09090B]">
                                {c.score}%
                              </span>
                            </div>
                          ))}
                          {extraCount > 0 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openDrawer(item, 'criteria');
                              }}
                              className="text-[11px] font-medium text-[#52525B] hover:text-[#09090B] underline"
                            >
                              +{extraCount} more criteria
                            </button>
                          )}
                        </div>
                      </TableCell>

                      <TableCell>{renderRecommendationPill(item.recommendation, item.overallScore)}</TableCell>

                      <TableCell
                        onClick={(e) => e.stopPropagation()}
                        className="sticky right-0 bg-[#FFFFFF] group-hover:bg-[#F4F4F5] text-right border-l border-[#E4E4E7] transition-colors"
                      >
                        <div className="inline-flex items-center justify-end gap-1 relative">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openDrawer(item)}
                          >
                            View report
                          </Button>
                          <button
                            type="button"
                            aria-label={`More actions for ${name}`}
                            aria-expanded={openRowMenuId === item._id}
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenRowMenuId((prev) => (prev === item._id ? null : item._id));
                            }}
                            className="h-8 w-8 inline-flex items-center justify-center rounded-[8px] text-[#52525B] hover:bg-[#E4E4E7]/60 hover:text-[#09090B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#09090B]"
                          >
                            <MoreHorizontal className="w-4 h-4" strokeWidth={1.75} />
                          </button>

                          {openRowMenuId === item._id && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="absolute right-0 top-9 w-44 rounded-[10px] border border-[#E4E4E7] bg-[#FFFFFF] shadow-sm p-1 z-40 text-left"
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenRowMenuId(null);
                                  openDrawer(item, 'summary');
                                  setIsOverriding(true);
                                }}
                                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[6px] text-[13px] text-[#09090B] hover:bg-[#F4F4F5]"
                              >
                                <Edit3 className="w-3.5 h-3.5 text-[#52525B]" strokeWidth={1.75} />
                                Override
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenRowMenuId(null);
                                  if (appId) handleMoveStage([appId], 'shortlisted');
                                }}
                                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[6px] text-[13px] text-[#09090B] hover:bg-[#F4F4F5]"
                              >
                                <UserCheck className="w-3.5 h-3.5 text-[#52525B]" strokeWidth={1.75} />
                                Shortlist
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenRowMenuId(null);
                                  if (appId) setRejectTargetAppIds([appId]);
                                }}
                                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[6px] text-[13px] text-[#09090B] hover:bg-[#F4F4F5]"
                              >
                                <UserX className="w-3.5 h-3.5 text-[#52525B]" strokeWidth={1.75} />
                                Reject
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenRowMenuId(null);
                                  navigate('/recruiter/interviews');
                                }}
                                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[6px] text-[13px] text-[#09090B] hover:bg-[#F4F4F5]"
                              >
                                <Calendar className="w-3.5 h-3.5 text-[#52525B]" strokeWidth={1.75} />
                                Schedule interview
                              </button>
                            </div>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}

                {/* Unscreened Applications ("Not yet screened" state) */}
                {unscreenedApps.map((app) => {
                  const appId = app._id || app.id;
                  return (
                    <TableRow
                      key={`unscreened-${appId}`}
                      className="h-16 border-b border-[#E4E4E7] hover:bg-[#F4F4F5]/60"
                    >
                      <TableCell />
                      <TableCell className="text-[13px] text-[#A1A1AA]">—</TableCell>
                      <TableCell>
                        <div className="text-[14px] font-semibold text-[#09090B]">
                          {app.candidateName || 'Applicant'}
                        </div>
                        <div className="text-[12px] text-[#52525B] font-mono">
                          {app.candidateEmail}
                        </div>
                      </TableCell>
                      <TableCell className="text-[13px] text-[#52525B]">Not screened</TableCell>
                      <TableCell className="text-[13px] text-[#52525B]">
                        Awaiting AI evaluation
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full border border-[#E4E4E7] bg-[#FFFFFF] text-[#52525B] text-[11px] font-medium whitespace-nowrap">
                          Not yet screened
                        </span>
                      </TableCell>
                      <TableCell className="sticky right-0 bg-[#FFFFFF] text-right border-l border-[#E4E4E7]">
                        <Button
                          variant="outline"
                          size="sm"
                          loading={screeningSingleAppId === appId}
                          onClick={() => handleScreenSingleApp(appId)}
                        >
                          Screen
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}

      {/* RIGHT-SIDE CANDIDATE DETAIL DRAWER (560px) */}
      {selectedEval && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-[#09090B]/30"
            onClick={() => setSelectedEval(null)}
          />
          <aside
            role="dialog"
            aria-label="Candidate screening report"
            className="relative z-10 w-full sm:w-[560px] h-full bg-[#FFFFFF] border-l border-[#E4E4E7] shadow-lg flex flex-col"
          >
            {/* Drawer Header */}
            <div className="p-5 border-b border-[#E4E4E7] space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-[18px] font-semibold text-[#09090B] truncate">
                    {selectedEval.applicationId?.candidateName || 'Candidate Report'}
                  </h2>
                  <p className="text-[13px] text-[#52525B] truncate">
                    {selectedJob?.title || 'Applied Role'} ·{' '}
                    <span className="font-mono">{selectedEval.applicationId?.candidateEmail || ''}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedEval(null)}
                  aria-label="Close candidate drawer"
                  className="p-1.5 rounded-[8px] text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#09090B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#09090B]"
                >
                  <X className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="text-[24px] font-semibold text-[#09090B]">
                    {selectedEval.overallScore}%
                  </span>
                  {renderRecommendationPill(selectedEval.recommendation, selectedEval.overallScore)}
                  <span className="text-[12px] text-[#52525B]">
                    Confidence: {getConfidenceLabel(selectedEval)}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      const appId = selectedEval.applicationId?._id || selectedEval.applicationId;
                      if (appId) handleMoveStage([appId], 'shortlisted');
                    }}
                  >
                    Shortlist
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const appId = selectedEval.applicationId?._id || selectedEval.applicationId;
                      if (appId) setRejectTargetAppIds([appId]);
                    }}
                  >
                    Reject
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate('/recruiter/interviews')}
                  >
                    Schedule interview
                  </Button>
                </div>
              </div>

              {/* Drawer Tabs */}
              <div className="flex items-center gap-1 border-b border-[#E4E4E7] -mb-5 pt-1 overflow-x-auto">
                {(
                  [
                    { id: 'summary', label: 'Summary' },
                    { id: 'criteria', label: 'Criteria' },
                    { id: 'evidence', label: 'Evidence' },
                    { id: 'resume', label: 'Resume' },
                    { id: 'history', label: 'History' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setDrawerTab(t.id)}
                    className={`px-3 py-2 text-[13px] font-medium border-b-2 transition-colors whitespace-nowrap ${
                      drawerTab === t.id
                        ? 'border-[#18181B] text-[#09090B]'
                        : 'border-transparent text-[#52525B] hover:text-[#09090B]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5 text-[14px]">
              {drawerTab === 'summary' && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#52525B] mb-2">
                      Key Strengths
                    </h3>
                    <ul className="space-y-1.5 text-[13px] text-[#09090B] list-disc pl-4">
                      {(selectedEval.strengths?.length ? selectedEval.strengths : ['Evaluated against weighted role rubric.'])
                        .slice(0, 5)
                        .map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#52525B] mb-2">
                      Gaps & Risks
                    </h3>
                    {selectedEval.missingRequirements?.length || selectedEval.uncertainties?.length ? (
                      <ul className="space-y-1.5 text-[13px] text-[#52525B] list-disc pl-4">
                        {[...(selectedEval.missingRequirements || []), ...(selectedEval.uncertainties || [])].map(
                          (g, i) => (
                            <li key={i}>{g}</li>
                          )
                        )}
                      </ul>
                    ) : (
                      <p className="text-[13px] text-[#52525B]">No critical qualification gaps flagged.</p>
                    )}
                  </div>

                  <div>
                    <h3 className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#52525B] mb-2">
                      Suggested Interview Questions
                    </h3>
                    <ul className="space-y-2 text-[13px] text-[#09090B]">
                      <li className="p-3 rounded-[8px] bg-[#FAFAFA] border border-[#E4E4E7]">
                        Walk through a recent system you designed using{' '}
                        {selectedJob?.requiredSkills?.slice(0, 2).join(' and ') || 'your core stack'}.
                      </li>
                      {selectedEval.missingRequirements?.[0] && (
                        <li className="p-3 rounded-[8px] bg-[#FAFAFA] border border-[#E4E4E7]">
                          How have you approached {selectedEval.missingRequirements[0]} or adjacent tooling in prior roles?
                        </li>
                      )}
                    </ul>
                  </div>

                  {/* Recruiter Override Box */}
                  <div className="p-4 rounded-[12px] border border-[#E4E4E7] bg-[#FAFAFA] space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-semibold text-[#09090B]">
                        Override recommendation
                      </span>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          loading={reevaluatingId === selectedEval._id}
                          onClick={() => handleReevaluate(selectedEval._id)}
                          leftIcon={<RefreshCw className="w-3.5 h-3.5" strokeWidth={1.75} />}
                        >
                          Re-run
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setIsOverriding((prev) => !prev)}
                        >
                          {isOverriding ? 'Cancel' : 'Override'}
                        </Button>
                      </div>
                    </div>

                    {isOverriding && (
                      <div className="space-y-3 pt-2 border-t border-[#E4E4E7]">
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-[#52525B] mb-1">
                              Score (0–100)
                            </label>
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={overrideScore}
                              onChange={(e) => setOverrideScore(Number(e.target.value))}
                              className="w-full h-9 px-3 rounded-[8px] border border-[#E4E4E7] bg-[#FFFFFF] text-[13px] text-[#09090B]"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-[#52525B] mb-1">
                              Recommendation
                            </label>
                            <select
                              value={overrideRec}
                              onChange={(e) => setOverrideRec(e.target.value as CandidateRecommendation)}
                              className="w-full h-9 px-2.5 rounded-[8px] border border-[#E4E4E7] bg-[#FFFFFF] text-[13px] text-[#09090B]"
                            >
                              <option value="strong_match">Strong match</option>
                              <option value="potential_match">Potential</option>
                              <option value="manual_review_required">Needs review</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-[#52525B] mb-1">
                            Override reason
                          </label>
                          <select
                            value={overridePreset}
                            onChange={(e) => setOverridePreset(e.target.value)}
                            className="w-full h-9 px-2.5 rounded-[8px] border border-[#E4E4E7] bg-[#FFFFFF] text-[13px] text-[#09090B] mb-2"
                          >
                            {OVERRIDE_REASONS.map((r) => (
                              <option key={r} value={r}>
                                {r}
                              </option>
                            ))}
                          </select>
                          <textarea
                            rows={2}
                            value={overrideNote}
                            onChange={(e) => setOverrideNote(e.target.value)}
                            placeholder="Add recruiter note (required if 'Other')..."
                            className="w-full p-2.5 rounded-[8px] border border-[#E4E4E7] bg-[#FFFFFF] text-[13px] text-[#09090B]"
                          />
                        </div>

                        <Button
                          size="sm"
                          loading={overrideSaving}
                          onClick={handleSaveOverride}
                        >
                          Save override
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {drawerTab === 'criteria' && (
                <div className="space-y-3">
                  {[
                    {
                      label: 'Skills',
                      weight: selectedEval.weightsUsed?.skills ?? 35,
                      data: selectedEval.criteriaScores?.skills,
                    },
                    {
                      label: 'Experience',
                      weight: selectedEval.weightsUsed?.experience ?? 25,
                      data: selectedEval.criteriaScores?.experience,
                    },
                    {
                      label: 'Projects',
                      weight: selectedEval.weightsUsed?.projects ?? 20,
                      data: selectedEval.criteriaScores?.projects,
                    },
                    {
                      label: 'Education',
                      weight: selectedEval.weightsUsed?.education ?? 10,
                      data: selectedEval.criteriaScores?.education,
                    },
                    {
                      label: 'Preferred skills',
                      weight: selectedEval.weightsUsed?.preferredSkills ?? 10,
                      data: selectedEval.criteriaScores?.preferredSkills,
                    },
                  ].map((c) => {
                    const score = c.data?.score ?? 0;
                    const contribution = Math.round((score * c.weight) / 100);
                    return (
                      <div key={c.label} className="p-3.5 rounded-[10px] border border-[#E4E4E7] bg-[#FFFFFF] space-y-2">
                        <div className="flex items-center justify-between text-[13px]">
                          <span className="font-semibold text-[#09090B]">
                            {c.label} ({c.weight}%)
                          </span>
                          <span className="font-medium text-[#09090B]">
                            {score}% · +{contribution} pts
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-[#F4F4F5] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#18181B]"
                            style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
                          />
                        </div>
                        <p className="text-[13px] text-[#52525B]">
                          {c.data?.rationale || 'No rationale recorded.'}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              {drawerTab === 'evidence' && (
                <div className="space-y-3">
                  {selectedEval.evidence && selectedEval.evidence.length > 0 ? (
                    selectedEval.evidence.map((ev, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setHighlightedSnippet(ev.quoteOrFact);
                          setDrawerTab('resume');
                        }}
                        className="w-full text-left p-3.5 rounded-[10px] border border-[#E4E4E7] bg-[#FFFFFF] hover:border-[#D4D4D8] hover:bg-[#FAFAFA] transition-colors space-y-1"
                      >
                        <div className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#52525B]">
                          {ev.criterion}
                        </div>
                        <p className="text-[13px] text-[#09090B] leading-relaxed">
                          “{ev.quoteOrFact}”
                        </p>
                        <div className="text-[12px] text-[#52525B] underline pt-0.5">
                          Highlight in Resume tab
                        </div>
                      </button>
                    ))
                  ) : (
                    <div className="p-4 rounded-[10px] border border-[#E4E4E7] bg-[#FAFAFA] text-[13px] text-[#52525B]">
                      Unverified — no direct resume quote was attached to this evaluation.
                    </div>
                  )}
                </div>
              )}

              {drawerTab === 'resume' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="font-semibold text-[#09090B]">
                      {selectedEval.applicationId?.resumeFilename || 'Candidate Resume'}
                    </span>
                    {selectedEval.applicationId?.resumeUrl && (
                      <a
                        href={selectedEval.applicationId.resumeUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#09090B] underline text-xs font-medium"
                      >
                        Open file
                      </a>
                    )}
                  </div>
                  {highlightedSnippet && (
                    <div className="p-3 rounded-[8px] bg-[#18181B] text-[#FFFFFF] text-[13px]">
                      Highlighted evidence: “{highlightedSnippet}”
                    </div>
                  )}
                  <div className="p-4 rounded-[10px] border border-[#E4E4E7] bg-[#FAFAFA] text-[13px] text-[#09090B] whitespace-pre-wrap leading-relaxed">
                    {selectedEval.evidence?.length
                      ? selectedEval.evidence.map((e) => `[${e.criterion}] ${e.quoteOrFact}`).join('\n\n')
                      : 'Resume text preview is available after parsing completes.'}
                  </div>
                </div>
              )}

              {drawerTab === 'history' && (
                <div className="space-y-3 text-[13px]">
                  <div className="p-3.5 rounded-[10px] border border-[#E4E4E7] bg-[#FFFFFF]">
                    <div className="font-semibold text-[#09090B]">AI Screening Executed</div>
                    <div className="text-[#52525B] mt-0.5">
                      Model: {selectedEval.aiModel} · Score: {selectedEval.overridden && selectedEval.overrideDetails ? selectedEval.overrideDetails.originalScore : selectedEval.overallScore}%
                    </div>
                    <div className="text-xs text-[#A1A1AA] mt-1">
                      {new Date(selectedEval.createdAt).toLocaleString()}
                    </div>
                  </div>
                  {selectedEval.overridden && selectedEval.overrideDetails && (
                    <div className="p-3.5 rounded-[10px] border border-[#D4D4D8] bg-[#FAFAFA]">
                      <div className="font-semibold text-[#09090B]">
                        Manual Override by {selectedEval.overrideDetails.overriddenBy || 'Recruiter'}
                      </div>
                      <div className="text-[#52525B] mt-0.5">
                        {selectedEval.overrideDetails.originalScore}% → {selectedEval.overallScore}% · Reason:{' '}
                        {selectedEval.overrideDetails.reason}
                      </div>
                      <div className="text-xs text-[#A1A1AA] mt-1">
                        {new Date(selectedEval.overrideDetails.overriddenAt).toLocaleString()}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* CRITERIA & WEIGHTS MODAL */}
      <Dialog
        open={criteriaOpen}
        onClose={() => setCriteriaOpen(false)}
        title="Criteria & weights"
        description="Configure scoring weights for this job. Weights must total 100%."
        maxWidth="lg"
      >
        <div className="space-y-4 pt-2">
          <div className="p-3 rounded-[8px] bg-[#FAFAFA] border border-[#E4E4E7] text-xs text-[#52525B]">
            Protected attributes (name, gender, age, photo, address) are excluded from AI scoring.
          </div>

          {(
            [
              { key: 'skills', label: 'Technical Skills' },
              { key: 'experience', label: 'Domain Experience' },
              { key: 'projects', label: 'Projects' },
              { key: 'education', label: 'Education' },
              { key: 'preferredSkills', label: 'Preferred Skills' },
            ] as const
          ).map((item) => (
            <div key={item.key} className="space-y-1">
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-medium text-[#09090B]">{item.label}</span>
                <span className="font-semibold text-[#09090B]">{weightsDraft[item.key]}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={weightsDraft[item.key]}
                onChange={(e) =>
                  setWeightsDraft((prev) => ({ ...prev, [item.key]: Number(e.target.value) }))
                }
                className="w-full accent-[#18181B]"
              />
            </div>
          ))}

          <div className="flex items-center justify-between p-2.5 rounded-[8px] border border-[#E4E4E7] bg-[#FAFAFA] text-xs font-medium">
            <span className="text-[#52525B]">Total weight</span>
            <span className="text-[#09090B]">
              {totalWeight}% {totalWeight === 100 ? '(Valid)' : `(${100 - totalWeight}% remaining)`}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#52525B] mb-1">
                Must-have skills (comma-separated)
              </label>
              <input
                type="text"
                value={mustHaveSkillsText}
                onChange={(e) => setMustHaveSkillsText(e.target.value)}
                className="w-full h-9 px-3 rounded-[8px] border border-[#E4E4E7] bg-[#FFFFFF] text-[13px] text-[#09090B]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#52525B] mb-1">
                Nice-to-have skills (comma-separated)
              </label>
              <input
                type="text"
                value={niceToHaveSkillsText}
                onChange={(e) => setNiceToHaveSkillsText(e.target.value)}
                className="w-full h-9 px-3 rounded-[8px] border border-[#E4E4E7] bg-[#FFFFFF] text-[13px] text-[#09090B]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E4E4E7]">
            <Button variant="outline" size="sm" onClick={() => setCriteriaOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="outline"
              size="sm"
              loading={savingCriteria}
              disabled={totalWeight !== 100}
              onClick={() => handleSaveCriteria(false)}
            >
              Save
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={savingCriteria}
              disabled={totalWeight !== 100}
              onClick={() => handleSaveCriteria(true)}
            >
              Save and re-run screening
            </Button>
          </div>
        </div>
      </Dialog>

      {/* REJECT CONFIRMATION DIALOG */}
      <Dialog
        open={rejectTargetAppIds.length > 0}
        onClose={() => setRejectTargetAppIds([])}
        title="Reject candidate(s)?"
        description="Provide an optional reason for moving the selected candidate(s) to the Rejected stage."
        maxWidth="sm"
      >
        <div className="space-y-4 pt-2">
          <textarea
            rows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Optional rejection reason..."
            className="w-full p-2.5 rounded-[8px] border border-[#E4E4E7] bg-[#FFFFFF] text-[13px] text-[#09090B]"
          />
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E4E4E7]">
            <Button variant="outline" size="sm" onClick={() => setRejectTargetAppIds([])}>
              Cancel
            </Button>
            <Button variant="destructive" size="sm" loading={rejectSaving} onClick={handleConfirmReject}>
              Confirm reject
            </Button>
          </div>
        </div>
      </Dialog>

      {/* SIDE-BY-SIDE COMPARISON DIALOG */}
      <Dialog
        open={isCompareOpen}
        onClose={() => setIsCompareOpen(false)}
        title="Candidate comparison"
        description="Side-by-side weighted criteria comparison."
        maxWidth="6xl"
      >
        {loadingCompare ? (
          <div className="py-10 text-center text-xs text-[#52525B]">Loading comparison...</div>
        ) : (
          <div className="overflow-x-auto pt-2">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-[#E4E4E7]">
                  <TableHead>Metric</TableHead>
                  {comparedEvals.map((c) => (
                    <TableHead key={c._id}>
                      {c.applicationId?.candidateName || 'Candidate'}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="font-medium">Overall score</TableCell>
                  {comparedEvals.map((c) => (
                    <TableCell key={c._id} className="font-semibold">
                      {c.overallScore}%
                    </TableCell>
                  ))}
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">Skills</TableCell>
                  {comparedEvals.map((c) => (
                    <TableCell key={c._id}>{c.criteriaScores?.skills?.score ?? 0}%</TableCell>
                  ))}
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">Experience</TableCell>
                  {comparedEvals.map((c) => (
                    <TableCell key={c._id}>{c.criteriaScores?.experience?.score ?? 0}%</TableCell>
                  ))}
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">Projects</TableCell>
                  {comparedEvals.map((c) => (
                    <TableCell key={c._id}>{c.criteriaScores?.projects?.score ?? 0}%</TableCell>
                  ))}
                </TableRow>
              </TableBody>
            </Table>
          </div>
        )}
      </Dialog>
    </div>
  );
}
