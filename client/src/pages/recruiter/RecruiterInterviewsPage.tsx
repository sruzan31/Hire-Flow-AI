import React, { useState, useEffect, useCallback } from 'react';
import {
  Calendar as CalendarIcon,
  Video,
  Search,
  Plus,
  Award,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { api } from '@/services/api';
import {
  Job,
  Interview,
  InterviewRoundType,
  InterviewRecommendation,
  User as UserType,
} from '@/types';

export function RecruiterInterviewsPage() {
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [teamMembers, setTeamMembers] = useState<UserType[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters
  const [selectedJobId, setSelectedJobId] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedRound, setSelectedRound] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Schedule Interview Modal
  const [isScheduleOpen, setIsScheduleOpen] = useState<boolean>(false);
  const [scheduleJobId, setScheduleJobId] = useState<string>('');
  const [jobCandidates, setJobCandidates] = useState<any[]>([]);
  const [scheduleAppId, setScheduleAppId] = useState<string>('');
  const [scheduleTitle, setScheduleTitle] = useState<string>('Technical Round 1');
  const [scheduleRoundType, setScheduleRoundType] = useState<InterviewRoundType>('technical');
  const [scheduleDateTime, setScheduleDateTime] = useState<string>('');
  const [scheduleDuration, setScheduleDuration] = useState<number>(45);
  const [scheduleMeetingLink, setScheduleMeetingLink] = useState<string>('');
  const [scheduleInstructions, setScheduleInstructions] = useState<string>('');
  const [selectedInterviewerIds, setSelectedInterviewerIds] = useState<string[]>([]);
  const [scheduling, setScheduling] = useState<boolean>(false);

  // Reschedule Modal
  const [rescheduleTarget, setRescheduleTarget] = useState<Interview | null>(null);
  const [rescheduleDateTime, setRescheduleDateTime] = useState<string>('');
  const [rescheduleDuration, setRescheduleDuration] = useState<number>(45);
  const [rescheduling, setRescheduling] = useState<boolean>(false);

  // Cancel Modal
  const [cancelTarget, setCancelTarget] = useState<Interview | null>(null);
  const [cancelReason, setCancelReason] = useState<string>('');
  const [cancelling, setCancelling] = useState<boolean>(false);

  // Feedback Scoring Drawer
  const [feedbackTarget, setFeedbackTarget] = useState<Interview | null>(null);
  const [techRating, setTechRating] = useState<number>(4);
  const [commRating, setCommRating] = useState<number>(4);
  const [roleRating, setRoleRating] = useState<number>(4);
  const [strengthInput, setStrengthInput] = useState<string>('');
  const [strengthsList, setStrengthsList] = useState<string[]>([]);
  const [concernInput, setConcernInput] = useState<string>('');
  const [concernsList, setConcernsList] = useState<string[]>([]);
  const [writtenFeedback, setWrittenFeedback] = useState<string>('');
  const [recommendation, setRecommendation] = useState<InterviewRecommendation>('hire');
  const [submittingFeedback, setSubmittingFeedback] = useState<boolean>(false);

  // Final Outcome Modal
  const [outcomeTarget, setOutcomeTarget] = useState<Interview | null>(null);
  const [finalDecision, setFinalDecision] = useState<'passed' | 'failed' | 'on_hold'>('passed');
  const [outcomeNote, setOutcomeNote] = useState<string>('');
  const [savingOutcome, setSavingOutcome] = useState<boolean>(false);

  // 1. Fetch Metadata (Jobs and Team Members)
  useEffect(() => {
    const fetchMetadata = async () => {
      try {
        const [jobsRes, teamRes] = await Promise.all([
          api.get('/jobs'),
          api.get('/workspaces/members').catch(() => ({ data: { success: false } })),
        ]);
        if (jobsRes.data.success) {
          const fetchedJobs = jobsRes.data.data.jobs || [];
          setJobs(fetchedJobs);
          if (fetchedJobs.length > 0) {
            setScheduleJobId(fetchedJobs[0]._id || fetchedJobs[0].id);
          }
        }
        if (teamRes.data.success) {
          const members = (teamRes.data.data.members || []).map((m: any) => m.userId || m);
          setTeamMembers(members);
        }
      } catch (err) {
        console.error('Failed to load interview metadata:', err);
      }
    };
    fetchMetadata();
  }, []);

  // 2. Fetch Candidates when scheduleJobId changes
  useEffect(() => {
    if (!scheduleJobId) return;
    const fetchJobCandidates = async () => {
      try {
        const res = await api.get('/candidates', { params: { jobId: scheduleJobId } });
        if (res.data.success) {
          const candList = res.data.data.candidates || [];
          setJobCandidates(candList);
          if (candList.length > 0) {
            setScheduleAppId(candList[0]._id);
          } else {
            setScheduleAppId('');
          }
        }
      } catch (err) {
        console.error('Failed to fetch job candidates:', err);
      }
    };
    fetchJobCandidates();
  }, [scheduleJobId]);

  // 3. Fetch Interviews
  const fetchInterviews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/interviews', {
        params: {
          jobId: selectedJobId !== 'all' ? selectedJobId : undefined,
          status: selectedStatus !== 'all' ? selectedStatus : undefined,
          roundType: selectedRound !== 'all' ? selectedRound : undefined,
          search: searchQuery || undefined,
        },
      });
      if (res.data.success) {
        setInterviews(res.data.data || []);
      }
    } catch (err) {
      console.error('Failed to fetch interviews:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedJobId, selectedStatus, selectedRound, searchQuery]);

  useEffect(() => {
    fetchInterviews();
  }, [fetchInterviews]);

  // 4. Handle Schedule Submit
  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduleAppId || !scheduleDateTime) return;
    setScheduling(true);

    const interviewersPayload = teamMembers
      .filter((m) => selectedInterviewerIds.includes(m.id || (m as any)._id))
      .map((m) => ({
        userId: m.id || (m as any)._id,
        name: m.name,
        email: m.email,
      }));

    // Fallback if none selected: assign first team member or current recruiter
    if (interviewersPayload.length === 0 && teamMembers.length > 0) {
      interviewersPayload.push({
        userId: teamMembers[0].id || (teamMembers[0] as any)._id,
        name: teamMembers[0].name,
        email: teamMembers[0].email,
      });
    }

    try {
      const res = await api.post('/interviews/schedule', {
        applicationId: scheduleAppId,
        title: scheduleTitle,
        roundType: scheduleRoundType,
        scheduledAt: scheduleDateTime,
        durationMinutes: scheduleDuration,
        meetingLink: scheduleMeetingLink || undefined,
        instructions: scheduleInstructions,
        interviewers: interviewersPayload,
      });

      if (res.data.success) {
        setIsScheduleOpen(false);
        fetchInterviews();
      }
    } catch (err) {
      console.error('Scheduling error:', err);
    } finally {
      setScheduling(false);
    }
  };

  // 5. Handle Reschedule Submit
  const handleRescheduleSubmit = async () => {
    if (!rescheduleTarget || !rescheduleDateTime) return;
    setRescheduling(true);
    try {
      const res = await api.patch(`/interviews/${rescheduleTarget._id}/reschedule`, {
        scheduledAt: rescheduleDateTime,
        durationMinutes: rescheduleDuration,
      });
      if (res.data.success) {
        setRescheduleTarget(null);
        fetchInterviews();
      }
    } catch (err) {
      console.error('Reschedule error:', err);
    } finally {
      setRescheduling(false);
    }
  };

  // 6. Handle Cancel Submit
  const handleCancelSubmit = async () => {
    if (!cancelTarget || !cancelReason.trim()) return;
    setCancelling(true);
    try {
      const res = await api.patch(`/interviews/${cancelTarget._id}/cancel`, {
        reason: cancelReason.trim(),
      });
      if (res.data.success) {
        setCancelTarget(null);
        fetchInterviews();
      }
    } catch (err) {
      console.error('Cancel error:', err);
    } finally {
      setCancelling(false);
    }
  };

  // 7. Handle Feedback Submit
  const handleFeedbackSubmit = async () => {
    if (!feedbackTarget || !writtenFeedback.trim()) return;
    setSubmittingFeedback(true);
    try {
      const res = await api.post(`/interviews/${feedbackTarget._id}/feedback`, {
        ratings: {
          technicalSkills: techRating,
          communication: commRating,
          roleSuitability: roleRating,
        },
        strengths: strengthsList,
        concerns: concernsList,
        writtenFeedback: writtenFeedback.trim(),
        recommendation,
      });

      if (res.data.success) {
        setFeedbackTarget(null);
        setWrittenFeedback('');
        setStrengthsList([]);
        setConcernsList([]);
        fetchInterviews();
      }
    } catch (err) {
      console.error('Submit feedback error:', err);
    } finally {
      setSubmittingFeedback(false);
    }
  };

  // 8. Handle Record Final Outcome Submit
  const handleOutcomeSubmit = async () => {
    if (!outcomeTarget) return;
    setSavingOutcome(true);
    try {
      const res = await api.patch(`/interviews/${outcomeTarget._id}/final-outcome`, {
        outcome: finalDecision,
        note: outcomeNote.trim(),
        updateStage: true,
        sendEmailNotification: true,
      });

      if (res.data.success) {
        setOutcomeTarget(null);
        setOutcomeNote('');
        fetchInterviews();
      }
    } catch (err) {
      console.error('Outcome recording error:', err);
    } finally {
      setSavingOutcome(false);
    }
  };

  // Helper metrics
  const upcomingCount = interviews.filter((i) => i.status === 'scheduled' || i.status === 'rescheduled').length;
  const completedCount = interviews.filter((i) => i.status === 'completed').length;
  const pendingFeedbackCount = interviews.filter(
    (i) => i.status === 'scheduled' && new Date(i.scheduledAt) < new Date() && i.feedback.length === 0
  ).length;

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#292532] pb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#F5F3F7]">Interview Management</h1>
          <p className="text-sm text-[#77717F] mt-1">
            Schedule candidate rounds, assign interviewers, dispatch Google Meet links, score competencies, and track outcomes.
          </p>
        </div>

        <Button
          onClick={() => setIsScheduleOpen(true)}
          className="bg-[#FF6B02] hover:bg-[#FF6B02]/90 text-[#020108] font-bold text-xs shadow-lg shadow-[#FF6B02]/20"
        >
          <Plus className="w-4 h-4 mr-1.5" />
          Schedule Interview
        </Button>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-[#0D0B14] border border-[#292532]">
          <span className="text-xs text-[#77717F] uppercase tracking-wider font-medium">Upcoming Interviews</span>
          <div className="text-2xl font-bold text-[#F5F3F7] mt-1">{upcomingCount}</div>
        </div>
        <div className="p-4 rounded-xl bg-[#0D0B14] border border-[#292532]">
          <span className="text-xs text-[#77717F] uppercase tracking-wider font-medium">Completed</span>
          <div className="text-2xl font-bold text-[#FF6B02] mt-1">{completedCount}</div>
        </div>
        <div className="p-4 rounded-xl bg-[#0D0B14] border border-[#292532]">
          <span className="text-xs text-[#77717F] uppercase tracking-wider font-medium">Pending Feedback</span>
          <div className="text-2xl font-bold text-amber-400 mt-1">{pendingFeedbackCount}</div>
        </div>
        <div className="p-4 rounded-xl bg-[#0D0B14] border border-[#292532]">
          <span className="text-xs text-[#77717F] uppercase tracking-wider font-medium">Total Rounds</span>
          <div className="text-2xl font-bold text-[#F5F3F7] mt-1">{interviews.length}</div>
        </div>
      </div>

      {/* Filters Ribbon */}
      <div className="bg-[#0D0B14] p-3 rounded-xl border border-[#292532] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-60">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#77717F]" />
            <input
              type="text"
              placeholder="Search candidate, round..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#17141F] border border-[#292532] rounded-lg text-[#F5F3F7] placeholder-[#77717F] focus:outline-none focus:border-[#FF6B02]"
            />
          </div>

          <select
            value={selectedJobId}
            onChange={(e) => setSelectedJobId(e.target.value)}
            className="h-8 rounded-lg bg-[#17141F] border border-[#292532] text-xs text-[#F5F3F7] px-2.5 py-1 focus:outline-none focus:border-[#FF6B02]"
          >
            <option value="all">All Jobs</option>
            {jobs.map((j) => (
              <option key={j._id || j.id} value={j._id || j.id}>
                {j.title}
              </option>
            ))}
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="h-8 rounded-lg bg-[#17141F] border border-[#292532] text-xs text-[#F5F3F7] px-2.5 py-1 focus:outline-none focus:border-[#FF6B02]"
          >
            <option value="all">All Statuses</option>
            <option value="scheduled">Scheduled</option>
            <option value="rescheduled">Rescheduled</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <select
            value={selectedRound}
            onChange={(e) => setSelectedRound(e.target.value)}
            className="h-8 rounded-lg bg-[#17141F] border border-[#292532] text-xs text-[#F5F3F7] px-2.5 py-1 focus:outline-none focus:border-[#FF6B02]"
          >
            <option value="all">All Round Types</option>
            <option value="technical">Technical</option>
            <option value="screening">Screening</option>
            <option value="behavioral">Behavioral</option>
            <option value="system_design">System Design</option>
            <option value="culture_fit">Culture Fit</option>
            <option value="executive">Executive</option>
          </select>
        </div>
      </div>

      {/* Interviews Stream */}
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full rounded-xl bg-[#17141F]" />
          <Skeleton className="h-20 w-full rounded-xl bg-[#17141F]" />
          <Skeleton className="h-20 w-full rounded-xl bg-[#17141F]" />
        </div>
      ) : interviews.length === 0 ? (
        <EmptyState
          icon={<CalendarIcon className="w-6 h-6 text-[#FF6B02]" />}
          title="No interviews scheduled"
          description="Schedule interview rounds for your candidates to coordinate Google Meet rooms, evaluate competencies, and collect interviewer feedback."
        />
      ) : (
        <div className="space-y-3">
          {interviews.map((item) => {
            const cand = item.applicationId;
            const isCompleted = item.status === 'completed';
            const isCancelled = item.status === 'cancelled';

            return (
              <div
                key={item._id}
                className="p-4 rounded-xl bg-[#0D0B14] border border-[#292532] hover:border-[#FF6B02]/40 transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
              >
                {/* Left: Round & Candidate Info */}
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-[#F5F3F7]">{item.title}</span>
                    <Badge className="bg-[#17141F] text-[#FF6B02] border-[#292532] text-[10px] uppercase font-semibold">
                      {item.roundType.replace('_', ' ')}
                    </Badge>
                    <Badge
                      className={`text-[10px] uppercase font-semibold capitalize ${
                        isCompleted
                          ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                          : isCancelled
                          ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                          : 'bg-[#17141F] text-[#F5F3F7] border-[#292532]'
                      }`}
                    >
                      {item.status}
                    </Badge>
                  </div>

                  <div className="text-xs text-[#77717F] flex flex-wrap items-center gap-4">
                    <span className="text-[#F5F3F7] font-medium">👤 {cand?.candidateName || 'Candidate'}</span>
                    <span>💼 {item.jobId?.title}</span>
                    <span>
                      📅 {new Date(item.scheduledAt).toLocaleDateString()} at{' '}
                      {new Date(item.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ({item.durationMinutes}m)
                    </span>
                    <span>
                      👥 {item.interviewers?.map((i) => i.name).join(', ') || 'No interviewer assigned'}
                    </span>
                  </div>

                  {item.finalOutcome && (
                    <div className="text-[11px] font-semibold text-emerald-400 pt-1">
                      Final Decision: {item.finalOutcome.toUpperCase()}
                      {item.finalOutcomeNote && <span className="text-[#77717F] font-normal ml-1">• {item.finalOutcomeNote}</span>}
                    </div>
                  )}
                </div>

                {/* Right: Actions */}
                <div className="flex flex-wrap items-center gap-2">
                  {/* Google Meet Link */}
                  {!isCancelled && (
                    <a
                      href={item.meetingLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs bg-[#FF6B02] text-[#020108] font-bold px-3 py-1.5 rounded-lg shadow-sm hover:bg-[#FF6B02]/90 transition-colors"
                    >
                      <Video className="w-3.5 h-3.5" />
                      Join Meet
                    </a>
                  )}

                  {/* Feedback Drawer Trigger */}
                  {!isCancelled && (
                    <Button
                      size="sm"
                      onClick={() => setFeedbackTarget(item)}
                      className="bg-[#17141F] hover:bg-[#292532] text-[#F5F3F7] border border-[#292532] text-xs h-8"
                    >
                      <Award className="w-3.5 h-3.5 mr-1 text-[#FF6B02]" />
                      Feedback ({item.feedback?.length || 0})
                    </Button>
                  )}

                  {/* Record Final Outcome Trigger */}
                  {!isCancelled && (
                    <Button
                      size="sm"
                      onClick={() => setOutcomeTarget(item)}
                      className="bg-[#17141F] hover:bg-[#292532] text-[#F5F3F7] border border-[#292532] text-xs h-8"
                    >
                      Outcome
                    </Button>
                  )}

                  {/* Reschedule Button */}
                  {!isCompleted && !isCancelled && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setRescheduleTarget(item);
                        setRescheduleDuration(item.durationMinutes);
                      }}
                      className="text-[#77717F] hover:text-[#F5F3F7] text-xs h-8"
                    >
                      Reschedule
                    </Button>
                  )}

                  {/* Cancel Button */}
                  {!isCompleted && !isCancelled && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setCancelTarget(item)}
                      className="text-rose-400 hover:text-rose-300 text-xs h-8"
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* SCHEDULE INTERVIEW MODAL */}
      <Dialog
        open={isScheduleOpen}
        onClose={() => setIsScheduleOpen(false)}
        maxWidth="lg"
        className="max-w-2xl bg-[#0D0B14] border-[#292532] text-[#F5F3F7]"
      >
        <form onSubmit={handleScheduleSubmit} className="space-y-4 max-h-[85vh] overflow-y-auto pr-1">
          <div className="border-b border-[#292532] pb-3">
            <h2 className="text-lg font-bold text-[#F5F3F7]">Schedule Interview Round</h2>
            <p className="text-xs text-[#77717F] mt-0.5">
              Set up candidate round, assign team interviewers, and generate an integrated Google Meet session.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Job Opening */}
            <div>
              <label className="text-xs font-medium text-[#77717F]">Job Opening</label>
              <select
                value={scheduleJobId}
                onChange={(e) => setScheduleJobId(e.target.value)}
                className="w-full mt-1 bg-[#17141F] border border-[#292532] rounded-lg px-2.5 py-1.5 text-xs text-[#F5F3F7] focus:outline-none focus:border-[#FF6B02]"
              >
                {jobs.map((j) => (
                  <option key={j._id || j.id} value={j._id || j.id}>
                    {j.title}
                  </option>
                ))}
              </select>
            </div>

            {/* Candidate */}
            <div>
              <label className="text-xs font-medium text-[#77717F]">Candidate</label>
              <select
                value={scheduleAppId}
                onChange={(e) => setScheduleAppId(e.target.value)}
                className="w-full mt-1 bg-[#17141F] border border-[#292532] rounded-lg px-2.5 py-1.5 text-xs text-[#F5F3F7] focus:outline-none focus:border-[#FF6B02]"
              >
                {jobCandidates.length === 0 ? (
                  <option value="">No applicants found for this job</option>
                ) : (
                  jobCandidates.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.candidateName} ({c.candidateEmail})
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Title */}
            <div>
              <label className="text-xs font-medium text-[#77717F]">Round Title</label>
              <input
                type="text"
                value={scheduleTitle}
                onChange={(e) => setScheduleTitle(e.target.value)}
                className="w-full mt-1 bg-[#17141F] border border-[#292532] rounded-lg px-2.5 py-1.5 text-xs text-[#F5F3F7] focus:outline-none focus:border-[#FF6B02]"
              />
            </div>

            {/* Round Type */}
            <div>
              <label className="text-xs font-medium text-[#77717F]">Round Type</label>
              <select
                value={scheduleRoundType}
                onChange={(e) => setScheduleRoundType(e.target.value as InterviewRoundType)}
                className="w-full mt-1 bg-[#17141F] border border-[#292532] rounded-lg px-2.5 py-1.5 text-xs text-[#F5F3F7] focus:outline-none focus:border-[#FF6B02]"
              >
                <option value="technical">Technical Coding / Architecture</option>
                <option value="screening">Recruiter Screening</option>
                <option value="system_design">System Design</option>
                <option value="behavioral">Behavioral & Values</option>
                <option value="culture_fit">Culture & Team Fit</option>
                <option value="executive">Executive / Leadership</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Date & Time */}
            <div>
              <label className="text-xs font-medium text-[#77717F]">Date & Time</label>
              <input
                type="datetime-local"
                value={scheduleDateTime}
                onChange={(e) => setScheduleDateTime(e.target.value)}
                required
                className="w-full mt-1 bg-[#17141F] border border-[#292532] rounded-lg px-2.5 py-1.5 text-xs text-[#F5F3F7] focus:outline-none focus:border-[#FF6B02]"
              />
            </div>

            {/* Duration */}
            <div>
              <label className="text-xs font-medium text-[#77717F]">Duration (Minutes)</label>
              <select
                value={scheduleDuration}
                onChange={(e) => setScheduleDuration(parseInt(e.target.value, 10))}
                className="w-full mt-1 bg-[#17141F] border border-[#292532] rounded-lg px-2.5 py-1.5 text-xs text-[#F5F3F7] focus:outline-none focus:border-[#FF6B02]"
              >
                <option value="30">30 minutes</option>
                <option value="45">45 minutes</option>
                <option value="60">60 minutes</option>
                <option value="90">90 minutes</option>
              </select>
            </div>
          </div>

          {/* Interviewers Select */}
          <div>
            <label className="text-xs font-medium text-[#77717F]">Select Interviewers</label>
            <div className="flex flex-wrap gap-2 mt-1">
              {teamMembers.map((m) => {
                const id = m.id || (m as any)._id;
                const isSelected = selectedInterviewerIds.includes(id);
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setSelectedInterviewerIds((prev) =>
                        isSelected ? prev.filter((item) => item !== id) : [...prev, id]
                      );
                    }}
                    className={`text-xs px-2.5 py-1 rounded-lg border transition-colors ${
                      isSelected
                        ? 'bg-[#FF6B02] text-[#020108] font-bold border-[#FF6B02]'
                        : 'bg-[#17141F] text-[#77717F] border-[#292532] hover:text-[#F5F3F7]'
                    }`}
                  >
                    {m.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Meeting Link & Instructions */}
          <div>
            <label className="text-xs font-medium text-[#77717F]">Custom Meeting Link (Leave empty to auto-generate Google Meet)</label>
            <input
              type="text"
              placeholder="https://meet.google.com/..."
              value={scheduleMeetingLink}
              onChange={(e) => setScheduleMeetingLink(e.target.value)}
              className="w-full mt-1 bg-[#17141F] border border-[#292532] rounded-lg px-2.5 py-1.5 text-xs text-[#F5F3F7] focus:outline-none focus:border-[#FF6B02]"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-[#77717F]">Instructions for Candidate</label>
            <textarea
              rows={2}
              placeholder="Please have your camera ready, and prepare a development environment..."
              value={scheduleInstructions}
              onChange={(e) => setScheduleInstructions(e.target.value)}
              className="w-full mt-1 bg-[#17141F] border border-[#292532] rounded-lg p-2 text-xs text-[#F5F3F7] focus:outline-none focus:border-[#FF6B02]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[#292532]">
            <Button
              size="sm"
              variant="ghost"
              type="button"
              onClick={() => setIsScheduleOpen(false)}
              className="text-[#77717F] text-xs"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              type="submit"
              disabled={scheduling || !scheduleAppId || !scheduleDateTime}
              className="bg-[#FF6B02] text-[#020108] font-bold text-xs"
            >
              {scheduling ? 'Scheduling...' : 'Send Interview Invitation'}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* RESCHEDULE MODAL */}
      <Dialog
        open={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        maxWidth="sm"
        className="max-w-md bg-[#0D0B14] border-[#292532] text-[#F5F3F7]"
      >
        <div className="space-y-4">
          <div className="border-b border-[#292532] pb-3">
            <h2 className="text-lg font-bold text-[#F5F3F7]">Reschedule Interview</h2>
            <p className="text-xs text-[#77717F] mt-0.5">
              {rescheduleTarget?.title} with {rescheduleTarget?.applicationId?.candidateName}
            </p>
          </div>

          <div>
            <label className="text-xs font-medium text-[#77717F]">New Date & Time</label>
            <input
              type="datetime-local"
              value={rescheduleDateTime}
              onChange={(e) => setRescheduleDateTime(e.target.value)}
              className="w-full mt-1 bg-[#17141F] border border-[#292532] rounded-lg px-2.5 py-1.5 text-xs text-[#F5F3F7] focus:outline-none focus:border-[#FF6B02]"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-[#77717F]">Duration (Minutes)</label>
            <select
              value={rescheduleDuration}
              onChange={(e) => setRescheduleDuration(parseInt(e.target.value, 10))}
              className="w-full mt-1 bg-[#17141F] border border-[#292532] rounded-lg px-2.5 py-1.5 text-xs text-[#F5F3F7] focus:outline-none focus:border-[#FF6B02]"
            >
              <option value="30">30 minutes</option>
              <option value="45">45 minutes</option>
              <option value="60">60 minutes</option>
              <option value="90">90 minutes</option>
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[#292532]">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setRescheduleTarget(null)}
              className="text-[#77717F] text-xs"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleRescheduleSubmit}
              disabled={rescheduling || !rescheduleDateTime}
              className="bg-[#FF6B02] text-[#020108] font-bold text-xs"
            >
              {rescheduling ? 'Rescheduling...' : 'Confirm Reschedule'}
            </Button>
          </div>
        </div>
      </Dialog>

      {/* CANCEL MODAL */}
      <Dialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        maxWidth="sm"
        className="max-w-md bg-[#0D0B14] border-[#292532] text-[#F5F3F7]"
      >
        <div className="space-y-4">
          <div className="border-b border-[#292532] pb-3">
            <h2 className="text-lg font-bold text-rose-400">Cancel Interview</h2>
            <p className="text-xs text-[#77717F] mt-0.5">
              This will notify the candidate and interviewers that the round has been cancelled.
            </p>
          </div>

          <div>
            <label className="text-xs font-medium text-[#77717F]">Cancellation Reason</label>
            <textarea
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Explain why this interview is being cancelled..."
              className="w-full mt-1 bg-[#17141F] border border-[#292532] rounded-lg p-2 text-xs text-[#F5F3F7] focus:outline-none focus:border-[#FF6B02]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[#292532]">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setCancelTarget(null)}
              className="text-[#77717F] text-xs"
            >
              Back
            </Button>
            <Button
              size="sm"
              onClick={handleCancelSubmit}
              disabled={cancelling || !cancelReason.trim()}
              className="bg-rose-500 text-white font-bold text-xs"
            >
              {cancelling ? 'Cancelling...' : 'Cancel Interview'}
            </Button>
          </div>
        </div>
      </Dialog>

      {/* FEEDBACK SCORING MODAL */}
      <Dialog
        open={Boolean(feedbackTarget)}
        onClose={() => setFeedbackTarget(null)}
        maxWidth="lg"
        className="max-w-2xl bg-[#0D0B14] border-[#292532] text-[#F5F3F7]"
      >
        {feedbackTarget && (
          <div className="space-y-5 max-h-[85vh] overflow-y-auto pr-1">
            <div className="border-b border-[#292532] pb-3">
              <h2 className="text-lg font-bold text-[#F5F3F7]">
                Interviewer Feedback: {feedbackTarget.applicationId?.candidateName}
              </h2>
              <p className="text-xs text-[#77717F] mt-0.5">
                {feedbackTarget.title} ({feedbackTarget.roundType.replace('_', ' ')})
              </p>
            </div>

            {/* Competency Ratings */}
            <div className="space-y-3 p-4 rounded-xl bg-[#17141F] border border-[#292532]">
              <span className="text-xs font-semibold text-[#77717F] uppercase">Competency Ratings (1 - 5)</span>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#F5F3F7]">Technical Skills</span>
                    <span className="font-bold text-[#FF6B02]">{techRating}/5</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    value={techRating}
                    onChange={(e) => setTechRating(parseInt(e.target.value, 10))}
                    className="w-full accent-[#FF6B02]"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#F5F3F7]">Communication</span>
                    <span className="font-bold text-[#FF6B02]">{commRating}/5</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    value={commRating}
                    onChange={(e) => setCommRating(parseInt(e.target.value, 10))}
                    className="w-full accent-[#FF6B02]"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#F5F3F7]">Role Suitability</span>
                    <span className="font-bold text-[#FF6B02]">{roleRating}/5</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    value={roleRating}
                    onChange={(e) => setRoleRating(parseInt(e.target.value, 10))}
                    className="w-full accent-[#FF6B02]"
                  />
                </div>
              </div>
            </div>

            {/* Strengths & Concerns */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-[#77717F]">Key Strengths Demonstrated</label>
                <div className="flex gap-1.5 mt-1">
                  <input
                    type="text"
                    placeholder="e.g. Distributed cache depth"
                    value={strengthInput}
                    onChange={(e) => setStrengthInput(e.target.value)}
                    className="flex-1 bg-[#17141F] border border-[#292532] rounded-lg px-2 py-1 text-xs text-[#F5F3F7] focus:outline-none focus:border-[#FF6B02]"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      if (strengthInput.trim()) {
                        setStrengthsList((prev) => [...prev, strengthInput.trim()]);
                        setStrengthInput('');
                      }
                    }}
                    className="bg-[#17141F] border border-[#292532] text-xs h-7"
                  >
                    Add
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {strengthsList.map((str, i) => (
                    <span key={i} className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5 rounded">
                      {str}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-[#77717F]">Key Concerns / Gaps</label>
                <div className="flex gap-1.5 mt-1">
                  <input
                    type="text"
                    placeholder="e.g. Limited Kubernetes experience"
                    value={concernInput}
                    onChange={(e) => setConcernInput(e.target.value)}
                    className="flex-1 bg-[#17141F] border border-[#292532] rounded-lg px-2 py-1 text-xs text-[#F5F3F7] focus:outline-none focus:border-[#FF6B02]"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      if (concernInput.trim()) {
                        setConcernsList((prev) => [...prev, concernInput.trim()]);
                        setConcernInput('');
                      }
                    }}
                    className="bg-[#17141F] border border-[#292532] text-xs h-7"
                  >
                    Add
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {concernsList.map((con, i) => (
                    <span key={i} className="text-[10px] bg-rose-500/10 text-rose-400 border border-rose-500/20 px-1.5 py-0.5 rounded">
                      {con}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Written Feedback */}
            <div>
              <label className="text-xs font-medium text-[#77717F]">Written Interview Assessment</label>
              <textarea
                rows={3}
                placeholder="Detailed notes on candidate technical depth, architecture choices, and teamwork..."
                value={writtenFeedback}
                onChange={(e) => setWrittenFeedback(e.target.value)}
                className="w-full mt-1 bg-[#17141F] border border-[#292532] rounded-lg p-2.5 text-xs text-[#F5F3F7] focus:outline-none focus:border-[#FF6B02]"
              />
            </div>

            {/* Final Hire Recommendation */}
            <div>
              <label className="text-xs font-medium text-[#77717F]">Hiring Recommendation</label>
              <div className="grid grid-cols-4 gap-2 mt-1">
                {(
                  [
                    { key: 'strong_hire', label: 'Strong Hire', color: 'border-emerald-500 text-emerald-400 bg-emerald-500/10' },
                    { key: 'hire', label: 'Hire', color: 'border-[#FF6B02] text-[#FF6B02] bg-[#FF6B02]/10' },
                    { key: 'no_hire', label: 'No Hire', color: 'border-amber-500 text-amber-400 bg-amber-500/10' },
                    { key: 'strong_no_hire', label: 'Strong No Hire', color: 'border-rose-500 text-rose-400 bg-rose-500/10' },
                  ] as const
                ).map((rec) => (
                  <button
                    key={rec.key}
                    type="button"
                    onClick={() => setRecommendation(rec.key)}
                    className={`py-2 px-1 text-xs rounded-lg border font-bold transition-all ${
                      recommendation === rec.key ? rec.color : 'bg-[#17141F] border-[#292532] text-[#77717F]'
                    }`}
                  >
                    {rec.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#292532]">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setFeedbackTarget(null)}
                className="text-[#77717F] text-xs"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleFeedbackSubmit}
                disabled={submittingFeedback || !writtenFeedback.trim()}
                className="bg-[#FF6B02] text-[#020108] font-bold text-xs"
              >
                {submittingFeedback ? 'Saving...' : 'Submit Evaluation'}
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      {/* RECORD FINAL OUTCOME MODAL */}
      <Dialog
        open={Boolean(outcomeTarget)}
        onClose={() => setOutcomeTarget(null)}
        maxWidth="sm"
        className="max-w-md bg-[#0D0B14] border-[#292532] text-[#F5F3F7]"
      >
        <div className="space-y-4">
          <div className="border-b border-[#292532] pb-3">
            <h2 className="text-lg font-bold text-[#F5F3F7]">Record Final Interview Outcome</h2>
            <p className="text-xs text-[#77717F] mt-0.5">
              Decide next step for {outcomeTarget?.applicationId?.candidateName}.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[
              { key: 'passed', label: 'Select / Offer', color: 'border-emerald-500 text-emerald-400 bg-emerald-500/10' },
              { key: 'on_hold', label: 'On Hold', color: 'border-amber-500 text-amber-400 bg-amber-500/10' },
              { key: 'failed', label: 'Reject', color: 'border-rose-500 text-rose-400 bg-rose-500/10' },
            ].map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setFinalDecision(opt.key as any)}
                className={`py-2 text-xs rounded-lg border font-bold transition-all ${
                  finalDecision === opt.key ? opt.color : 'bg-[#17141F] border-[#292532] text-[#77717F]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div>
            <label className="text-xs font-medium text-[#77717F]">Decision Notes</label>
            <textarea
              rows={2}
              value={outcomeNote}
              onChange={(e) => setOutcomeNote(e.target.value)}
              placeholder="Summary rationale for hiring decision..."
              className="w-full mt-1 bg-[#17141F] border border-[#292532] rounded-lg p-2 text-xs text-[#F5F3F7] focus:outline-none focus:border-[#FF6B02]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[#292532]">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setOutcomeTarget(null)}
              className="text-[#77717F] text-xs"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleOutcomeSubmit}
              disabled={savingOutcome}
              className="bg-[#FF6B02] text-[#020108] font-bold text-xs"
            >
              {savingOutcome ? 'Saving...' : 'Confirm Decision'}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
