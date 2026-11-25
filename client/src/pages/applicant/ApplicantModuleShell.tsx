import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  FileCheck2,
  User,
  Bell,
  Settings,
  MapPin,
  Building2,
  Briefcase,
  ArrowRight,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { api } from '@/services/api';
import { Job, Workspace } from '@/types';

interface ApplicantModuleConfig {
  title: string;
  description: string;
  badge: string;
  phase: string;
  icon: React.ReactNode;
}

const applicantModuleConfigs: Record<string, ApplicantModuleConfig> = {
  jobs: {
    title: 'Find & Explore Job Openings',
    description: 'Browse verified opportunities, filter by tech stack or location, and apply with instant AI match scoring.',
    badge: 'Job Board',
    phase: 'Phase 3: Job Management',
    icon: <Search className="w-5 h-5 text-cyan-400" />,
  },
  applications: {
    title: 'My Job Applications',
    description: 'Track your application status across review, screening, technical rounds, and offer stages.',
    badge: 'Applications',
    phase: 'Phase 4: Application Tracking',
    icon: <FileCheck2 className="w-5 h-5 text-emerald-400" />,
  },
  profile: {
    title: 'Applicant Profile & Resume',
    description: 'Manage personal details, upload updated resumes, showcase GitHub projects, and highlight key skills.',
    badge: 'Candidate Profile',
    phase: 'Phase 4 & 5: Resume Processing',
    icon: <User className="w-5 h-5 text-indigo-400" />,
  },
  notifications: {
    title: 'Interview & Status Notifications',
    description: 'Real-time updates regarding application progress, interview schedules, and recruiter messages.',
    badge: 'Alerts',
    phase: 'Phase 8: Notifications & Resend',
    icon: <Bell className="w-5 h-5 text-purple-400" />,
  },
  settings: {
    title: 'Candidate Account Settings',
    description: 'Configure notification preferences, login credentials, and privacy visibility.',
    badge: 'Preferences',
    phase: 'Phase 2: Security & Account',
    icon: <Settings className="w-5 h-5 text-slate-400" />,
  },
};

export function ApplicantModuleShell({ moduleKey }: { moduleKey: string }) {
  const config = applicantModuleConfigs[moduleKey] || {
    title: moduleKey.toUpperCase(),
    description: 'Applicant portal module.',
    badge: 'Portal',
    phase: 'Upcoming Phase',
    icon: <Search className="w-5 h-5 text-primary" />,
  };

  // State for live public jobs search
  const [liveJobs, setLiveJobs] = useState<Job[]>([]);
  const [jobsLoading, setJobsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [locationTerm, setLocationTerm] = useState('');

  const loadPublishedJobs = useCallback(async () => {
    setJobsLoading(true);
    try {
      const res = await api.get('/public/jobs', {
        params: {
          search: searchTerm || undefined,
          location: locationTerm || undefined,
        },
      });
      if (res.data.success) {
        setLiveJobs(res.data.data.jobs);
      }
    } catch (err) {
      console.error('Error loading public jobs:', err);
    } finally {
      setJobsLoading(false);
    }
  }, [searchTerm, locationTerm]);

  useEffect(() => {
    if (moduleKey === 'jobs') {
      loadPublishedJobs();
    }
  }, [moduleKey, loadPublishedJobs]);

  // Live Job Board Presentation
  if (moduleKey === 'jobs') {
    return (
      <div className="space-y-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Explore Career Opportunities
            </h1>
            <Badge variant="cyan" size="sm">
              {liveJobs.length} Live Positions
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Search roles across vetted companies with real-time AI requirement alignment.
          </p>
        </div>

        {/* Search Bar */}
        <div className="p-3 rounded-2xl bg-card border border-border/80 flex flex-col md:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-muted-foreground" />
            <input
              type="text"
              placeholder="Job title, keywords, or engineering stack..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-border/80 bg-secondary/30 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary"
            />
          </div>
          <div className="flex items-center gap-2 w-full md:w-auto">
            <input
              type="text"
              placeholder="Location or 'Remote'"
              value={locationTerm}
              onChange={(e) => setLocationTerm(e.target.value)}
              className="w-full md:w-44 px-3 py-1.5 rounded-lg border border-border/80 bg-secondary/30 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
            <Button size="sm" className="shrink-0" onClick={loadPublishedJobs}>
              Search Jobs
            </Button>
          </div>
        </div>

        {/* Live Job Listings Stream */}
        {jobsLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-32 w-full rounded-2xl" />
            ))}
          </div>
        ) : liveJobs.length === 0 ? (
          <EmptyState
            icon={<Briefcase className="w-6 h-6 text-primary" />}
            title="No published jobs found"
            description="Recruiters have not published any jobs matching your search criteria yet. Check back soon!"
          />
        ) : (
          <div className="space-y-3">
            {liveJobs.map((job) => {
              const ws = job.workspaceId as Workspace;
              return (
                <Card key={job._id || job.id} className="hover:border-primary/40 transition">
                  <CardContent className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2.5">
                        <h3 className="text-base font-bold text-foreground">
                          {job.title}
                        </h3>
                        <Badge variant="secondary" size="sm" className="capitalize">
                          {job.employmentType.replace('-', ' ')}
                        </Badge>
                        <Badge variant="cyan" size="sm">
                          {job.department}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1 font-semibold text-foreground">
                          <Building2 className="w-3.5 h-3.5 text-primary" /> {ws?.companyName || 'Company'}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" /> {job.location} {job.isRemote && '(Remote)'}
                        </span>
                        {job.salary && (
                          <span className="font-mono text-foreground font-semibold">
                            ${(job.salary.min / 1000).toFixed(0)}k - ${(job.salary.max / 1000).toFixed(0)}k {job.salary.currency}/yr
                          </span>
                        )}
                        <span className="text-[10px] font-mono">
                          Screening: {job.screeningWeights.skills}% Skills / {job.screeningWeights.experience}% Exp
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {job.requiredSkills.map((t) => (
                          <span
                            key={t}
                            className="text-[10px] px-2 py-0.5 rounded-md bg-secondary/70 border border-border/50 text-muted-foreground font-mono"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Link to={`/jobs/${job.slug}`}>
                        <Button variant="outline" size="sm">
                          View Details
                        </Button>
                      </Link>
                      <Link to={`/jobs/${job.slug}`}>
                        <Button size="sm" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
                          Apply
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // Generic Presentation for other applicant modules
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {config.title}
            </h1>
            <Badge variant="cyan" size="sm">{config.badge}</Badge>
          </div>
          <p className="text-xs text-muted-foreground">{config.description}</p>
        </div>
        <Badge variant="outline" size="sm">{config.phase}</Badge>
      </div>

      <Card>
        <CardContent className="p-8">
          <EmptyState
            icon={config.icon}
            title={config.title}
            description={`This applicant module has been structured in the Phase 1 UI design system. Interactive data will be connected in ${config.phase}.`}
            actionLabel="Return to Dashboard"
            onAction={() => window.history.back()}
          />
        </CardContent>
      </Card>
    </div>
  );
}
