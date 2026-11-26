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
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { AiAssistantModal } from '@/components/assistant/AiAssistantModal';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/context/AuthContext';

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

export function RecruiterLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);

  const { workspace, memberships, switchWorkspace } = useAuth();

  const companyName = workspace?.companyName || workspace?.name || 'Company Workspace';
  const slug = workspace?.slug || 'workspace';

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#111111] flex flex-col md:flex-row antialiased selection:bg-[#EEEEEE] selection:text-[#111111]">
      {/* Mobile Drawer Backdrop */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-black/40 backdrop-blur-xs z-40 md:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar Navigation (TechLight #F5F6F7 with #E5E5E5 Border) */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex flex-col border-r border-[#E5E5E5] bg-[#F5F6F7] transition-all duration-200 md:static',
          collapsed ? 'w-20' : 'w-64',
          mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        )}
      >
        {/* Brand Header */}
        <div className="h-16 border-b border-[#E5E5E5] bg-[#FFFFFF] flex items-center justify-between px-5">
          <Link to="/" className="overflow-hidden group">
            {!collapsed ? (
              <span className="font-semibold text-lg tracking-[-0.03em] text-[#111111] group-hover:opacity-80 transition-opacity">
                Hire Flow AI
              </span>
            ) : (
              <span className="font-semibold text-base tracking-tight text-[#111111]">
                H
              </span>
            )}
          </Link>

          {/* Close for mobile */}
          <button
            onClick={() => setMobileOpen(false)}
            className="p-1 rounded text-[#777777] hover:bg-[#EEEEEE] hover:text-[#111111] md:hidden"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Workspace Switcher Pill */}
        {!collapsed && (
          <div className="px-3 pt-3 relative">
            <button
              onClick={() => setWorkspaceMenuOpen(!workspaceMenuOpen)}
              className="w-full p-2.5 rounded-xl border border-[#E5E5E5] bg-[#FFFFFF] hover:bg-[#EEEEEE] flex items-center justify-between transition-all duration-200 ease-ios text-left shadow-xs hover:shadow-sm"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-[#F5F6F7] text-[#111111] flex items-center justify-center shrink-0 border border-[#E5E5E5]">
                  <Building2 className="w-3.5 h-3.5" />
                </div>
                <div className="truncate text-left">
                  <div className="text-xs font-semibold truncate text-[#111111]">{companyName}</div>
                  <div className="text-[10px] text-[#777777] font-mono truncate">{slug}.hireflow.ai</div>
                </div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-[#777777] shrink-0 ml-1" />
            </button>

            {/* Multi-tenant Workspace Switcher Dropdown */}
            {workspaceMenuOpen && (
              <div className="absolute left-3 right-3 mt-1.5 p-1.5 rounded-2xl bg-[#FFFFFF]/95 backdrop-blur-xl border border-[#E5E5E5]/80 shadow-ios-md z-30 space-y-1">
                <div className="px-2.5 py-1 text-[10px] font-bold text-[#777777] uppercase tracking-wider">
                  Your Workspaces ({memberships.length})
                </div>
                {memberships.length === 0 ? (
                  <div className="px-2.5 py-1.5 text-xs text-[#777777]">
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
                        className={`w-full flex items-center justify-between p-2.5 rounded-xl text-xs transition-all duration-200 ease-ios ${
                          isCurrent
                            ? 'bg-[#111111] text-white font-semibold'
                            : 'hover:bg-[#EEEEEE] text-[#111111]'
                        }`}
                      >
                        <div className="truncate text-left">
                          <div className="truncate">{ws.companyName || ws.name}</div>
                          <div className="text-[10px] font-mono opacity-80 truncate">
                            Role: {m.role}
                          </div>
                        </div>
                        {isCurrent && <Check className="w-3.5 h-3.5 shrink-0" />}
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
          <div className={cn('px-2.5 pb-2 text-[10px] font-bold text-[#777777] uppercase tracking-wider', collapsed && 'text-center')}>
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
                    'group relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all duration-200 ease-ios select-none',
                    isActive
                      ? 'bg-[#111111] text-white font-semibold shadow-xs'
                      : 'text-[#777777] hover:bg-[#EEEEEE] hover:text-[#111111]'
                  )
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="flex-1 truncate">{item.name}</span>}

                {!collapsed && item.badge && (
                  <Badge variant="outline" size="sm" className="ml-auto text-[10px] font-bold">
                    {item.badge}
                  </Badge>
                )}
              </NavLink>
            );
          })}
        </div>

        {/* Sidebar Collapse Toggle (Desktop) */}
        <div className="p-3 border-t border-[#E5E5E5] hidden md:block">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="w-full flex items-center justify-center gap-2 p-2 rounded text-xs font-medium text-[#777777] hover:bg-[#EEEEEE] hover:text-[#111111] transition-colors"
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
      <div className="flex-1 flex flex-col min-w-0 bg-[#FFFFFF]">
        {/* Top Navigation Bar with Liquid Glass */}
        <header className="h-16 border-b border-[#E5E5E5]/80 bg-[#FFFFFF]/85 backdrop-blur-md supports-[backdrop-filter]:bg-[#FFFFFF]/75 sticky top-0 z-30 flex items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="p-2 rounded text-[#777777] hover:bg-[#EEEEEE] hover:text-[#111111] md:hidden"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Breadcrumbs />
          </div>

          {/* Quick Search & Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="relative hidden lg:flex items-center">
              <Search className="w-3.5 h-3.5 absolute left-3.5 text-[#777777] pointer-events-none" />
              <input
                type="text"
                placeholder="Search candidates, jobs..."
                className="w-64 pl-10 pr-4 py-2 rounded-xl border border-[#E5E5E5] bg-[#F5F6F7] text-xs text-[#111111] placeholder:text-[#777777] focus:outline-none focus:border-[#111111] focus:bg-[#FFFFFF] focus:ring-2 focus:ring-[#111111]/10 transition-all duration-200 ease-ios"
              />
            </div>

            {/* AI Copilot Global Trigger */}
            <Button
              size="sm"
              variant="outline"
              onClick={() => setAssistantOpen(true)}
              className="rounded-xl border-[#E5E5E5] text-[#111111] bg-[#F5F6F7] hover:bg-[#111111] hover:text-white text-xs flex items-center gap-1.5 font-bold transition-all duration-200 ease-ios active:scale-95 shadow-xs"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">AI Copilot</span>
            </Button>

            <NotificationsPopover />
            <div className="h-5 w-px bg-[#E5E5E5] mx-1" />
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
