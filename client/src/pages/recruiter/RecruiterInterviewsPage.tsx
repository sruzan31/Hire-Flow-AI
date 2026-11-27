import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Calendar as CalendarIcon,
  Video,
  Search,
  Plus,
  User,
  Briefcase,
  Users,
  MoreHorizontal,
  MessageSquare,
  CheckCircle2,
  CalendarClock,
  XCircle,
  LayoutGrid,
  Clock,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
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

const ROUND_LABELS: Record<string, string> = {
  technical: 'Technical',
  screening: 'Screening',
  behavioral: 'Behavioral',
  system_design: 'System Design',
  culture_fit: 'Culture Fit',
  executive: 'Executive',
};

const STATUS_LABELS: Record<string, string> = {
  scheduled: 'Scheduled',
  rescheduled: 'Rescheduled',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

function stripCandidateSuffix(title: string, candidateName?: string): string {
  if (!title) return 'Interview Round';
  if (!candidateName) return title;
  const escaped = candidateName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`\\s*[—–-]\\s*${escaped}$`, 'i');
  return title.replace(pattern, '').trim() || title;
}

function formatInterviewDateTime(iso: string, durationMinutes: number): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return `${durationMinutes} min`;
  const datePart = new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
  const timePart = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(d);
  const tzPart = new Intl.DateTimeFormat('en-US', {
    timeZoneName: 'short',
  })
    .formatToParts(d)
    .find((p) => p.type === 'timeZoneName')?.value;
  return `${datePart} · ${timePart}${tzPart ? ` ${tzPart}` : ''} · ${durationMinutes} min`;
}

function getJoinWindowState(scheduledAt: string, durationMinutes: number, nowMs: number) {
  const startMs = new Date(scheduledAt).getTime();
  if (Number.isNaN(startMs)) {
    return { canJoin: false, label: 'Unavailable' };
  }
  const endMs = startMs + durationMinutes * 60 * 1000;
  const diffMs = startMs - nowMs;

  if (nowMs > endMs) {
    return { canJoin: false, label: 'Ended' };
  }
  if (diffMs <= 15 * 60 * 1000) {
    return { canJoin: true, label: 'Join Meet' };
  }
  const totalMinutes = Math.ceil(diffMs / 60000);
  if (totalMinutes < 60) {
    return { canJoin: false, label: `Starts in ${totalMinutes}m` };
  }
  const totalHours = Math.ceil(totalMinutes / 60);
  if (totalHours < 24) {
    return { canJoin: false, label: `Starts in ${totalHours}h` };
  }
  const totalDays = Math.ceil(totalHours / 24);
  return { canJoin: false, label: `Starts in ${totalDays}d` };
}

type DayBucketKey = 'Today' | 'Tomorrow' | 'This week' | 'Later' | 'Past';

function getDayBucket(iso: string, now: Date): DayBucketKey {
  const target = new Date(iso);
  if (Number.isNaN(target.getTime())) return 'Later';

  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfTarget = new Date(target.getFullYear(), target.getMonth(), target.getDate()).getTime();
  const diffDays = Math.round((startOfTarget - startOfToday) / (24 * 60 * 60 * 1000));

  if (diffDays < 0) return 'Past';
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays <= 7) return 'This week';
  return 'Later';
}

