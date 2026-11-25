import React from 'react';
import {
  Sparkles,
  Filter,
  Plus,
  Search,
  GitPullRequest,
  BarChart3,
  Users,
  Briefcase,
  FileText,
  Calendar,
  Shield,
  Settings as SettingsIcon,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';

interface ModuleConfig {
  title: string;
  description: string;
  phase: string;
  badge: string;
  primaryAction: string;
  icon: React.ReactNode;
}

const moduleConfigs: Record<string, ModuleConfig> = {
  jobs: {
    title: 'Job Openings & Requisitions',
    description: 'Create, edit, and publish job positions with custom requirements and AI screening criteria.',
    phase: 'Phase 3: Job Creation & Management',
    badge: 'Requisitions',
    primaryAction: 'Create New Job',
    icon: <Briefcase className="w-5 h-5 text-indigo-400" />,
  },
  candidates: {
    title: 'Candidate Directory & Profiles',
    description: 'Central talent pool with advanced filtering, tags, AI score sorting, and complete resume history.',
    phase: 'Phase 7: Candidate Management',
    badge: 'Talent Pool',
    primaryAction: 'Import Candidate',
    icon: <Users className="w-5 h-5 text-cyan-400" />,
  },
  applications: {
    title: 'Job Applications Inbox',
    description: 'Review incoming applicant submissions, documents, and candidate questionnaires.',
    phase: 'Phase 4: Applicant Portal & Applications',
    badge: 'Inbox',
    primaryAction: 'Export Applications',
    icon: <FileText className="w-5 h-5 text-emerald-400" />,
  },
  'ai-screening': {
    title: 'Google Gemini AI Screening Engine',
    description: 'Weighted match scoring, factual resume verification, criterion-wise explanations, and candidate ranking.',
    phase: 'Phase 6: AI Screening & Candidate Scoring',
    badge: 'AI Engine',
    primaryAction: 'Run Batch Screening',
    icon: <Sparkles className="w-5 h-5 text-cyan-400" />,
  },
  pipeline: {
    title: 'Interactive Kanban Hiring Board',
    description: 'Visual candidate progression across Applied, Screening, Shortlisted, Interview, and Offer stages.',
    phase: 'Phase 8: Hiring Pipeline Kanban',
    badge: 'Pipeline',
    primaryAction: 'Customize Stages',
    icon: <GitPullRequest className="w-5 h-5 text-indigo-400" />,
  },
  interviews: {
    title: 'Interview Scheduling & Calendar',
    description: 'Interviewer assignment, Google Calendar integration, video meeting links, and candidate feedback.',
    phase: 'Phase 8: Interview Management',
    badge: 'Schedule',
    primaryAction: 'Schedule Interview',
    icon: <Calendar className="w-5 h-5 text-purple-400" />,
  },
  analytics: {
    title: 'Recruitment Analytics & Insights',
    description: 'Hiring funnel conversion, time-to-hire, job performance, and applicant velocity metrics.',
    phase: 'Phase 9: Analytics & Funnels',
    badge: 'Metrics',
    primaryAction: 'Download Report',
    icon: <BarChart3 className="w-5 h-5 text-emerald-400" />,
  },
  team: {
    title: 'Team Members & Permissions',
    description: 'Invite recruiters, hiring managers, and interviewers with role-based access control.',
    phase: 'Phase 2: Workspace & Team Management',
    badge: 'RBAC',
    primaryAction: 'Invite Member',
    icon: <Shield className="w-5 h-5 text-amber-400" />,
  },
  settings: {
    title: 'Workspace Settings & Customization',
    description: 'Manage company branding, email templates, screening weights, and integration API keys.',
    phase: 'Phase 2 & 10: Settings & Security',
    badge: 'Preferences',
    primaryAction: 'Save Changes',
    icon: <SettingsIcon className="w-5 h-5 text-slate-400" />,
  },
};

export function RecruiterModuleShell({ moduleKey }: { moduleKey: string }) {
  const config = moduleConfigs[moduleKey] || {
    title: moduleKey.toUpperCase(),
    description: 'Recruitment platform management module.',
    phase: 'Upcoming Phase',
    badge: 'Module',
    primaryAction: 'Action',
    icon: <Sparkles className="w-5 h-5 text-primary" />,
  };

  // Special rendering for Pipeline kanban preview
  if (moduleKey === 'pipeline') {
    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Hiring Pipeline
              </h1>
              <Badge variant="default" size="sm">Kanban</Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Drag-and-drop candidates across hiring stages. Live MongoDB persistence in Phase 7.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" leftIcon={<Filter className="w-3.5 h-3.5" />}>
              Filter by Job
            </Button>
            <Button size="sm" leftIcon={<Plus className="w-3.5 h-3.5" />}>
              Add Custom Stage
            </Button>
          </div>
        </div>

        {/* Pipeline Columns */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3 min-h-[500px]">
          {['Applied (4)', 'Screening (2)', 'Shortlisted (3)', 'Interview (2)', 'Selected (1)', 'Rejected (0)'].map(
            (col, idx) => (
              <div
                key={col}
                className="flex flex-col rounded-2xl bg-secondary/30 border border-border/60 p-3"
              >
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-border/40 text-xs font-semibold text-foreground">
                  <span>{col}</span>
                  <span className="w-2 h-2 rounded-full bg-primary/60" />
                </div>

                <div className="flex-1 space-y-2">
                  {idx === 0 && (
                    <div className="p-3 rounded-xl bg-card border border-border/80 shadow-sm text-xs space-y-1.5 cursor-grab">
                      <div className="font-semibold text-foreground">David Chen</div>
                      <div className="text-[11px] text-muted-foreground">Full Stack Lead</div>
                      <div className="flex items-center justify-between pt-1">
                        <Badge variant="cyan" size="sm">78% Match</Badge>
                        <span className="text-[10px] font-mono text-muted-foreground">2d ago</span>
                      </div>
                    </div>
                  )}

                  {idx === 1 && (
                    <div className="p-3 rounded-xl bg-card border border-border/80 shadow-sm text-xs space-y-1.5 cursor-grab">
                      <div className="font-semibold text-foreground">Sophia Vance</div>
                      <div className="text-[11px] text-muted-foreground">AI Platform Eng</div>
                      <div className="flex items-center justify-between pt-1">
                        <Badge variant="success" size="sm">94% Match</Badge>
                        <span className="text-[10px] font-mono text-muted-foreground">1d ago</span>
                      </div>
                    </div>
                  )}

                  {idx === 2 && (
                    <div className="p-3 rounded-xl bg-card border border-border/80 shadow-sm text-xs space-y-1.5 cursor-grab">
                      <div className="font-semibold text-foreground">Marcus Brody</div>
                      <div className="text-[11px] text-muted-foreground">Staff Dev</div>
                      <div className="flex items-center justify-between pt-1">
                        <Badge variant="success" size="sm">88% Match</Badge>
                        <span className="text-[10px] font-mono text-muted-foreground">3h ago</span>
                      </div>
                    </div>
                  )}

                  <div className="p-2 border border-dashed border-border/50 rounded-xl text-center text-[10px] text-muted-foreground">
                    Drop candidates here
                  </div>
                </div>
              </div>
            )
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Phase Roadmap Ribbon */}
      <div className="p-3 rounded-xl bg-secondary/40 border border-border/60 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          <span className="text-foreground font-medium">
            Frontend UI Shell: <span className="text-muted-foreground">{config.description}</span>
          </span>
        </div>
        <Badge variant="outline" size="sm">
          {config.phase}
        </Badge>
      </div>

      {/* Title & Action Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {config.title}
            </h1>
            <Badge variant="default" size="sm">
              {config.badge}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            {config.description}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" leftIcon={<Filter className="w-3.5 h-3.5" />}>
            Filter
          </Button>
          <Button size="sm" leftIcon={<Plus className="w-3.5 h-3.5" />}>
            {config.primaryAction}
          </Button>
        </div>
      </div>

      {/* Search / Filters Bar */}
      <div className="p-3 rounded-xl bg-card border border-border/80 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-muted-foreground" />
          <input
            type="text"
            placeholder={`Search ${config.badge.toLowerCase()}...`}
            className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-border/80 bg-secondary/30 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:bg-background"
          />
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-muted-foreground">Status:</span>
          <select className="bg-secondary/40 border border-border/80 rounded-lg px-2.5 py-1 text-xs text-foreground focus:outline-none">
            <option>All Items</option>
            <option>Active</option>
            <option>Pending</option>
            <option>Archived</option>
          </select>
        </div>
      </div>

      {/* Main Container Card / Empty State */}
      <Card>
        <CardContent className="p-6">
          <EmptyState
            icon={config.icon}
            title={`No ${config.title} configured yet`}
            description={`This module is fully structured in the Phase 1 UI design system. Backend integration and business logic will be bound during ${config.phase}.`}
            actionLabel={config.primaryAction}
            onAction={() => alert(`Triggered: ${config.primaryAction}`)}
          />
        </CardContent>
      </Card>
    </div>
  );
}
