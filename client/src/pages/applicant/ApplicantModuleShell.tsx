import React from 'react';
import {
  Search,
  FileCheck2,
  User,
  Bell,
  Settings,
  MapPin,
  Building2,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';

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
    phase: 'Phase 4: Applicant Portal',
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

  // Special presentation for "jobs" view (Job Search UI)
  if (moduleKey === 'jobs') {
    return (
      <div className="space-y-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Explore Career Opportunities
            </h1>
            <Badge variant="cyan" size="sm">Active Openings</Badge>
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
              className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-border/80 bg-secondary/30 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary"
            />
          </div>
          <div className="flex items-center gap-2 w-full md:w-auto">
            <input
              type="text"
              placeholder="Location or 'Remote'"
              className="w-full md:w-44 px-3 py-1.5 rounded-lg border border-border/80 bg-secondary/30 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
            <Button size="sm" className="shrink-0">
              Find Jobs
            </Button>
          </div>
        </div>

        {/* Job Listings Sample */}
        <div className="space-y-3">
          {[
            {
              id: 'j1',
              title: 'Staff Full-Stack Engineer',
              company: 'Vercel',
              location: 'Remote',
              type: 'Full-time',
              salary: '$190k - $250k',
              tags: ['React', 'TypeScript', 'Node.js', 'Next.js'],
              posted: '1 day ago',
            },
            {
              id: 'j2',
              title: 'AI Platform Systems Architect',
              company: 'Scale AI',
              location: 'San Francisco, CA',
              type: 'Full-time',
              salary: '$210k - $280k',
              tags: ['Python', 'PyTorch', 'FastAPI', 'Distributed Systems'],
              posted: '2 days ago',
            },
            {
              id: 'j3',
              title: 'Product Designer (Design Systems)',
              company: 'Figma',
              location: 'Remote',
              type: 'Full-time',
              salary: '$150k - $190k',
              tags: ['Figma', 'UI/UX', 'Tokens', 'Design Systems'],
              posted: '3 days ago',
            },
          ].map((job) => (
            <Card key={job.id} className="hover:border-primary/40 transition">
              <CardContent className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-base font-bold text-foreground">
                      {job.title}
                    </h3>
                    <Badge variant="secondary" size="sm">{job.type}</Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Building2 className="w-3.5 h-3.5" /> {job.company}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> {job.location}
                    </span>
                    <span className="font-mono text-foreground font-semibold">
                      {job.salary}
                    </span>
                    <span className="text-[10px] font-mono">Posted {job.posted}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {job.tags.map((t) => (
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
                  <Button variant="outline" size="sm" onClick={() => alert(`Viewing details for ${job.title}`)}>
                    View Details
                  </Button>
                  <Button size="sm" onClick={() => alert(`Applying to ${job.title}. Backend application flow connects in Phase 4.`)}>
                    Apply Now
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  // Default module presentation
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
