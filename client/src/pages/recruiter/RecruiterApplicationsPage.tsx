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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Candidate Applications
            </h1>
            <Badge variant="default" size="sm">
              {counts.all || 0} Submissions
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Review incoming applicants, assess question responses, and collaborate via private notes.
          </p>
        </div>
      </div>

      {/* Status Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-border/60 pb-3">
        <div className="flex items-center gap-1 overflow-x-auto text-xs">
          {[
            { id: 'all', label: 'All', count: counts.all || 0 },
            { id: 'applied', label: 'Applied', count: counts.applied || 0 },
            { id: 'screening', label: 'Screening', count: counts.screening || 0 },
            { id: 'shortlisted', label: 'Shortlisted', count: counts.shortlisted || 0 },
            { id: 'interview', label: 'Interview', count: counts.interview || 0 },
            { id: 'selected', label: 'Selected', count: counts.selected || 0 },
            { id: 'rejected', label: 'Rejected', count: counts.rejected || 0 },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedStatus(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition ${
                selectedStatus === tab.id
                  ? 'bg-secondary text-foreground font-semibold shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <span>{tab.label}</span>
              <span className="text-[10px] font-mono opacity-60">({tab.count})</span>
            </button>
          ))}
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search candidate name, email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-1 rounded-lg border border-border/80 bg-secondary/30 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary w-48 sm:w-56"
            />
          </div>

          <select
            value={selectedJobId}
            onChange={(e) => setSelectedJobId(e.target.value)}
            className="px-2.5 py-1 rounded-lg border border-border/80 bg-secondary/30 text-xs text-foreground focus:outline-none max-w-[200px] truncate"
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
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))}
        </div>
      ) : applications.length === 0 ? (
        <EmptyState
          icon={<Users className="w-6 h-6 text-primary" />}
          title="No applications match your criteria"
          description="Candidates who apply to your published job positions will arrive in this real-time stream."
        />
      ) : (
        <div className="space-y-3">
          {applications.map((app) => {
            const job = app.jobId as Job;
            return (
              <Card key={app._id || app.id} className="hover:border-primary/40 transition">
                <CardContent className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex items-center gap-2.5">
                      <h3 className="text-base font-bold text-foreground">
                        {app.candidateName}
                      </h3>
                      <Badge
                        variant={
                          app.status === 'selected'
                            ? 'success'
                            : app.status === 'interview'
                            ? 'purple'
                            : app.status === 'shortlisted'
                            ? 'cyan'
                            : app.status === 'rejected'
                            ? 'destructive'
                            : 'secondary'
                        }
                        size="sm"
                        className="capitalize"
                      >
                        {app.status}
                      </Badge>
                      <span className="text-xs font-medium text-muted-foreground">
                        applied for <strong className="text-foreground">{job?.title || 'Job Opening'}</strong>
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                      <span className="font-mono">{app.candidateEmail}</span>
                      {app.candidatePhone && <span>{app.candidatePhone}</span>}
                      <span className="font-mono">
                        Exp: {app.experienceYears || 0} yrs
                      </span>
                      <span className="font-mono text-[11px]">
                        Submitted {new Date(app.submittedAt).toLocaleDateString()}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {(app.skills || []).slice(0, 5).map((s) => (
                        <span
                          key={s}
                          className="px-2 py-0.5 rounded-md bg-secondary text-[11px] font-mono text-muted-foreground"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedApp(app)}
                      leftIcon={<Eye className="w-3.5 h-3.5" />}
                    >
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
            {/* Header / Stage changer */}
            <div className="p-3.5 rounded-xl bg-secondary/50 border border-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div>
                <div className="font-bold text-foreground text-sm">
                  {(selectedApp.jobId as Job)?.title}
                </div>
                <div className="text-muted-foreground font-mono mt-0.5">
                  {selectedApp.candidateEmail} &bull; {selectedApp.candidatePhone || 'No phone'}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="font-semibold text-muted-foreground">Stage:</span>
                <select
                  value={selectedApp.status}
                  disabled={updatingStage}
                  onChange={(e) => handleStageChange(e.target.value as ApplicationStage)}
                  className="bg-card border border-border/80 rounded-lg px-2.5 py-1 text-xs text-foreground font-semibold focus:outline-none"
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

            {/* Resume Document Link */}
            <div className="p-3 rounded-xl bg-primary/5 border border-primary/20 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2.5">
                <FileText className="w-4 h-4 text-primary" />
                <span className="font-semibold text-foreground">
                  Resume: {selectedApp.resumeFilename}
                </span>
              </div>
              {selectedApp.resumeUrl && (
                <a
                  href={selectedApp.resumeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary hover:underline font-semibold flex items-center gap-1"
                >
                  Download / View PDF <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            {/* Professional Links */}
            {(selectedApp.portfolioUrl || selectedApp.linkedInUrl || selectedApp.gitHubUrl) && (
              <div className="flex flex-wrap items-center gap-3 text-xs">
                {selectedApp.portfolioUrl && (
                  <a href={selectedApp.portfolioUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline flex items-center gap-1">
                    Portfolio
                  </a>
                )}
                {selectedApp.linkedInUrl && (
                  <a href={selectedApp.linkedInUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline flex items-center gap-1">
                    LinkedIn
                  </a>
                )}
                {selectedApp.gitHubUrl && (
                  <a href={selectedApp.gitHubUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline flex items-center gap-1">
                    GitHub
                  </a>
                )}
              </div>
            )}

            {/* Role-Specific Question Answers */}
            {selectedApp.customAnswers && selectedApp.customAnswers.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-border/40">
                <h4 className="text-xs font-bold text-foreground">
                  Custom Application Answers
                </h4>
                <div className="space-y-2">
                  {selectedApp.customAnswers.map((qa, i) => (
                    <div key={i} className="p-3 rounded-xl bg-card border border-border/80 text-xs space-y-1">
                      <div className="text-muted-foreground font-medium">{qa.question}</div>
                      <div className="text-foreground font-semibold">
                        {typeof qa.answer === 'boolean'
                          ? qa.answer ? 'Yes' : 'No'
                          : String(qa.answer)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Internal Recruiter Notes (Confidential) */}
            <div className="space-y-3 pt-2 border-t border-border/40">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#111111]" />
                <h4 className="text-xs font-bold text-foreground">
                  Internal Recruiter Notes (Confidential)
                </h4>
              </div>

              {/* Existing Notes list */}
              <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                {(!selectedApp.internalNotes || selectedApp.internalNotes.length === 0) ? (
                  <div className="text-[11px] text-muted-foreground italic">
                    No notes recorded yet. Add your assessment below.
                  </div>
                ) : (
                  selectedApp.internalNotes.map((note, idx) => (
                    <div key={idx} className="p-2.5 rounded-lg bg-secondary/40 border border-border/60 text-xs space-y-0.5">
                      <div className="flex items-center justify-between text-[10px] text-muted-foreground font-mono">
                        <span className="font-semibold text-foreground">{note.authorName}</span>
                        <span>{new Date(note.createdAt).toLocaleString()}</span>
                      </div>
                      <p className="text-foreground">{note.note}</p>
                    </div>
                  ))
                )}
              </div>

              {/* Add Note Form */}
              <form onSubmit={handleAddNote} className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Add private evaluation notes..."
                  value={newNoteText}
                  onChange={(e) => setNewNoteText(e.target.value)}
                  className="flex-1 rounded-lg border border-border/80 bg-secondary/30 px-3 py-1.5 text-xs text-foreground focus:outline-none focus:border-primary"
                />
                <Button size="sm" type="submit" loading={noteSaving} leftIcon={<Send className="w-3.5 h-3.5" />}>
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
