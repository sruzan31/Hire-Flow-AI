import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Building2,
  MapPin,
  UploadCloud,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

const mockApplications = [
  {
    id: 'app-1',
    company: 'Stripe',
    role: 'Staff Infrastructure Engineer',
    location: 'Remote (US/EU)',
    appliedDate: '2 days ago',
    stage: 'Technical Interview',
    statusVariant: 'success' as const,
  },
  {
    id: 'app-2',
    company: 'Vercel',
    role: 'Senior React / Next.js Architect',
    location: 'San Francisco, CA',
    appliedDate: '5 days ago',
    stage: 'AI Screening Review',
    statusVariant: 'cyan' as const,
  },
  {
    id: 'app-3',
    company: 'OpenAI',
    role: 'Distributed Systems Engineer',
    location: 'Remote',
    appliedDate: '1 week ago',
    stage: 'Application Submitted',
    statusVariant: 'default' as const,
  },
];

const mockRecommendedJobs = [
  {
    id: 'job-1',
    company: 'Anthropic',
    role: 'Full Stack AI Systems Engineer',
    location: 'San Francisco, CA / Remote',
    type: 'Full-time',
    salary: '$180,000 - $240,000',
    matchScore: 92,
  },
  {
    id: 'job-2',
    company: 'Linear',
    role: 'Senior Product Engineer (React & TS)',
    location: 'Remote',
    type: 'Full-time',
    salary: '$160,000 - $210,000',
    matchScore: 88,
  },
];

export function ApplicantDashboardPage() {
  const [profileComplete] = useState(75);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-card via-card to-primary/10 border border-border/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FF6B02]/15 text-[#FF6B02] border border-[#FF6B02]/30 text-[11px] font-mono mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Applicant Career Dashboard</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
            Welcome back, Alex
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            You have 3 active applications with 1 upcoming interview invitation.
          </p>
        </div>

        {/* Profile Completion Widget */}
        <div className="p-3 rounded-xl bg-secondary/50 border border-border/60 min-w-[200px]">
          <div className="flex items-center justify-between text-xs mb-1.5 font-medium">
            <span className="text-muted-foreground">Profile Strength</span>
            <span className="font-mono font-bold text-foreground">{profileComplete}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-secondary overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-orange-500 to-[#FF6B02]"
              style={{ width: `${profileComplete}%` }}
            />
          </div>
          <Link
            to="/applicant/profile"
            className="text-[11px] text-primary hover:underline mt-1.5 block font-medium"
          >
            Complete profile (+25%)
          </Link>
        </div>
      </div>

      {/* Grid: Active Applications & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Active Applications */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">
              Active Job Applications
            </h2>
            <Link to="/applicant/applications">
              <Button variant="ghost" size="sm" className="text-xs">
                View all ({mockApplications.length})
              </Button>
            </Link>
          </div>

          <div className="space-y-3">
            {mockApplications.map((app) => (
              <Card key={app.id} className="hover:border-primary/40 transition">
                <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-foreground">
                        {app.role}
                      </span>
                      <Badge variant={app.statusVariant} size="sm">
                        {app.stage}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5" />
                        {app.company}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {app.location}
                      </span>
                      <span className="text-[10px] font-mono">
                        Applied {app.appliedDate}
                      </span>
                    </div>
                  </div>

                  <Button variant="outline" size="sm" className="shrink-0 text-xs">
                    View Progress
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Right Col: Resume & Job Recommendations */}
        <div className="space-y-4">
          <h2 className="text-base font-bold text-foreground">
            Resume & AI Match
          </h2>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Verified Resume</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="p-3 rounded-xl bg-secondary/40 border border-border/60 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-foreground">
                      Alex_Mercer_Resume.pdf
                    </div>
                    <div className="text-[10px] text-muted-foreground font-mono">
                      Parsed with PyMuPDF
                    </div>
                  </div>
                </div>
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              </div>

              <Button
                variant="outline"
                size="sm"
                className="w-full text-xs"
                leftIcon={<UploadCloud className="w-3.5 h-3.5" />}
                onClick={() => alert('Resume upload modal. Connected with Python parser in Phase 5.')}
              >
                Upload Updated Resume
              </Button>
            </CardContent>
          </Card>

          {/* Recommended Jobs */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Recommended For Your Profile
            </h3>

            {mockRecommendedJobs.map((j) => (
              <Card key={j.id} className="p-3 hover:border-cyan-500/40 transition">
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <div>
                    <div className="text-xs font-bold text-foreground">{j.role}</div>
                    <div className="text-[11px] text-muted-foreground">{j.company} &bull; {j.location}</div>
                  </div>
                  <Badge variant="cyan" size="sm">
                    {j.matchScore}% Match
                  </Badge>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-border/40 text-[11px]">
                  <span className="font-mono text-muted-foreground">{j.salary}</span>
                  <Link to="/applicant/jobs" className="text-primary font-semibold hover:underline flex items-center gap-1">
                    Apply <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
