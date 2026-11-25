import { useState, useEffect, useCallback } from 'react';
import {
  FileCheck2,
  Building2,
  MapPin,
  Clock,
  FileText,
  AlertCircle,
  Eye,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { api } from '@/services/api';
import { Application, Job, Workspace } from '@/types';

export function MyApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [withdrawAppId, setWithdrawAppId] = useState<string | null>(null);

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/applications/my');
      if (res.data.success) {
        setApplications(res.data.data.applications);
      }
    } catch (err) {
      console.error('Error fetching applications:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const handleWithdraw = async (applicationId: string) => {
    try {
      await api.post(`/applications/my/${applicationId}/withdraw`);
      setWithdrawAppId(null);
      await fetchApplications();
    } catch (err) {
      alert((err as Error).message || 'Failed to withdraw application');
    }
  };

  const stages = [
    { key: 'applied', label: 'Applied' },
    { key: 'screening', label: 'Screening' },
    { key: 'shortlisted', label: 'Shortlisted' },
    { key: 'interview', label: 'Interview' },
    { key: 'selected', label: 'Selected' },
  ];

  const getStageIndex = (status: string) => {
    switch (status) {
      case 'applied':
        return 0;
      case 'screening':
        return 1;
      case 'shortlisted':
        return 2;
      case 'interview':
        return 3;
      case 'selected':
        return 4;
      default:
        return -1;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            My Job Applications
          </h1>
          <Badge variant="cyan" size="sm">
            {applications.length} Submitted
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          Track real-time hiring progress, stage transitions, and submitted documents.
        </p>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 w-full rounded-2xl" />
          ))}
        </div>
      ) : applications.length === 0 ? (
        <EmptyState
          icon={<FileCheck2 className="w-6 h-6 text-primary" />}
          title="No applications submitted yet"
          description="Explore verified open positions on our job board and apply with instant AI match verification."
          actionLabel="Find Jobs"
          onAction={() => window.location.assign('/applicant/jobs')}
        />
      ) : (
        <div className="space-y-4">
          {applications.map((app) => {
            const job = app.jobId as Job;
            const ws = app.workspaceId as Workspace;
            const currentStageIdx = getStageIndex(app.status);
            const isRejected = app.status === 'rejected';
            const isWithdrawn = app.status === 'withdrawn';

            return (
              <Card key={app._id || app.id} className="hover:border-primary/40 transition">
                <CardContent className="p-5 space-y-4">
                  {/* Top: Job & Company info */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-foreground">
                          {job?.title || 'Position'}
                        </h3>
                        <Badge
                          variant={
                            app.status === 'selected'
                              ? 'success'
                              : app.status === 'interview'
                              ? 'purple'
                              : app.status === 'shortlisted'
                              ? 'cyan'
                              : app.status === 'rejected' || app.status === 'withdrawn'
                              ? 'destructive'
                              : 'default'
                          }
                          size="sm"
                          className="capitalize"
                        >
                          {app.status}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground mt-1">
                        <span className="flex items-center gap-1 font-semibold text-foreground">
                          <Building2 className="w-3.5 h-3.5 text-primary" /> {ws?.companyName || 'Company'}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" /> {job?.location}
                        </span>
                        <span className="flex items-center gap-1 font-mono text-[11px]">
                          <Clock className="w-3.5 h-3.5" /> Submitted {new Date(app.submittedAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        leftIcon={<Eye className="w-3.5 h-3.5" />}
                        onClick={() => setSelectedApp(app)}
                      >
                        View Details
                      </Button>

                      {app.status !== 'withdrawn' && app.status !== 'selected' && app.status !== 'rejected' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setWithdrawAppId(app._id || app.id)}
                          className="text-xs text-muted-foreground hover:text-rose-400"
                        >
                          Withdraw
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Stage Timeline Tracker Bar */}
                  {!isWithdrawn && !isRejected ? (
                    <div className="pt-2">
                      <div className="flex items-center justify-between text-[11px] mb-2 font-medium">
                        {stages.map((stage, idx) => {
                          const isDone = idx <= currentStageIdx;
                          const isCurrent = idx === currentStageIdx;
                          return (
                            <div
                              key={stage.key}
                              className={`flex items-center gap-1 ${
                                isCurrent
                                  ? 'text-primary font-bold'
                                  : isDone
                                  ? 'text-foreground'
                                  : 'text-muted-foreground opacity-60'
                              }`}
                            >
                              <span
                                className={`w-2 h-2 rounded-full ${
                                  isCurrent
                                    ? 'bg-primary ring-4 ring-primary/20'
                                    : isDone
                                    ? 'bg-emerald-400'
                                    : 'bg-secondary'
                                }`}
                              />
                              <span className="hidden sm:inline">{stage.label}</span>
                            </div>
                          );
                        })}
                      </div>

                      {/* Progress bar line */}
                      <div className="w-full h-1.5 rounded-full bg-secondary overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-400 to-[#FF6B02] transition-all duration-300"
                          style={{
                            width: `${Math.min(100, Math.max(10, ((currentStageIdx + 1) / stages.length) * 100))}%`,
                          }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="p-2.5 rounded-xl bg-destructive/10 text-xs text-destructive flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>
                        {isWithdrawn
                          ? 'You withdrew this application.'
                          : 'Position closed. Thank you for your interest.'}
                      </span>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Details Dialog */}
      <Dialog
        open={Boolean(selectedApp)}
        onClose={() => setSelectedApp(null)}
        title="Application Details"
        description="Review your submitted credentials and application questions."
        maxWidth="lg"
      >
        {selectedApp && (
          <div className="space-y-4 pt-2 text-xs">
            <div className="p-3 rounded-xl bg-secondary/40 border border-border/60 space-y-2">
              <div className="font-semibold text-foreground text-sm">
                {(selectedApp.jobId as Job)?.title}
              </div>
              <div className="text-muted-foreground flex items-center gap-3">
                <span>Resume: <strong>{selectedApp.resumeFilename}</strong></span>
                {selectedApp.resumeUrl && (
                  <a
                    href={selectedApp.resumeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary hover:underline flex items-center gap-1"
                  >
                    <FileText className="w-3.5 h-3.5" /> Download Document
                  </a>
                )}
              </div>
            </div>

            {selectedApp.customAnswers && selectedApp.customAnswers.length > 0 && (
              <div className="space-y-2">
                <div className="font-bold text-foreground">Role Question Answers:</div>
                {selectedApp.customAnswers.map((qa, i) => (
                  <div key={i} className="p-2.5 rounded-lg bg-card border border-border/80 space-y-1">
                    <div className="text-muted-foreground font-medium">{qa.question}</div>
                    <div className="text-foreground font-semibold">
                      {typeof qa.answer === 'boolean'
                        ? qa.answer
                          ? 'Yes'
                          : 'No'
                        : String(qa.answer)}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2 pt-2 border-t border-border/40">
              <div className="font-bold text-foreground">Status Activity Timeline:</div>
              <div className="space-y-1.5 font-mono text-[11px]">
                {selectedApp.statusTimeline?.map((item, i) => (
                  <div key={i} className="flex items-center justify-between text-muted-foreground">
                    <span className="capitalize text-foreground font-semibold">
                      • {item.stage}: {item.note}
                    </span>
                    <span>{new Date(item.timestamp).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Dialog>

      {/* Withdraw Dialog */}
      <Dialog
        open={Boolean(withdrawAppId)}
        onClose={() => setWithdrawAppId(null)}
        title="Withdraw Application?"
        description="Are you sure you want to withdraw this application? The hiring team will be notified."
        maxWidth="sm"
      >
        <div className="flex items-center justify-end gap-2 pt-3">
          <Button variant="outline" size="sm" onClick={() => setWithdrawAppId(null)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => withdrawAppId && handleWithdraw(withdrawAppId)}
          >
            Confirm Withdrawal
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
