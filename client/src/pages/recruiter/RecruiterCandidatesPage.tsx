import { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Search,
  Tag,
  UserCheck,
  Copy,
  Download,
  Sparkles,
  ChevronRight,
  Send,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { api } from '@/services/api';
import { Job, User } from '@/types';

export function RecruiterCandidatesPage() {
  const [candidates, setCandidates] = useState<any[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [teamMembers, setTeamMembers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedJobId, setSelectedJobId] = useState('all');
  const [selectedStage, setSelectedStage] = useState('all');
  const [selectedTag, setSelectedTag] = useState('all');
  const [selectedAssigned, setSelectedAssigned] = useState('all');
  const [minScore, setMinScore] = useState<string>('');

  // Bulk Selection
  const [selectedCandidateIds, setSelectedCandidateIds] = useState<string[]>([]);
  const [bulkActionOpen, setBulkActionOpen] = useState(false);
  const [bulkTargetStage, setBulkTargetStage] = useState('screening');
  const [bulkTagInput, setBulkTagInput] = useState('');
  const [bulkAssignee, setBulkAssignee] = useState('');
  const [bulkExecuting, setBulkExecuting] = useState(false);

  // Candidate Profile Drawer/Modal
  const [selectedApplicationId, setSelectedApplicationId] = useState<string | null>(null);
  const [candidateProfile, setCandidateProfile] = useState<any | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'history' | 'notes' | 'timeline'>('overview');

  // Tag & Note input states inside drawer
  const [newTagInput, setNewTagInput] = useState('');
  const [newNoteInput, setNewNoteInput] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  // 1. Fetch Jobs & Workspace Team
  useEffect(() => {
    const fetchMetadata = async () => {
      try {
        const [jobsRes, teamRes] = await Promise.all([
          api.get('/jobs'),
          api.get('/workspaces/members').catch(() => ({ data: { success: false } })),
        ]);
        if (jobsRes.data.success) {
          setJobs(jobsRes.data.data.jobs || []);
        }
        if (teamRes.data.success) {
          const members = (teamRes.data.data.members || []).map((m: any) => m.userId || m);
          setTeamMembers(members);
        }
      } catch (err) {
        console.error('Error fetching candidate filters metadata:', err);
      }
    };
    fetchMetadata();
  }, []);

  // 2. Fetch Candidates
  const fetchCandidates = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/candidates', {
        params: {
          search: searchQuery || undefined,
          jobId: selectedJobId !== 'all' ? selectedJobId : undefined,
          stage: selectedStage !== 'all' ? selectedStage : undefined,
          tag: selectedTag !== 'all' ? selectedTag : undefined,
          assignedTo: selectedAssigned !== 'all' ? selectedAssigned : undefined,
          minScore: minScore || undefined,
        },
      });
      if (res.data.success) {
        setCandidates(res.data.data.candidates || []);
      }
    } catch (err) {
      console.error('Error fetching candidates:', err);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, selectedJobId, selectedStage, selectedTag, selectedAssigned, minScore]);

  useEffect(() => {
    fetchCandidates();
  }, [fetchCandidates]);

  // 3. Open Candidate Profile Drawer
  const openCandidateProfile = async (appId: string) => {
    setSelectedApplicationId(appId);
    setLoadingProfile(true);
    setActiveTab('overview');
    try {
      const res = await api.get(`/candidates/${appId}/profile`);
      if (res.data.success) {
        setCandidateProfile(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load candidate profile:', err);
    } finally {
      setLoadingProfile(false);
    }
  };

  // 4. Add Tag to Candidate
  const handleAddTag = async () => {
    if (!candidateProfile || !newTagInput.trim()) return;
    const currentTags = candidateProfile.candidate?.tags || [];
    const formattedTag = newTagInput.trim().toLowerCase();
    if (currentTags.includes(formattedTag)) {
      setNewTagInput('');
      return;
    }
    const updatedTags = [...currentTags, formattedTag];
    try {
      const res = await api.patch(`/candidates/${candidateProfile.candidate._id}/tags`, {
        tags: updatedTags,
      });
      if (res.data.success) {
        setCandidateProfile((prev: any) => ({
          ...prev,
          candidate: { ...prev.candidate, tags: updatedTags },
        }));
        setNewTagInput('');
        fetchCandidates();
      }
    } catch (err) {
      console.error('Failed to add tag:', err);
    }
  };

  // 5. Remove Tag from Candidate
  const handleRemoveTag = async (tagToRemove: string) => {
    if (!candidateProfile) return;
    const currentTags = candidateProfile.candidate?.tags || [];
    const updatedTags = currentTags.filter((t: string) => t !== tagToRemove);
    try {
      const res = await api.patch(`/candidates/${candidateProfile.candidate._id}/tags`, {
        tags: updatedTags,
      });
      if (res.data.success) {
        setCandidateProfile((prev: any) => ({
          ...prev,
          candidate: { ...prev.candidate, tags: updatedTags },
        }));
        fetchCandidates();
      }
    } catch (err) {
      console.error('Failed to remove tag:', err);
    }
  };

  // 6. Assign Recruiter
  const handleAssignRecruiter = async (assigneeId: string) => {
    if (!candidateProfile) return;
    try {
      const res = await api.patch(`/candidates/${candidateProfile.candidate._id}/assign`, {
        assignedTo: assigneeId === 'unassigned' ? null : assigneeId,
      });
      if (res.data.success) {
        const selectedMember = teamMembers.find((m) => m.id === assigneeId || (m as any)._id === assigneeId);
        setCandidateProfile((prev: any) => ({
          ...prev,
          candidate: {
            ...prev.candidate,
            assignedTo: assigneeId === 'unassigned' ? null : selectedMember,
          },
        }));
        fetchCandidates();
      }
    } catch (err) {
      console.error('Failed to assign recruiter:', err);
    }
  };

  // 7. Add Recruiter Internal Note
  const handleAddNote = async () => {
    if (!candidateProfile || !newNoteInput.trim()) return;
    setSavingNote(true);
    try {
      const res = await api.post(`/applications/recruiter/${candidateProfile.candidate._id}/notes`, {
        note: newNoteInput.trim(),
      });
      if (res.data.success) {
        setCandidateProfile((prev: any) => ({
          ...prev,
          candidate: {
            ...prev.candidate,
            internalNotes: [...(prev.candidate.internalNotes || []), res.data.data.note],
          },
        }));
        setNewNoteInput('');
      }
    } catch (err) {
      console.error('Failed to save recruiter note:', err);
    } finally {
      setSavingNote(false);
    }
  };

  // 8. Bulk Selection Helpers
  const toggleSelectAll = () => {
    if (selectedCandidateIds.length === candidates.length) {
      setSelectedCandidateIds([]);
    } else {
      setSelectedCandidateIds(candidates.map((c) => c._id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedCandidateIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // 9. Execute Bulk Action
  const handleExecuteBulkAction = async (actionType: 'stage' | 'tag' | 'assign' | 'reject') => {
    if (selectedCandidateIds.length === 0) return;
    setBulkExecuting(true);
    try {
      const payload: any = {};
      if (actionType === 'stage') payload.stage = bulkTargetStage;
      if (actionType === 'tag') payload.tags = [bulkTagInput.trim().toLowerCase()];
      if (actionType === 'assign') payload.assignedTo = bulkAssignee;

      const res = await api.post('/candidates/bulk-action', {
        applicationIds: selectedCandidateIds,
        action: actionType,
        payload,
      });

      if (res.data.success) {
        setSelectedCandidateIds([]);
        setBulkActionOpen(false);
        fetchCandidates();
      }
    } catch (err) {
      console.error('Bulk action error:', err);
    } finally {
      setBulkExecuting(false);
    }
  };

  // Extract all unique tags across all fetched candidates for filter dropdown
  const allAvailableTags = Array.from(
    new Set(candidates.flatMap((c) => c.tags || []))
  );

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#292532] pb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#F5F3F7]">Candidate Management</h1>
          <p className="text-sm text-[#77717F] mt-1">
            Unified talent pool, profile insights, resume inspection, recruiter notes, and bulk pipeline progression.
          </p>
        </div>

        {selectedCandidateIds.length > 0 && (
          <div className="flex items-center gap-3">
            <span className="text-xs text-[#FF6B02] font-semibold bg-[#FF6B02]/15 px-3 py-1 rounded-full border border-[#FF6B02]/30">
              {selectedCandidateIds.length} candidate{selectedCandidateIds.length > 1 ? 's' : ''} selected
            </span>
            <Button
              onClick={() => setBulkActionOpen(true)}
              className="bg-[#FF6B02] hover:bg-[#FF6B02]/90 text-[#020108] font-bold text-xs shadow-lg shadow-[#FF6B02]/20"
            >
              Bulk Actions
            </Button>
          </div>
        )}
      </div>

      {/* Filter Toolbar */}
      <div className="bg-[#0D0B14] p-4 rounded-xl border border-[#292532] space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          {/* Search Box */}
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#77717F]" />
            <input
              type="text"
              placeholder="Search by name, email, skills..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-sm bg-[#17141F] border border-[#292532] rounded-lg text-[#F5F3F7] placeholder-[#77717F] focus:outline-none focus:border-[#FF6B02]"
            />
          </div>

          {/* Job Filter */}
          <select
            value={selectedJobId}
            onChange={(e) => setSelectedJobId(e.target.value)}
            className="h-9 rounded-lg bg-[#17141F] border border-[#292532] text-xs text-[#F5F3F7] px-2.5 py-1.5 focus:outline-none focus:border-[#FF6B02]"
          >
            <option value="all">All Jobs</option>
            {jobs.map((j) => (
              <option key={j._id || j.id} value={j._id || j.id}>
                {j.title}
              </option>
            ))}
          </select>

          {/* Stage Filter */}
          <select
            value={selectedStage}
            onChange={(e) => setSelectedStage(e.target.value)}
            className="h-9 rounded-lg bg-[#17141F] border border-[#292532] text-xs text-[#F5F3F7] px-2.5 py-1.5 focus:outline-none focus:border-[#FF6B02]"
          >
            <option value="all">All Stages</option>
            <option value="applied">Applied</option>
            <option value="screening">Screening</option>
            <option value="shortlisted">Shortlisted</option>
            <option value="interview">Interview</option>
            <option value="selected">Selected</option>
            <option value="rejected">Rejected</option>
          </select>

          {/* Tags Filter */}
          <select
            value={selectedTag}
            onChange={(e) => setSelectedTag(e.target.value)}
            className="h-9 rounded-lg bg-[#17141F] border border-[#292532] text-xs text-[#F5F3F7] px-2.5 py-1.5 focus:outline-none focus:border-[#FF6B02]"
          >
            <option value="all">All Tags</option>
            {allAvailableTags.map((t) => (
              <option key={t} value={t}>
                🏷️ {t}
              </option>
            ))}
          </select>

          {/* Min AI Score Filter */}
          <select
            value={minScore}
            onChange={(e) => setMinScore(e.target.value)}
            className="h-9 rounded-lg bg-[#17141F] border border-[#292532] text-xs text-[#F5F3F7] px-2.5 py-1.5 focus:outline-none focus:border-[#FF6B02]"
          >
            <option value="">Any AI Score</option>
            <option value="90">90%+ Match</option>
            <option value="80">80%+ Match</option>
            <option value="70">70%+ Match</option>
            <option value="60">60%+ Match</option>
          </select>

          {/* Recruiter Assignment Filter */}
          <select
            value={selectedAssigned}
            onChange={(e) => setSelectedAssigned(e.target.value)}
            className="h-9 rounded-lg bg-[#17141F] border border-[#292532] text-xs text-[#F5F3F7] px-2.5 py-1.5 focus:outline-none focus:border-[#FF6B02]"
          >
            <option value="all">All Recruiters</option>
            <option value="unassigned">Unassigned</option>
            {teamMembers.map((m) => (
              <option key={m.id || (m as any)._id} value={m.id || (m as any)._id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Candidates Table */}
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-16 w-full rounded-xl bg-[#17141F]" />
          <Skeleton className="h-16 w-full rounded-xl bg-[#17141F]" />
          <Skeleton className="h-16 w-full rounded-xl bg-[#17141F]" />
        </div>
      ) : candidates.length === 0 ? (
        <EmptyState
          icon={<Users className="w-6 h-6 text-[#FF6B02]" />}
          title="No candidates found"
          description="Try broadening your search or job filter. Incoming applicants will appear automatically in this candidate pool."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#292532] bg-[#0D0B14]">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#292532] bg-[#17141F]/60 text-xs font-medium text-[#77717F]">
                <th className="py-3 px-4 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={selectedCandidateIds.length > 0 && selectedCandidateIds.length === candidates.length}
                    onChange={toggleSelectAll}
                    className="rounded border-[#292532] bg-[#17141F] text-[#FF6B02] focus:ring-[#FF6B02]"
                  />
                </th>
                <th className="py-3 px-4">Candidate</th>
                <th className="py-3 px-4">Applied Job</th>
                <th className="py-3 px-4">Stage</th>
                <th className="py-3 px-4">AI Match</th>
                <th className="py-3 px-4">Tags</th>
                <th className="py-3 px-4">Assigned To</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#292532]">
              {candidates.map((cand) => {
                const isSelected = selectedCandidateIds.includes(cand._id);

                return (
                  <tr
                    key={cand._id}
                    className={`hover:bg-[#17141F]/40 transition-colors ${
                      isSelected ? 'bg-[#FF6B02]/5' : ''
                    }`}
                  >
                    {/* Checkbox */}
                    <td className="py-3 px-4 text-center">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectOne(cand._id)}
                        className="rounded border-[#292532] bg-[#17141F] text-[#FF6B02] focus:ring-[#FF6B02]"
                      />
                    </td>

                    {/* Candidate Identity */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div>
                          <div className="font-medium text-[#F5F3F7] flex items-center gap-1.5">
                            {cand.candidateName}
                            {cand.isDuplicate && (
                              <span
                                title="Candidate applied to multiple positions in this workspace"
                                className="inline-flex items-center gap-1 text-[10px] bg-amber-500/15 text-amber-400 px-1.5 py-0.5 rounded border border-amber-500/30"
                              >
                                <Copy className="w-2.5 h-2.5" /> Duplicate
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-[#77717F]">{cand.candidateEmail}</div>
                        </div>
                      </div>
                    </td>

                    {/* Applied Job */}
                    <td className="py-3 px-4">
                      <div className="text-xs font-medium text-[#F5F3F7]">{cand.jobId?.title || 'Job Opening'}</div>
                      <div className="text-[11px] text-[#77717F]">{cand.jobId?.department}</div>
                    </td>

                    {/* Stage Badge */}
                    <td className="py-3 px-4">
                      <Badge className="bg-[#17141F] text-[#F5F3F7] border-[#292532] capitalize text-xs">
                        {cand.status}
                      </Badge>
                    </td>

                    {/* AI Score */}
                    <td className="py-3 px-4">
                      {cand.aiScore !== undefined ? (
                        <div className="flex items-center gap-1.5">
                          <div className="w-9 text-center py-0.5 rounded bg-[#17141F] border border-[#292532] font-bold text-[#FF6B02] text-xs">
                            {cand.aiScore}%
                          </div>
                          <span className="text-[10px] text-[#77717F] capitalize">
                            {cand.aiRecommendation?.replace(/_/g, ' ') || 'Screened'}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-[#77717F] italic">Unscreened</span>
                      )}
                    </td>

                    {/* Tags */}
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1 max-w-[150px]">
                        {(cand.tags || []).length > 0 ? (
                          cand.tags.map((t: string) => (
                            <span
                              key={t}
                              className="text-[10px] bg-[#17141F] text-[#FF6B02] border border-[#292532] px-1.5 py-0.5 rounded"
                            >
                              {t}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-[#77717F]">-</span>
                        )}
                      </div>
                    </td>

                    {/* Assigned Recruiter */}
                    <td className="py-3 px-4 text-xs text-[#77717F]">
                      {cand.assignedTo ? (
                        <span className="text-[#F5F3F7] flex items-center gap-1">
                          <UserCheck className="w-3.5 h-3.5 text-[#FF6B02]" />
                          {cand.assignedTo.name}
                        </span>
                      ) : (
                        <span className="italic">Unassigned</span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right">
                      <Button
                        size="sm"
                        onClick={() => openCandidateProfile(cand._id)}
                        className="bg-[#17141F] hover:bg-[#292532] text-[#F5F3F7] border border-[#292532] text-xs h-8"
                      >
                        Profile
                        <ChevronRight className="w-3.5 h-3.5 ml-1 text-[#FF6B02]" />
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* CANDIDATE PROFILE MODAL / DRAWER */}
      <Dialog
        open={Boolean(selectedApplicationId)}
        onClose={() => setSelectedApplicationId(null)}
        maxWidth="2xl"
        className="max-w-4xl bg-[#0D0B14] border-[#292532] text-[#F5F3F7]"
      >
        {loadingProfile || !candidateProfile ? (
          <div className="space-y-4 py-8">
            <Skeleton className="h-10 w-1/2 rounded bg-[#17141F]" />
            <Skeleton className="h-40 w-full rounded bg-[#17141F]" />
          </div>
        ) : (
          <div className="space-y-6 max-h-[85vh] overflow-y-auto pr-1">
            {/* Candidate Header */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-[#292532] pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-bold text-[#F5F3F7]">
                    {candidateProfile.candidate.candidateName}
                  </h2>
                  <Badge className="bg-[#17141F] text-[#FF6B02] border-[#292532] capitalize text-xs">
                    {candidateProfile.candidate.status}
                  </Badge>
                  {candidateProfile.candidate.isDuplicate && (
                    <span className="text-xs bg-amber-500/15 text-amber-400 px-2 py-0.5 rounded border border-amber-500/30 flex items-center gap-1">
                      <Copy className="w-3 h-3" /> Duplicate Applicant
                    </span>
                  )}
                </div>
                <div className="text-xs text-[#77717F] mt-1 space-x-3">
                  <span>✉️ {candidateProfile.candidate.candidateEmail}</span>
                  {candidateProfile.candidate.candidatePhone && (
                    <span>📞 {candidateProfile.candidate.candidatePhone}</span>
                  )}
                </div>
              </div>

              {/* Action Buttons: Download Resume & Assign */}
              <div className="flex items-center gap-2">
                <a
                  href={candidateProfile.candidate.resumeUrl}
                  target="_blank"
                  rel="noreferrer"
                  download
                  className="inline-flex items-center gap-1.5 text-xs bg-[#FF6B02] text-[#020108] font-bold px-3 py-1.5 rounded-lg shadow-sm hover:bg-[#FF6B02]/90 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" /> Resume
                </a>

                <select
                  value={candidateProfile.candidate.assignedTo?._id || candidateProfile.candidate.assignedTo?.id || 'unassigned'}
                  onChange={(e) => handleAssignRecruiter(e.target.value)}
                  className="text-xs bg-[#17141F] border border-[#292532] text-[#F5F3F7] rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#FF6B02]"
                >
                  <option value="unassigned">Unassigned</option>
                  {teamMembers.map((m) => (
                    <option key={m.id || (m as any)._id} value={m.id || (m as any)._id}>
                      Assign: {m.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="flex border-b border-[#292532] gap-6 text-sm font-medium">
              <button
                onClick={() => setActiveTab('overview')}
                className={`pb-2 border-b-2 transition-colors ${
                  activeTab === 'overview'
                    ? 'border-[#FF6B02] text-[#FF6B02]'
                    : 'border-transparent text-[#77717F] hover:text-[#F5F3F7]'
                }`}
              >
                Overview & Skills
              </button>
              <button
                onClick={() => setActiveTab('history')}
                className={`pb-2 border-b-2 transition-colors ${
                  activeTab === 'history'
                    ? 'border-[#FF6B02] text-[#FF6B02]'
                    : 'border-transparent text-[#77717F] hover:text-[#F5F3F7]'
                }`}
              >
                Application History ({candidateProfile.applicationHistory?.length || 0})
              </button>
              <button
                onClick={() => setActiveTab('notes')}
                className={`pb-2 border-b-2 transition-colors ${
                  activeTab === 'notes'
                    ? 'border-[#FF6B02] text-[#FF6B02]'
                    : 'border-transparent text-[#77717F] hover:text-[#F5F3F7]'
                }`}
              >
                Recruiter Notes ({candidateProfile.candidate.internalNotes?.length || 0})
              </button>
              <button
                onClick={() => setActiveTab('timeline')}
                className={`pb-2 border-b-2 transition-colors ${
                  activeTab === 'timeline'
                    ? 'border-[#FF6B02] text-[#FF6B02]'
                    : 'border-transparent text-[#77717F] hover:text-[#F5F3F7]'
                }`}
              >
                Activity Timeline ({candidateProfile.candidate.activityTimeline?.length || 0})
              </button>
            </div>

            {/* TAB CONTENT */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                {/* AI Scorecard Card if available */}
                {candidateProfile.candidate.aiScore !== undefined && (
                  <div className="p-4 rounded-xl bg-[#17141F] border border-[#292532] flex items-center justify-between">
                    <div>
                      <span className="text-xs uppercase font-semibold text-[#77717F] flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-[#FF6B02]" /> Gemini AI Screening Match
                      </span>
                      <div className="text-2xl font-black text-[#FF6B02] mt-1">
                        {candidateProfile.candidate.aiScore}%
                      </div>
                      <span className="text-xs text-[#77717F] capitalize">
                        {candidateProfile.candidate.aiRecommendation?.replace(/_/g, ' ')}
                      </span>
                    </div>

                    {candidateProfile.evaluation?.strengths && (
                      <div className="max-w-md text-xs text-[#F5F3F7] space-y-1">
                        <div className="font-semibold text-emerald-400">Key Strengths Cited:</div>
                        <p className="line-clamp-2 text-[#77717F]">
                          {candidateProfile.evaluation.strengths.join(' • ')}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Candidate Tags Section */}
                <div className="p-4 rounded-xl bg-[#17141F] border border-[#292532] space-y-3">
                  <div className="text-xs font-semibold text-[#77717F] uppercase flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-[#FF6B02]" /> Candidate Tags
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {(candidateProfile.candidate.tags || []).map((t: string) => (
                      <span
                        key={t}
                        className="inline-flex items-center gap-1 text-xs bg-[#0D0B14] text-[#FF6B02] border border-[#292532] px-2.5 py-1 rounded-md"
                      >
                        {t}
                        <button
                          onClick={() => handleRemoveTag(t)}
                          className="hover:text-rose-400 ml-1"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                    <div className="inline-flex items-center gap-1.5">
                      <input
                        type="text"
                        placeholder="Add tag..."
                        value={newTagInput}
                        onChange={(e) => setNewTagInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleAddTag()}
                        className="bg-[#0D0B14] border border-[#292532] rounded px-2 py-0.5 text-xs text-[#F5F3F7] w-24 focus:outline-none focus:border-[#FF6B02]"
                      />
                      <Button
                        size="sm"
                        onClick={handleAddTag}
                        className="h-6 px-2 text-[11px] bg-[#FF6B02] text-[#020108] font-bold"
                      >
                        Add
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Candidate Skills */}
                <div className="p-4 rounded-xl bg-[#17141F] border border-[#292532] space-y-2">
                  <div className="text-xs font-semibold text-[#77717F] uppercase">
                    Skills & Competencies
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(candidateProfile.candidate.skills || []).map((s: string) => (
                      <Badge
                        key={s}
                        className="bg-[#0D0B14] text-[#F5F3F7] border-[#292532] text-xs font-normal"
                      >
                        {s}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB: APPLICATION HISTORY */}
            {activeTab === 'history' && (
              <div className="space-y-4">
                <p className="text-xs text-[#77717F]">
                  Past and parallel applications submitted by this candidate for positions across your workspace.
                </p>

                {candidateProfile.applicationHistory?.length === 0 ? (
                  <div className="text-xs text-[#77717F] italic p-4 rounded-lg bg-[#17141F] border border-[#292532]">
                    No other applications found for this candidate email.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {candidateProfile.applicationHistory.map((hist: any) => (
                      <div
                        key={hist._id}
                        className="p-3 rounded-xl bg-[#17141F] border border-[#292532] flex items-center justify-between"
                      >
                        <div>
                          <div className="font-semibold text-sm text-[#F5F3F7]">{hist.jobId?.title}</div>
                          <div className="text-xs text-[#77717F]">{hist.jobId?.department} • Applied on {new Date(hist.submittedAt).toLocaleDateString()}</div>
                        </div>
                        <div className="flex items-center gap-3">
                          {hist.aiScore !== undefined && (
                            <span className="text-xs font-bold text-[#FF6B02]">{hist.aiScore}% match</span>
                          )}
                          <Badge className="bg-[#0D0B14] text-[#F5F3F7] border-[#292532] capitalize text-xs">
                            {hist.status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB: RECRUITER NOTES */}
            {activeTab === 'notes' && (
              <div className="space-y-4">
                {/* Add Note Input */}
                <div className="p-3 rounded-xl bg-[#17141F] border border-[#292532] space-y-2">
                  <textarea
                    rows={2}
                    value={newNoteInput}
                    onChange={(e) => setNewNoteInput(e.target.value)}
                    placeholder="Add private internal team note regarding this candidate..."
                    className="w-full bg-[#0D0B14] border border-[#292532] rounded-lg p-2.5 text-xs text-[#F5F3F7] placeholder-[#77717F] focus:outline-none focus:border-[#FF6B02]"
                  />
                  <div className="flex justify-end">
                    <Button
                      size="sm"
                      onClick={handleAddNote}
                      disabled={savingNote || !newNoteInput.trim()}
                      className="bg-[#FF6B02] text-[#020108] font-bold text-xs"
                    >
                      <Send className="w-3 h-3 mr-1" />
                      {savingNote ? 'Saving...' : 'Post Note'}
                    </Button>
                  </div>
                </div>

                {/* Notes List */}
                <div className="space-y-2">
                  {(candidateProfile.candidate.internalNotes || []).map((n: any, idx: number) => (
                    <div key={idx} className="p-3 rounded-xl bg-[#17141F] border border-[#292532] space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-[#FF6B02]">{n.authorName}</span>
                        <span className="text-[#77717F]">{new Date(n.createdAt).toLocaleDateString()}</span>
                      </div>
                      <p className="text-xs text-[#F5F3F7] whitespace-pre-wrap">{n.note}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB: ACTIVITY TIMELINE */}
            {activeTab === 'timeline' && (
              <div className="space-y-3">
                {(candidateProfile.candidate.activityTimeline || []).length === 0 ? (
                  <div className="text-xs text-[#77717F] italic p-4 rounded-lg bg-[#17141F] border border-[#292532]">
                    No activity recorded yet for this candidate.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {candidateProfile.candidate.activityTimeline
                      .slice()
                      .reverse()
                      .map((act: any, idx: number) => (
                        <div key={idx} className="p-3 rounded-xl bg-[#17141F] border border-[#292532] text-xs space-y-1">
                          <div className="flex justify-between text-[#77717F]">
                            <span className="font-semibold text-[#F5F3F7]">{act.details}</span>
                            <span>{new Date(act.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                          <span className="text-[11px] text-[#77717F]">By: {act.performerName}</span>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </Dialog>

      {/* BULK ACTION MODAL */}
      <Dialog
        open={bulkActionOpen}
        onClose={() => setBulkActionOpen(false)}
        maxWidth="md"
        className="max-w-md bg-[#0D0B14] border-[#292532] text-[#F5F3F7]"
      >
        <div className="space-y-5">
          <div className="border-b border-[#292532] pb-3">
            <h2 className="text-lg font-bold text-[#F5F3F7]">
              Bulk Action on {selectedCandidateIds.length} Candidate{selectedCandidateIds.length > 1 ? 's' : ''}
            </h2>
          </div>

          {/* Action 1: Bulk Move Stage */}
          <div className="p-3 rounded-xl bg-[#17141F] border border-[#292532] space-y-2">
            <span className="text-xs font-semibold text-[#77717F] uppercase">1. Move to Stage</span>
            <div className="flex gap-2">
              <select
                value={bulkTargetStage}
                onChange={(e) => setBulkTargetStage(e.target.value)}
                className="bg-[#0D0B14] border border-[#292532] rounded-lg px-2.5 py-1.5 text-xs text-[#F5F3F7] flex-1 focus:outline-none focus:border-[#FF6B02]"
              >
                <option value="screening">Screening</option>
                <option value="shortlisted">Shortlisted</option>
                <option value="interview">Interview</option>
                <option value="selected">Selected</option>
                <option value="rejected">Rejected</option>
              </select>
              <Button
                size="sm"
                onClick={() => handleExecuteBulkAction('stage')}
                disabled={bulkExecuting}
                className="bg-[#FF6B02] text-[#020108] font-bold text-xs"
              >
                Update Stage
              </Button>
            </div>
          </div>

          {/* Action 2: Bulk Add Tag */}
          <div className="p-3 rounded-xl bg-[#17141F] border border-[#292532] space-y-2">
            <span className="text-xs font-semibold text-[#77717F] uppercase">2. Add Tag to Selected</span>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="e.g. top-pick, urgent"
                value={bulkTagInput}
                onChange={(e) => setBulkTagInput(e.target.value)}
                className="bg-[#0D0B14] border border-[#292532] rounded-lg px-2.5 py-1.5 text-xs text-[#F5F3F7] flex-1 focus:outline-none focus:border-[#FF6B02]"
              />
              <Button
                size="sm"
                onClick={() => handleExecuteBulkAction('tag')}
                disabled={bulkExecuting || !bulkTagInput.trim()}
                className="bg-[#FF6B02] text-[#020108] font-bold text-xs"
              >
                Apply Tag
              </Button>
            </div>
          </div>

          {/* Action 3: Bulk Assign Recruiter */}
          <div className="p-3 rounded-xl bg-[#17141F] border border-[#292532] space-y-2">
            <span className="text-xs font-semibold text-[#77717F] uppercase">3. Assign Recruiter</span>
            <div className="flex gap-2">
              <select
                value={bulkAssignee}
                onChange={(e) => setBulkAssignee(e.target.value)}
                className="bg-[#0D0B14] border border-[#292532] rounded-lg px-2.5 py-1.5 text-xs text-[#F5F3F7] flex-1 focus:outline-none focus:border-[#FF6B02]"
              >
                <option value="">Select team member...</option>
                {teamMembers.map((m) => (
                  <option key={m.id || (m as any)._id} value={m.id || (m as any)._id}>
                    {m.name}
                  </option>
                ))}
              </select>
              <Button
                size="sm"
                onClick={() => handleExecuteBulkAction('assign')}
                disabled={bulkExecuting || !bulkAssignee}
                className="bg-[#FF6B02] text-[#020108] font-bold text-xs"
              >
                Assign
              </Button>
            </div>
          </div>

          {/* Action 3: Bulk Reject */}
          <div className="pt-2 border-t border-[#292532] flex justify-between items-center">
            <span className="text-xs text-[#77717F]">Reject all selected candidates</span>
            <Button
              size="sm"
              onClick={() => handleExecuteBulkAction('reject')}
              disabled={bulkExecuting}
              className="bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 border border-rose-500/30 font-bold text-xs"
            >
              Bulk Reject
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
