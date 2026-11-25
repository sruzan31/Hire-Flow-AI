import { useState } from 'react';
import { NavLink, Link, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  Search,
  FileCheck2,
  User,
  Bell,
  Settings,
  Sparkles,
  Menu,
  X,
} from 'lucide-react';
import { Breadcrumbs } from '@/components/navigation/Breadcrumbs';
import { NotificationsPopover } from '@/components/navigation/NotificationsPopover';
import { ProfileMenu } from '@/components/navigation/ProfileMenu';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

const applicantNav = [
  { name: 'Dashboard', to: '/applicant/dashboard', icon: LayoutDashboard },
  { name: 'Find Jobs', to: '/applicant/jobs', icon: Search, badge: 'Live' },
  { name: 'My Applications', to: '/applicant/applications', icon: FileCheck2, count: '3' },
  { name: 'My Profile', to: '/applicant/profile', icon: User },
  { name: 'Notifications', to: '/applicant/notifications', icon: Bell },
  { name: 'Settings', to: '/applicant/settings', icon: Settings },
];

export function ApplicantLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col antialiased">
      {/* Top Navbar */}
      <header className="border-b border-border/80 bg-background/90 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Logo & Navigation */}
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#FF6B02] via-orange-500 to-amber-400 p-0.5 flex items-center justify-center shadow-md shadow-[#FF6B02]/25">
                <Sparkles className="w-5 h-5 text-[#020108]" />
              </div>
              <div className="flex flex-col">
                <span className="font-extrabold text-sm tracking-tight text-foreground">
                  HIRE FLOW
                </span>
                <span className="text-[10px] font-mono text-[#FF6B02] font-semibold">
                  APPLICANT PORTAL
                </span>
              </div>
            </Link>

            {/* Desktop Navbar Links */}
            <nav className="hidden md:flex items-center gap-1">
              {applicantNav.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition duration-150',
                        isActive
                          ? 'bg-[#FF6B02]/15 text-[#FF6B02] border border-[#FF6B02]/30 font-semibold shadow-[0_0_15px_rgba(255,107,2,0.15)]'
                          : 'text-[#77717F] hover:text-[#F5F3F7] hover:bg-[#17141F]'
                      )
                    }
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.name}</span>
                    {item.badge && (
                      <Badge variant="cyan" size="sm">
                        {item.badge}
                      </Badge>
                    )}
                  </NavLink>
                );
              })}
            </nav>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            <NotificationsPopover />
            <div className="h-5 w-px bg-border/60 mx-1 hidden sm:block" />
            <ProfileMenu currentRole="applicant" />

            {/* Mobile menu button */}
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="p-2 rounded-lg text-muted-foreground hover:bg-secondary md:hidden"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="border-b border-border/80 bg-card md:hidden overflow-hidden"
            >
              <div className="px-4 py-3 space-y-1">
                {applicantNav.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition',
                          isActive
                            ? 'bg-primary text-primary-foreground font-semibold'
                            : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
                        )
                      }
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className="w-4 h-4" />
                        <span>{item.name}</span>
                      </div>
                      {item.count && (
                        <span className="text-xs font-mono opacity-70">
                          {item.count}
                        </span>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Subheader Breadcrumb ribbon */}
      <div className="border-b border-border/60 bg-secondary/20 py-2.5 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <Breadcrumbs />
        </div>
      </div>

      {/* Main Content View */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t border-border/60 py-6 text-center text-xs text-muted-foreground">
        Hire Flow AI &copy; 2026. Candidate Career Portal & Application Tracking.
      </footer>
    </div>
  );
}