export function RecruiterInterviewsPage() {
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [teamMembers, setTeamMembers] = useState<UserType[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<'cards' | 'calendar'>('cards');
  const [calendarMonth, setCalendarMonth] = useState<Date>(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selectedCalendarDay, setSelectedCalendarDay] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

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

  // Feedback Scoring Modal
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

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
    }
    if (openMenuId) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [openMenuId]);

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

  // 6. Handle Cancel Submit (reason optional)
  const handleCancelSubmit = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const res = await api.patch(`/interviews/${cancelTarget._id}/cancel`, {
        reason: cancelReason.trim() || 'Cancelled by recruiter',
      });
      if (res.data.success) {
        setCancelTarget(null);
        setCancelReason('');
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

  // Metrics
  const now = useMemo(() => new Date(), [interviews]);
  const nowMs = now.getTime();
  const upcomingCount = interviews.filter(
    (i) => i.status === 'scheduled' || i.status === 'rescheduled'
  ).length;
  const completedCount = interviews.filter((i) => i.status === 'completed').length;
  const pendingFeedbackCount = interviews.filter(
    (i) => i.status === 'scheduled' && new Date(i.scheduledAt) < now && (i.feedback?.length || 0) === 0
  ).length;

  // Group interviews by day bucket
  const groupedInterviews = useMemo(() => {
    const sorted = [...interviews].sort(
      (a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()
    );
    const buckets: Record<DayBucketKey, Interview[]> = {
      Today: [],
      Tomorrow: [],
      'This week': [],
      Later: [],
      Past: [],
    };
    for (const item of sorted) {
      buckets[getDayBucket(item.scheduledAt, now)].push(item);
    }
    const order: DayBucketKey[] = ['Today', 'Tomorrow', 'This week', 'Later', 'Past'];
    return order
      .filter((key) => buckets[key].length > 0)
      .map((key) => ({ label: key, items: buckets[key] }));
  }, [interviews, now]);

  // Calendar month cells
  const calendarDays = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const startWeekday = firstDay.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const byDateKey: Record<string, Interview[]> = {};
    for (const iv of interviews) {
      const d = new Date(iv.scheduledAt);
      if (Number.isNaN(d.getTime())) continue;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      if (!byDateKey[key]) byDateKey[key] = [];
      byDateKey[key].push(iv);
    }

    const cells: Array<{
      dateKey: string | null;
      dayNum: number | null;
      items: Interview[];
    }> = [];
    for (let i = 0; i < startWeekday; i += 1) {
      cells.push({ dateKey: null, dayNum: null, items: [] });
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(
        2,
        '0'
      )}`;
      cells.push({ dateKey, dayNum: day, items: byDateKey[dateKey] || [] });
    }
    return cells;
  }, [calendarMonth, interviews]);

  const calendarSelectedList = useMemo(() => {
    if (!selectedCalendarDay) return interviews;
    return interviews.filter((iv) => {
      const d = new Date(iv.scheduledAt);
      if (Number.isNaN(d.getTime())) return false;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      return key === selectedCalendarDay;
    });
  }, [interviews, selectedCalendarDay]);

  const renderInterviewCard = (item: Interview) => {
    const cand = item.applicationId;
    const isCompleted = item.status === 'completed';
    const isCancelled = item.status === 'cancelled';
    const cleanTitle = stripCandidateSuffix(item.title, cand?.candidateName);
    const joinState = getJoinWindowState(item.scheduledAt, item.durationMinutes, nowMs);
    const feedbackCount = item.feedback?.length || 0;
    const interviewerCount = Math.max(item.interviewers?.length || 1, feedbackCount);
    const isMenuOpen = openMenuId === item._id;

    return (
      <div
        key={item._id}
        className="bg-[#FFFFFF] border border-[#E4E4E7] hover:border-[#D4D4D8] rounded-[12px] p-5 transition-colors flex flex-col justify-between gap-4"
      >
        <div className="space-y-3">
          {/* Top row: Title + Round type + Status pills */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-[15px] font-semibold text-[#09090B] leading-snug">
                  {cleanTitle}
                </h3>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border border-[#D4D4D8] bg-[#FFFFFF] text-[#52525B] whitespace-nowrap">
                  {ROUND_LABELS[item.roundType] || item.roundType.replace('_', ' ')}
                </span>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium border border-[#E5E7EB] bg-[#FFFFFF] text-[#171923] whitespace-nowrap">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isCancelled
                        ? 'border border-[#6B7280] bg-transparent'
                        : item.status === 'rescheduled'
                        ? 'bg-[#D97706]'
                        : 'bg-[#0D9488]'
                    }`}
                  />
                  {STATUS_LABELS[item.status] || item.status}
                </span>
              </div>
            </div>

            {/* Overflow Menu */}
            {!isCancelled && (
              <div className="relative shrink-0" ref={isMenuOpen ? menuRef : undefined}>
                <button
                  type="button"
                  onClick={() => setOpenMenuId(isMenuOpen ? null : item._id)}
                  aria-label="Interview actions"
                  className="h-8 w-8 inline-flex items-center justify-center rounded-[8px] border border-[#E4E4E7] bg-[#FFFFFF] text-[#52525B] hover:text-[#09090B] hover:bg-[#F4F4F5] transition-colors"
                >
                  <MoreHorizontal className="w-4 h-4" strokeWidth={1.75} />
                </button>
                {isMenuOpen && (
                  <div className="absolute right-0 mt-1.5 w-44 rounded-[10px] border border-[#E4E4E7] bg-[#FFFFFF] shadow-lg py-1 z-30">
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenuId(null);
                        setOutcomeTarget(item);
                      }}
                      className="w-full px-3 py-2 text-left text-xs text-[#09090B] hover:bg-[#F4F4F5] flex items-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#52525B]" strokeWidth={1.75} />
                      Record outcome
                    </button>
                    {!isCompleted && (
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenuId(null);
                          setRescheduleTarget(item);
                          setRescheduleDuration(item.durationMinutes);
                        }}
                        className="w-full px-3 py-2 text-left text-xs text-[#09090B] hover:bg-[#F4F4F5] flex items-center gap-2"
                      >
                        <CalendarClock className="w-4 h-4 text-[#52525B]" strokeWidth={1.75} />
                        Reschedule
                      </button>
                    )}
                    {!isCompleted && (
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenuId(null);
                          setCancelTarget(item);
                        }}
                        className="w-full px-3 py-2 text-left text-xs text-[#09090B] hover:bg-[#F4F4F5] flex items-center gap-2 border-t border-[#E4E4E7] mt-1 pt-2"
                      >
                        <XCircle className="w-4 h-4 text-[#52525B]" strokeWidth={1.75} />
                        Cancel interview
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Meta details */}
          <div className="space-y-1.5 text-xs text-[#52525B]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="inline-flex items-center gap-1.5 text-[#09090B] font-medium">
                <User className="w-4 h-4 text-[#52525B] shrink-0" strokeWidth={1.75} />
                {cand?.candidateName || 'Candidate'}
              </span>
              {item.jobId?.title && (
                <span className="inline-flex items-center gap-1.5">
                  <Briefcase className="w-4 h-4 text-[#52525B] shrink-0" strokeWidth={1.75} />
                  {item.jobId.title}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <CalendarIcon className="w-4 h-4 text-[#52525B] shrink-0" strokeWidth={1.75} />
              <span>{formatInterviewDateTime(item.scheduledAt, item.durationMinutes)}</span>
            </div>

            <div className="flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#52525B] shrink-0" strokeWidth={1.75} />
              <span className="truncate">
                {item.interviewers?.map((i) => i.name).join(', ') || 'No interviewer assigned'}
              </span>
            </div>
          </div>

          {item.finalOutcome && (
            <div className="pt-2 border-t border-[#E4E4E7] flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[6px] bg-[#F4F4F5] border border-[#E4E4E7] font-medium text-[#09090B]">
                Decision: {item.finalOutcome.replace('_', ' ')}
              </span>
              {item.finalOutcomeNote && (
                <span className="text-[#52525B] truncate">{item.finalOutcomeNote}</span>
              )}
            </div>
          )}
        </div>

        {/* Card Footer Actions */}
        {!isCancelled && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E4E4E7]">
            <div className="flex items-center gap-2">
              {!isCompleted && joinState.canJoin && item.meetingLink ? (
                <a
                  href={item.meetingLink}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[8px] bg-[#18181B] text-[#FFFFFF] hover:bg-[#18181B]/90 text-xs font-medium transition-colors whitespace-nowrap"
                >
                  <Video className="w-4 h-4" strokeWidth={1.75} />
                  Join Meet
                </a>
              ) : !isCompleted ? (
                <button
                  type="button"
                  disabled
                  title="Join Meet opens 15 minutes before the scheduled start"
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[8px] bg-[#F4F4F5] text-[#52525B] border border-[#E4E4E7] text-xs font-medium cursor-not-allowed whitespace-nowrap"
                >
                  <Clock className="w-4 h-4" strokeWidth={1.75} />
                  {joinState.label}
                </button>
              ) : null}

              <Button
                size="sm"
                variant="outline"
                onClick={() => setFeedbackTarget(item)}
                className="h-8 text-xs whitespace-nowrap"
              >
                <MessageSquare className="w-4 h-4 mr-1.5 text-[#52525B]" strokeWidth={1.75} />
                {feedbackCount > 0 ? `Feedback ${feedbackCount}/${interviewerCount}` : 'Add feedback'}
              </Button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4 pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E4E4E7] pb-3">
        <div>
          <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[#09090B] leading-tight">Interviews</h1>
          <p className="text-xs text-[#52525B] mt-0.5">
            Schedule candidate rounds, coordinate interviewers, capture scorecards, and record hiring decisions.
          </p>
        </div>

        <Button
          size="sm"
          onClick={() => setIsScheduleOpen(true)}
          className="h-8 px-3 rounded-[8px] text-xs font-medium whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5 mr-1" strokeWidth={1.75} />
          Schedule interview
        </Button>
      </div>

      {/* Unified Segmented Stat Strip */}
      <div className="rounded-[10px] border border-[#E4E4E7] bg-[#FFFFFF] grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-[#E4E4E7] overflow-hidden">
        <div className="p-3.5">
          <span className="text-[11px] text-[#52525B] font-medium">Upcoming</span>
          <div className="text-xl font-semibold text-[#09090B] mt-1 tabular-nums leading-none">{upcomingCount}</div>
        </div>
        <div className="p-3.5">
          <span className="text-[11px] text-[#52525B] font-medium">Completed</span>
          <div className="text-xl font-semibold text-[#09090B] mt-1 tabular-nums leading-none">{completedCount}</div>
        </div>
        <div className="p-3.5">
          <span className="text-[11px] text-[#52525B] font-medium">Pending feedback</span>
          <div className="text-xl font-semibold text-[#09090B] mt-1 tabular-nums leading-none">{pendingFeedbackCount}</div>
        </div>
        <div className="p-3.5">
          <span className="text-[11px] text-[#52525B] font-medium">Total rounds</span>
          <div className="text-xl font-semibold text-[#09090B] mt-1 tabular-nums leading-none">{interviews.length}</div>
        </div>
      </div>

      {/* Filters & View Toggle */}
      <div className="bg-[#FFFFFF] p-3 rounded-[12px] border border-[#E4E4E7] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">
          <div className="relative w-full sm:w-60">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A1A1AA]" strokeWidth={1.75} />
            <input
              type="text"
              placeholder="Search candidate, round..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-8 pl-9 pr-3 text-xs bg-[#FFFFFF] border border-[#E4E4E7] rounded-[8px] text-[#09090B] placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#09090B]"
            />
          </div>

          <select
            value={selectedJobId}
            onChange={(e) => setSelectedJobId(e.target.value)}
            aria-label="Filter by job"
            className="h-8 rounded-[8px] bg-[#FFFFFF] border border-[#E4E4E7] text-xs text-[#09090B] px-2.5 focus:outline-none focus:border-[#09090B]"
          >
            <option value="all">All jobs</option>
            {jobs.map((j) => (
              <option key={j._id || j.id} value={j._id || j.id}>
                {j.title}
              </option>
            ))}
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            aria-label="Filter by status"
            className="h-8 rounded-[8px] bg-[#FFFFFF] border border-[#E4E4E7] text-xs text-[#09090B] px-2.5 focus:outline-none focus:border-[#09090B]"
          >
            <option value="all">All statuses</option>
            <option value="scheduled">Scheduled</option>
            <option value="rescheduled">Rescheduled</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <select
            value={selectedRound}
            onChange={(e) => setSelectedRound(e.target.value)}
            aria-label="Filter by round type"
            className="h-8 rounded-[8px] bg-[#FFFFFF] border border-[#E4E4E7] text-xs text-[#09090B] px-2.5 focus:outline-none focus:border-[#09090B]"
          >
            <option value="all">All round types</option>
            <option value="technical">Technical</option>
            <option value="screening">Screening</option>
            <option value="behavioral">Behavioral</option>
            <option value="system_design">System Design</option>
            <option value="culture_fit">Culture Fit</option>
            <option value="executive">Executive</option>
          </select>
        </div>

        {/* View Toggle */}
        <div className="inline-flex items-center p-0.5 rounded-[8px] bg-[#F4F4F5] border border-[#E4E4E7] shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('cards')}
            className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-[6px] text-xs font-medium transition-colors whitespace-nowrap ${
              viewMode === 'cards'
                ? 'bg-[#FFFFFF] text-[#09090B] shadow-xs'
                : 'text-[#52525B] hover:text-[#09090B]'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" strokeWidth={1.75} />
            List
          </button>
          <button
            type="button"
            onClick={() => setViewMode('calendar')}
            className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-[6px] text-xs font-medium transition-colors whitespace-nowrap ${
              viewMode === 'calendar'
                ? 'bg-[#FFFFFF] text-[#09090B] shadow-xs'
                : 'text-[#52525B] hover:text-[#09090B]'
            }`}
          >
            <CalendarIcon className="w-3.5 h-3.5" strokeWidth={1.75} />
            Calendar
          </button>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Skeleton className="h-44 w-full rounded-[12px] bg-[#FFFFFF]" />
          <Skeleton className="h-44 w-full rounded-[12px] bg-[#FFFFFF]" />
        </div>
      ) : interviews.length === 0 ? (
        <EmptyState
          icon={<CalendarIcon className="w-6 h-6 text-[#09090B]" strokeWidth={1.75} />}
          title="No interviews scheduled"
          description="Schedule interview rounds for your candidates to coordinate video rooms, evaluate competencies, and collect interviewer feedback."
        />
      ) : viewMode === 'cards' ? (
        <div className="space-y-6">
          {groupedInterviews.map((group) => (
            <section key={group.label} className="space-y-3">
              <div className="flex items-center gap-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#52525B]">
                  {group.label}
                </h2>
                <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded-full text-[11px] font-medium bg-[#F4F4F5] text-[#09090B] border border-[#E4E4E7]">
                  {group.items.length}
                </span>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {group.items.map(renderInterviewCard)}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-[#FFFFFF] border border-[#E4E4E7] rounded-[12px] p-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-[#09090B]">
                {new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(
                  calendarMonth
                )}
              </h2>
              <div className="flex items-center gap-1.5">
                {selectedCalendarDay && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setSelectedCalendarDay(null)}
                    className="h-7 text-xs"
                  >
                    Show all
                  </Button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    setCalendarMonth(
                      new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1)
                    )
                  }
                  className="h-7 w-7 inline-flex items-center justify-center rounded-[6px] border border-[#E4E4E7] text-[#52525B] hover:text-[#09090B] hover:bg-[#F4F4F5]"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="w-4 h-4" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCalendarMonth(
                      new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1)
                    )
                  }
                  className="h-7 w-7 inline-flex items-center justify-center rounded-[6px] border border-[#E4E4E7] text-[#52525B] hover:text-[#09090B] hover:bg-[#F4F4F5]"
                  aria-label="Next month"
                >
                  <ChevronRight className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-[#52525B] pb-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {calendarDays.map((cell, idx) => {
                if (!cell.dateKey) {
                  return <div key={`empty-${idx}`} className="h-16 rounded-[8px] bg-[#FAFAFA]" />;
                }
                const isSelected = selectedCalendarDay === cell.dateKey;
                return (
                  <button
                    key={cell.dateKey}
                    type="button"
                    onClick={() =>
                      setSelectedCalendarDay(isSelected ? null : cell.dateKey)
                    }
                    className={`h-16 p-1.5 rounded-[8px] border text-left flex flex-col justify-between transition-colors ${
                      isSelected
                        ? 'border-[#18181B] bg-[#F4F4F5]'
                        : 'border-[#E4E4E7] bg-[#FFFFFF] hover:bg-[#FAFAFA]'
                    }`}
                  >
                    <span className="text-xs font-medium text-[#09090B] tabular-nums">
                      {cell.dayNum}
                    </span>
                    {cell.items.length > 0 && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#09090B] bg-[#F4F4F5] border border-[#E4E4E7] px-1.5 py-0.5 rounded-full w-fit">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#18181B]" />
                        {cell.items.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {calendarSelectedList.map(renderInterviewCard)}
          </div>
        </div>
      )}

      {/* SCHEDULE INTERVIEW MODAL */}
      <Dialog
        open={isScheduleOpen}
        onClose={() => setIsScheduleOpen(false)}
        maxWidth="lg"
        className="max-w-2xl bg-[#FFFFFF] border-[#E4E4E7] text-[#09090B]"
      >
        <form onSubmit={handleScheduleSubmit} className="space-y-4 max-h-[85vh] overflow-y-auto pr-1">
          <div className="border-b border-[#E4E4E7] pb-3">
            <h2 className="text-lg font-semibold text-[#09090B]">Schedule Interview Round</h2>
            <p className="text-xs text-[#52525B] mt-0.5">
              Set up candidate round, assign team interviewers, and generate an integrated video session.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-[#52525B]">Job Opening</label>
              <select
                value={scheduleJobId}
                onChange={(e) => setScheduleJobId(e.target.value)}
                className="w-full mt-1 bg-[#FFFFFF] border border-[#E4E4E7] rounded-[8px] px-2.5 py-1.5 text-xs text-[#09090B] focus:outline-none focus:border-[#09090B]"
              >
                {jobs.map((j) => (
                  <option key={j._id || j.id} value={j._id || j.id}>
                    {j.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-[#52525B]">Candidate</label>
              <select
                value={scheduleAppId}
                onChange={(e) => setScheduleAppId(e.target.value)}
                className="w-full mt-1 bg-[#FFFFFF] border border-[#E4E4E7] rounded-[8px] px-2.5 py-1.5 text-xs text-[#09090B] focus:outline-none focus:border-[#09090B]"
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
            <div>
              <label className="text-xs font-medium text-[#52525B]">Round Title</label>
              <input
                type="text"
                value={scheduleTitle}
                onChange={(e) => setScheduleTitle(e.target.value)}
                className="w-full mt-1 bg-[#FFFFFF] border border-[#E4E4E7] rounded-[8px] px-2.5 py-1.5 text-xs text-[#09090B] focus:outline-none focus:border-[#09090B]"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-[#52525B]">Round Type</label>
              <select
                value={scheduleRoundType}
                onChange={(e) => setScheduleRoundType(e.target.value as InterviewRoundType)}
                className="w-full mt-1 bg-[#FFFFFF] border border-[#E4E4E7] rounded-[8px] px-2.5 py-1.5 text-xs text-[#09090B] focus:outline-none focus:border-[#09090B]"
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
            <div>
              <label className="text-xs font-medium text-[#52525B]">Date & Time</label>
              <input
                type="datetime-local"
                value={scheduleDateTime}
                onChange={(e) => setScheduleDateTime(e.target.value)}
                required
                className="w-full mt-1 bg-[#FFFFFF] border border-[#E4E4E7] rounded-[8px] px-2.5 py-1.5 text-xs text-[#09090B] focus:outline-none focus:border-[#09090B]"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-[#52525B]">Duration (Minutes)</label>
              <select
                value={scheduleDuration}
                onChange={(e) => setScheduleDuration(parseInt(e.target.value, 10))}
                className="w-full mt-1 bg-[#FFFFFF] border border-[#E4E4E7] rounded-[8px] px-2.5 py-1.5 text-xs text-[#09090B] focus:outline-none focus:border-[#09090B]"
              >
                <option value="30">30 minutes</option>
                <option value="45">45 minutes</option>
                <option value="60">60 minutes</option>
                <option value="90">90 minutes</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-[#52525B]">Select Interviewers</label>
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
                    className={`text-xs px-2.5 py-1 rounded-[8px] border transition-colors ${
                      isSelected
                        ? 'bg-[#18181B] text-[#FFFFFF] font-medium border-[#18181B]'
                        : 'bg-[#FFFFFF] text-[#52525B] border-[#E4E4E7] hover:text-[#09090B]'
                    }`}
                  >
                    {m.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-[#52525B]">
              Custom Meeting Link (Leave empty to auto-generate Google Meet)
            </label>
            <input
              type="text"
              placeholder="https://meet.google.com/..."
              value={scheduleMeetingLink}
              onChange={(e) => setScheduleMeetingLink(e.target.value)}
              className="w-full mt-1 bg-[#FFFFFF] border border-[#E4E4E7] rounded-[8px] px-2.5 py-1.5 text-xs text-[#09090B] focus:outline-none focus:border-[#09090B]"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-[#52525B]">Instructions for Candidate</label>
            <textarea
              rows={2}
              placeholder="Please have your camera ready, and prepare a development environment..."
              value={scheduleInstructions}
              onChange={(e) => setScheduleInstructions(e.target.value)}
              className="w-full mt-1 bg-[#FFFFFF] border border-[#E4E4E7] rounded-[8px] p-2 text-xs text-[#09090B] focus:outline-none focus:border-[#09090B]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[#E4E4E7]">
            <Button
              size="sm"
              variant="ghost"
              type="button"
              onClick={() => setIsScheduleOpen(false)}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              type="submit"
              disabled={scheduling || !scheduleAppId || !scheduleDateTime}
              className="bg-[#18181B] text-[#FFFFFF] text-xs font-medium"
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
        className="max-w-md bg-[#FFFFFF] border-[#E4E4E7] text-[#09090B]"
      >
        <div className="space-y-4">
          <div className="border-b border-[#E4E4E7] pb-3">
            <h2 className="text-lg font-semibold text-[#09090B]">Reschedule Interview</h2>
            <p className="text-xs text-[#52525B] mt-0.5">
              {rescheduleTarget?.title} with {rescheduleTarget?.applicationId?.candidateName}
            </p>
          </div>

          <div>
            <label className="text-xs font-medium text-[#52525B]">New Date & Time</label>
            <input
              type="datetime-local"
              value={rescheduleDateTime}
              onChange={(e) => setRescheduleDateTime(e.target.value)}
              className="w-full mt-1 bg-[#FFFFFF] border border-[#E4E4E7] rounded-[8px] px-2.5 py-1.5 text-xs text-[#09090B] focus:outline-none focus:border-[#09090B]"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-[#52525B]">Duration (Minutes)</label>
            <select
              value={rescheduleDuration}
              onChange={(e) => setRescheduleDuration(parseInt(e.target.value, 10))}
              className="w-full mt-1 bg-[#FFFFFF] border border-[#E4E4E7] rounded-[8px] px-2.5 py-1.5 text-xs text-[#09090B] focus:outline-none focus:border-[#09090B]"
            >
              <option value="30">30 minutes</option>
              <option value="45">45 minutes</option>
              <option value="60">60 minutes</option>
              <option value="90">90 minutes</option>
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[#E4E4E7]">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setRescheduleTarget(null)}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleRescheduleSubmit}
              disabled={rescheduling || !rescheduleDateTime}
              className="bg-[#18181B] text-[#FFFFFF] text-xs font-medium"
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
        className="max-w-md bg-[#FFFFFF] border-[#E4E4E7] text-[#09090B]"
      >
        <div className="space-y-4">
          <div className="border-b border-[#E4E4E7] pb-3">
            <h2 className="text-lg font-semibold text-[#09090B]">Cancel Interview</h2>
            <p className="text-xs text-[#52525B] mt-0.5">
              This will notify the candidate and interviewers that the round has been cancelled.
            </p>
          </div>

          <div>
            <label className="text-xs font-medium text-[#52525B]">Cancellation Reason (Optional)</label>
            <textarea
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Explain why this interview is being cancelled..."
              className="w-full mt-1 bg-[#FFFFFF] border border-[#E4E4E7] rounded-[8px] p-2 text-xs text-[#09090B] focus:outline-none focus:border-[#09090B]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[#E4E4E7]">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setCancelTarget(null)}
              className="text-xs"
            >
              Back
            </Button>
            <Button
              size="sm"
              onClick={handleCancelSubmit}
              disabled={cancelling}
              className="bg-[#18181B] text-[#FFFFFF] text-xs font-medium"
            >
              {cancelling ? 'Cancelling...' : 'Confirm Cancel'}
            </Button>
          </div>
        </div>
      </Dialog>

      {/* FEEDBACK SCORING MODAL */}
      <Dialog
        open={Boolean(feedbackTarget)}
        onClose={() => setFeedbackTarget(null)}
        maxWidth="lg"
        className="max-w-2xl bg-[#FFFFFF] border-[#E4E4E7] text-[#09090B]"
      >
        {feedbackTarget && (
          <div className="space-y-5 max-h-[85vh] overflow-y-auto pr-1">
            <div className="border-b border-[#E4E4E7] pb-3">
              <h2 className="text-lg font-semibold text-[#09090B]">
                Interviewer Feedback: {feedbackTarget.applicationId?.candidateName}
              </h2>
              <p className="text-xs text-[#52525B] mt-0.5">
                {stripCandidateSuffix(feedbackTarget.title, feedbackTarget.applicationId?.candidateName)} (
                {ROUND_LABELS[feedbackTarget.roundType] || feedbackTarget.roundType.replace('_', ' ')})
              </p>
            </div>

            {/* Competency Ratings */}
            <div className="space-y-3 p-4 rounded-[12px] bg-[#FAFAFA] border border-[#E4E4E7]">
              <span className="text-xs font-semibold text-[#52525B] uppercase tracking-wider">
                Competency Ratings (1 - 5)
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#09090B]">Technical Skills</span>
                    <span className="font-semibold text-[#09090B] tabular-nums">{techRating}/5</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    value={techRating}
                    onChange={(e) => setTechRating(parseInt(e.target.value, 10))}
                    className="w-full accent-[#18181B]"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#09090B]">Communication</span>
                    <span className="font-semibold text-[#09090B] tabular-nums">{commRating}/5</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    value={commRating}
                    onChange={(e) => setCommRating(parseInt(e.target.value, 10))}
                    className="w-full accent-[#18181B]"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#09090B]">Role Suitability</span>
                    <span className="font-semibold text-[#09090B] tabular-nums">{roleRating}/5</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    value={roleRating}
                    onChange={(e) => setRoleRating(parseInt(e.target.value, 10))}
                    className="w-full accent-[#18181B]"
                  />
                </div>
              </div>
            </div>

            {/* Strengths & Concerns */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-[#52525B]">Key Strengths Demonstrated</label>
                <div className="flex gap-1.5 mt-1">
                  <input
                    type="text"
                    placeholder="e.g. Distributed cache depth"
                    value={strengthInput}
                    onChange={(e) => setStrengthInput(e.target.value)}
                    className="flex-1 bg-[#FFFFFF] border border-[#E4E4E7] rounded-[8px] px-2 py-1 text-xs text-[#09090B] focus:outline-none focus:border-[#09090B]"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      if (strengthInput.trim()) {
                        setStrengthsList((prev) => [...prev, strengthInput.trim()]);
                        setStrengthInput('');
                      }
                    }}
                    className="text-xs h-7"
                  >
                    Add
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {strengthsList.map((str, i) => (
                    <span
                      key={i}
                      className="text-[11px] bg-[#F4F4F5] text-[#09090B] border border-[#E4E4E7] px-2 py-0.5 rounded-full"
                    >
                      {str}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-[#52525B]">Key Concerns / Gaps</label>
                <div className="flex gap-1.5 mt-1">
                  <input
                    type="text"
                    placeholder="e.g. Limited Kubernetes experience"
                    value={concernInput}
                    onChange={(e) => setConcernInput(e.target.value)}
                    className="flex-1 bg-[#FFFFFF] border border-[#E4E4E7] rounded-[8px] px-2 py-1 text-xs text-[#09090B] focus:outline-none focus:border-[#09090B]"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      if (concernInput.trim()) {
                        setConcernsList((prev) => [...prev, concernInput.trim()]);
                        setConcernInput('');
                      }
                    }}
                    className="text-xs h-7"
                  >
                    Add
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {concernsList.map((con, i) => (
                    <span
                      key={i}
                      className="text-[11px] bg-[#FFFFFF] text-[#52525B] border border-[#D4D4D8] px-2 py-0.5 rounded-full"
                    >
                      {con}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Written Feedback */}
            <div>
              <label className="text-xs font-medium text-[#52525B]">Written Interview Assessment</label>
              <textarea
                rows={3}
                placeholder="Detailed notes on candidate technical depth, architecture choices, and teamwork..."
                value={writtenFeedback}
                onChange={(e) => setWrittenFeedback(e.target.value)}
                className="w-full mt-1 bg-[#FFFFFF] border border-[#E4E4E7] rounded-[8px] p-2.5 text-xs text-[#09090B] focus:outline-none focus:border-[#09090B]"
              />
            </div>

            {/* Final Hire Recommendation */}
            <div>
              <label className="text-xs font-medium text-[#52525B]">Hiring Recommendation</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-1">
                {(
                  [
                    { key: 'strong_hire', label: 'Strong Hire' },
                    { key: 'hire', label: 'Hire' },
                    { key: 'no_hire', label: 'No Hire' },
                    { key: 'strong_no_hire', label: 'Strong No Hire' },
                  ] as const
                ).map((rec) => (
                  <button
                    key={rec.key}
                    type="button"
                    onClick={() => setRecommendation(rec.key)}
                    className={`py-2 px-2 text-xs rounded-[8px] border font-medium transition-colors ${
                      recommendation === rec.key
                        ? 'bg-[#18181B] border-[#18181B] text-[#FFFFFF]'
                        : 'bg-[#FFFFFF] border-[#E4E4E7] text-[#52525B] hover:text-[#09090B]'
                    }`}
                  >
                    {rec.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#E4E4E7]">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setFeedbackTarget(null)}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleFeedbackSubmit}
                disabled={submittingFeedback || !writtenFeedback.trim()}
                className="bg-[#18181B] text-[#FFFFFF] text-xs font-medium"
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
        className="max-w-md bg-[#FFFFFF] border-[#E4E4E7] text-[#09090B]"
      >
        <div className="space-y-4">
          <div className="border-b border-[#E4E4E7] pb-3">
            <h2 className="text-lg font-semibold text-[#09090B]">Record Final Interview Outcome</h2>
            <p className="text-xs text-[#52525B] mt-0.5">
              Decide next step for {outcomeTarget?.applicationId?.candidateName}.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[
              { key: 'passed', label: 'Select / Offer' },
              { key: 'on_hold', label: 'On Hold' },
              { key: 'failed', label: 'Reject' },
            ].map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setFinalDecision(opt.key as any)}
                className={`py-2 text-xs rounded-[8px] border font-medium transition-colors ${
                  finalDecision === opt.key
                    ? 'bg-[#18181B] border-[#18181B] text-[#FFFFFF]'
                    : 'bg-[#FFFFFF] border-[#E4E4E7] text-[#52525B] hover:text-[#09090B]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div>
            <label className="text-xs font-medium text-[#52525B]">Decision Notes</label>
            <textarea
              rows={2}
              value={outcomeNote}
              onChange={(e) => setOutcomeNote(e.target.value)}
              placeholder="Summary rationale for hiring decision..."
              className="w-full mt-1 bg-[#FFFFFF] border border-[#E4E4E7] rounded-[8px] p-2 text-xs text-[#09090B] focus:outline-none focus:border-[#09090B]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[#E4E4E7]">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setOutcomeTarget(null)}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleOutcomeSubmit}
              disabled={savingOutcome}
              className="bg-[#18181B] text-[#FFFFFF] text-xs font-medium"
            >
              {savingOutcome ? 'Saving...' : 'Confirm Decision'}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
