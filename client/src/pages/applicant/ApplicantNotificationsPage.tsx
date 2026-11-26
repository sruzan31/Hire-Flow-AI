import { useState, useEffect, useCallback } from 'react';
import {
  Bell,
  Check,
  CheckCircle2,
  Calendar,
  Clock,
  Video,
  Mail,
  AlertCircle,
  ExternalLink,
  RotateCcw,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { api } from '@/services/api';
import { AppNotification, Interview } from '@/types';

export function ApplicantNotificationsPage() {
  const [activeTab, setActiveTab] = useState<'notifications' | 'interviews'>('notifications');
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  // Response dialog state for candidate interview response
  const [respondModalOpen, setRespondModalOpen] = useState(false);
  const [selectedInterview, setSelectedInterview] = useState<Interview | null>(null);
  const [actionResponse, setActionResponse] = useState<'accepted' | 'declined' | 'reschedule_requested'>('accepted');
  const [responseNote, setResponseNote] = useState('');
  const [isSubmittingResponse, setIsSubmittingResponse] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [notifsRes, interviewsRes] = await Promise.allSettled([
        api.get('/notifications'),
        api.get('/interviews/candidate/my'),
      ]);

      if (notifsRes.status === 'fulfilled' && notifsRes.value.data.success) {
        setNotifications(notifsRes.value.data.data.notifications || []);
      }
      if (interviewsRes.status === 'fulfilled' && interviewsRes.value.data.success) {
        setInterviews(interviewsRes.value.data.data.interviews || []);
      }
    } catch (err) {
      console.error('Error fetching applicant data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleMarkAsRead = async (id: string) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id || n.id === id ? { ...n, read: true } : n))
      );
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch (err) {
      console.error('Failed to mark all as read:', err);
    }
  };

  const openRespondModal = (interview: Interview, response: 'accepted' | 'declined' | 'reschedule_requested') => {
    setSelectedInterview(interview);
    setActionResponse(response);
    setResponseNote('');
    setRespondModalOpen(true);
  };

  const handleSubmitResponse = async () => {
    if (!selectedInterview) return;
    setIsSubmittingResponse(true);
    try {
      const interviewId = selectedInterview._id || selectedInterview.id;
      const res = await api.patch(`/interviews/${interviewId}/respond`, {
        response: actionResponse,
        note: responseNote.trim() || undefined,
      });

      if (res.data.success) {
        setInterviews((prev) =>
          prev.map((item) =>
            (item._id || item.id) === interviewId
              ? {
                  ...item,
                  candidateResponse: actionResponse,
                  candidateResponseNote: responseNote.trim() || item.candidateResponseNote,
                }
              : item
          )
        );
        setRespondModalOpen(false);
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to submit response');
    } finally {
      setIsSubmittingResponse(false);
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;
  const filteredNotifications =
    filter === 'unread' ? notifications.filter((n) => !n.read) : notifications;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-[#111111]">
              Alerts & Scheduled Interviews
            </h1>
            <Badge variant="outline" className="border-[#111111]/30 text-[#111111] bg-[#111111]/10">
              Candidate Hub
            </Badge>
          </div>
          <p className="text-sm text-[#777777] mt-1">
            Stay informed on application status updates, invitation confirmations, and interviewer communications.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-2 bg-[#FFFFFF] p-1.5 rounded-xl border border-[#E5E5E5]">
          <button
            onClick={() => setActiveTab('notifications')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeTab === 'notifications'
                ? 'bg-[#111111] text-white'
                : 'text-[#777777] hover:text-[#111111]'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            Notifications
            {unreadCount > 0 && (
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                activeTab === 'notifications' ? 'bg-[#FFFFFF] text-[#111111]' : 'bg-[#111111] text-white'
              }`}>
                {unreadCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('interviews')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeTab === 'interviews'
                ? 'bg-[#111111] text-white'
                : 'text-[#777777] hover:text-[#111111]'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            Interviews
            {interviews.length > 0 && (
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                activeTab === 'interviews' ? 'bg-[#FFFFFF] text-[#111111]' : 'bg-[#292532] text-[#111111]'
              }`}>
                {interviews.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-20 w-full rounded-2xl bg-[#FFFFFF]" />
          <Skeleton className="h-20 w-full rounded-2xl bg-[#FFFFFF]" />
          <Skeleton className="h-20 w-full rounded-2xl bg-[#FFFFFF]" />
        </div>
      ) : activeTab === 'notifications' ? (
        /* Notifications Feed */
        <div className="space-y-4">
          {/* Controls Bar */}
          <div className="flex items-center justify-between pb-2 border-b border-[#E5E5E5]">
            <div className="flex items-center gap-2 text-xs">
              <button
                onClick={() => setFilter('all')}
                className={`px-3 py-1 rounded-lg font-medium transition ${
                  filter === 'all'
                    ? 'bg-[#FFFFFF] text-[#111111] border border-[#E5E5E5]'
                    : 'text-[#777777] hover:text-[#111111]'
                }`}
              >
                All ({notifications.length})
              </button>
              <button
                onClick={() => setFilter('unread')}
                className={`px-3 py-1 rounded-lg font-medium transition ${
                  filter === 'unread'
                    ? 'bg-[#FFFFFF] text-[#111111] border border-[#E5E5E5]'
                    : 'text-[#777777] hover:text-[#111111]'
                }`}
              >
                Unread ({unreadCount})
              </button>
            </div>

            {unreadCount > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleMarkAllAsRead}
                className="text-xs border-[#E5E5E5] hover:border-[#111111]/50 text-[#111111]"
              >
                <Check className="w-3.5 h-3.5 mr-1.5 text-emerald-400" />
                Mark all as read
              </Button>
            )}
          </div>

          {filteredNotifications.length === 0 ? (
            <EmptyState
              icon={<Bell className="w-10 h-10 text-[#111111]" />}
              title="No Notifications Yet"
              description={
                filter === 'unread'
                  ? 'You are all caught up! No unread notifications.'
                  : 'You will receive updates here whenever recruiters advance your status or schedule an interview.'
              }
            />
          ) : (
            <div className="space-y-3">
              {filteredNotifications.map((notif) => {
                const notifId = notif._id || notif.id || '';
                return (
                  <div
                    key={notifId}
                    onClick={() => !notif.read && handleMarkAsRead(notifId)}
                    className={`p-4 rounded-2xl border transition flex items-start gap-4 ${
                      notif.read
                        ? 'bg-[#FFFFFF]/60 border-[#E5E5E5] hover:border-[#E5E5E5]/80'
                        : 'bg-[#FFFFFF] border-[#111111]/40 shadow-lg shadow-[#FF6B02]/5 cursor-pointer'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#F5F6F7] border border-[#E5E5E5] flex items-center justify-center shrink-0 mt-0.5">
                      {notif.type.includes('interview') ? (
                        <Calendar className="w-5 h-5 text-[#111111]" />
                      ) : notif.type.includes('shortlist') ? (
                        <UserCheck className="w-5 h-5 text-emerald-400" />
                      ) : notif.type.includes('reject') ? (
                        <XCircle className="w-5 h-5 text-rose-400" />
                      ) : (
                        <Mail className="w-5 h-5 text-indigo-400" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-semibold text-[#111111]">
                            {notif.title}
                          </h4>
                          {!notif.read && (
                            <span className="w-2 h-2 rounded-full bg-[#111111]" />
                          )}
                        </div>
                        <span className="text-xs text-[#777777] font-mono">
                          {new Date(notif.createdAt).toLocaleString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>

                      <p className="text-sm text-[#777777] leading-relaxed">
                        {notif.message}
                      </p>

                      {/* Email Delivery Details Status Pill */}
                      {notif.emailDelivery?.attempted && (
                        <div className="mt-3 flex items-center gap-2">
                          <div className="flex items-center gap-1.5 text-[11px] text-[#777777] bg-[#F5F6F7] px-2.5 py-1 rounded-lg border border-[#E5E5E5]">
                            <Mail className="w-3 h-3 text-[#111111]" />
                            <span>Email Dispatch:</span>
                            {notif.emailDelivery.status === 'delivered' ? (
                              <span className="text-emerald-400 font-medium flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" /> Sent via Resend
                              </span>
                            ) : notif.emailDelivery.status === 'skipped' ? (
                              <span className="text-amber-400 font-medium">
                                Dev/Offline Logged
                              </span>
                            ) : (
                              <span className="text-rose-400 font-medium flex items-center gap-1">
                                <AlertCircle className="w-3 h-3" /> Delivery Failed
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Candidate Interviews List */
        <div className="space-y-4">
          {interviews.length === 0 ? (
            <EmptyState
              icon={<Calendar className="w-10 h-10 text-[#111111]" />}
              title="No Scheduled Interviews"
              description="When a recruiter schedules an interview with you, it will appear here with Google Meet credentials and response options."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {interviews.map((interview) => {
                const interviewId = interview._id || interview.id || '';
                const jobTitle = typeof interview.jobId === 'object' ? interview.jobId?.title : 'Role Interview';
                const scheduledDate = new Date(interview.scheduledAt);

                return (
                  <Card key={interviewId} className="bg-[#FFFFFF] border-[#E5E5E5]">
                    <CardHeader className="pb-3 border-b border-[#E5E5E5]/60">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <CardTitle className="text-base text-[#111111]">
                              {interview.title}
                            </CardTitle>
                            <Badge variant="outline" className="text-xs uppercase border-[#111111]/30 text-[#111111]">
                              {interview.roundType}
                            </Badge>
                          </div>
                          <p className="text-xs text-[#777777] mt-1">
                            Position: <span className="text-[#111111]">{jobTitle}</span>
                          </p>
                        </div>

                        {/* Status Badge */}
                        <div className="flex items-center gap-2">
                          {interview.candidateResponse === 'accepted' ? (
                            <Badge variant="default" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20">
                              Invitation Accepted
                            </Badge>
                          ) : interview.candidateResponse === 'declined' ? (
                            <Badge variant="default" className="bg-rose-500/10 text-rose-400 border-rose-500/20">
                              Declined
                            </Badge>
                          ) : interview.candidateResponse === 'reschedule_requested' ? (
                            <Badge variant="default" className="bg-amber-500/10 text-amber-400 border-amber-500/20">
                              Reschedule Requested
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="border-amber-400/40 text-amber-400">
                              Action Required
                            </Badge>
                          )}
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent className="pt-4 space-y-4">
                      {/* Meta Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="p-3 rounded-xl bg-[#F5F6F7] border border-[#E5E5E5] flex items-center gap-3">
                          <Calendar className="w-4 h-4 text-[#111111]" />
                          <div>
                            <div className="text-[11px] text-[#777777]">Date & Time</div>
                            <div className="text-xs font-semibold text-[#111111]">
                              {scheduledDate.toLocaleDateString(undefined, {
                                weekday: 'short',
                                month: 'short',
                                day: 'numeric',
                              })} at {scheduledDate.toLocaleTimeString(undefined, {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </div>
                          </div>
                        </div>

                        <div className="p-3 rounded-xl bg-[#F5F6F7] border border-[#E5E5E5] flex items-center gap-3">
                          <Clock className="w-4 h-4 text-[#111111]" />
                          <div>
                            <div className="text-[11px] text-[#777777]">Duration</div>
                            <div className="text-xs font-semibold text-[#111111]">
                              {interview.durationMinutes} Minutes
                            </div>
                          </div>
                        </div>

                        <div className="p-3 rounded-xl bg-[#F5F6F7] border border-[#E5E5E5] flex items-center gap-3">
                          <Video className="w-4 h-4 text-[#111111]" />
                          <div className="min-w-0 flex-1">
                            <div className="text-[11px] text-[#777777]">Video Link</div>
                            <a
                              href={interview.meetingLink}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs font-semibold text-[#111111] hover:underline flex items-center gap-1 truncate"
                            >
                              Join Call <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                          </div>
                        </div>
                      </div>

                      {/* Instructions if any */}
                      {interview.instructions && (
                        <div className="p-3 rounded-xl bg-[#FFFFFF] border border-[#E5E5E5] text-xs">
                          <span className="text-[#111111] font-semibold">Instructions: </span>
                          <span className="text-[#777777]">{interview.instructions}</span>
                        </div>
                      )}

                      {/* Interviewers */}
                      {interview.interviewers && interview.interviewers.length > 0 && (
                        <div className="flex items-center gap-2 text-xs text-[#777777]">
                          <span className="font-semibold text-[#111111]">Interviewers:</span>
                          {interview.interviewers.map((inv) => (
                            <span
                              key={inv.userId}
                              className="px-2 py-0.5 rounded-md bg-[#F5F6F7] border border-[#E5E5E5] text-xs"
                            >
                              {inv.name} ({inv.email})
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Actions for Candidate */}
                      <div className="pt-2 flex flex-wrap items-center gap-2 border-t border-[#E5E5E5]/60">
                        <a
                          href={interview.meetingLink}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111111] text-white text-xs font-bold hover:brightness-110 transition"
                        >
                          <Video className="w-3.5 h-3.5" />
                          Launch Google Meet
                        </a>

                        {interview.candidateResponse === 'pending' && (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openRespondModal(interview, 'accepted')}
                              className="text-xs border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                              Accept Invitation
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openRespondModal(interview, 'reschedule_requested')}
                              className="text-xs border-amber-500/30 text-amber-400 hover:bg-amber-500/10"
                            >
                              <RotateCcw className="w-3.5 h-3.5 mr-1" />
                              Request Reschedule
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openRespondModal(interview, 'declined')}
                              className="text-xs text-rose-400 hover:bg-rose-500/10"
                            >
                              <XCircle className="w-3.5 h-3.5 mr-1" />
                              Decline
                            </Button>
                          </>
                        )}

                        {interview.candidateResponse !== 'pending' && (
                          <span className="text-xs text-[#777777] italic">
                            Response recorded: {interview.candidateResponse.replace('_', ' ')}
                            {interview.candidateResponseNote && ` ("${interview.candidateResponseNote}")`}
                          </span>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Candidate Respond Modal */}
      <Dialog
        open={respondModalOpen}
        onClose={() => setRespondModalOpen(false)}
        title={
          actionResponse === 'accepted'
            ? 'Confirm Interview Acceptance'
            : actionResponse === 'declined'
            ? 'Decline Interview'
            : 'Request Reschedule'
        }
        description={
          actionResponse === 'accepted'
            ? 'Your confirmation will be delivered to the recruiting team immediately.'
            : actionResponse === 'declined'
            ? 'Please provide an optional note explaining why you are declining.'
            : 'Please propose alternate dates or times that work for you.'
        }
      >
        <div className="space-y-4 py-2">
          <div>
            <label className="text-xs font-semibold text-[#777777] block mb-1.5">
              Note for Recruiter {actionResponse !== 'accepted' && '(Recommended)'}
            </label>
            <textarea
              value={responseNote}
              onChange={(e) => setResponseNote(e.target.value)}
              placeholder={
                actionResponse === 'reschedule_requested'
                  ? 'e.g., I am available Thursday or Friday anytime between 2 PM and 5 PM EST...'
                  : 'Add any notes or questions...'
              }
              rows={3}
              className="w-full rounded-xl bg-[#F5F6F7] border border-[#E5E5E5] p-3 text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E5E5E5]/60">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRespondModalOpen(false)}
              className="border-[#E5E5E5] text-[#111111]"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleSubmitResponse}
              disabled={isSubmittingResponse}
              className="bg-[#111111] text-white font-bold hover:brightness-110"
            >
              {isSubmittingResponse ? 'Submitting...' : 'Confirm Response'}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
