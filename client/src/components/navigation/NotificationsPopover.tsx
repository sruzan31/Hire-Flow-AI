import { useState, useRef, useEffect } from 'react';
import { Bell, Check, Sparkles, UserCheck, Calendar, Briefcase, Trash2 } from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { motion, AnimatePresence } from 'framer-motion';

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  time: string;
  read: boolean;
  type: 'ai' | 'candidate' | 'interview' | 'job';
}

const initialNotifications: NotificationItem[] = [
  {
    id: 'n1',
    title: 'AI Screening Complete',
    description: 'Gemini scored 4 new candidates for Senior Full Stack Engineer. Top score: 94%.',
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
    description: 'Technical Round 1 scheduled with David Chen for tomorrow at 2:00 PM.',
    time: '2h ago',
    read: true,
    type: 'interview',
  },
  {
    id: 'n4',
    title: 'Job Published Successfully',
    description: 'Staff AI Engineer is now live and accepting applications.',
    time: '1d ago',
    read: true,
    type: 'job',
  },
];

export function NotificationsPopover() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>(initialNotifications);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const popoverRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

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

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const clearAll = () => {
    setNotifications([]);
  };

  const toggleRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: !n.read } : n))
    );
  };

  const displayed = filter === 'unread' ? notifications.filter((n) => !n.read) : notifications;

  const getIcon = (type: NotificationItem['type']) => {
    switch (type) {
      case 'ai':
        return <Sparkles className="w-4 h-4 text-[#FF6B02]" />;
      case 'candidate':
        return <UserCheck className="w-4 h-4 text-emerald-400" />;
      case 'interview':
        return <Calendar className="w-4 h-4 text-[#FF8A33]" />;
      case 'job':
        return <Briefcase className="w-4 h-4 text-amber-400" />;
    }
  };

  return (
    <div className="relative" ref={popoverRef}>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setOpen(!open)}
        className="relative text-muted-foreground hover:text-foreground"
        title="Notifications"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FF6B02] opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#FF6B02]"></span>
          </span>
        )}
      </Button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-[#292532] bg-[#17141F] p-4 shadow-2xl shadow-black/80 z-50 text-[#F5F3F7]"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-border/60">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-foreground">Notifications</span>
                {unreadCount > 0 && (
                  <Badge variant="default" size="sm">
                    {unreadCount} new
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-1">
                {unreadCount > 0 && (
                  <button
                    onClick={markAllAsRead}
                    className="text-[11px] text-muted-foreground hover:text-foreground transition flex items-center gap-1 p-1"
                    title="Mark all as read"
                  >
                    <Check className="w-3 h-3 text-emerald-400" />
                    Read all
                  </button>
                )}
                {notifications.length > 0 && (
                  <button
                    onClick={clearAll}
                    className="text-[11px] text-muted-foreground hover:text-rose-400 transition p-1"
                    title="Clear all"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            {/* Filter Toggle */}
            <div className="flex items-center gap-2 py-2 border-b border-border/40 text-xs">
              <button
                onClick={() => setFilter('all')}
                className={`px-2 py-0.5 rounded-md font-medium transition ${
                  filter === 'all'
                    ? 'bg-secondary text-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                All ({notifications.length})
              </button>
              <button
                onClick={() => setFilter('unread')}
                className={`px-2 py-0.5 rounded-md font-medium transition ${
                  filter === 'unread'
                    ? 'bg-secondary text-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Unread ({unreadCount})
              </button>
            </div>

            {/* Items List */}
            <div className="max-h-72 overflow-y-auto divide-y divide-border/30 mt-1">
              {displayed.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  No notifications to display
                </div>
              ) : (
                displayed.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => toggleRead(n.id)}
                    className={`p-3 flex items-start gap-3 rounded-xl transition cursor-pointer hover:bg-secondary/40 ${
                      !n.read ? 'bg-primary/5' : ''
                    }`}
                  >
                    <div className="mt-0.5 w-8 h-8 rounded-lg bg-secondary/80 border border-border/60 flex items-center justify-center shrink-0">
                      {getIcon(n.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <h4 className="text-xs font-semibold text-foreground truncate">
                          {n.title}
                        </h4>
                        <span className="text-[10px] text-muted-foreground shrink-0 font-mono">
                          {n.time}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground leading-snug line-clamp-2">
                        {n.description}
                      </p>
                    </div>
                    {!n.read && (
                      <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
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
