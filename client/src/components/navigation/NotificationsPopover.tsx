import { useState, useRef, useEffect, useCallback } from 'react';
import { Bell, Check, Sparkles, UserCheck, Calendar, Briefcase, Trash2, Mail } from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  time: string;
  read: boolean;
  type: 'ai' | 'candidate' | 'interview' | 'job' | 'general';
  emailStatus?: string;
}

const fallbackNotifications: NotificationItem[] = [
  {
    id: 'n1',
    title: 'AI Screening Complete',
    description: 'Gemini scored candidates for Senior Full Stack Engineer. Top score: 94%.',
    time: '10m ago',
    read: false,
    type: 'ai',
  },
  {
    id: 'n2',
    title: 'New Candidate Application',
    description: 'Sarah Jenkins applied for Lead Product Designer.',
    time: '45m ago',
    read: false,
    type: 'candidate',
  },
  {
    id: 'n3',
    title: 'Interview Confirmed',
    description: 'Technical Round 1 scheduled with David Chen.',
    time: '2h ago',
    read: true,
    type: 'interview',
  },
];

export function NotificationsPopover() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>(fallbackNotifications);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const popoverRef = useRef<HTMLDivElement>(null);

  const fetchLiveNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api.get('/notifications?limit=20');
      if (res.data.success) {
        const backendNotifs = res.data.data.notifications || [];
        if (backendNotifs.length > 0) {
          const mapped: NotificationItem[] = backendNotifs.map((n: any) => {
            let itemType: NotificationItem['type'] = 'general';
            if (n.type.includes('ai')) itemType = 'ai';
            else if (n.type.includes('interview')) itemType = 'interview';
            else if (n.type.includes('candidate') || n.type.includes('application')) itemType = 'candidate';
            else if (n.type.includes('job')) itemType = 'job';

            const elapsedMs = Date.now() - new Date(n.createdAt).getTime();
            const mins = Math.floor(elapsedMs / 60000);
            const hours = Math.floor(mins / 60);
            const days = Math.floor(hours / 24);
            const timeStr = days > 0 ? `${days}d ago` : hours > 0 ? `${hours}h ago` : `${Math.max(1, mins)}m ago`;

            return {
              id: n._id || n.id,
              title: n.title,
              description: n.message,
              time: timeStr,
              read: n.read,
              type: itemType,
              emailStatus: n.emailDelivery?.status,
            };
          });
          setNotifications(mapped);
          setUnreadCount(mapped.filter((x) => !x.read).length);
          return;
        }
      }
    } catch {
      // Graceful fallback to default/cached state
    }
    setUnreadCount(notifications.filter((x) => !x.read).length);
  }, [user]);

  useEffect(() => {
    fetchLiveNotifications();
    const interval = setInterval(fetchLiveNotifications, 30000);
    return () => clearInterval(interval);
  }, [fetchLiveNotifications]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const markAllAsRead = async () => {
    try {
      await api.patch('/notifications/read-all');
    } catch {
      // offline fallback
    }
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
  };

  const clearAll = () => {
    setNotifications([]);
    setUnreadCount(0);
  };

  const toggleRead = async (id: string) => {
    const target = notifications.find((n) => n.id === id);
    if (!target) return;
    if (!target.read) {
      try {
        await api.patch(`/notifications/${id}/read`);
      } catch {
        // offline fallback
      }
    }
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: !n.read } : n))
    );
    setUnreadCount((prev) => Math.max(0, target.read ? prev + 1 : prev - 1));
  };

  const displayed = filter === 'unread' ? notifications.filter((n) => !n.read) : notifications;

  const getIcon = (type: NotificationItem['type']) => {
    switch (type) {
      case 'ai':
        return <Sparkles className="w-4 h-4 text-[#09090B]" strokeWidth={1.75} />;
      case 'candidate':
        return <UserCheck className="w-4 h-4 text-[#09090B]" strokeWidth={1.75} />;
      case 'interview':
        return <Calendar className="w-4 h-4 text-[#09090B]" strokeWidth={1.75} />;
      case 'job':
        return <Briefcase className="w-4 h-4 text-[#52525B]" strokeWidth={1.75} />;
      default:
        return <Mail className="w-4 h-4 text-[#52525B]" strokeWidth={1.75} />;
    }
  };

  return (
    <div className="relative" ref={popoverRef}>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => {
          setOpen(!open);
          if (!open) fetchLiveNotifications();
        }}
        className="relative text-[#52525B] hover:text-[#09090B]"
        title="Notifications"
        aria-label="Notifications"
      >
        <Bell className="w-4 h-4" strokeWidth={1.75} />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 flex h-2 w-2">
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#18181B]"></span>
          </span>
        )}
      </Button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="absolute right-0 mt-2 w-80 sm:w-96 rounded-[12px] border border-[#E4E4E7] bg-[#FFFFFF] p-4 shadow-lg z-50 text-[#09090B]"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-[#E4E4E7]">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-[#09090B]">Notifications</span>
                {unreadCount > 0 && (
                  <Badge variant="default" size="sm" className="bg-[#18181B] text-[#FFFFFF] font-medium">
                    {unreadCount} new
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-1">
                {unreadCount > 0 && (
                  <button
                    onClick={markAllAsRead}
                    className="text-[11px] text-[#52525B] hover:text-[#09090B] transition flex items-center gap-1 p-1"
                    title="Mark all as read"
                  >
                    <Check className="w-3 h-3 text-[#09090B]" strokeWidth={1.75} />
                    Read all
                  </button>
                )}
                {notifications.length > 0 && (
                  <button
                    onClick={clearAll}
                    className="text-[11px] text-[#52525B] hover:text-[#09090B] transition p-1"
                    title="Clear all"
                  >
                    <Trash2 className="w-3 h-3" strokeWidth={1.75} />
                  </button>
                )}
              </div>
            </div>

            {/* Filter Toggle */}
            <div className="flex items-center gap-2 py-2 border-b border-[#E4E4E7] text-xs">
              <button
                onClick={() => setFilter('all')}
                className={`px-2 py-0.5 rounded-[6px] font-medium transition ${
                  filter === 'all'
                    ? 'bg-[#F4F4F5] text-[#09090B] border border-[#E4E4E7]'
                    : 'text-[#52525B] hover:text-[#09090B]'
                }`}
              >
                All ({notifications.length})
              </button>
              <button
                onClick={() => setFilter('unread')}
                className={`px-2 py-0.5 rounded-[6px] font-medium transition ${
                  filter === 'unread'
                    ? 'bg-[#F4F4F5] text-[#09090B] border border-[#E4E4E7]'
                    : 'text-[#52525B] hover:text-[#09090B]'
                }`}
              >
                Unread ({unreadCount})
              </button>
            </div>

            {/* Items List */}
            <div className="max-h-72 overflow-y-auto divide-y divide-[#E4E4E7] mt-1">
              {displayed.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#52525B]">
                  No notifications to display
                </div>
              ) : (
                displayed.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => toggleRead(n.id)}
                    className={`p-3 flex items-start gap-3 rounded-[8px] transition cursor-pointer hover:bg-[#F4F4F5] ${
                      !n.read ? 'bg-[#F4F4F5]/60' : ''
                    }`}
                  >
                    <div className="mt-0.5 w-8 h-8 rounded-[8px] bg-[#F4F4F5] border border-[#E4E4E7] flex items-center justify-center shrink-0">
                      {getIcon(n.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <h4 className="text-xs font-semibold text-[#09090B] truncate">
                          {n.title}
                        </h4>
                        <span className="text-[10px] text-[#52525B] shrink-0">
                          {n.time}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#52525B] leading-snug line-clamp-2">
                        {n.description}
                      </p>
                      {n.emailStatus && (
                        <div className="mt-1 flex items-center gap-1 text-[10px] text-[#52525B]">
                          <Mail className="w-2.5 h-2.5 text-[#09090B]" strokeWidth={1.75} />
                          <span>Email: {n.emailStatus}</span>
                        </div>
                      )}
                    </div>
                    {!n.read && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#18181B] mt-1.5 shrink-0" />
                    )}
                  </div>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
