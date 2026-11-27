import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';

const routeLabels: Record<string, string> = {
  recruiter: 'Recruiter Hub',
  applicant: 'Applicant Portal',
  overview: 'Overview',
  jobs: 'Jobs',
  candidates: 'Candidates',
  applications: 'Applications',
  'ai-screening': 'AI Resume Screening',
  pipeline: 'Hiring Pipeline',
  interviews: 'Interviews',
  analytics: 'Analytics',
  team: 'Team Management',
  settings: 'Settings',
  dashboard: 'Dashboard',
  profile: 'My Profile',
  notifications: 'Notifications',
};

export function Breadcrumbs() {
  const location = useLocation();
  const pathSegments = location.pathname.split('/').filter(Boolean);

  if (pathSegments.length === 0) return null;

  return (
    <nav
      className="flex items-center gap-1.5 text-[13px] text-[#52525B] select-none whitespace-nowrap min-w-0"
      aria-label="Breadcrumb"
    >
      <Link
        to="/"
        aria-label="Home"
        className="flex items-center gap-1 text-[#52525B] hover:text-[#09090B] transition shrink-0"
      >
        <Home className="w-3.5 h-3.5" />
      </Link>
      {pathSegments.map((segment, index) => {
        const url = `/${pathSegments.slice(0, index + 1).join('/')}`;
        const isLast = index === pathSegments.length - 1;
        const label = routeLabels[segment] || segment.replace(/-/g, ' ');

        return (
          <div key={url} className="flex items-center gap-1.5 whitespace-nowrap shrink-0">
            <ChevronRight className="w-3 h-3 text-[#A1A1AA] shrink-0" />
            {isLast ? (
              <span className="font-semibold text-[#09090B] whitespace-nowrap">
                {label}
              </span>
            ) : (
              <Link
                to={url}
                className="text-[#52525B] hover:text-[#09090B] transition whitespace-nowrap"
              >
                {label}
              </Link>
            )}
          </div>
        );
      })}
    </nav>
  );
}
