import { useState, useEffect, useRef } from 'react';
import { NavLink, Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Briefcase,
  Users,
  FileCheck2,
  Sparkles,
  GitPullRequest,
  Calendar,
  BarChart3,
  ShieldAlert,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Building2,
  ChevronDown,
  Check,
  ArrowUpRight,
} from 'lucide-react';
import { Breadcrumbs } from '@/components/navigation/Breadcrumbs';
import { NotificationsPopover } from '@/components/navigation/NotificationsPopover';
import { ProfileMenu } from '@/components/navigation/ProfileMenu';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { AiAssistantModal } from '@/components/assistant/AiAssistantModal';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/services/api';

interface SearchResultItem {
  id: string;
  type: 'job' | 'candidate';
  title: string;
  subtitle: string;
  to: string;
}

const recruiterNav = [
  { name: 'Overview', to: '/recruiter/overview', icon: LayoutDashboard },
  { name: 'Jobs', to: '/recruiter/jobs', icon: Briefcase },
  { name: 'Candidates', to: '/recruiter/candidates', icon: Users },
  { name: 'Applications', to: '/recruiter/applications', icon: FileCheck2 },
  { name: 'AI Screening', to: '/recruiter/ai-screening', icon: Sparkles, badge: 'AI' },
  { name: 'Hiring Pipeline', to: '/recruiter/pipeline', icon: GitPullRequest },
  { name: 'Interviews', to: '/recruiter/interviews', icon: Calendar },
  { name: 'Analytics', to: '/recruiter/analytics', icon: BarChart3 },
  { name: 'Team', to: '/recruiter/team', icon: ShieldAlert },
  { name: 'Settings', to: '/recruiter/settings', icon: Settings },
];

const SIDEBAR_STORAGE_KEY = 'hireflow_recruiter_sidebar_collapsed';

