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
    <nav className="flex items-center gap-1.5 text-xs text-muted-foreground select-none" aria-label="Breadcrumb">
      <Link
        to="/"
        className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition"
      >
        <Home className="w-3.5 h-3.5" />
      </Link>
      {pathSegments.map((segment, index) => {
        const url = `/${pathSegments.slice(0, index + 1).join('/')}`;
        const isLast = index === pathSegments.length - 1;
        const label = routeLabels[segment] || segment.replace(/-/g, ' ');

        return (
          <div key={url} className="flex items-center gap-1.5">
            <ChevronRight className="w-3 h-3 text-muted-foreground/50" />
            {isLast ? (
              <span className="font-semibold text-foreground capitalize">
                {label}
              </span>
            ) : (
              <Link
                to={url}
                className="text-muted-foreground hover:text-foreground transition capitalize"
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
