import React, { useState, useEffect, useCallback } from 'react';
import {
  Kanban,
  Search,
  Plus,
  Download,
  Send,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { api } from '@/services/api';
import { Job, PipelineStage } from '@/types';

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
  const [newStageColor, setNewStageColor] = useState<string>('#FF6B02');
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
    // Find candidate current stage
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

    // Optimistic UI update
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
        // Revert on API failure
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

  return (
    <div className="space-y-6 pb-12">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#292532] pb-6">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-[#F5F3F7]">Hiring Pipeline Kanban</h1>
            <span className="text-xs bg-[#FF6B02]/15 text-[#FF6B02] border border-[#FF6B02]/30 px-2.5 py-0.5 rounded-full font-semibold">
              Live Drag & Drop
            </span>
          </div>
          <p className="text-sm text-[#77717F] mt-1">
            Visual recruitment workflow. Drag candidate cards across pipeline stages, review scores, and record recruiter activity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Job Dropdown Selector */}
          <select
            value={selectedJobId}
            onChange={(e) => setSelectedJobId(e.target.value)}
            className="h-10 rounded-lg bg-[#17141F] border border-[#292532] text-[#F5F3F7] px-3 py-2 text-sm focus:outline-none focus:border-[#FF6B02] transition-colors"
          >
            {jobs.map((j) => (
              <option key={j._id || j.id} value={j._id || j.id}>
                {j.title} ({j.department})
              </option>
            ))}
          </select>

          {/* Add Custom Stage Button */}
          <Button
            onClick={() => setAddStageOpen(true)}
            className="bg-transparent border border-[#FF6B02] text-[#FF6B02] hover:bg-[#FF6B02]/10 text-xs h-10 px-3 font-semibold"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Add Stage
          </Button>
        </div>
      </div>

      {/* Filter Ribbon */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-[#0D0B14] p-3 rounded-xl border border-[#292532]">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#77717F]" />
            <input
              type="text"
              placeholder="Search candidate in pipeline..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#17141F] border border-[#292532] rounded-lg text-[#F5F3F7] placeholder-[#77717F] focus:outline-none focus:border-[#FF6B02]"
            />
          </div>

          <select
            value={minScoreFilter}
            onChange={(e) => setMinScoreFilter(e.target.value)}
            className="bg-[#17141F] border border-[#292532] text-xs text-[#F5F3F7] rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#FF6B02]"
          >
            <option value="">All Match Scores</option>
            <option value="90">90%+ AI Match</option>
            <option value="80">80%+ AI Match</option>
            <option value="70">70%+ AI Match</option>
          </select>
        </div>

        <div className="text-xs text-[#77717F]">
          Showing {Object.values(columns).reduce((acc, curr) => acc + curr.length, 0)} active candidates
        </div>
      </div>

      {/* KANBAN BOARD */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-96 rounded-xl bg-[#17141F]" />
          ))}
        </div>
      ) : stages.length === 0 ? (
        <EmptyState
          icon={<Kanban className="w-6 h-6 text-[#FF6B02]" />}
          title="No stages configured"
          description="Select an active job opening to view or configure its recruitment pipeline stages."
        />
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-6 min-h-[600px]">
          {stages.map((stage) => {
            const stageCandidates = columns[stage.id] || [];
            const isDragOver = dragOverStage === stage.id;

            return (
              <div
                key={stage.id}
                onDragOver={(e) => handleDragOver(e, stage.id)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, stage.id)}
                className={`w-72 flex-shrink-0 flex flex-col rounded-xl border transition-all ${
                  isDragOver
                    ? 'border-[#FF6B02] bg-[#FF6B02]/5 shadow-lg shadow-[#FF6B02]/10'
                    : 'border-[#292532] bg-[#0D0B14]'
                }`}
              >
                {/* Column Header */}
                <div className="p-3 border-b border-[#292532] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: stage.color || '#FF6B02' }}
                    />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#F5F3F7]">
                      {stage.name}
                    </h3>
                  </div>
                  <span className="text-xs font-semibold text-[#77717F] bg-[#17141F] px-2 py-0.5 rounded-full border border-[#292532]">
                    {stageCandidates.length}
                  </span>
                </div>

                {/* Candidate Cards Stream */}
                <div className="p-2.5 flex-1 space-y-2.5 overflow-y-auto max-h-[70vh]">
                  {stageCandidates.map((cand) => (
                    <div
                      key={cand._id}
                      draggable={true}
                      onDragStart={(e) => handleDragStart(e, cand._id)}
                      onClick={() => setSelectedCandidate(cand)}
                      className="p-3 rounded-lg bg-[#17141F] border border-[#292532] hover:border-[#FF6B02]/60 cursor-grab active:cursor-grabbing transition-all space-y-2 shadow-sm hover:shadow-[#FF6B02]/5 group"
                    >
                      {/* Name & AI Score */}
                      <div className="flex items-start justify-between gap-1">
                        <div>
                          <div className="font-semibold text-xs text-[#F5F3F7] group-hover:text-[#FF6B02] transition-colors">
                            {cand.candidateName}
                          </div>
                          <div className="text-[11px] text-[#77717F] truncate max-w-[140px]">
                            {cand.candidateEmail}
                          </div>
                        </div>

                        {cand.aiScore !== undefined && (
                          <div className="text-right">
                            <span className="text-xs font-black text-[#FF6B02] bg-[#FF6B02]/10 border border-[#FF6B02]/20 px-1.5 py-0.5 rounded">
                              {cand.aiScore}%
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Candidate Tags */}
                      {(cand.tags || []).length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {cand.tags.slice(0, 2).map((t: string) => (
                            <span
                              key={t}
                              className="text-[9px] bg-[#020108] text-[#FF6B02] border border-[#292532] px-1.5 py-0.2 rounded"
                            >
                              {t}
                            </span>
                          ))}
                          {cand.tags.length > 2 && (
                            <span className="text-[9px] text-[#77717F]">
                              +{cand.tags.length - 2}
                            </span>
                          )}
                        </div>
                      )}

                      {/* Card Footer: Assigned & Move Dropdown */}
                      <div className="pt-2 border-t border-[#292532]/60 flex items-center justify-between text-[11px] text-[#77717F]">
                        <span className="truncate max-w-[110px]">
                          {cand.assignedTo ? cand.assignedTo.name : 'Unassigned'}
                        </span>

                        {/* Quick Stage Move Dropdown */}
                        <select
                          value={cand.status}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => handleMoveCandidate(cand._id, e.target.value)}
                          className="text-[10px] bg-[#020108] border border-[#292532] text-[#F5F3F7] rounded px-1.5 py-0.5 focus:outline-none focus:border-[#FF6B02]"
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
                    <div className="py-8 text-center text-xs text-[#77717F]/50 italic">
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
        className="max-w-2xl bg-[#0D0B14] border-[#292532] text-[#F5F3F7]"
      >
        {selectedCandidate && (
          <div className="space-y-5 max-h-[80vh] overflow-y-auto pr-1">
            <div className="flex items-start justify-between border-b border-[#292532] pb-4">
              <div>
                <h2 className="text-xl font-bold text-[#F5F3F7]">{selectedCandidate.candidateName}</h2>
                <div className="text-xs text-[#77717F] mt-1 space-x-3">
                  <span>✉️ {selectedCandidate.candidateEmail}</span>
                  {selectedCandidate.candidatePhone && <span>📞 {selectedCandidate.candidatePhone}</span>}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={selectedCandidate.resumeUrl}
                  target="_blank"
                  rel="noreferrer"
                  download
                  className="inline-flex items-center gap-1.5 text-xs bg-[#FF6B02] text-[#020108] font-bold px-3 py-1.5 rounded-lg shadow-sm"
                >
                  <Download className="w-3.5 h-3.5" /> Resume
                </a>
              </div>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-[#17141F] border border-[#292532]">
                <span className="text-[11px] text-[#77717F] uppercase font-semibold">Current Stage</span>
                <div className="text-base font-bold text-[#FF6B02] capitalize mt-1">
                  {selectedCandidate.status}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#17141F] border border-[#292532]">
                <span className="text-[11px] text-[#77717F] uppercase font-semibold">AI Match Score</span>
                <div className="text-base font-bold text-[#FF6B02] mt-1">
                  {selectedCandidate.aiScore !== undefined ? `${selectedCandidate.aiScore}%` : 'Unscreened'}
                </div>
              </div>
            </div>

            {/* Quick Note Writer */}
            <div className="p-3 rounded-xl bg-[#17141F] border border-[#292532] space-y-2">
              <span className="text-xs font-semibold text-[#77717F] uppercase">Add Recruiter Note</span>
              <textarea
                rows={2}
                value={newNoteInput}
                onChange={(e) => setNewNoteInput(e.target.value)}
                placeholder="Log interview feedback, status update, or candidate evaluation..."
                className="w-full bg-[#0D0B14] border border-[#292532] rounded-lg p-2.5 text-xs text-[#F5F3F7] focus:outline-none focus:border-[#FF6B02]"
              />
              <div className="flex justify-end">
                <Button
                  size="sm"
                  onClick={handleAddQuickNote}
                  disabled={savingNote || !newNoteInput.trim()}
                  className="bg-[#FF6B02] text-[#020108] font-bold text-xs"
                >
                  <Send className="w-3 h-3 mr-1" />
                  {savingNote ? 'Saving...' : 'Post Note'}
                </Button>
              </div>
            </div>

            {/* Internal Notes Feed */}
            {(selectedCandidate.internalNotes || []).length > 0 && (
              <div className="space-y-2">
                <span className="text-xs font-semibold text-[#77717F] uppercase">Team Notes Feed</span>
                {selectedCandidate.internalNotes.map((n: any, idx: number) => (
                  <div key={idx} className="p-3 rounded-xl bg-[#17141F] border border-[#292532] text-xs space-y-1">
                    <div className="flex justify-between">
                      <span className="font-semibold text-[#FF6B02]">{n.authorName}</span>
                      <span className="text-[#77717F]">{new Date(n.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p className="text-[#F5F3F7] whitespace-pre-wrap">{n.note}</p>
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
        className="max-w-md bg-[#0D0B14] border-[#292532] text-[#F5F3F7]"
      >
        <div className="space-y-4">
          <div className="border-b border-[#292532] pb-3">
            <h2 className="text-lg font-bold text-[#F5F3F7]">Add Custom Pipeline Stage</h2>
            <p className="text-xs text-[#77717F] mt-1">
              Add a specialized stage for this hiring pipeline (e.g. Technical Assessment, Founder Interview).
            </p>
          </div>

          <div>
            <label className="text-xs font-medium text-[#77717F]">Stage Title</label>
            <input
              type="text"
              placeholder="e.g. Technical Assessment"
              value={newStageName}
              onChange={(e) => setNewStageName(e.target.value)}
              className="w-full mt-1 bg-[#17141F] border border-[#292532] rounded-lg px-3 py-2 text-xs text-[#F5F3F7] focus:outline-none focus:border-[#FF6B02]"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-[#77717F]">Stage Color Accent</label>
            <div className="flex items-center gap-2 mt-1">
              {['#FF6B02', '#38BDF8', '#A855F7', '#22C55E', '#EC4899', '#EAB308'].map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => setNewStageColor(col)}
                  className={`w-7 h-7 rounded-full border-2 transition-transform ${
                    newStageColor === col ? 'scale-110 border-white' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: col }}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setAddStageOpen(false)}
              className="text-[#77717F] text-xs"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleAddCustomStage}
              disabled={addingStage || !newStageName.trim()}
              className="bg-[#FF6B02] text-[#020108] font-bold text-xs"
            >
              {addingStage ? 'Adding...' : 'Create Stage'}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