export function RecruiterLayout() {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  // Lock background scroll and support Escape key while mobile drawer is open
  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        setWorkspaceMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileOpen]);

  // Keyboard shortcut: Ctrl/Cmd + B toggles sidebar (desktop) or drawer (mobile)
  useEffect(() => {
    const handleShortcut = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        if (window.innerWidth < 768) {
          setMobileOpen((prev) => !prev);
        } else {
          toggleCollapsed();
        }
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  // Global Header Search (real API results)
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResultItem[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const workspaceMenuRef = useRef<HTMLDivElement>(null);

  const prefersReducedMotion = useReducedMotion();
  const location = useLocation();
  const navigate = useNavigate();
  const { workspace, memberships, switchWorkspace } = useAuth();

  const companyName = workspace?.companyName || workspace?.name || 'Company Workspace';
  const slug = workspace?.slug || 'workspace';

  // Close search & workspace dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
      if (workspaceMenuRef.current && !workspaceMenuRef.current.contains(e.target as Node)) {
        setWorkspaceMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Debounced real API search across jobs and candidate applications
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchResults([]);
      setSearching(false);
      return;
    }

    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const [jobsRes, appsRes] = await Promise.allSettled([
          api.get('/jobs', { params: { search: q, limit: 4 } }),
          api.get('/applications/recruiter', { params: { search: q, limit: 4 } }),
        ]);

        if (cancelled) return;
        const items: SearchResultItem[] = [];

        if (jobsRes.status === 'fulfilled' && jobsRes.value.data?.success) {
          const jobs = jobsRes.value.data.data?.jobs || [];
          for (const j of jobs.slice(0, 4)) {
            if (!j.title?.toLowerCase().includes(q.toLowerCase()) && !j.department?.toLowerCase().includes(q.toLowerCase())) {
              continue;
            }
            items.push({
              id: `job-${j.id || j._id}`,
              type: 'job',
              title: j.title,
              subtitle: `${j.department || 'General'} • ${j.location || 'Remote'}`,
              to: '/recruiter/jobs',
            });
          }
        }

        if (appsRes.status === 'fulfilled' && appsRes.value.data?.success) {
          const apps = appsRes.value.data.data?.applications || [];
          for (const a of apps.slice(0, 4)) {
            const name = a.candidateName || 'Candidate';
            const email = a.candidateEmail || '';
            if (!name.toLowerCase().includes(q.toLowerCase()) && !email.toLowerCase().includes(q.toLowerCase())) {
              continue;
            }
            items.push({
              id: `app-${a.id || a._id}`,
              type: 'candidate',
              title: name,
              subtitle: `${email} • ${a.status || 'applied'}`,
              to: '/recruiter/candidates',
            });
          }
        }

        setSearchResults(items);
      } catch {
        if (!cancelled) setSearchResults([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  return (
    <div className="min-h-screen bg-[#F5F6F8] text-[#171923] flex flex-col md:flex-row antialiased selection:bg-[#6366F1]/15 selection:text-[#171923] overflow-x-hidden">
      {/* Mobile Drawer Backdrop */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-[#09090B]/35 backdrop-blur-xs z-40 md:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar Navigation */}
      <aside
        id="recruiter-sidebar"
        aria-label="Recruiter sidebar"
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex flex-col border-r border-[#E4E4E7] bg-[#FFFFFF] transition-[width,transform] duration-200 ease-out md:static shrink-0',
          'w-[228px]',
          collapsed ? 'md:w-[68px]' : 'md:w-[228px]',
          mobileOpen ? 'translate-x-0 shadow-xl md:shadow-none' : '-translate-x-full md:translate-x-0'
        )}
      >
        {/* Brand Header with Single Sidebar Toggle */}
        <div
          className={cn(
            'border-b border-[#E4E4E7] flex transition-all duration-200',
            collapsed
              ? 'px-3 py-2.5 md:px-0 md:flex-col md:items-center md:justify-center md:gap-1.5 min-h-[48px]'
              : 'h-12 px-3.5 items-center justify-between'
          )}
        >
          <Link
            to="/"
            className="overflow-hidden group flex items-center gap-2.5 whitespace-nowrap min-w-0"
          >
            <div className="w-8 h-8 rounded-[8px] bg-[#18181B] text-[#FFFFFF] flex items-center justify-center text-xs font-semibold shrink-0">
              H
            </div>
            <span
              className={cn(
                'font-semibold text-[15px] tracking-[-0.02em] text-[#09090B] group-hover:opacity-80 transition-opacity duration-200 whitespace-nowrap overflow-hidden',
                collapsed ? 'md:hidden md:opacity-0' : 'opacity-100'
              )}
            >
              Hire Flow AI
            </span>
          </Link>

          {/* Desktop Collapse/Expand Toggle */}
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
            aria-controls="recruiter-sidebar"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden md:inline-flex w-8 h-8 rounded-[8px] bg-transparent hover:bg-[#F4F4F5] items-center justify-center text-[#52525B] hover:text-[#09090B] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#09090B]"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-[18px] h-[18px]" strokeWidth={1.75} />
            ) : (
              <PanelLeftClose className="w-[18px] h-[18px]" strokeWidth={1.75} />
            )}
          </button>

          {/* Mobile Drawer Close Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Collapse sidebar"
            aria-expanded={mobileOpen}
            aria-controls="recruiter-sidebar"
            title="Collapse sidebar"
            className="md:hidden inline-flex w-8 h-8 rounded-[8px] bg-transparent hover:bg-[#F4F4F5] items-center justify-center text-[#52525B] hover:text-[#09090B] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#09090B]"
          >
            <PanelLeftClose className="w-[18px] h-[18px]" strokeWidth={1.75} />
          </button>
        </div>

        {/* Workspace Switcher */}
        <div
          ref={workspaceMenuRef}
          className={cn('px-3 pt-3.5 relative', collapsed && 'md:px-0 md:flex md:justify-center')}
        >
          <button
            type="button"
            onClick={() => setWorkspaceMenuOpen(!workspaceMenuOpen)}
            aria-label={`Switch workspace (${companyName})`}
            aria-expanded={workspaceMenuOpen}
            title={collapsed ? `${companyName} (${slug}.hireflow.ai)` : undefined}
            className={cn(
              'rounded-[10px] border border-[#E4E4E7] bg-[#FAFAFA] hover:bg-[#F4F4F5] hover:border-[#D4D4D8] flex items-center transition-colors duration-150 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#09090B]',
              collapsed
                ? 'w-full p-2.5 justify-between md:w-10 md:h-10 md:p-0 md:justify-center'
                : 'w-full p-2.5 justify-between'
            )}
          >
            <div className={cn('flex items-center gap-2.5 min-w-0', collapsed && 'md:gap-0')}>
              <div className="w-7 h-7 rounded-[8px] bg-[#FFFFFF] text-[#52525B] flex items-center justify-center shrink-0 border border-[#E4E4E7]">
                <Building2 className="w-4 h-4" strokeWidth={1.75} />
              </div>
              <div className={cn('min-w-0 text-left', collapsed && 'md:hidden')}>
                <div className="text-[13px] font-semibold truncate text-[#09090B] whitespace-nowrap">
                  {companyName}
                </div>
                <div className="text-[13px] text-[#52525B] truncate whitespace-nowrap">
                  {slug}.hireflow.ai
                </div>
              </div>
            </div>
            <ChevronDown
              className={cn(
                'w-3.5 h-3.5 text-[#52525B] shrink-0 ml-1 transition-transform duration-200',
                workspaceMenuOpen && 'rotate-180',
                collapsed && 'md:hidden'
              )}
            />
          </button>

          <AnimatePresence>
            {workspaceMenuOpen && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.98 }}
                transition={{ duration: 0.16 }}
                className={cn(
                  'p-1.5 rounded-[12px] bg-[#FFFFFF] border border-[#E4E4E7] shadow-lg z-50 space-y-1',
                  collapsed
                    ? 'absolute left-3 right-3 mt-1.5 md:left-full md:right-auto md:top-3.5 md:mt-0 md:ml-2 md:w-64'
                    : 'absolute left-3 right-3 mt-1.5'
                )}
              >
                <div className="px-2.5 py-1 text-[10px] font-semibold text-[#52525B] uppercase tracking-wider">
                  Your Workspaces ({memberships.length})
                </div>
                {memberships.length === 0 ? (
                  <div className="px-2.5 py-1.5 text-xs text-[#52525B]">{companyName}</div>
                ) : (
                  memberships.map((m) => {
                    const ws = m.workspace as any;
                    if (!ws) return null;
                    const isCurrent = (ws._id || ws.id) === (workspace?.id || (workspace as any)?._id);
                    return (
                      <button
                        key={ws._id || ws.id}
                        type="button"
                        onClick={async () => {
                          setWorkspaceMenuOpen(false);
                          if (!isCurrent) {
                            await switchWorkspace(ws._id || ws.id);
                          }
                        }}
                        className={cn(
                          'w-full flex items-center justify-between p-2.5 rounded-[8px] text-xs transition-colors duration-150',
                          isCurrent
                            ? 'bg-[#18181B] text-[#FFFFFF] font-medium'
                            : 'hover:bg-[#F4F4F5] text-[#09090B]'
                        )}
                      >
                        <div className="truncate text-left">
                          <div className="truncate">{ws.companyName || ws.name}</div>
                          <div className="text-[11px] opacity-75 truncate">
                            Role: {m.role}
                          </div>
                        </div>
                        {isCurrent && <Check className="w-3.5 h-3.5 shrink-0" />}
                      </button>
                    );
                  })
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Navigation Items */}
        <nav
          aria-label="Recruiter navigation"
          className={cn(
            'flex-1 px-3 py-4 space-y-1',
            collapsed ? 'overflow-y-auto md:overflow-visible md:px-0' : 'overflow-y-auto'
          )}
        >
          <div
            className={cn(
              'px-2.5 pb-2 text-[10px] font-semibold text-[#52525B] uppercase tracking-wider whitespace-nowrap overflow-hidden',
              collapsed && 'md:hidden'
            )}
          >
            Workspace
          </div>

          {recruiterNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end
                onClick={(e) => {
                  e.currentTarget.blur();
                  setMobileOpen(false);
                }}
                aria-label={item.name}
                title={collapsed ? item.name : undefined}
                className={({ isActive }) =>
                  cn(
                    'group relative flex items-center gap-2.5 px-2.5 py-1.5 rounded-[7px] text-[13px] font-medium transition-colors duration-150 select-none whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#09090B]',
                    collapsed && 'md:w-9 md:h-9 md:mx-auto md:justify-center md:px-0 md:py-0',
                    isActive
                      ? 'text-[#FFFFFF] font-medium'
                      : 'text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#09090B]'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId={prefersReducedMotion ? undefined : 'recruiter-sidebar-active'}
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        className="absolute inset-0 rounded-[8px] bg-[#6366F1] -z-0"
                      />
                    )}
                    <span className="relative z-10 inline-flex items-center justify-center shrink-0">
                      <Icon
                        strokeWidth={1.75}
                        className={cn(
                          'w-4 h-4 transition-transform duration-150',
                          !collapsed && 'group-hover:translate-x-0.5',
                          isActive ? 'text-[#FFFFFF]' : 'text-[#52525B] group-hover:text-[#09090B]'
                        )}
                      />
                      {item.badge && collapsed && (
                        <span
                          aria-hidden="true"
                          className={cn(
                            'hidden md:block absolute -top-1 -right-1 w-1.5 h-1.5 rounded-full',
                            isActive ? 'bg-[#FFFFFF]' : 'bg-[#09090B]'
                          )}
                        />
                      )}
                    </span>
                    <span
                      className={cn(
                        'flex-1 truncate relative z-10 transition-opacity duration-200 whitespace-nowrap overflow-hidden',
                        collapsed ? 'md:hidden md:opacity-0' : 'opacity-100'
                      )}
                    >
                      {item.name}
                    </span>
                    {item.badge && (
                      <Badge
                        variant="outline"
                        size="sm"
                        className={cn(
                          'ml-auto text-[10px] font-medium relative z-10 px-1.5 py-0',
                          collapsed && 'md:hidden',
                          isActive
                            ? 'bg-transparent text-[#FFFFFF] border-[#FFFFFF]/30'
                            : 'bg-[#FFFFFF] text-[#52525B] border-[#E4E4E7]'
                        )}
                      >
                        {item.badge}
                      </Badge>
                    )}

                    {/* Collapsed mode hover/focus tooltip (desktop only) */}
                    {collapsed && (
                      <span
                        role="tooltip"
                        className="hidden md:block pointer-events-none absolute left-full ml-3 px-2.5 py-1.5 rounded-[8px] bg-[#18181B] text-[#FFFFFF] text-xs font-medium shadow-sm whitespace-nowrap opacity-0 translate-x-[-4px] group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 group-focus-visible:translate-x-0 transition-all duration-150 z-50"
                      >
                        {item.name}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#F5F6F8]">
        {/* Top Navigation Bar */}
        <header className="h-12 border-b border-[#E5E7EB] bg-[#FFFFFF] sticky top-0 z-30 flex items-center justify-between gap-3 px-4 md:px-6">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            {/* Mobile-only Drawer Open Toggle */}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Expand sidebar"
              aria-expanded={mobileOpen}
              aria-controls="recruiter-sidebar"
              title="Expand sidebar"
              className="md:hidden inline-flex w-8 h-8 rounded-[8px] bg-transparent hover:bg-[#F4F4F5] items-center justify-center text-[#52525B] hover:text-[#09090B] shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#09090B]"
            >
              <PanelLeftOpen className="w-[18px] h-[18px]" strokeWidth={1.75} />
            </button>
            <Breadcrumbs />
          </div>

          {/* Quick Search & Actions (no wrapping) */}
          <div className="flex items-center gap-2 shrink-0 whitespace-nowrap">
            <div ref={searchContainerRef} className="relative">
              {/* Compact search icon button below 1024px */}
              <button
                type="button"
                onClick={() => setSearchOpen((prev) => !prev)}
                aria-label="Search candidates and jobs"
                aria-expanded={searchOpen}
                className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-[8px] border border-[#E4E4E7] bg-[#FFFFFF] text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#09090B] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#09090B]"
              >
                <Search className="w-4 h-4" strokeWidth={1.75} />
              </button>

              {/* Full search input on 1024px+ */}
              <div className="relative hidden lg:flex items-center">
                <Search className="w-4 h-4 absolute left-3 text-[#A1A1AA] pointer-events-none" strokeWidth={1.75} />
                <input
                  type="text"
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  placeholder="Search candidates, jobs..."
                  aria-label="Search candidates and jobs"
                  className="w-56 xl:w-64 h-9 pl-9 pr-3 rounded-[8px] border border-[#E4E4E7] bg-[#FAFAFA] text-[13px] text-[#09090B] placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#18181B] focus:bg-[#FFFFFF] transition-colors"
                />
              </div>

              <AnimatePresence>
                {searchOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 mt-2 w-80 rounded-[12px] border border-[#E4E4E7] bg-[#FFFFFF] shadow-sm p-2 z-50"
                  >
                    <div className="lg:hidden pb-2 mb-2 border-b border-[#E4E4E7]">
                      <div className="relative flex items-center">
                        <Search className="w-4 h-4 absolute left-2.5 text-[#A1A1AA] pointer-events-none" strokeWidth={1.75} />
                        <input
                          type="text"
                          autoFocus
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search candidates, jobs..."
                          aria-label="Search candidates and jobs"
                          className="w-full h-8 pl-8 pr-3 rounded-[8px] border border-[#E4E4E7] bg-[#FAFAFA] text-[13px] text-[#09090B] placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#18181B]"
                        />
                      </div>
                    </div>

                    {searchQuery.trim().length < 2 ? (
                      <div className="px-3 py-3 text-xs text-[#52525B] text-center">
                        Type at least 2 characters to search.
                      </div>
                    ) : searching ? (
                      <div className="px-3 py-4 text-xs text-[#52525B] text-center">
                        Searching workspace...
                      </div>
                    ) : searchResults.length === 0 ? (
                      <div className="px-3 py-4 text-xs text-[#52525B] text-center">
                        No matching jobs or candidates found.
                      </div>
                    ) : (
                      <div className="space-y-1">
                        {searchResults.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setSearchOpen(false);
                              setSearchQuery('');
                              navigate(item.to);
                            }}
                            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-[8px] text-left hover:bg-[#F4F4F5] transition-colors"
                          >
                            <div className="min-w-0">
                              <div className="text-[13px] font-semibold text-[#09090B] truncate">
                                {item.title}
                              </div>
                              <div className="text-xs text-[#52525B] truncate">
                                {item.subtitle}
                              </div>
                            </div>
                            <span className="text-[11px] uppercase px-2 py-0.5 rounded-full bg-[#F4F4F5] text-[#52525B] border border-[#E4E4E7] shrink-0 flex items-center gap-1">
                              {item.type}
                              <ArrowUpRight className="w-3 h-3" strokeWidth={1.75} />
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* AI Copilot Global Trigger (icon-only below 1280px) */}
            <Button
              size="md"
              variant="outline"
              onClick={() => setAssistantOpen(true)}
              aria-label="AI Copilot"
              title="AI Copilot"
              className="h-9 px-2.5 xl:px-3.5 text-[13px] font-medium whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-4 h-4 text-[#52525B] shrink-0" strokeWidth={1.75} />
              <span className="hidden xl:inline whitespace-nowrap">AI Copilot</span>
            </Button>

            <NotificationsPopover />
            <div className="h-5 w-px bg-[#E4E4E7] mx-0.5 shrink-0" />
            <ProfileMenu currentRole="recruiter" />
          </div>
        </header>

        {/* View Content Outlet */}
        <main className="flex-1 px-4 md:px-6 py-4 max-w-[1440px] w-full mx-auto">
          <motion.div
            key={location.pathname}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          >
            <ErrorBoundary fallbackTitle="This page encountered an error">
              <Outlet />
            </ErrorBoundary>
          </motion.div>
        </main>

        {/* Global AI Assistant Modal */}
        <AiAssistantModal open={assistantOpen} onClose={() => setAssistantOpen(false)} />
      </div>
    </div>
  );
}
