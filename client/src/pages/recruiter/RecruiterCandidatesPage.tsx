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
  Mail,
  Phone,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { Job, User } from '@/types';

export function RecruiterCandidatesPage() {
  const { workspace } = useAuth();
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
        const wsId = workspace ? (workspace as any)._id || workspace.id : undefined;
        const [jobsRes, teamRes] = await Promise.all([
          api.get('/jobs'),
          wsId
            ? api.get(`/workspaces/${wsId}/members`).catch(() => ({ data: { success: false } }))
            : Promise.resolve({ data: { success: false } }),
        ]);
        if (jobsRes.data.success) {
          setJobs(jobsRes.data.data.jobs || []);
        }
        if (teamRes.data.success) {
          const members = ((teamRes.data as any).data.members || []).map((m: any) => m.userId || m);
          setTeamMembers(members);
        }
      } catch (err) {
        console.error('Error fetching candidate filters metadata:', err);
      }
    };
    fetchMetadata();
  }, [workspace]);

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

  const allAvailableTags = Array.from(new Set(candidates.flatMap((c) => c.tags || [])));

  return (
    <div className="space-y-4 pb-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#E4E4E7] pb-3">
        <div>
          <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[#09090B] leading-tight">
            Candidates
          </h1>
          <p className="text-xs text-[#52525B] mt-0.5">
            Unified talent pool, profile insights, resume inspection, recruiter notes, and bulk actions.
          </p>
        </div>

        {selectedCandidateIds.length > 0 && (
          <div className="flex items-center gap-2.5">
            <span className="text-xs text-[#09090B] font-medium bg-[#F4F4F5] px-3 py-1 rounded-full border border-[#E4E4E7]">
              {selectedCandidateIds.length} selected
            </span>
            <Button
              size="sm"
              onClick={() => setBulkActionOpen(true)}
              className="h-9 px-3.5 text-xs font-medium"
            >
              Bulk Actions
            </Button>
          </div>
        )}
      </div>

      {/* Filter Toolbar */}
      <div className="bg-[#FFFFFF] p-3 rounded-[12px] border border-[#E4E4E7]">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <div className="relative lg:col-span-2">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A1A1AA]"
              strokeWidth={1.75}
            />
            <input
              type="text"
              placeholder="Search by name, email, skills..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-8 pl-9 pr-3 text-xs bg-[#FFFFFF] border border-[#E4E4E7] rounded-[8px] text-[#09090B] placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#09090B]"
            />
          </div>

          <select
            aria-label="Filter by job"
            value={selectedJobId}
            onChange={(e) => setSelectedJobId(e.target.value)}
            className="h-8 rounded-[8px] bg-[#FFFFFF] border border-[#E4E4E7] text-xs text-[#09090B] px-2.5 focus:outline-none focus:border-[#09090B]"
          >
            <option value="all">All Jobs</option>
            {jobs.map((j) => (
              <option key={j._id || j.id} value={j._id || j.id}>
                {j.title}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by stage"
            value={selectedStage}
            onChange={(e) => setSelectedStage(e.target.value)}
            className="h-8 rounded-[8px] bg-[#FFFFFF] border border-[#E4E4E7] text-xs text-[#09090B] px-2.5 focus:outline-none focus:border-[#09090B]"
          >
            <option value="all">All Stages</option>
            <option value="applied">Applied</option>
            <option value="screening">Screening</option>
            <option value="shortlisted">Shortlisted</option>
            <option value="interview">Interview</option>
            <option value="selected">Selected</option>
            <option value="rejected">Rejected</option>
          </select>

          <select
            aria-label="Filter by tag"
            value={selectedTag}
            onChange={(e) => setSelectedTag(e.target.value)}
            className="h-8 rounded-[8px] bg-[#FFFFFF] border border-[#E4E4E7] text-xs text-[#09090B] px-2.5 focus:outline-none focus:border-[#09090B]"
          >
            <option value="all">All Tags</option>
            {allAvailableTags.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-2 gap-2">
            <select
              aria-label="Filter by AI score"
              value={minScore}
              onChange={(e) => setMinScore(e.target.value)}
              className="h-8 rounded-[8px] bg-[#FFFFFF] border border-[#E4E4E7] text-xs text-[#09090B] px-2 focus:outline-none focus:border-[#09090B]"
            >
              <option value="">Any Score</option>
              <option value="90">90%+</option>
              <option value="80">80%+</option>
              <option value="70">70%+</option>
              <option value="60">60%+</option>
            </select>

            <select
              aria-label="Filter by recruiter"
              value={selectedAssigned}
              onChange={(e) => setSelectedAssigned(e.target.value)}
              className="h-8 rounded-[8px] bg-[#FFFFFF] border border-[#E4E4E7] text-xs text-[#09090B] px-2 focus:outline-none focus:border-[#09090B]"
            >
              <option value="all">Recruiters</option>
              <option value="unassigned">Unassigned</option>
              {teamMembers.map((m) => (
                <option key={m.id || (m as any)._id} value={m.id || (m as any)._id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Candidates Table */}
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-16 w-full rounded-[12px] bg-[#FFFFFF]" />
          <Skeleton className="h-16 w-full rounded-[12px] bg-[#FFFFFF]" />
          <Skeleton className="h-16 w-full rounded-[12px] bg-[#FFFFFF]" />
        </div>
      ) : candidates.length === 0 ? (
        <EmptyState
          icon={<Users className="w-6 h-6 text-[#09090B]" strokeWidth={1.75} />}
          title="No candidates found"
          description="Try broadening your search or job filter. Incoming applicants will appear automatically in this candidate pool."
        />
      ) : (
        <div className="overflow-x-auto rounded-[12px] border border-[#E4E4E7] bg-[#FFFFFF]">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-[#52525B] font-medium">
                <th className="py-3 px-4 w-10 text-center">
                  <input
                    type="checkbox"
                    aria-label="Select all candidates"
                    checked={selectedCandidateIds.length > 0 && selectedCandidateIds.length === candidates.length}
                    onChange={toggleSelectAll}
                    className="rounded border-[#D4D4D8] accent-[#18181B]"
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
            <tbody className="divide-y divide-[#E4E4E7]">
              {candidates.map((cand) => {
                const isSelected = selectedCandidateIds.includes(cand._id);

                return (
                  <tr
                    key={cand._id}
                    className={`hover:bg-[#FAFAFA] transition-colors ${
                      isSelected ? 'bg-[#F4F4F5]/70' : ''
                    }`}
                  >
                    <td className="py-3 px-4 text-center">
                      <input
                        type="checkbox"
                        aria-label={`Select ${cand.candidateName}`}
                        checked={isSelected}
                        onChange={() => toggleSelectOne(cand._id)}
                        className="rounded border-[#D4D4D8] accent-[#18181B]"
                      />
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-medium text-[#09090B] flex items-center gap-1.5">
                        <span>{cand.candidateName}</span>
                        {cand.isDuplicate && (
                          <span
                            title="Candidate applied to multiple positions in this workspace"
                            className="inline-flex items-center gap-1 text-[10px] bg-[#F4F4F5] text-[#52525B] px-1.5 py-0.5 rounded-[4px] border border-[#E4E4E7]"
                          >
                            <Copy className="w-2.5 h-2.5" strokeWidth={1.75} /> Duplicate
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#52525B]">{cand.candidateEmail}</div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-medium text-[#09090B]">{cand.jobId?.title || 'Job Opening'}</div>
                      <div className="text-[11px] text-[#52525B]">{cand.jobId?.department}</div>
                    </td>

                    <td className="py-3 px-4">
                      <Badge variant="outline" size="sm" className="capitalize">
                        {cand.status}
                      </Badge>
                    </td>

                    <td className="py-3 px-4">
                      {cand.aiScore !== undefined ? (
                        <div className="flex items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-[6px] bg-[#F4F4F5] border border-[#E4E4E7] font-semibold text-[#09090B] tabular-nums">
                            {cand.aiScore}%
                          </span>
                          <span className="text-[11px] text-[#52525B] capitalize">
                            {cand.aiRecommendation?.replace(/_/g, ' ') || 'Screened'}
                          </span>
                        </div>
                      ) : (
                        <span className="text-[#A1A1AA]">Unscreened</span>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1 max-w-[150px]">
                        {(cand.tags || []).length > 0 ? (
                          cand.tags.map((t: string) => (
                            <span
                              key={t}
                              className="text-[10px] bg-[#F4F4F5] text-[#52525B] border border-[#E4E4E7] px-1.5 py-0.5 rounded-[4px]"
                            >
                              {t}
                            </span>
                          ))
                        ) : (
                          <span className="text-[#A1A1AA]">—</span>
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-4 text-[#52525B]">
                      {cand.assignedTo ? (
                        <span className="text-[#09090B] inline-flex items-center gap-1">
                          <UserCheck className="w-3.5 h-3.5 text-[#52525B]" strokeWidth={1.75} />
                          {cand.assignedTo.name}
                        </span>
                      ) : (
                        <span className="text-[#A1A1AA]">Unassigned</span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openCandidateProfile(cand._id)}
                        className="h-8 text-xs"
                      >
                        Profile
                        <ChevronRight className="w-3.5 h-3.5 ml-1 text-[#52525B]" strokeWidth={1.75} />
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* CANDIDATE PROFILE MODAL */}
      <Dialog
        open={Boolean(selectedApplicationId)}
        onClose={() => setSelectedApplicationId(null)}
        maxWidth="2xl"
        className="max-w-4xl bg-[#FFFFFF] border-[#E4E4E7] text-[#09090B]"
      >
        {loadingProfile || !candidateProfile ? (
          <div className="space-y-4 py-8">
            <Skeleton className="h-10 w-1/2 rounded-[8px]" />
            <Skeleton className="h-40 w-full rounded-[8px]" />
          </div>
        ) : (
          <div className="space-y-5 max-h-[85vh] overflow-y-auto pr-1">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-[#E4E4E7] pb-4">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-lg font-semibold text-[#09090B]">
                    {candidateProfile.candidate.candidateName}
                  </h2>
                  <Badge variant="outline" size="sm" className="capitalize">
                    {candidateProfile.candidate.status}
                  </Badge>
                  {candidateProfile.candidate.isDuplicate && (
                    <span className="text-[11px] bg-[#F4F4F5] text-[#52525B] px-2 py-0.5 rounded-[4px] border border-[#E4E4E7] inline-flex items-center gap-1">
                      <Copy className="w-3 h-3" strokeWidth={1.75} /> Duplicate Applicant
                    </span>
                  )}
                </div>
                <div className="text-xs text-[#52525B] mt-1 flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5" strokeWidth={1.75} />
                    {candidateProfile.candidate.candidateEmail}
                  </span>
                  {candidateProfile.candidate.candidatePhone && (
                    <span className="inline-flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5" strokeWidth={1.75} />
                      {candidateProfile.candidate.candidatePhone}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {candidateProfile.candidate.resumeUrl && (
                  <a
                    href={candidateProfile.candidate.resumeUrl}
                    target="_blank"
                    rel="noreferrer"
                    download
                    className="inline-flex items-center gap-1.5 h-8 text-xs bg-[#18181B] text-[#FFFFFF] font-medium px-3 rounded-[8px]"
                  >
                    <Download className="w-3.5 h-3.5" strokeWidth={1.75} /> Resume
                  </a>
                )}

                <select
                  aria-label="Assign recruiter"
                  value={candidateProfile.candidate.assignedTo?._id || candidateProfile.candidate.assignedTo?.id || 'unassigned'}
                  onChange={(e) => handleAssignRecruiter(e.target.value)}
                  className="h-8 text-xs bg-[#FFFFFF] border border-[#E4E4E7] text-[#09090B] rounded-[8px] px-2.5 focus:outline-none focus:border-[#09090B]"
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

            <div className="flex border-b border-[#E4E4E7] gap-6 text-xs font-medium">
              {(
                [
                  { id: 'overview', label: 'Overview & Skills' },
                  { id: 'history', label: `Application History (${candidateProfile.applicationHistory?.length || 0})` },
                  { id: 'notes', label: `Recruiter Notes (${candidateProfile.candidate.internalNotes?.length || 0})` },
                  { id: 'timeline', label: `Activity Timeline (${candidateProfile.candidate.activityTimeline?.length || 0})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`pb-2.5 border-b-2 transition-colors ${
                    activeTab === tab.id
                      ? 'border-[#18181B] text-[#09090B] font-semibold'
                      : 'border-transparent text-[#52525B] hover:text-[#09090B]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {activeTab === 'overview' && (
              <div className="space-y-4">
                {candidateProfile.candidate.aiScore !== undefined && (
                  <div className="p-4 rounded-[10px] bg-[#FAFAFA] border border-[#E4E4E7] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <span className="text-[11px] uppercase font-medium text-[#52525B] inline-flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" strokeWidth={1.75} /> AI Screening Match
                      </span>
                      <div className="text-2xl font-semibold text-[#09090B] tabular-nums mt-1">
                        {candidateProfile.candidate.aiScore}%
                      </div>
                      <span className="text-xs text-[#52525B] capitalize">
                        {candidateProfile.candidate.aiRecommendation?.replace(/_/g, ' ')}
                      </span>
                    </div>

                    {candidateProfile.evaluation?.strengths && (
                      <div className="max-w-md text-xs space-y-1">
                        <div className="font-semibold text-[#09090B]">Key Strengths Cited</div>
                        <p className="line-clamp-2 text-[#52525B]">
                          {candidateProfile.evaluation.strengths.join(' · ')}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                <div className="p-4 rounded-[10px] bg-[#FAFAFA] border border-[#E4E4E7] space-y-3">
                  <div className="text-xs font-medium text-[#52525B] inline-flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5" strokeWidth={1.75} /> Candidate Tags
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {(candidateProfile.candidate.tags || []).map((t: string) => (
                      <span
                        key={t}
                        className="inline-flex items-center gap-1 text-xs bg-[#FFFFFF] text-[#09090B] border border-[#E4E4E7] px-2.5 py-1 rounded-[6px]"
                      >
                        {t}
                        <button
                          type="button"
                          onClick={() => handleRemoveTag(t)}
                          className="text-[#52525B] hover:text-[#09090B] ml-1"
                          aria-label={`Remove tag ${t}`}
                        >
                          <X className="w-3 h-3" strokeWidth={1.75} />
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
                        className="bg-[#FFFFFF] border border-[#E4E4E7] rounded-[6px] px-2.5 py-1 text-xs text-[#09090B] w-28 focus:outline-none focus:border-[#09090B]"
                      />
                      <Button size="sm" onClick={handleAddTag} className="h-7 px-2.5 text-xs">
                        Add
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-[10px] bg-[#FAFAFA] border border-[#E4E4E7] space-y-2">
                  <div className="text-xs font-medium text-[#52525B]">Skills & Competencies</div>
                  <div className="flex flex-wrap gap-1.5">
                    {(candidateProfile.candidate.skills || []).map((s: string) => (
                      <Badge key={s} variant="outline" size="sm">
                        {s}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'history' && (
              <div className="space-y-3">
                <p className="text-xs text-[#52525B]">
                  Past and parallel applications submitted by this candidate across your workspace.
                </p>

                {candidateProfile.applicationHistory?.length === 0 ? (
                  <div className="text-xs text-[#52525B] p-4 rounded-[8px] bg-[#FAFAFA] border border-[#E4E4E7]">
                    No other applications found for this candidate email.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {candidateProfile.applicationHistory.map((hist: any) => (
                      <div
                        key={hist._id}
                        className="p-3 rounded-[10px] bg-[#FAFAFA] border border-[#E4E4E7] flex items-center justify-between"
                      >
                        <div>
                          <div className="font-semibold text-xs text-[#09090B]">{hist.jobId?.title}</div>
                          <div className="text-[11px] text-[#52525B]">
                            {hist.jobId?.department} · Applied {new Date(hist.submittedAt).toLocaleDateString()}
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5">
                          {hist.aiScore !== undefined && (
                            <span className="text-xs font-semibold text-[#09090B] tabular-nums">
                              {hist.aiScore}% match
                            </span>
                          )}
                          <Badge variant="outline" size="sm" className="capitalize">
                            {hist.status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'notes' && (
              <div className="space-y-4">
                <div className="p-3 rounded-[10px] bg-[#FAFAFA] border border-[#E4E4E7] space-y-2">
                  <textarea
                    rows={2}
                    value={newNoteInput}
                    onChange={(e) => setNewNoteInput(e.target.value)}
                    placeholder="Add private internal team note regarding this candidate..."
                    className="w-full bg-[#FFFFFF] border border-[#E4E4E7] rounded-[8px] p-2.5 text-xs text-[#09090B] placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#09090B]"
                  />
                  <div className="flex justify-end">
                    <Button
                      size="sm"
                      onClick={handleAddNote}
                      disabled={savingNote || !newNoteInput.trim()}
                      className="h-8 text-xs"
                    >
                      <Send className="w-3 h-3 mr-1" strokeWidth={1.75} />
                      {savingNote ? 'Saving...' : 'Post Note'}
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  {(candidateProfile.candidate.internalNotes || []).map((n: any, idx: number) => (
                    <div key={idx} className="p-3 rounded-[10px] bg-[#FAFAFA] border border-[#E4E4E7] space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-[#09090B]">{n.authorName}</span>
                        <span className="text-[#52525B]">{new Date(n.createdAt).toLocaleDateString()}</span>
                      </div>
                      <p className="text-xs text-[#09090B] whitespace-pre-wrap">{n.note}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'timeline' && (
              <div className="space-y-3">
                {(candidateProfile.candidate.activityTimeline || []).length === 0 ? (
                  <div className="text-xs text-[#52525B] p-4 rounded-[8px] bg-[#FAFAFA] border border-[#E4E4E7]">
                    No activity recorded yet for this candidate.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {candidateProfile.candidate.activityTimeline
                      .slice()
                      .reverse()
                      .map((act: any, idx: number) => (
                        <div key={idx} className="p-3 rounded-[10px] bg-[#FAFAFA] border border-[#E4E4E7] text-xs space-y-1">
                          <div className="flex justify-between text-[#52525B]">
                            <span className="font-semibold text-[#09090B]">{act.details}</span>
                            <span>{new Date(act.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                          <span className="text-[11px] text-[#52525B]">By: {act.performerName}</span>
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
        className="max-w-md bg-[#FFFFFF] border-[#E4E4E7] text-[#09090B]"
      >
        <div className="space-y-4">
          <div className="border-b border-[#E4E4E7] pb-3">
            <h2 className="text-lg font-semibold text-[#09090B]">
              Bulk Action on {selectedCandidateIds.length} Candidate{selectedCandidateIds.length > 1 ? 's' : ''}
            </h2>
          </div>

          <div className="p-3 rounded-[10px] bg-[#FAFAFA] border border-[#E4E4E7] space-y-2">
            <span className="text-xs font-medium text-[#52525B]">1. Move to Stage</span>
            <div className="flex gap-2">
              <select
                value={bulkTargetStage}
                onChange={(e) => setBulkTargetStage(e.target.value)}
                className="bg-[#FFFFFF] border border-[#E4E4E7] rounded-[8px] px-2.5 py-1.5 text-xs text-[#09090B] flex-1 focus:outline-none focus:border-[#09090B]"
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
                className="h-8 text-xs"
              >
                Update Stage
              </Button>
            </div>
          </div>

          <div className="p-3 rounded-[10px] bg-[#FAFAFA] border border-[#E4E4E7] space-y-2">
            <span className="text-xs font-medium text-[#52525B]">2. Add Tag to Selected</span>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="e.g. top-pick, urgent"
                value={bulkTagInput}
                onChange={(e) => setBulkTagInput(e.target.value)}
                className="bg-[#FFFFFF] border border-[#E4E4E7] rounded-[8px] px-2.5 py-1.5 text-xs text-[#09090B] flex-1 focus:outline-none focus:border-[#09090B]"
              />
              <Button
                size="sm"
                onClick={() => handleExecuteBulkAction('tag')}
                disabled={bulkExecuting || !bulkTagInput.trim()}
                className="h-8 text-xs"
              >
                Apply Tag
              </Button>
            </div>
          </div>

          <div className="p-3 rounded-[10px] bg-[#FAFAFA] border border-[#E4E4E7] space-y-2">
            <span className="text-xs font-medium text-[#52525B]">3. Assign Recruiter</span>
            <div className="flex gap-2">
              <select
                value={bulkAssignee}
                onChange={(e) => setBulkAssignee(e.target.value)}
                className="bg-[#FFFFFF] border border-[#E4E4E7] rounded-[8px] px-2.5 py-1.5 text-xs text-[#09090B] flex-1 focus:outline-none focus:border-[#09090B]"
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
                className="h-8 text-xs"
              >
                Assign
              </Button>
            </div>
          </div>

          <div className="pt-2 border-t border-[#E4E4E7] flex justify-between items-center">
            <span className="text-xs text-[#52525B]">Reject all selected candidates</span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleExecuteBulkAction('reject')}
              disabled={bulkExecuting}
              className="h-8 text-xs"
            >
              Bulk Reject
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
