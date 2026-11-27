import React, { useState, useEffect, useCallback } from 'react';
import {
  Kanban,
  Search,
  Plus,
  Download,
  Send,
  Mail,
  Phone,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { api } from '@/services/api';
import { Job, PipelineStage } from '@/types';

const STAGE_ACCENTS = ['#18181B', '#3F3F46', '#52525B', '#71717A', '#A1A1AA', '#09090B'];

export function RecruiterPipelinePage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string>('');
  const [stages, setStages] = useState<PipelineStage[]>([]);
  const [columns, setColumns] = useState<Record<string, any[]>>({});
  const [loading, setLoading] = useState<boolean>(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [minScoreFilter, setMinScoreFilter] = useState<string>('');

  // Drag and Drop state
  const [draggedAppId, setDraggedAppId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<string | null>(null);

  // Add Custom Stage Modal
  const [addStageOpen, setAddStageOpen] = useState<boolean>(false);
  const [newStageName, setNewStageName] = useState<string>('');
  const [newStageColor, setNewStageColor] = useState<string>('#18181B');
  const [addingStage, setAddingStage] = useState<boolean>(false);

  // Candidate Quick Detail Modal
  const [selectedCandidate, setSelectedCandidate] = useState<any | null>(null);
  const [newNoteInput, setNewNoteInput] = useState<string>('');
  const [savingNote, setSavingNote] = useState<boolean>(false);

  // 1. Fetch Recruiter Jobs
  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const res = await api.get('/jobs');
        if (res.data.success && res.data.data.jobs?.length > 0) {
          const list = res.data.data.jobs;
          setJobs(list);
          setSelectedJobId(list[0]._id || list[0].id);
        } else {
          setLoading(false);
        }
      } catch (err) {
        console.error('Failed to load jobs for pipeline:', err);
        setLoading(false);
      }
    };
    fetchJobs();
  }, []);

  // 2. Fetch Pipeline Board for selected job
  const fetchPipelineBoard = useCallback(async () => {
    if (!selectedJobId) return;
    setLoading(true);
    try {
      const res = await api.get(`/pipeline/${selectedJobId}`, {
        params: {
          search: searchQuery || undefined,
          minScore: minScoreFilter || undefined,
        },
      });
      if (res.data.success) {
        setStages(res.data.data.stages || []);
        setColumns(res.data.data.columns || {});
      }
    } catch (err) {
      console.error('Failed to load pipeline board:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedJobId, searchQuery, minScoreFilter]);

  useEffect(() => {
    fetchPipelineBoard();
  }, [fetchPipelineBoard]);

  // 3. Move Candidate Stage (Backend + Optimistic update)
  const handleMoveCandidate = async (applicationId: string, toStage: string) => {
    let currentStage = '';
    let targetCandidate: any = null;

    for (const [stg, candidates] of Object.entries(columns)) {
      const found = candidates.find((c) => c._id === applicationId);
      if (found) {
        currentStage = stg;
        targetCandidate = found;
        break;
      }
    }

    if (!targetCandidate || currentStage === toStage) return;

    setColumns((prev) => {
      const updatedSource = (prev[currentStage] || []).filter((c) => c._id !== applicationId);
      const updatedTarget = [{ ...targetCandidate, status: toStage }, ...(prev[toStage] || [])];
      return {
        ...prev,
        [currentStage]: updatedSource,
        [toStage]: updatedTarget,
      };
    });

    try {
      const res = await api.patch('/pipeline/move-stage', {
        applicationId,
        toStage,
      });

      if (!res.data.success) {
        fetchPipelineBoard();
      }
    } catch (err) {
      console.error('Failed to persist stage move:', err);
      fetchPipelineBoard();
    }
  };

  // 4. HTML5 Drag & Drop Handlers
  const handleDragStart = (e: React.DragEvent, appId: string) => {
    setDraggedAppId(appId);
    e.dataTransfer.setData('text/plain', appId);
  };

  const handleDragOver = (e: React.DragEvent, stageId: string) => {
    e.preventDefault();
    if (dragOverStage !== stageId) {
      setDragOverStage(stageId);
    }
  };

  const handleDragLeave = () => {
    setDragOverStage(null);
  };

  const handleDrop = (e: React.DragEvent, targetStageId: string) => {
    e.preventDefault();
    setDragOverStage(null);
    const appId = e.dataTransfer.getData('text/plain') || draggedAppId;
    if (appId) {
      handleMoveCandidate(appId, targetStageId);
    }
    setDraggedAppId(null);
  };

  // 5. Add Custom Pipeline Stage
  const handleAddCustomStage = async () => {
    if (!newStageName.trim() || !selectedJobId) return;
    setAddingStage(true);

    const newStageId = newStageName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_');

    const updatedStages: PipelineStage[] = [
      ...stages,
      {
        id: newStageId,
        name: newStageName.trim(),
        color: newStageColor,
        isDefault: false,
        order: stages.length,
      },
    ];

    try {
      const res = await api.patch(`/pipeline/${selectedJobId}/stages`, {
        stages: updatedStages,
      });
      if (res.data.success) {
        setStages(res.data.data.stages);
        setNewStageName('');
        setAddStageOpen(false);
        fetchPipelineBoard();
      }
    } catch (err) {
      console.error('Failed to add custom stage:', err);
    } finally {
      setAddingStage(false);
    }
  };

  // 6. Add Recruiter Note from Quick Card Modal
  const handleAddQuickNote = async () => {
    if (!selectedCandidate || !newNoteInput.trim()) return;
    setSavingNote(true);
    try {
      const res = await api.post(`/applications/recruiter/${selectedCandidate._id}/notes`, {
        note: newNoteInput.trim(),
      });
      if (res.data.success) {
        setSelectedCandidate((prev: any) => ({
          ...prev,
          internalNotes: [...(prev.internalNotes || []), res.data.data.note],
        }));
        setNewNoteInput('');
        fetchPipelineBoard();
      }
    } catch (err) {
      console.error('Failed to add note from pipeline:', err);
    } finally {
      setSavingNote(false);
    }
  };

  const totalCandidatesInPipeline = Object.values(columns).reduce(
    (acc, curr) => acc + curr.length,
    0
  );

  return (
    <div className="space-y-4 pb-8">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-[#E4E4E7]">
        <div>
          <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[#09090B] leading-tight">
            Hiring Pipeline
          </h1>
          <p className="text-xs text-[#52525B] mt-0.5">
            Drag candidate cards across recruitment stages, review AI match scores, and record notes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Select job opening"
            value={selectedJobId}
            onChange={(e) => setSelectedJobId(e.target.value)}
            className="h-9 rounded-[8px] bg-[#FFFFFF] border border-[#E4E4E7] text-[#09090B] px-3 text-xs font-medium focus:outline-none focus:border-[#09090B]"
          >
            {jobs.map((j) => (
              <option key={j._id || j.id} value={j._id || j.id}>
                {j.title} ({j.department})
              </option>
            ))}
          </select>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setAddStageOpen(true)}
            className="h-9 px-3 text-xs font-medium whitespace-nowrap"
          >
            <Plus className="w-4 h-4 mr-1.5" strokeWidth={1.75} />
            Add Stage
          </Button>
        </div>
      </div>

      {/* Filter Ribbon */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-[#FFFFFF] p-3 rounded-[12px] border border-[#E4E4E7]">
        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <div className="relative w-full sm:w-64">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A1A1AA]"
              strokeWidth={1.75}
            />
            <input
              type="text"
              placeholder="Search candidate in pipeline..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-8 pl-9 pr-3 text-xs bg-[#FFFFFF] border border-[#E4E4E7] rounded-[8px] text-[#09090B] placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#09090B]"
            />
          </div>

          <select
            aria-label="Minimum AI match score"
            value={minScoreFilter}
            onChange={(e) => setMinScoreFilter(e.target.value)}
            className="h-8 bg-[#FFFFFF] border border-[#E4E4E7] text-xs text-[#09090B] rounded-[8px] px-2.5 focus:outline-none focus:border-[#09090B]"
          >
            <option value="">All Match Scores</option>
            <option value="90">90%+ AI Match</option>
            <option value="80">80%+ AI Match</option>
            <option value="70">70%+ AI Match</option>
          </select>
        </div>

        <div className="text-xs text-[#52525B] tabular-nums whitespace-nowrap">
          {totalCandidatesInPipeline} active {totalCandidatesInPipeline === 1 ? 'candidate' : 'candidates'}
        </div>
      </div>

      {/* KANBAN BOARD */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-96 rounded-[12px] bg-[#FFFFFF]" />
          ))}
        </div>
      ) : stages.length === 0 ? (
        <EmptyState
          icon={<Kanban className="w-6 h-6 text-[#09090B]" strokeWidth={1.75} />}
          title="No stages configured"
          description="Select an active job opening to view or configure its recruitment pipeline stages."
        />
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-4 min-h-[560px]">
          {stages.map((stage) => {
            const stageCandidates = columns[stage.id] || [];
            const isDragOver = dragOverStage === stage.id;

            return (
              <div
                key={stage.id}
                onDragOver={(e) => handleDragOver(e, stage.id)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, stage.id)}
                className={`w-72 flex-shrink-0 flex flex-col rounded-[12px] border transition-colors ${
                  isDragOver
                    ? 'border-[#18181B] bg-[#F4F4F5]'
                    : 'border-[#E4E4E7] bg-[#F4F4F5]/70'
                }`}
              >
                {/* Column Header */}
                <div className="p-3 border-b border-[#E4E4E7] flex items-center justify-between">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-2 h-2 rounded-full bg-[#18181B] shrink-0" />
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#09090B] truncate">
                      {stage.name}
                    </h3>
                  </div>
                  <span className="text-[11px] font-medium text-[#52525B] bg-[#FFFFFF] px-2 py-0.5 rounded-full border border-[#E4E4E7] tabular-nums">
                    {stageCandidates.length}
                  </span>
                </div>

                {/* Candidate Cards Stream */}
                <div className="p-2.5 flex-1 space-y-2.5 overflow-y-auto max-h-[68vh]">
                  {stageCandidates.map((cand) => (
                    <div
                      key={cand._id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, cand._id)}
                      onClick={() => setSelectedCandidate(cand)}
                      className="p-3 rounded-[10px] bg-[#FFFFFF] border border-[#E4E4E7] hover:border-[#D4D4D8] cursor-grab active:cursor-grabbing transition-colors space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold text-xs text-[#09090B] truncate">
                            {cand.candidateName}
                          </div>
                          <div className="text-[11px] text-[#52525B] truncate">
                            {cand.candidateEmail}
                          </div>
                        </div>

                        {cand.aiScore !== undefined && (
                          <span className="text-[11px] font-semibold text-[#09090B] bg-[#F4F4F5] border border-[#E4E4E7] px-1.5 py-0.5 rounded-[6px] tabular-nums shrink-0">
                            {cand.aiScore}%
                          </span>
                        )}
                      </div>

                      {(cand.tags || []).length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {cand.tags.slice(0, 2).map((t: string) => (
                            <span
                              key={t}
                              className="text-[10px] bg-[#FAFAFA] text-[#52525B] border border-[#E4E4E7] px-1.5 py-0.5 rounded-[4px]"
                            >
                              {t}
                            </span>
                          ))}
                          {cand.tags.length > 2 && (
                            <span className="text-[10px] text-[#A1A1AA]">
                              +{cand.tags.length - 2}
                            </span>
                          )}
                        </div>
                      )}

                      <div className="pt-2 border-t border-[#E4E4E7] flex items-center justify-between text-[11px] text-[#52525B]">
                        <span className="truncate max-w-[110px]">
                          {cand.assignedTo ? cand.assignedTo.name : 'Unassigned'}
                        </span>

                        <select
                          aria-label={`Move ${cand.candidateName} to stage`}
                          value={cand.status}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => handleMoveCandidate(cand._id, e.target.value)}
                          className="text-[11px] bg-[#FFFFFF] border border-[#E4E4E7] text-[#09090B] rounded-[6px] px-1.5 py-0.5 focus:outline-none focus:border-[#09090B]"
                        >
                          {stages.map((s) => (
                            <option key={s.id} value={s.id}>
                              Move: {s.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))}

                  {stageCandidates.length === 0 && (
                    <div className="py-8 text-center text-xs text-[#A1A1AA]">
                      Drag candidate here
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* QUICK CANDIDATE DETAIL MODAL */}
      <Dialog
        open={Boolean(selectedCandidate)}
        onClose={() => setSelectedCandidate(null)}
        maxWidth="lg"
        className="max-w-2xl bg-[#FFFFFF] border-[#E4E4E7] text-[#09090B]"
      >
        {selectedCandidate && (
          <div className="space-y-5 max-h-[80vh] overflow-y-auto pr-1">
            <div className="flex items-start justify-between border-b border-[#E4E4E7] pb-4">
              <div>
                <h2 className="text-lg font-semibold text-[#09090B]">{selectedCandidate.candidateName}</h2>
                <div className="text-xs text-[#52525B] mt-1 flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5" strokeWidth={1.75} />
                    {selectedCandidate.candidateEmail}
                  </span>
                  {selectedCandidate.candidatePhone && (
                    <span className="inline-flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5" strokeWidth={1.75} />
                      {selectedCandidate.candidatePhone}
                    </span>
                  )}
                </div>
              </div>

              {selectedCandidate.resumeUrl && (
                <a
                  href={selectedCandidate.resumeUrl}
                  target="_blank"
                  rel="noreferrer"
                  download
                  className="inline-flex items-center gap-1.5 h-8 text-xs bg-[#18181B] text-[#FFFFFF] font-medium px-3 rounded-[8px]"
                >
                  <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Resume
                </a>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-[10px] bg-[#FAFAFA] border border-[#E4E4E7]">
                <span className="text-[11px] text-[#52525B] uppercase font-medium">Current Stage</span>
                <div className="text-base font-semibold text-[#09090B] capitalize mt-1">
                  {selectedCandidate.status}
                </div>
              </div>

              <div className="p-3 rounded-[10px] bg-[#FAFAFA] border border-[#E4E4E7]">
                <span className="text-[11px] text-[#52525B] uppercase font-medium">AI Match Score</span>
                <div className="text-base font-semibold text-[#09090B] tabular-nums mt-1">
                  {selectedCandidate.aiScore !== undefined ? `${selectedCandidate.aiScore}%` : 'Unscreened'}
                </div>
              </div>
            </div>

            <div className="p-3 rounded-[10px] bg-[#FAFAFA] border border-[#E4E4E7] space-y-2">
              <span className="text-xs font-semibold text-[#52525B]">Add Recruiter Note</span>
              <textarea
                rows={2}
                value={newNoteInput}
                onChange={(e) => setNewNoteInput(e.target.value)}
                placeholder="Log interview feedback, status update, or candidate evaluation..."
                className="w-full bg-[#FFFFFF] border border-[#E4E4E7] rounded-[8px] p-2.5 text-xs text-[#09090B] focus:outline-none focus:border-[#09090B]"
              />
              <div className="flex justify-end">
                <Button
                  size="sm"
                  onClick={handleAddQuickNote}
                  disabled={savingNote || !newNoteInput.trim()}
                  className="h-8 text-xs"
                >
                  <Send className="w-3 h-3 mr-1" strokeWidth={1.75} />
                  {savingNote ? 'Saving...' : 'Post Note'}
                </Button>
              </div>
            </div>

            {(selectedCandidate.internalNotes || []).length > 0 && (
              <div className="space-y-2">
                <span className="text-xs font-semibold text-[#52525B]">Team Notes Feed</span>
                {selectedCandidate.internalNotes.map((n: any, idx: number) => (
                  <div key={idx} className="p-3 rounded-[10px] bg-[#FAFAFA] border border-[#E4E4E7] text-xs space-y-1">
                    <div className="flex justify-between">
                      <span className="font-semibold text-[#09090B]">{n.authorName}</span>
                      <span className="text-[#52525B]">{new Date(n.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p className="text-[#09090B] whitespace-pre-wrap">{n.note}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Dialog>

      {/* ADD CUSTOM STAGE MODAL */}
      <Dialog
        open={addStageOpen}
        onClose={() => setAddStageOpen(false)}
        maxWidth="sm"
        className="max-w-md bg-[#FFFFFF] border-[#E4E4E7] text-[#09090B]"
      >
        <div className="space-y-4">
          <div className="border-b border-[#E4E4E7] pb-3">
            <h2 className="text-lg font-semibold text-[#09090B]">Add Custom Pipeline Stage</h2>
            <p className="text-xs text-[#52525B] mt-1">
              Add a specialized stage for this hiring pipeline (e.g. Technical Assessment, Founder Interview).
            </p>
          </div>

          <div>
            <label className="text-xs font-medium text-[#52525B]">Stage Title</label>
            <input
              type="text"
              placeholder="e.g. Technical Assessment"
              value={newStageName}
              onChange={(e) => setNewStageName(e.target.value)}
              className="w-full mt-1 bg-[#FFFFFF] border border-[#E4E4E7] rounded-[8px] px-3 py-2 text-xs text-[#09090B] focus:outline-none focus:border-[#09090B]"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-[#52525B]">Stage Tone</label>
            <div className="flex items-center gap-2 mt-1.5">
              {STAGE_ACCENTS.map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => setNewStageColor(col)}
                  className={`w-7 h-7 rounded-full border-2 transition-transform ${
                    newStageColor === col ? 'scale-110 border-[#09090B]' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: col }}
                  aria-label={`Select color ${col}`}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[#E4E4E7]">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setAddStageOpen(false)}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleAddCustomStage}
              disabled={addingStage || !newStageName.trim()}
              className="text-xs"
            >
              {addingStage ? 'Adding...' : 'Create Stage'}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
