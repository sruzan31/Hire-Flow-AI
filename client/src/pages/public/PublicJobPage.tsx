import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Sparkles,
  MapPin,
  CheckCircle2,
  ArrowRight,
  Briefcase,
  Share2,
  Check,
  Globe,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card, CardContent } from '@/components/ui/Card';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { Skeleton } from '@/components/ui/Skeleton';
import { ApplyJobModal } from '@/components/applicant/ApplyJobModal';
import { api } from '@/services/api';
import { Job, Workspace } from '@/types';

export function PublicJobPage() {
  const { jobSlug } = useParams<{ jobSlug: string }>();
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [applyModalOpen, setApplyModalOpen] = useState(false);

  useEffect(() => {
    async function loadJob() {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get(`/public/jobs/${jobSlug}`);
        if (res.data.success) {
          setJob(res.data.data.job);
        }
      } catch (err) {
        setError((err as Error).message || 'Job opening not found or no longer active');
      } finally {
        setLoading(false);
      }
    }
    if (jobSlug) {
      loadJob();
    }
  }, [jobSlug]);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col">
        <header className="border-b border-border/80 h-16" />
        <main className="max-w-4xl mx-auto w-full p-6 space-y-4">
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-28 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </main>
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col justify-between p-6">
        <header className="max-w-6xl w-full mx-auto flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            <span className="font-extrabold text-sm">HIRE FLOW AI</span>
          </Link>
          <ThemeToggle />
        </header>

        <div className="max-w-md mx-auto text-center space-y-4 my-auto">
          <div className="w-12 h-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center mx-auto">
            <Briefcase className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold">Position Unavailable</h1>
          <p className="text-xs text-muted-foreground">{error || 'This job opening has been closed or removed.'}</p>
          <Link to="/applicant/jobs">
            <Button size="sm">Browse Other Openings</Button>
          </Link>
        </div>

        <footer className="text-center text-xs text-muted-foreground">
          Hire Flow AI &copy; 2026. Talent Careers.
        </footer>
      </div>
    );
  }

  const workspace = job.workspaceId as Workspace;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Top Navbar */}
      <header className="border-b border-border/80 bg-background/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#FF6B02] via-orange-500 to-amber-400 p-0.5 flex items-center justify-center shadow-md shadow-[#FF6B02]/25">
              <Sparkles className="w-4 h-4 text-[#020108]" />
            </div>
            <div className="flex flex-col">
              <span className="font-extrabold text-sm tracking-tight text-foreground">
                HIRE FLOW AI
              </span>
              <span className="text-[9px] font-mono text-[#FF6B02] font-semibold">
                CAREERS
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopyLink}
              leftIcon={copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
            >
              {copied ? 'Copied' : 'Share'}
            </Button>
            <Button
              size="sm"
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
              onClick={() => setApplyModalOpen(true)}
            >
              Apply Now
            </Button>
          </div>
        </div>
      </header>

      {/* Main Body */}
      <main className="flex-1 max-w-5xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Company Header Card */}
        <div className="p-6 rounded-2xl bg-card border border-border/80 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-secondary/80 border border-border/60 flex items-center justify-center text-primary font-bold text-lg">
                {workspace?.companyName?.charAt(0) || 'C'}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-semibold text-muted-foreground">
                    {workspace?.companyName || 'Company'}
                  </h2>
                  {workspace?.website && (
                    <a
                      href={workspace.website.startsWith('http') ? workspace.website : `https://${workspace.website}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <Globe className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground mt-0.5">
                  {job.title}
                </h1>
              </div>
            </div>

            <Button
              size="lg"
              className="w-full sm:w-auto shadow-md shadow-primary/20"
              onClick={() => setApplyModalOpen(true)}
            >
              Apply for this Position
            </Button>
          </div>

          {/* Quick Details Badges */}
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-border/40 text-xs text-muted-foreground">
            <Badge variant="cyan" size="md">
              {job.department}
            </Badge>
            <span className="flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" />
              {job.location} {job.isRemote && '(Remote)'}
            </span>
            <span className="capitalize font-mono">
              {job.employmentType.replace('-', ' ')}
            </span>
            <span className="capitalize font-mono">
              {job.experienceLevel} Level
            </span>
            {job.salary && (
              <span className="font-mono text-foreground font-semibold">
                ${(job.salary.min / 1000).toFixed(0)}k - ${(job.salary.max / 1000).toFixed(0)}k {job.salary.currency}/yr
              </span>
            )}
          </div>
        </div>

        {/* Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Cols: Description, Responsibilities, Requirements */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardContent className="p-6 space-y-6">
                <div>
                  <h3 className="text-base font-bold text-foreground mb-3">About the Role</h3>
                  <div className="text-xs sm:text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                    {job.description}
                  </div>
                </div>

                {job.responsibilities?.length > 0 && (
                  <div>
                    <h3 className="text-base font-bold text-foreground mb-3">Core Responsibilities</h3>
                    <ul className="space-y-2 text-xs sm:text-sm text-muted-foreground">
                      {job.responsibilities.map((resp, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{resp}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div>
                  <h3 className="text-base font-bold text-foreground mb-3">Required Technical Skills</h3>
                  <div className="flex flex-wrap gap-2">
                    {job.requiredSkills.map((skill) => (
                      <span
                        key={skill}
                        className="px-3 py-1 rounded-lg bg-primary/10 text-primary border border-primary/20 text-xs font-mono font-semibold"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                {job.preferredSkills?.length > 0 && (
                  <div>
                    <h3 className="text-base font-bold text-foreground mb-3">Preferred / Bonus Qualifications</h3>
                    <div className="flex flex-wrap gap-2">
                      {job.preferredSkills.map((skill) => (
                        <span
                          key={skill}
                          className="px-3 py-1 rounded-lg bg-secondary text-muted-foreground border border-border/60 text-xs font-mono"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Col: AI Screening Transparency & Job Summary */}
          <div className="space-y-6">
            <Card>
              <CardContent className="p-5 space-y-4">
                <div className="flex items-center gap-2 pb-3 border-b border-border/60">
                  <Sparkles className="w-4 h-4 text-[#FF6B02]" />
                  <h4 className="text-xs font-bold text-foreground">
                    Transparent Evaluation Criteria
                  </h4>
                </div>

                <p className="text-xs text-muted-foreground leading-relaxed">
                  Hire Flow AI evaluates your resume against this job opening using the following weights:
                </p>

                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Core Skills Match</span>
                    <span className="font-mono font-bold text-primary">{job.screeningWeights.skills}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Domain Experience</span>
                    <span className="font-mono font-bold text-emerald-400">{job.screeningWeights.experience}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Project Evidence</span>
                    <span className="font-mono font-bold text-cyan-400">{job.screeningWeights.projects}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Education</span>
                    <span className="font-mono font-bold text-purple-400">{job.screeningWeights.education}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Preferred Skills</span>
                    <span className="font-mono font-bold text-amber-400">{job.screeningWeights.preferredSkills}%</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-border/40">
                  <Button
                    size="sm"
                    className="w-full"
                    onClick={() => setApplyModalOpen(true)}
                  >
                    Apply Now
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      {/* Apply Job Modal */}
      <ApplyJobModal
        job={job}
        open={applyModalOpen}
        onClose={() => setApplyModalOpen(false)}
        onSuccess={() => setApplyModalOpen(false)}
      />

      {/* Public Footer */}
      <footer className="border-t border-border/60 py-8 text-center text-xs text-muted-foreground bg-secondary/10 mt-12">
        Hire Flow AI Recruitment Platform &bull; Powered by Google Gemini Factual AI Screening
      </footer>
    </div>
  );
}
