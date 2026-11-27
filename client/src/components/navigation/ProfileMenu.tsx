import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User as UserIcon, LogOut, ArrowRightLeft, ShieldCheck, ChevronDown, Check } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/context/AuthContext';

export interface ProfileMenuProps {
  currentRole: 'recruiter' | 'applicant';
}

export function ProfileMenu({ currentRole }: ProfileMenuProps) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const userName = user?.name || (currentRole === 'recruiter' ? 'Sarah Connor' : 'Alex Mercer');
  const userEmail = user?.email || (currentRole === 'recruiter' ? 'sarah@company.com' : 'alex@domain.com');

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const toggleRole = () => {
    setOpen(false);
    if (currentRole === 'recruiter') {
      navigate('/applicant/dashboard');
    } else {
      navigate('/recruiter/overview');
    }
  };

  const handleLogout = async () => {
    setOpen(false);
    await logout();
    navigate('/login');
  };

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label="User account menu"
        aria-expanded={open}
        className="flex items-center gap-2 p-1.5 rounded-[8px] hover:bg-[#F4F4F5] transition border border-transparent hover:border-[#E4E4E7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#09090B] whitespace-nowrap shrink-0"
      >
        <div className="w-8 h-8 rounded-[8px] bg-[#18181B] text-[#FFFFFF] flex items-center justify-center text-xs font-semibold shrink-0">
          {userName.charAt(0).toUpperCase()}
        </div>
        <div className="hidden xl:flex flex-col text-left max-w-[140px] min-w-0">
          <span className="text-[13px] font-semibold text-[#09090B] leading-tight truncate">
            {userName}
          </span>
          <span className="text-[11px] text-[#52525B] capitalize leading-tight">
            {user?.role || currentRole}
          </span>
        </div>
        <ChevronDown className="w-3.5 h-3.5 text-[#52525B] hidden xl:block shrink-0" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="absolute right-0 mt-2 w-64 rounded-2xl border border-[#E5E5E5]/80 bg-[#FFFFFF]/95 backdrop-blur-xl p-3 shadow-ios-md z-50 text-[#111111]"
          >
            {/* User identity */}
            <div className="p-2 border-b border-border/60 mb-2">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-foreground truncate">{userName}</span>
                <Badge variant={user?.role === 'recruiter' ? 'default' : 'cyan'} size="sm">
                  {user?.role || currentRole}
                </Badge>
              </div>
              <span className="text-[11px] text-muted-foreground truncate block font-mono">
                {userEmail}
              </span>
            </div>

            {/* Role switcher toggle */}
            <div className="p-2 rounded-xl bg-secondary/50 border border-border/40 mb-2">
              <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                Switch Perspective
              </div>
              <button
                onClick={toggleRole}
                className="w-full flex items-center justify-between text-xs py-1.5 px-2 rounded-lg bg-card hover:bg-secondary transition border border-border/60 text-foreground font-medium"
              >
                <div className="flex items-center gap-2">
                  <ArrowRightLeft className="w-3.5 h-3.5 text-primary" />
                  <span>Switch to {currentRole === 'recruiter' ? 'Applicant Portal' : 'Recruiter Hub'}</span>
                </div>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              </button>
            </div>

            {/* Quick links */}
            <div className="space-y-1 text-xs">
              <Link
                to={currentRole === 'recruiter' ? '/recruiter/settings' : '/applicant/profile'}
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition"
              >
                <UserIcon className="w-3.5 h-3.5" />
                <span>Profile & Account</span>
              </Link>

              {currentRole === 'recruiter' && (
                <Link
                  to="/recruiter/team"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Team & Permissions</span>
                </Link>
              )}

              <div className="border-t border-border/40 my-1 pt-1">
                <button
                  onClick={handleLogout}
                  className="w-full text-left flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-rose-400 hover:bg-rose-500/10 transition"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Log out</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
