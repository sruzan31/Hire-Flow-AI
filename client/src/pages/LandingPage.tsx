import { Link } from 'react-router-dom';
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  GitPullRequest,
  BarChart3,
  Search,
  FileText,
  Brain,
  Sliders,
  Award,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { motion } from 'framer-motion';

export function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col selection:bg-primary/20 selection:text-primary">
      {/* Navigation */}
      <header className="border-b border-border/70 backdrop-blur-md sticky top-0 z-50 bg-background/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#FF6B02] via-orange-500 to-amber-400 p-0.5 flex items-center justify-center shadow-lg shadow-[#FF6B02]/25">
              <Sparkles className="w-5 h-5 text-[#020108]" />
            </div>
            <div className="flex flex-col">
              <span className="font-extrabold text-base tracking-tight text-foreground">
                HIRE FLOW AI
              </span>
              <span className="text-[9px] font-mono text-[#FF6B02] tracking-wider font-semibold">
                INTELLIGENT ATS
              </span>
            </div>
          </Link>

          {/* Desktop links */}
          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-muted-foreground">
            <a href="#features" className="hover:text-foreground transition">Features</a>
            <a href="#engine" className="hover:text-foreground transition">AI Screening Engine</a>
            <a href="#pipeline" className="hover:text-foreground transition">Kanban Pipeline</a>
            <Link to="/applicant/jobs" className="hover:text-foreground transition">Browse Jobs</Link>
          </nav>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link to="/login">
              <Button variant="ghost" size="sm">Sign In</Button>
            </Link>
            <Link to="/register">
              <Button variant="primary" size="sm">Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-20 pb-24 md:pt-28 md:pb-32">
        {/* Subtle radial glow background */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-[#FF6B02]/12 blur-[130px] rounded-full pointer-events-none" />
        <div className="absolute top-1/3 left-1/3 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[250px] bg-orange-600/8 blur-[110px] rounded-full pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#17141F] border border-[#292532] text-foreground text-xs font-medium mb-6 shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#FF6B02]" />
            <span className="text-muted-foreground">Next-Gen ATS powered by</span>
            <span className="font-semibold text-[#FF6B02]">Google Gemini AI</span>
            <Badge variant="cyan" size="sm">v1.0</Badge>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-foreground leading-[1.1] max-w-4xl mx-auto mb-6"
          >
            Precision Hiring, Powered by{' '}
            <span className="bg-gradient-to-r from-orange-400 via-[#FF6B02] to-amber-300 bg-clip-text text-transparent">
              Factual AI Reasoning
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-muted-foreground text-base sm:text-lg lg:text-xl max-w-2xl mx-auto leading-relaxed mb-10"
          >
            Stop drowning in unread resumes. Hire Flow parses PDFs & DOCXs, 
            verifies factual evidence, computes custom weighted scores, and accelerates candidate shortlisting without hallucinations.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="flex flex-wrap items-center justify-center gap-3 sm:gap-4"
          >
            <Link to="/recruiter/overview">
              <Button size="lg" className="shadow-lg shadow-primary/25">
                <span>Enter Recruiter Hub</span>
                <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            </Link>
            <Link to="/applicant/jobs">
              <Button variant="outline" size="lg">
                <Search className="w-4 h-4 mr-1.5 text-[#FF6B02]" />
                <span>Explore Open Jobs</span>
              </Button>
            </Link>
          </motion.div>

          {/* Platform Stat Strip */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto text-left"
          >
            <div className="p-4 rounded-2xl bg-card/60 border border-border/80 backdrop-blur-md">
              <div className="text-2xl font-bold font-mono text-foreground">94.8%</div>
              <div className="text-xs text-muted-foreground mt-0.5">Resume Match Accuracy</div>
            </div>
            <div className="p-4 rounded-2xl bg-card/60 border border-border/80 backdrop-blur-md">
              <div className="text-2xl font-bold font-mono text-foreground">4.2x</div>
              <div className="text-xs text-muted-foreground mt-0.5">Faster Candidate Screening</div>
            </div>
            <div className="p-4 rounded-2xl bg-card/60 border border-border/80 backdrop-blur-md">
              <div className="text-2xl font-bold font-mono text-foreground">100%</div>
              <div className="text-xs text-muted-foreground mt-0.5">Factual Evidence Tracing</div>
            </div>
            <div className="p-4 rounded-2xl bg-card/60 border border-border/80 backdrop-blur-md">
              <div className="text-2xl font-bold font-mono text-foreground">0%</div>
              <div className="text-xs text-muted-foreground mt-0.5">Demographic Bias Inference</div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Interactive Feature Architecture Showcase */}
      <section id="features" className="py-20 border-t border-border/60 bg-secondary/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <Badge variant="purple" size="md" className="mb-3">
              Full Spectrum SaaS Architecture
            </Badge>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight">
              Designed for High-Velocity Recruiting Teams
            </h2>
            <p className="text-muted-foreground text-sm sm:text-base mt-3">
              Two connected portals: enterprise ATS control center for recruiters and a high-transparency application portal for candidates.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Card 1 */}
            <div className="p-6 rounded-2xl bg-card border border-border/80 shadow-sm flex flex-col justify-between hover:border-primary/40 transition">
              <div>
                <div className="w-12 h-12 rounded-xl bg-[#FF6B02]/10 border border-[#FF6B02]/20 text-[#FF6B02] flex items-center justify-center mb-5">
                  <Brain className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-foreground mb-2">
                  Gemini Factual Screening
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed mb-4">
                  Extracts verified candidate experience, skills, education, and portfolio projects using PyMuPDF and computes custom weighted match scores.
                </p>
              </div>
              <div className="pt-4 border-t border-border/40 flex items-center gap-2 text-xs text-[#FF6B02] font-semibold">
                <CheckCircle2 className="w-4 h-4" /> Zero-Hallucination Guardrails
              </div>
            </div>

            {/* Card 2 */}
            <div className="p-6 rounded-2xl bg-card border border-border/80 shadow-sm flex flex-col justify-between hover:border-primary/40 transition">
              <div>
                <div className="w-12 h-12 rounded-xl bg-[#FF6B02]/10 border border-[#FF6B02]/20 text-[#FF6B02] flex items-center justify-center mb-5">
                  <GitPullRequest className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-foreground mb-2">
                  Interactive Kanban Pipeline
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed mb-4">
                  Drag and drop candidates across Applied, Screening, Shortlisted, Interview, and Offer stages with audit activity logs.
                </p>
              </div>
              <div className="pt-4 border-t border-border/40 flex items-center gap-2 text-xs text-[#FF6B02] font-semibold">
                <CheckCircle2 className="w-4 h-4" /> Real-Time Stage Synchronization
              </div>
            </div>

            {/* Card 3 */}
            <div className="p-6 rounded-2xl bg-card border border-border/80 shadow-sm flex flex-col justify-between hover:border-primary/40 transition">
              <div>
                <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mb-5">
                  <BarChart3 className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-foreground mb-2">
                  Recruitment Funnel Analytics
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed mb-4">
                  Inspect conversion ratios, applicant velocity, time-to-hire, and job-wise performance directly from production records.
                </p>
              </div>
              <div className="pt-4 border-t border-border/40 flex items-center gap-2 text-xs text-emerald-400 font-semibold">
                <CheckCircle2 className="w-4 h-4" /> Live Mongoose Aggregate Data
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* AI Screening Formula Breakdown */}
      <section id="engine" className="py-20 border-t border-border/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <Badge variant="cyan" size="md" className="mb-3">
                Scoring Algorithm
              </Badge>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight mb-4">
                Transparent, Weighted AI Candidate Evaluation
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed mb-6">
                Recruiters maintain complete control. Customize the algorithm's weights to fit specialized engineering, design, or leadership roles.
              </p>

              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-secondary/40 border border-border/60 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Sliders className="w-4 h-4 text-primary" />
                    <span className="text-xs font-semibold text-foreground">Technical & Core Skills</span>
                  </div>
                  <Badge variant="default" size="sm">35% Weight</Badge>
                </div>

                <div className="p-3 rounded-xl bg-secondary/40 border border-border/60 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Award className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-semibold text-foreground">Verified Domain Experience</span>
                  </div>
                  <Badge variant="success" size="sm">25% Weight</Badge>
                </div>

                <div className="p-3 rounded-xl bg-secondary/40 border border-border/60 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <FileText className="w-4 h-4 text-cyan-400" />
                    <span className="text-xs font-semibold text-foreground">Shipped Projects & Impact</span>
                  </div>
                  <Badge variant="cyan" size="sm">20% Weight</Badge>
                </div>

                <div className="p-3 rounded-xl bg-secondary/40 border border-border/60 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <ShieldCheck className="w-4 h-4 text-amber-400" />
                    <span className="text-xs font-semibold text-foreground">Education & Preferred Niceties</span>
                  </div>
                  <Badge variant="warning" size="sm">20% Weight</Badge>
                </div>
              </div>
            </div>

            {/* AI Result Card Mockup */}
            <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-2xl relative">
              <div className="flex items-center justify-between pb-4 border-b border-border/60 mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold font-mono">
                    94
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-foreground">Sophia Vance</h4>
                    <p className="text-xs text-muted-foreground">Senior AI Platform Engineer</p>
                  </div>
                </div>
                <Badge variant="success" size="sm">Strong Match</Badge>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <div className="text-muted-foreground mb-1">Key Strengths Identified</div>
                  <div className="p-2.5 rounded-lg bg-secondary/40 text-foreground font-mono text-[11px] leading-relaxed">
                    "Demonstrated 5+ years with distributed LLM infrastructure, PyTorch, PyMuPDF, and FastAPI high-concurrency microservices."
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground mb-1">AI Recommendation</div>
                  <div className="p-2.5 rounded-lg bg-primary/10 text-primary border border-primary/20 text-[11px] leading-relaxed">
                    Recommended for Technical Round 1: Exceeds required skill thresholds with strong practical systems architecture evidence.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/60 py-10 bg-secondary/20 text-xs text-muted-foreground">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" />
            <span className="font-semibold text-foreground">Hire Flow AI</span>
            <span>&copy; 2026. All rights reserved.</span>
          </div>
          <div className="flex items-center gap-6">
            <Link to="/recruiter/overview" className="hover:text-foreground transition">Recruiter Dashboard</Link>
            <Link to="/applicant/jobs" className="hover:text-foreground transition">Job Board</Link>
            <Link to="/login" className="hover:text-foreground transition">Sign In</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
