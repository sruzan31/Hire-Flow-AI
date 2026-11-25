import { useState } from 'react';
import { NavLink, Link, Outlet } from 'react-router-dom';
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
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  Search,
  Building2,
  ChevronDown,
  Check,
} from 'lucide-react';
import { Breadcrumbs } from '@/components/navigation/Breadcrumbs';
import { NotificationsPopover } from '@/components/navigation/NotificationsPopover';
import { ProfileMenu } from '@/components/navigation/ProfileMenu';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { AiAssistantModal } from '@/components/assistant/AiAssistantModal';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/context/AuthContext';

const recruiterNav = [
  { name: 'Overview', to: '/recruiter/overview', icon: LayoutDashboard },
  { name: 'Jobs', to: '/recruiter/jobs', icon: Briefcase, count: '12' },
  { name: 'Candidates', to: '/recruiter/candidates', icon: Users, count: '148' },
  { name: 'Applications', to: '/recruiter/applications', icon: FileCheck2 },
  { name: 'AI Screening', to: '/recruiter/ai-screening', icon: Sparkles, badge: 'AI' },
  { name: 'Hiring Pipeline', to: '/recruiter/pipeline', icon: GitPullRequest },
  { name: 'Interviews', to: '/recruiter/interviews', icon: Calendar, count: '5' },
  { name: 'Analytics', to: '/recruiter/analytics', icon: BarChart3 },
  { name: 'Team', to: '/recruiter/team', icon: ShieldAlert },
  { name: 'Settings', to: '/recruiter/settings', icon: Settings },
];

