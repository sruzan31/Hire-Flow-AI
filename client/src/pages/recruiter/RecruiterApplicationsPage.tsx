import { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Search,
  Eye,
  FileText,
  MessageSquare,
  ExternalLink,
  Send,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { api } from '@/services/api';
import { Application, Job, ApplicationStage } from '@/types';

const STATUS_TABS = [
  { id: 'all', label: 'All' },
  { id: 'applied', label: 'Applied' },
  { id: 'screening', label: 'Screening' },
  { id: 'shortlisted', label: 'Shortlisted' },
  { id: 'interview', label: 'Interview' },
  { id: 'selected', label: 'Selected' },
  { id: 'rejected', label: 'Rejected' },
] as const;

export function RecruiterApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [jobsList, setJobsList] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedJobId, setSelectedJobId] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Selected Application Drawer / Modal
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [newNoteText, setNewNoteText] = useState('');
  const [noteSaving, setNoteSaving] = useState(false);
  const [updatingStage, setUpdatingStage] = useState(false);

  const fetchJobs = async () => {
    try {
      const res = await api.get('/jobs');
      if (res.data.success) {
        setJobsList(res.data.data.jobs);
      }
    } catch (err) {
      console.error('Error loading jobs:', err);
    }
  };

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/applications/recruiter', {
        params: {
          jobId: selectedJobId !== 'all' ? selectedJobId : undefined,
          status: selectedStatus !== 'all' ? selectedStatus : undefined,
          search: searchQuery || undefined,
        },
      });
      if (res.data.success) {
        setApplications(res.data.data.applications);
        setCounts(res.data.data.counts || {});
      }
    } catch (err) {
      console.error('Error loading applications:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedJobId, selectedStatus, searchQuery]);

  useEffect(() => {
    fetchJobs();
  }, []);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const handleStageChange = async (newStage: ApplicationStage) => {
    if (!selectedApp) return;
    setUpdatingStage(true);
    try {
      const res = await api.patch(
        `/applications/recruiter/${selectedApp._id || selectedApp.id}/stage`,
        { stage: newStage }
      );
      if (res.data.success) {
        setSelectedApp(res.data.data.application);
        await fetchApplications();
      }
    } catch (err) {
      alert((err as Error).message || 'Failed to update stage');
    } finally {
      setUpdatingStage(false);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApp || !newNoteText.trim()) return;

    setNoteSaving(true);
    try {
      const res = await api.post(
        `/applications/recruiter/${selectedApp._id || selectedApp.id}/notes`,
        { note: newNoteText }
      );
      if (res.data.success) {
        const updatedNotes = [...(selectedApp.internalNotes || []), res.data.data.note];
        setSelectedApp({ ...selectedApp, internalNotes: updatedNotes });
        setNewNoteText('');
      }
    } catch (err) {
      alert((err as Error).message || 'Failed to add internal note');
    } finally {
      setNoteSaving(false);
    }
  };

  return (
    <div className="space-y-4 pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E4E4E7]">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[#09090B] leading-tight">
              Applications
            </h1>
            <Badge variant="outline" size="sm">
              {counts.all || 0} submissions
            </Badge>
          </div>
          <p className="text-xs text-[#52525B] mt-0.5">
            Review incoming applicant submissions, assess question responses, and record recruiter notes.
          </p>
        </div>
      </div>

      {/* Status Tabs & Filter Bar */}
      <div className="bg-[#FFFFFF] border border-[#E4E4E7] rounded-[12px] p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1 overflow-x-auto text-xs p-0.5 rounded-[8px] bg-[#F4F4F5] border border-[#E4E4E7]">
          {STATUS_TABS.map((tab) => {
            const active = selectedStatus === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedStatus(tab.id)}
                className={`flex items-center gap-1.5 h-8 px-2.5 rounded-[6px] font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#6366F1] text-[#FFFFFF]'
                    : 'text-[#6B7280] hover:text-[#171923]'
                }`}
              >
                <span>{tab.label}</span>
                <span className={`text-[11px] tabular-nums ${active ? 'text-[#FFFFFF]/80' : 'text-[#A1A1AA]'}`}>
                  {counts[tab.id] || 0}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:flex-none">
            <Search
              className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#A1A1AA]"
              strokeWidth={1.75}
            />
            <input
              type="text"
              placeholder="Search candidate..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-8 pl-9 pr-3 rounded-[8px] border border-[#E4E4E7] bg-[#FFFFFF] text-xs text-[#09090B] placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#09090B] w-full sm:w-52"
            />
          </div>

          <select
            aria-label="Filter by job opening"
            value={selectedJobId}
            onChange={(e) => setSelectedJobId(e.target.value)}
            className="h-8 px-2.5 rounded-[8px] border border-[#E4E4E7] bg-[#FFFFFF] text-xs text-[#09090B] focus:outline-none focus:border-[#09090B] max-w-[210px] truncate"
          >
            <option value="all">All Positions</option>
            {jobsList.map((j) => (
              <option key={j._id || j.id} value={j._id || j.id}>
                {j.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Applications Stream */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 w-full rounded-[12px]" />
          ))}
        </div>
      ) : applications.length === 0 ? (
        <EmptyState
          icon={<Users className="w-6 h-6 text-[#09090B]" strokeWidth={1.75} />}
          title="No applications match your criteria"
          description="Candidates who apply to your published job positions will appear here."
        />
      ) : (
        <div className="space-y-3">
          {applications.map((app) => {
            const job = app.jobId as Job;
            return (
              <Card
                key={app._id || app.id}
                className="rounded-[12px] border-[#E4E4E7] bg-[#FFFFFF] hover:border-[#D4D4D8] transition-colors"
              >
                <CardContent className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-[15px] font-semibold text-[#09090B]">
                        {app.candidateName}
                      </h3>
                      <Badge variant="outline" size="sm" className="capitalize">
                        {app.status}
                      </Badge>
                      <span className="text-xs text-[#52525B]">
                        applied for <strong className="font-medium text-[#09090B]">{job?.title || 'Job Opening'}</strong>
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#52525B]">
                      <span>{app.candidateEmail}</span>
                      {app.candidatePhone && <span>{app.candidatePhone}</span>}
                      <span>Exp: {app.experienceYears || 0} yrs</span>
                      <span>Submitted {new Date(app.submittedAt).toLocaleDateString()}</span>
                    </div>

                    {(app.skills || []).length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {(app.skills || []).slice(0, 5).map((s) => (
                          <span
                            key={s}
                            className="px-2 py-0.5 rounded-[6px] bg-[#F4F4F5] border border-[#E4E4E7] text-[11px] text-[#52525B]"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-2 shrink-0">
                    {typeof app.aiScore === 'number' && (
                      <span className="px-2.5 py-1 rounded-[6px] bg-[#F4F4F5] border border-[#E4E4E7] text-xs font-semibold text-[#09090B] tabular-nums">
                        {app.aiScore}% match
                      </span>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedApp(app)}
                      className="h-8 text-xs whitespace-nowrap"
                    >
                      <Eye className="w-3.5 h-3.5 mr-1.5 text-[#52525B]" strokeWidth={1.75} />
                      Review Application
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Detailed Application Review Modal */}
      <Dialog
        open={Boolean(selectedApp)}
        onClose={() => setSelectedApp(null)}
        title={selectedApp ? `Review Application: ${selectedApp.candidateName}` : ''}
        description="Candidate credentials, answers to custom application questions, and internal recruiter notes."
        maxWidth="2xl"
      >
        {selectedApp && (
          <div className="space-y-4 pt-1 max-h-[75vh] overflow-y-auto pr-1">
            <div className="p-3.5 rounded-[10px] bg-[#FAFAFA] border border-[#E4E4E7] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div>
                <div className="font-semibold text-[#09090B] text-sm">
                  {(selectedApp.jobId as Job)?.title}
                </div>
                <div className="text-[#52525B] mt-0.5">
                  {selectedApp.candidateEmail} · {selectedApp.candidatePhone || 'No phone'}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="font-medium text-[#52525B]">Stage:</span>
                <select
                  value={selectedApp.status}
                  disabled={updatingStage}
                  onChange={(e) => handleStageChange(e.target.value as ApplicationStage)}
                  className="bg-[#FFFFFF] border border-[#E4E4E7] rounded-[8px] px-2.5 py-1 text-xs text-[#09090B] font-medium focus:outline-none focus:border-[#09090B]"
                >
                  <option value="applied">Applied</option>
                  <option value="screening">Screening</option>
                  <option value="shortlisted">Shortlisted</option>
                  <option value="interview">Interview</option>
                  <option value="selected">Selected</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
            </div>

            <div className="p-3 rounded-[10px] bg-[#FAFAFA] border border-[#E4E4E7] flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#52525B]" strokeWidth={1.75} />
                <span className="font-medium text-[#09090B]">
                  Resume: {selectedApp.resumeFilename}
                </span>
              </div>
              {selectedApp.resumeUrl && (
                <a
                  href={selectedApp.resumeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#09090B] hover:underline font-medium flex items-center gap-1"
                >
                  View PDF <ExternalLink className="w-3 h-3" strokeWidth={1.75} />
                </a>
              )}
            </div>

            {(selectedApp.portfolioUrl || selectedApp.linkedInUrl || selectedApp.gitHubUrl) && (
              <div className="flex flex-wrap items-center gap-3 text-xs">
                {selectedApp.portfolioUrl && (
                  <a href={selectedApp.portfolioUrl} target="_blank" rel="noreferrer" className="text-[#09090B] underline">
                    Portfolio
                  </a>
                )}
                {selectedApp.linkedInUrl && (
                  <a href={selectedApp.linkedInUrl} target="_blank" rel="noreferrer" className="text-[#09090B] underline">
                    LinkedIn
                  </a>
                )}
                {selectedApp.gitHubUrl && (
                  <a href={selectedApp.gitHubUrl} target="_blank" rel="noreferrer" className="text-[#09090B] underline">
                    GitHub
                  </a>
                )}
              </div>
            )}

            {selectedApp.customAnswers && selectedApp.customAnswers.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-[#E4E4E7]">
                <h4 className="text-xs font-semibold text-[#09090B]">Custom Application Answers</h4>
                <div className="space-y-2">
                  {selectedApp.customAnswers.map((qa, i) => (
                    <div key={i} className="p-3 rounded-[8px] bg-[#FAFAFA] border border-[#E4E4E7] text-xs space-y-1">
                      <div className="text-[#52525B]">{qa.question}</div>
                      <div className="text-[#09090B] font-medium">
                        {typeof qa.answer === 'boolean' ? (qa.answer ? 'Yes' : 'No') : String(qa.answer)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-3 pt-2 border-t border-[#E4E4E7]">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#52525B]" strokeWidth={1.75} />
                <h4 className="text-xs font-semibold text-[#09090B]">
                  Internal Recruiter Notes (Confidential)
                </h4>
              </div>

              <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                {!selectedApp.internalNotes || selectedApp.internalNotes.length === 0 ? (
                  <div className="text-xs text-[#52525B]">
                    No notes recorded yet. Add your assessment below.
                  </div>
                ) : (
                  selectedApp.internalNotes.map((note, idx) => (
                    <div key={idx} className="p-2.5 rounded-[8px] bg-[#FAFAFA] border border-[#E4E4E7] text-xs space-y-0.5">
                      <div className="flex items-center justify-between text-[11px] text-[#52525B]">
                        <span className="font-medium text-[#09090B]">{note.authorName}</span>
                        <span>{new Date(note.createdAt).toLocaleString()}</span>
                      </div>
                      <p className="text-[#09090B]">{note.note}</p>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleAddNote} className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Add private evaluation notes..."
                  value={newNoteText}
                  onChange={(e) => setNewNoteText(e.target.value)}
                  className="flex-1 h-8 rounded-[8px] border border-[#E4E4E7] bg-[#FFFFFF] px-3 text-xs text-[#09090B] focus:outline-none focus:border-[#09090B]"
                />
                <Button size="sm" type="submit" loading={noteSaving} className="h-8 text-xs">
                  <Send className="w-3.5 h-3.5 mr-1" strokeWidth={1.75} />
                  Post Note
                </Button>
              </form>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
