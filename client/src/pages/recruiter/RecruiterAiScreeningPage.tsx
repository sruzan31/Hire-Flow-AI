import { useState, useEffect, useCallback } from 'react';
import {
  Sparkles,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  RefreshCw,
  Edit3,
  Sliders,
  TrendingUp,
  FileText,
  Scale,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { api } from '@/services/api';
import { Job, CandidateEvaluation, CandidateRecommendation } from '@/types';

interface EvaluationStats {
  totalApplications: number;
  totalScreened: number;
  pendingScreening: number;
  averageScore: number;
  strongMatchesCount: number;
  potentialMatchesCount: number;
  manualReviewCount: number;
}

export function RecruiterAiScreeningPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string>('');
  const [evaluations, setEvaluations] = useState<CandidateEvaluation[]>([]);
  const [stats, setStats] = useState<EvaluationStats | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [screeningBatch, setScreeningBatch] = useState<boolean>(false);

  // Filters
  const [recommendationFilter, setRecommendationFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Selected candidate for detailed scorecard modal
  const [selectedEval, setSelectedEval] = useState<CandidateEvaluation | null>(null);
  const [isScorecardOpen, setIsScorecardOpen] = useState<boolean>(false);

  // Recruiter Override State
  const [isOverriding, setIsOverriding] = useState<boolean>(false);
  const [overrideScore, setOverrideScore] = useState<number>(0);
  const [overrideRec, setOverrideRec] = useState<CandidateRecommendation>('potential_match');
  const [overrideReason, setOverrideReason] = useState<string>('');
  const [overrideSaving, setOverrideSaving] = useState<boolean>(false);

  // Re-evaluation State
  const [reevaluatingId, setReevaluatingId] = useState<string | null>(null);

  // Comparison State
  const [selectedForCompare, setSelectedForCompare] = useState<string[]>([]);
  const [isCompareOpen, setIsCompareOpen] = useState<boolean>(false);
  const [comparedEvals, setComparedEvals] = useState<CandidateEvaluation[]>([]);
  const [loadingCompare, setLoadingCompare] = useState<boolean>(false);

  // 1. Fetch available jobs
  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const res = await api.get('/jobs');
        if (res.data.success && res.data.data.jobs?.length > 0) {
          const fetchedJobs = res.data.data.jobs;
          setJobs(fetchedJobs);
          setSelectedJobId(fetchedJobs[0]._id || fetchedJobs[0].id);
        } else {
          setLoading(false);
        }
      } catch (err) {
        console.error('Failed to load recruiter jobs:', err);
        setLoading(false);
      }
    };
    fetchJobs();
  }, []);

  // 2. Fetch AI evaluations for selected job
  const fetchEvaluations = useCallback(async () => {
    if (!selectedJobId) return;
    setLoading(true);
    try {
      const res = await api.get(`/evaluations/job/${selectedJobId}`, {
        params: {
          recommendation: recommendationFilter !== 'all' ? recommendationFilter : undefined,
          search: searchQuery || undefined,
        },
      });
      if (res.data.success) {
        setEvaluations(res.data.data.evaluations || []);
        setStats(res.data.data.stats || null);
      }
    } catch (err) {
      console.error('Failed to fetch job evaluations:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedJobId, recommendationFilter, searchQuery]);

  useEffect(() => {
    fetchEvaluations();
  }, [fetchEvaluations]);

  // 3. Batch Screen Candidates
  const handleBatchScreen = async () => {
    if (!selectedJobId) return;
    setScreeningBatch(true);
    try {
      const res = await api.post('/evaluations/evaluate-batch', { jobId: selectedJobId });
      if (res.data.success) {
        await fetchEvaluations();
      }
    } catch (err) {
      console.error('Batch screening error:', err);
    } finally {
      setScreeningBatch(false);
    }
  };

  // 4. Force Re-evaluate candidate
  const handleReevaluate = async (evalId: string) => {
    setReevaluatingId(evalId);
    try {
      const res = await api.post(`/evaluations/${evalId}/re-evaluate`);
      if (res.data.success) {
        await fetchEvaluations();
        if (selectedEval?._id === evalId) {
          setSelectedEval(res.data.data);
        }
      }
    } catch (err) {
      console.error('Re-evaluation error:', err);
    } finally {
      setReevaluatingId(null);
    }
  };

  // 5. Open Scorecard Modal
  const openScorecard = (item: CandidateEvaluation) => {
    setSelectedEval(item);
    setIsOverriding(false);
    setOverrideScore(item.overallScore);
    setOverrideRec(item.recommendation);
    setOverrideReason(item.overrideDetails?.reason || '');
    setIsScorecardOpen(true);
  };

  // 6. Save Recruiter Manual Override
  const handleSaveOverride = async () => {
    if (!selectedEval || !overrideReason.trim()) return;
    setOverrideSaving(true);
    try {
      const res = await api.patch(`/evaluations/${selectedEval._id}/override`, {
        score: overrideScore,
        recommendation: overrideRec,
        reason: overrideReason,
      });
      if (res.data.success) {
        setSelectedEval(res.data.data);
        setIsOverriding(false);
        await fetchEvaluations();
      }
    } catch (err) {
      console.error('Failed to save override:', err);
    } finally {
      setOverrideSaving(false);
    }
  };

  // 7. Toggle Candidate Selection for Side-by-Side Comparison
  const toggleCompareSelect = (evalId: string) => {
    setSelectedForCompare((prev) => {
      if (prev.includes(evalId)) {
        return prev.filter((id) => id !== evalId);
      }
      if (prev.length >= 5) {
        alert('You can compare a maximum of 5 candidates simultaneously.');
        return prev;
      }
      return [...prev, evalId];
    });
  };

  // 8. Open Side-by-Side Comparison
  const handleOpenCompare = async () => {
    if (selectedForCompare.length < 2) return;
    setLoadingCompare(true);
    setIsCompareOpen(true);
    try {
      const res = await api.get('/evaluations/compare', {
        params: { ids: selectedForCompare.join(',') },
      });
      if (res.data.success) {
        setComparedEvals(res.data.data);
      }
    } catch (err) {
      console.error('Comparison load error:', err);
    } finally {
      setLoadingCompare(false);
    }
  };

  const getRecommendationBadge = (rec: CandidateRecommendation) => {
    switch (rec) {
      case 'strong_match':
        return (
          <Badge className="bg-[#FF6B02]/20 text-[#FF6B02] border-[#FF6B02]/40 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Strong Match
          </Badge>
        );
      case 'potential_match':
        return (
          <Badge className="bg-amber-500/15 text-amber-400 border-amber-500/30 font-medium">
            <TrendingUp className="w-3.5 h-3.5 mr-1" /> Potential Match
          </Badge>
        );
      case 'manual_review_required':
      default:
        return (
          <Badge className="bg-rose-500/15 text-rose-400 border-rose-500/30 font-medium">
            <HelpCircle className="w-3.5 h-3.5 mr-1" /> Manual Review
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Header and Job Selector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#292532] pb-6">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-[#F5F3F7]">AI Candidate Screening</h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FF6B02]/15 px-2.5 py-0.5 text-xs font-semibold text-[#FF6B02] border border-[#FF6B02]/30">
              <Sparkles className="h-3 w-3" />
              Gemini 1.5 Flash
            </span>
          </div>
          <p className="text-sm text-[#77717F] mt-1">
            Automated factual candidate evaluation with weighted scoring, resume evidence citations, and human recruiter override controls.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Job Dropdown */}
          <select
            value={selectedJobId}
            onChange={(e) => setSelectedJobId(e.target.value)}
            className="h-10 rounded-lg bg-[#17141F] border border-[#292532] text-[#F5F3F7] px-3 py-2 text-sm focus:outline-none focus:border-[#FF6B02] transition-colors"
          >
            {jobs.map((job) => (
              <option key={job._id || job.id} value={job._id || job.id}>
                {job.title} ({job.department})
              </option>
            ))}
          </select>

          <Button
            onClick={handleBatchScreen}
            disabled={screeningBatch || !selectedJobId}
            className="bg-[#FF6B02] hover:bg-[#FF6B02]/90 text-[#020108] font-semibold gap-2 shadow-lg shadow-[#FF6B02]/20"
          >
            <RefreshCw className={`w-4 h-4 ${screeningBatch ? 'animate-spin' : ''}`} />
            {screeningBatch ? 'Screening All...' : 'Screen All Candidates'}
          </Button>
        </div>
      </div>

      {/* Metric Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Card className="bg-[#0D0B14] border-[#292532]">
            <CardContent className="p-4">
              <span className="text-xs text-[#77717F] uppercase tracking-wider font-medium">Screened / Total</span>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-2xl font-bold text-[#F5F3F7]">{stats.totalScreened}</span>
                <span className="text-xs text-[#77717F]">/ {stats.totalApplications} applied</span>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-[#0D0B14] border-[#292532]">
            <CardContent className="p-4">
              <span className="text-xs text-[#77717F] uppercase tracking-wider font-medium">Avg Match Score</span>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-2xl font-bold text-[#FF6B02]">{stats.averageScore}%</span>
                <span className="text-xs text-[#77717F]">overall</span>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-[#0D0B14] border-[#292532]">
            <CardContent className="p-4">
              <span className="text-xs text-[#77717F] uppercase tracking-wider font-medium">Strong Matches</span>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-2xl font-bold text-[#FF6B02]">{stats.strongMatchesCount}</span>
                <span className="text-xs text-[#77717F]">({Math.round((stats.strongMatchesCount / (stats.totalScreened || 1)) * 100)}%)</span>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-[#0D0B14] border-[#292532]">
            <CardContent className="p-4">
              <span className="text-xs text-[#77717F] uppercase tracking-wider font-medium">Potential Matches</span>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-2xl font-bold text-amber-400">{stats.potentialMatchesCount}</span>
                <span className="text-xs text-[#77717F]">promising</span>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-[#0D0B14] border-[#292532]">
            <CardContent className="p-4">
              <span className="text-xs text-[#77717F] uppercase tracking-wider font-medium">Manual Review</span>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-2xl font-bold text-rose-400">{stats.manualReviewCount}</span>
                <span className="text-xs text-[#77717F]">needs recruiter</span>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filter and Compare Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-[#0D0B14] p-4 rounded-xl border border-[#292532]">
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          {/* Search Box */}
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#77717F]" />
            <input
              type="text"
              placeholder="Search candidate name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-sm bg-[#17141F] border border-[#292532] rounded-lg text-[#F5F3F7] placeholder-[#77717F] focus:outline-none focus:border-[#FF6B02]"
            />
          </div>

          {/* Recommendation Filter */}
          <div className="flex items-center gap-1.5">
            <Filter className="w-4 h-4 text-[#77717F]" />
            <select
              value={recommendationFilter}
              onChange={(e) => setRecommendationFilter(e.target.value)}
              className="bg-[#17141F] border border-[#292532] text-xs text-[#F5F3F7] rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#FF6B02]"
            >
              <option value="all">All Recommendations</option>
              <option value="strong_match">Strong Matches</option>
              <option value="potential_match">Potential Matches</option>
              <option value="manual_review_required">Manual Review</option>
            </select>
          </div>
        </div>

        {/* Compare Selected Button */}
        {selectedForCompare.length > 0 && (
          <div className="flex items-center gap-3">
            <span className="text-xs text-[#77717F]">
              {selectedForCompare.length} selected for comparison
            </span>
            <Button
              onClick={handleOpenCompare}
              disabled={selectedForCompare.length < 2}
              className="bg-transparent border border-[#FF6B02] text-[#FF6B02] hover:bg-[#FF6B02]/10 text-xs py-1.5 px-3 h-8"
            >
              <Scale className="w-3.5 h-3.5 mr-1" />
              Compare Side-by-Side
            </Button>
          </div>
        )}
      </div>

      {/* Candidate Ranking List / Table */}
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-16 w-full rounded-xl bg-[#17141F]" />
          <Skeleton className="h-16 w-full rounded-xl bg-[#17141F]" />
          <Skeleton className="h-16 w-full rounded-xl bg-[#17141F]" />
        </div>
      ) : evaluations.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="w-6 h-6 text-[#FF6B02]" />}
          title="No evaluations found"
          description="Candidates who apply for this position will appear here ranked by their AI match score. You can also trigger batch screening above."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#292532] bg-[#0D0B14]">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#292532] bg-[#17141F]/60 text-xs font-medium text-[#77717F]">
                <th className="py-3 px-4 w-12 text-center">
                  <span className="sr-only">Select</span>
                </th>
                <th className="py-3 px-4 w-16">Rank</th>
                <th className="py-3 px-4">Candidate</th>
                <th className="py-3 px-4">Overall Score</th>
                <th className="py-3 px-4 hidden lg:table-cell">Criteria Breakdown</th>
                <th className="py-3 px-4">Recommendation</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#292532]">
              {evaluations.map((item, index) => {
                const app = item.applicationId;
                const isSelected = selectedForCompare.includes(item._id);

                return (
                  <tr
                    key={item._id}
                    className="hover:bg-[#17141F]/40 transition-colors group"
                  >
                    {/* Compare Checkbox */}
                    <td className="py-3 px-4 text-center">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleCompareSelect(item._id)}
                        className="rounded border-[#292532] bg-[#17141F] text-[#FF6B02] focus:ring-[#FF6B02]"
                      />
                    </td>

                    {/* Rank Badge */}
                    <td className="py-3 px-4">
                      <span className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold ${
                        index === 0
                          ? 'bg-[#FF6B02] text-[#020108]'
                          : index === 1
                          ? 'bg-[#FF6B02]/30 text-[#FF6B02]'
                          : index === 2
                          ? 'bg-[#17141F] border border-[#FF6B02]/40 text-[#FF6B02]'
                          : 'bg-[#17141F] text-[#77717F]'
                      }`}>
                        #{index + 1}
                      </span>
                    </td>

                    {/* Candidate Info */}
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#F5F3F7]">{app?.candidateName || 'Candidate'}</div>
                      <div className="text-xs text-[#77717F]">{app?.candidateEmail || 'No email'}</div>
                    </td>

                    {/* Overall Score */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-12 text-center py-1 rounded bg-[#17141F] border border-[#292532] font-bold text-[#FF6B02] text-sm">
                          {item.overallScore}%
                        </div>
                        {item.overridden && (
                          <span className="text-[10px] text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                            Edited
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Criteria Mini Progress Bars */}
                    <td className="py-3 px-4 hidden lg:table-cell">
                      <div className="space-y-1 w-48">
                        <div className="flex items-center justify-between text-[11px] text-[#77717F]">
                          <span>Skills</span>
                          <span className="text-[#F5F3F7] font-medium">{item.criteriaScores.skills.score}%</span>
                        </div>
                        <div className="w-full bg-[#17141F] rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-[#FF6B02] h-full rounded-full transition-all"
                            style={{ width: `${item.criteriaScores.skills.score}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-[#77717F]">
                          <span>Exp & Projects</span>
                          <span className="text-[#F5F3F7] font-medium">
                            {Math.round((item.criteriaScores.experience.score + item.criteriaScores.projects.score) / 2)}%
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Recommendation Badge */}
                    <td className="py-3 px-4">
                      {getRecommendationBadge(item.recommendation)}
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right space-x-2">
                      <Button
                        size="sm"
                        onClick={() => openScorecard(item)}
                        className="bg-[#17141F] hover:bg-[#292532] text-[#F5F3F7] border border-[#292532] text-xs h-8"
                      >
                        <FileText className="w-3.5 h-3.5 mr-1 text-[#FF6B02]" />
                        Scorecard
                      </Button>

                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleReevaluate(item._id)}
                        disabled={reevaluatingId === item._id}
                        className="text-[#77717F] hover:text-[#F5F3F7] text-xs h-8 px-2"
                        title="Re-run AI evaluation"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${reevaluatingId === item._id ? 'animate-spin text-[#FF6B02]' : ''}`} />
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* SCORECARD MODAL */}
      <Dialog
        open={isScorecardOpen}
        onClose={() => setIsScorecardOpen(false)}
        maxWidth="2xl"
        className="max-w-4xl bg-[#0D0B14] border-[#292532] text-[#F5F3F7]"
      >
        {selectedEval && (
          <div className="space-y-6 max-h-[85vh] overflow-y-auto pr-1">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-[#292532] pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-bold text-[#F5F3F7]">
                    {selectedEval.applicationId?.candidateName || 'Candidate'} Scorecard
                  </h2>
                  {getRecommendationBadge(selectedEval.recommendation)}
                </div>
                <p className="text-xs text-[#77717F] mt-1">
                  Evaluated using {selectedEval.aiModel} ({selectedEval.promptVersion}) • {selectedEval.evaluationTimeMs}ms
                </p>
              </div>

              <div className="text-right">
                <div className="text-3xl font-extrabold text-[#FF6B02]">
                  {selectedEval.overallScore}%
                </div>
                <span className="text-xs text-[#77717F]">Weighted Match Score</span>
              </div>
            </div>

            {/* Criteria Breakdown Grid */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-[#77717F] flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-[#FF6B02]" /> Weighted Evaluation Criteria
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* 1. Skills */}
                <div className="p-4 rounded-xl bg-[#17141F] border border-[#292532] space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-sm text-[#F5F3F7]">Technical Skills ({selectedEval.weightsUsed.skills}%)</span>
                    <span className="text-sm font-bold text-[#FF6B02]">{selectedEval.criteriaScores.skills.score}%</span>
                  </div>
                  <p className="text-xs text-[#77717F] leading-relaxed">{selectedEval.criteriaScores.skills.rationale}</p>
                  {selectedEval.criteriaScores.skills.evidence?.length > 0 && (
                    <div className="pt-2 text-[11px] text-[#FF6B02]/80 space-y-1">
                      {selectedEval.criteriaScores.skills.evidence.map((ev, i) => (
                        <div key={i} className="flex items-start gap-1">
                          <span className="text-[#FF6B02]">•</span>
                          <span>{ev}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 2. Experience */}
                <div className="p-4 rounded-xl bg-[#17141F] border border-[#292532] space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-sm text-[#F5F3F7]">Relevant Experience ({selectedEval.weightsUsed.experience}%)</span>
                    <span className="text-sm font-bold text-[#FF6B02]">{selectedEval.criteriaScores.experience.score}%</span>
                  </div>
                  <p className="text-xs text-[#77717F] leading-relaxed">{selectedEval.criteriaScores.experience.rationale}</p>
                  {selectedEval.criteriaScores.experience.evidence?.length > 0 && (
                    <div className="pt-2 text-[11px] text-[#FF6B02]/80 space-y-1">
                      {selectedEval.criteriaScores.experience.evidence.map((ev, i) => (
                        <div key={i} className="flex items-start gap-1">
                          <span className="text-[#FF6B02]">•</span>
                          <span>{ev}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 3. Education */}
                <div className="p-4 rounded-xl bg-[#17141F] border border-[#292532] space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-sm text-[#F5F3F7]">Education & Degree ({selectedEval.weightsUsed.education}%)</span>
                    <span className="text-sm font-bold text-[#FF6B02]">{selectedEval.criteriaScores.education.score}%</span>
                  </div>
                  <p className="text-xs text-[#77717F] leading-relaxed">{selectedEval.criteriaScores.education.rationale}</p>
                </div>

                {/* 4. Projects */}
                <div className="p-4 rounded-xl bg-[#17141F] border border-[#292532] space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-sm text-[#F5F3F7]">Technical Projects ({selectedEval.weightsUsed.projects}%)</span>
                    <span className="text-sm font-bold text-[#FF6B02]">{selectedEval.criteriaScores.projects.score}%</span>
                  </div>
                  <p className="text-xs text-[#77717F] leading-relaxed">{selectedEval.criteriaScores.projects.rationale}</p>
                </div>
              </div>
            </div>

            {/* Strengths & Missing Requirements */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Strengths */}
              <div className="p-4 rounded-xl bg-[#17141F] border border-[#292532] space-y-2">
                <h4 className="text-xs font-semibold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> Demonstrated Strengths
                </h4>
                <ul className="text-xs space-y-1.5 text-[#F5F3F7]">
                  {selectedEval.strengths.map((str, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <span className="text-emerald-400 font-bold">•</span>
                      <span>{str}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Missing Requirements & Uncertainties */}
              <div className="p-4 rounded-xl bg-[#17141F] border border-[#292532] space-y-2">
                <h4 className="text-xs font-semibold text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" /> Missing Requirements / Gaps
                </h4>
                <ul className="text-xs space-y-1.5 text-[#F5F3F7]">
                  {selectedEval.missingRequirements.length === 0 ? (
                    <li className="text-[#77717F] italic">No major missing requirements detected.</li>
                  ) : (
                    selectedEval.missingRequirements.map((mis, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <span className="text-rose-400 font-bold">•</span>
                        <span>{mis}</span>
                      </li>
                    ))
                  )}
                </ul>

                {selectedEval.uncertainties.length > 0 && (
                  <div className="pt-2 border-t border-[#292532]">
                    <span className="text-[11px] font-semibold text-amber-400 flex items-center gap-1">
                      <HelpCircle className="w-3.5 h-3.5" /> Uncertainties:
                    </span>
                    <ul className="text-[11px] text-[#77717F] mt-1 space-y-1">
                      {selectedEval.uncertainties.map((u, i) => (
                        <li key={i}>• {u}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>

            {/* Recruiter Manual Override Drawer / Section */}
            <div className="p-4 rounded-xl bg-[#020108] border border-[#292532] space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Edit3 className="w-4 h-4 text-[#FF6B02]" />
                  <span className="text-sm font-semibold text-[#F5F3F7]">Recruiter Manual Override</span>
                </div>
                {!isOverriding ? (
                  <Button
                    size="sm"
                    onClick={() => setIsOverriding(true)}
                    className="bg-transparent border border-[#FF6B02] text-[#FF6B02] hover:bg-[#FF6B02]/10 text-xs"
                  >
                    Modify Evaluation
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setIsOverriding(false)}
                    className="text-[#77717F] hover:text-[#F5F3F7] text-xs"
                  >
                    Cancel
                  </Button>
                )}
              </div>

              {isOverriding && (
                <div className="space-y-4 pt-2 border-t border-[#292532]">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-medium text-[#77717F]">Adjusted Match Score (0 - 100)</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={overrideScore}
                        onChange={(e) => setOverrideScore(Math.max(0, Math.min(100, parseInt(e.target.value, 10) || 0)))}
                        className="w-full mt-1 bg-[#17141F] border border-[#292532] rounded-lg px-3 py-1.5 text-sm text-[#F5F3F7] focus:outline-none focus:border-[#FF6B02]"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-medium text-[#77717F]">Recommendation</label>
                      <select
                        value={overrideRec}
                        onChange={(e) => setOverrideRec(e.target.value as CandidateRecommendation)}
                        className="w-full mt-1 bg-[#17141F] border border-[#292532] rounded-lg px-3 py-1.5 text-sm text-[#F5F3F7] focus:outline-none focus:border-[#FF6B02]"
                      >
                        <option value="strong_match">Strong Match</option>
                        <option value="potential_match">Potential Match</option>
                        <option value="manual_review_required">Manual Review Required</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-[#77717F]">Override Justification / Recruiter Notes</label>
                    <textarea
                      rows={2}
                      value={overrideReason}
                      onChange={(e) => setOverrideReason(e.target.value)}
                      placeholder="Explain why you are modifying the AI score or recommendation..."
                      className="w-full mt-1 bg-[#17141F] border border-[#292532] rounded-lg p-2.5 text-xs text-[#F5F3F7] focus:outline-none focus:border-[#FF6B02]"
                    />
                  </div>

                  <div className="flex justify-end">
                    <Button
                      onClick={handleSaveOverride}
                      disabled={overrideSaving || !overrideReason.trim()}
                      className="bg-[#FF6B02] text-[#020108] font-bold text-xs"
                    >
                      {overrideSaving ? 'Saving...' : 'Save Manual Override'}
                    </Button>
                  </div>
                </div>
              )}

              {selectedEval.overridden && !isOverriding && selectedEval.overrideDetails && (
                <div className="text-xs text-amber-400/90 bg-amber-500/10 p-3 rounded-lg border border-amber-500/20">
                  <div className="font-semibold">Modified by Recruiter:</div>
                  <p className="mt-1 text-[#F5F3F7]">{selectedEval.overrideDetails.reason}</p>
                  <span className="text-[10px] text-[#77717F] block mt-1">
                    Original Score: {selectedEval.overrideDetails.originalScore}% • Adjusted on {new Date(selectedEval.overrideDetails.overriddenAt).toLocaleDateString()}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </Dialog>

      {/* SIDE-BY-SIDE COMPARISON MODAL */}
      <Dialog
        open={isCompareOpen}
        onClose={() => setIsCompareOpen(false)}
        maxWidth="2xl"
        className="max-w-6xl bg-[#0D0B14] border-[#292532] text-[#F5F3F7]"
      >
        <div className="space-y-6 max-h-[85vh] overflow-y-auto pr-1">
          <div className="flex items-center justify-between border-b border-[#292532] pb-4">
            <div>
              <h2 className="text-xl font-bold text-[#F5F3F7] flex items-center gap-2">
                <Scale className="w-5 h-5 text-[#FF6B02]" /> Candidate Side-by-Side Comparison
              </h2>
              <p className="text-xs text-[#77717F] mt-1">
                Comparing {comparedEvals.length} evaluated applicants across all scoring dimensions.
              </p>
            </div>
          </div>

          {loadingCompare ? (
            <div className="grid grid-cols-2 gap-4">
              <Skeleton className="h-64 rounded-xl bg-[#17141F]" />
              <Skeleton className="h-64 rounded-xl bg-[#17141F]" />
            </div>
          ) : (
            <div className={`grid grid-cols-1 md:grid-cols-${comparedEvals.length} gap-4`}>
              {comparedEvals.map((item) => (
                <div key={item._id} className="p-4 rounded-xl bg-[#17141F] border border-[#292532] space-y-4">
                  <div>
                    <h3 className="font-bold text-base text-[#F5F3F7]">{item.applicationId?.candidateName || 'Candidate'}</h3>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-2xl font-extrabold text-[#FF6B02]">{item.overallScore}%</span>
                      {getRecommendationBadge(item.recommendation)}
                    </div>
                  </div>

                  {/* Criteria Scores */}
                  <div className="space-y-2 border-t border-[#292532] pt-3 text-xs">
                    <div className="flex justify-between">
                      <span className="text-[#77717F]">Skills</span>
                      <span className="font-bold text-[#F5F3F7]">{item.criteriaScores.skills.score}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#77717F]">Experience</span>
                      <span className="font-bold text-[#F5F3F7]">{item.criteriaScores.experience.score}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#77717F]">Education</span>
                      <span className="font-bold text-[#F5F3F7]">{item.criteriaScores.education.score}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#77717F]">Projects</span>
                      <span className="font-bold text-[#F5F3F7]">{item.criteriaScores.projects.score}%</span>
                    </div>
                  </div>

                  {/* Top Strengths */}
                  <div className="border-t border-[#292532] pt-3">
                    <span className="text-[11px] font-semibold text-emerald-400 uppercase">Key Strengths</span>
                    <ul className="text-xs text-[#F5F3F7] mt-1 space-y-1">
                      {item.strengths.slice(0, 2).map((s, idx) => (
                        <li key={idx} className="line-clamp-2">• {s}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Top Missing */}
                  <div className="border-t border-[#292532] pt-3">
                    <span className="text-[11px] font-semibold text-rose-400 uppercase">Missing / Gaps</span>
                    <ul className="text-xs text-[#F5F3F7] mt-1 space-y-1">
                      {item.missingRequirements.length === 0 ? (
                        <li className="text-[#77717F] italic">None detected</li>
                      ) : (
                        item.missingRequirements.slice(0, 2).map((m, idx) => (
                          <li key={idx} className="line-clamp-2">• {m}</li>
                        ))
                      )}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Dialog>
    </div>
  );
}