export function RecruiterLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);

  const { workspace, memberships, switchWorkspace } = useAuth();

  const companyName = workspace?.companyName || workspace?.name || 'Company Workspace';
  const slug = workspace?.slug || 'workspace';

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col md:flex-row antialiased">
      {/* Mobile Drawer Backdrop */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar Navigation */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex flex-col border-r border-border/80 bg-[hsl(var(--surface-sidebar))] transition-all duration-200 md:static',
          collapsed ? 'w-20' : 'w-64',
          mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        )}
      >
        {/* Brand Header */}
        <div className="h-16 border-b border-border/60 flex items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-3 overflow-hidden">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#FF6B02] via-orange-500 to-amber-400 p-0.5 flex items-center justify-center shrink-0 shadow-md shadow-[#FF6B02]/25">
              <Sparkles className="w-5 h-5 text-[#020108]" />
            </div>
            {!collapsed && (
              <div className="flex flex-col">
                <span className="font-extrabold text-sm tracking-tight text-foreground truncate">
                  HIRE FLOW
                </span>
                <span className="text-[10px] font-mono text-[#FF6B02] font-semibold">
                  RECRUITER WORKSPACE
                </span>
              </div>
            )}
          </Link>

          {/* Close for mobile */}
          <button
            onClick={() => setMobileOpen(false)}
            className="p-1 rounded-lg text-muted-foreground hover:bg-secondary md:hidden"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Workspace Switcher Pill */}
        {!collapsed && (
          <div className="px-3 pt-3 relative">
            <button
              onClick={() => setWorkspaceMenuOpen(!workspaceMenuOpen)}
              className="w-full p-2 rounded-xl bg-secondary/50 hover:bg-secondary/70 border border-border/60 flex items-center justify-between transition text-left"
            >
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-6 h-6 rounded-md bg-[#FF6B02]/15 text-[#FF6B02] flex items-center justify-center shrink-0">
                  <Building2 className="w-3.5 h-3.5" />
                </div>
                <div className="truncate text-left">
                  <div className="text-xs font-semibold truncate text-foreground">{companyName}</div>
                  <div className="text-[10px] text-muted-foreground font-mono truncate">{slug}.hireflow.ai</div>
                </div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-muted-foreground shrink-0 ml-1" />
            </button>

            {/* Multi-tenant Workspace Switcher Dropdown */}
            {workspaceMenuOpen && (
              <div className="absolute left-3 right-3 mt-1.5 p-1.5 rounded-xl bg-card border border-border/80 shadow-2xl z-30 space-y-1">
                <div className="px-2 py-1 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                  Your Workspaces ({memberships.length})
                </div>
                {memberships.length === 0 ? (
                  <div className="px-2 py-1.5 text-xs text-muted-foreground">
                    {companyName}
                  </div>
                ) : (
                  memberships.map((m) => {
                    const ws = m.workspace as any;
                    const isCurrent = (ws._id || ws.id) === (workspace?.id || (workspace as any)?._id);
                    return (
                      <button
                        key={ws._id || ws.id}
                        onClick={async () => {
                          setWorkspaceMenuOpen(false);
                          if (!isCurrent) {
                            await switchWorkspace(ws._id || ws.id);
                          }
                        }}
                        className={`w-full flex items-center justify-between p-2 rounded-lg text-xs transition ${
                          isCurrent
                            ? 'bg-primary/10 text-primary font-semibold'
                            : 'hover:bg-secondary text-foreground'
                        }`}
                      >
                        <div className="truncate text-left">
                          <div className="truncate">{ws.companyName || ws.name}</div>
                          <div className="text-[10px] text-muted-foreground font-mono truncate">
                            Role: {m.role}
                          </div>
                        </div>
                        {isCurrent && <Check className="w-3.5 h-3.5 text-primary shrink-0" />}
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>
        )}

        {/* Navigation Items */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          <div className={cn('px-2 pb-2 text-[10px] font-bold text-muted-foreground uppercase tracking-wider', collapsed && 'text-center')}>
            {collapsed ? '•••' : 'Recruitment Modules'}
          </div>

          {recruiterNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                title={collapsed ? item.name : undefined}
                className={({ isActive }) =>
                  cn(
                    'group relative flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition duration-150 select-none',
                    isActive
                      ? 'bg-[#FF6B02] text-[#020108] font-bold shadow-sm shadow-[#FF6B02]/25'
                      : 'text-[#77717F] hover:bg-[#17141F] hover:text-[#F5F3F7]'
                  )
                }
              >
                <Icon className="w-4 h-4 shrink-0 transition-transform group-hover:scale-105" />
                {!collapsed && <span className="flex-1 truncate">{item.name}</span>}

                {!collapsed && item.badge && (
                  <Badge variant="cyan" size="sm" className="ml-auto">
                    {item.badge}
                  </Badge>
                )}

                {!collapsed && item.count && (
                  <span className="ml-auto text-[11px] font-mono opacity-60">
                    {item.count}
                  </span>
                )}
              </NavLink>
            );
          })}
        </div>

        {/* Sidebar Collapse Toggle (Desktop) */}
        <div className="p-3 border-t border-border/60 hidden md:block">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="w-full flex items-center justify-center gap-2 p-2 rounded-xl text-xs font-medium text-muted-foreground hover:bg-secondary/60 hover:text-foreground transition"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <>
                <ChevronLeft className="w-4 h-4" />
                <span>Collapse sidebar</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation Bar */}
        <header className="h-16 border-b border-border/80 bg-background/80 backdrop-blur-md sticky top-0 z-30 flex items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="p-2 rounded-lg text-muted-foreground hover:bg-secondary md:hidden"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Breadcrumbs />
          </div>

          {/* Quick Search & Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="relative hidden lg:flex items-center">
              <Search className="w-3.5 h-3.5 absolute left-3 text-muted-foreground pointer-events-none" />
              <input
                type="text"
                placeholder="Search candidates, jobs (Cmd+K)..."
                className="w-64 pl-9 pr-4 py-1.5 rounded-lg border border-[#292532] bg-[#0D0B14] text-xs text-[#F5F3F7] placeholder:text-[#77717F] focus:outline-none focus:border-[#FF6B02] focus:bg-[#17141F] transition"
              />
            </div>

            {/* AI Copilot Global Trigger */}
            <Button
              size="sm"
              variant="outline"
              onClick={() => setAssistantOpen(true)}
              className="border-[#FF6B02]/30 text-[#FF6B02] bg-[#FF6B02]/10 hover:bg-[#FF6B02] hover:text-[#020108] text-xs flex items-center gap-1.5 font-bold transition"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">AI Copilot</span>
            </Button>

            <ThemeToggle />
            <NotificationsPopover />
            <div className="h-5 w-px bg-border/60 mx-1" />
            <ProfileMenu currentRole="recruiter" />
          </div>
        </header>

        {/* View Content Outlet */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>

        {/* Global AI Assistant Modal */}
        <AiAssistantModal open={assistantOpen} onClose={() => setAssistantOpen(false)} />
      </div>
    </div>
  );
}
