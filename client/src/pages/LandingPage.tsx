import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  GitPullRequest,
  BarChart3,
  FileText,
  Brain,
  Calendar,
  Menu,
  X,
  Users,
  Briefcase,
  Check,
  ShieldCheck,
  Mail,
  Phone,
  Twitter,
  Linkedin,
  Github,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ContinuousCardMarquee } from '@/components/showcase/ContinuousCardMarquee';
import { TalentRadar } from '@/components/hero/TalentRadar';
import { RecruitmentCockpitShowcase } from '@/components/showcase/RecruitmentCockpitShowcase';
import { PricingSection } from '@/components/pricing/PricingSection';

const features = [
  {
    number: '01',
    title: 'AI Resume Analysis',
    description: 'Layout-aware text extraction with verifiable quotes, semantic scoring, and structured skill recognition.',
    icon: FileText,
  },
  {
    number: '02',
    title: 'Candidate Management',
    description: 'Centralized directory of applicant profiles with chronological experience, contact records, and evaluation metrics.',
    icon: Users,
  },
  {
    number: '03',
    title: 'Intelligent Candidate Matching',
    description: 'Multi-criteria weighted scoring aligning candidate qualifications directly with custom job requirements.',
    icon: Brain,
  },
  {
    number: '04',
    title: 'Job Management',
    description: 'Multi-department job creation, vacancy tracking, configurable salary ranges, and custom screening rubrics.',
    icon: Briefcase,
  },
  {
    number: '05',
    title: 'Application Tracking',
    description: 'Real-time multi-stage pipeline from submission to shortlist, technical evaluation, and hiring offer.',
    icon: GitPullRequest,
  },
  {
    number: '06',
    title: 'Interview Management',
    description: 'Structured interview scheduling, calendar time-slot allocation, and automated candidate reminders.',
    icon: Calendar,
  },
  {
    number: '07',
    title: 'Recruitment Analytics',
    description: 'Executive dashboards showing conversion funnels, time-to-hire velocity, and candidate sourcing metrics.',
    icon: BarChart3,
  },
  {
    number: '08',
    title: 'Hiring Workflow Automation',
    description: 'Multi-tenant workspace isolation with role-based access, audit trails, and Model Context Protocol (MCP) support.',
    icon: ShieldCheck,
  },
];

const steps = [
  {
    step: '01',
    title: 'Create a Job',
    description: 'Define role requirements, department, experience expectations, and custom weighted evaluation criteria.',
    detail: 'Configurable weights for Skills, Experience, Projects, and Education',
  },
  {
    step: '02',
    title: 'Discover Candidates',
    description: 'Ingest applications through custom careers portals or direct multi-format PDF and DOCX resume parsing.',
    detail: 'Layout-aware extraction preserving work history and citations',
  },
  {
    step: '03',
    title: 'Evaluate Applications',
    description: 'Automated AI screening runs unbiased objective scoring with transparent source citations and criteria breakdown.',
    detail: 'Evidence-based scoring without demographic or subjective bias',
  },
  {
    step: '04',
    title: 'Manage Hiring',
    description: 'Advance shortlisted talent through Kanban pipeline stages, schedule interviews, and finalize hiring decisions.',
    detail: 'Integrated team collaboration with full audit logging',
  },
];

const benefits = [
  {
    title: 'Streamlined Recruitment',
    description: 'Consolidate multiple hiring tools into one unified workspace for job postings, resumes, and candidate pipelines.',
  },
  {
    title: 'Faster Candidate Evaluation',
    description: 'Reduce resume review turnaround from days to seconds with instant structured summaries and qualification matches.',
  },
  {
    title: 'Organized Hiring Workflows',
    description: 'Eliminate lost applications with an intuitive drag-and-drop pipeline tracking every candidate from apply to hire.',
  },
  {
    title: 'Better Visibility Into Recruitment',
    description: 'Real-time metrics track active openings, funnel throughput, interview completion rates, and hiring velocity.',
  },
  {
    title: 'Reduced Repetitive Manual Work',
    description: 'Automate initial qualification checks and candidate communications so talent teams focus on interviewing top talent.',
  },
  {
    title: 'Enterprise Security & Isolation',
    description: 'Strict workspace-level multi-tenancy, encrypted tokens, and scoped API access safeguard proprietary applicant data.',
  },
];

export function LandingPage() {
  const prefersReducedMotion = useReducedMotion();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#0F172A] font-sans antialiased selection:bg-[#E2E8F0] selection:text-[#0F172A]">
      {/* 1. MAIN NAVIGATION (Apple Liquid Glass Header) */}
      <header className="sticky top-0 z-50 bg-[#FAF9F6]/85 backdrop-blur-md border-b border-[#E2E8F0]/90 supports-[backdrop-filter]:bg-[#FAF9F6]/80 transition-all duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-20 flex items-center justify-between">
          {/* Wordmark (Text-Only, Apple SF Pro Style) */}
          <Link to="/" className="flex items-center py-1 group select-none">
            <span className="text-[19px] sm:text-[20px] font-semibold tracking-[-0.03em] text-[#0F172A] transition-opacity duration-200 group-hover:opacity-75">
              Hire Flow AI
            </span>
          </Link>

          {/* Center Navigation Links */}
          <nav className="hidden md:flex items-center gap-8 text-[13px] font-medium tracking-[-0.01em] text-[#1E293B]">
            <a href="#home" className="hover:text-[#2563EB] transition-colors duration-150">Home</a>
            <a href="#platform" className="hover:text-[#2563EB] transition-colors duration-150">Platform</a>
            <a href="#features" className="hover:text-[#2563EB] transition-colors duration-150">Features</a>
            <a href="#pricing" className="hover:text-[#2563EB] transition-colors duration-150">Pricing</a>
            <a href="#about" className="hover:text-[#2563EB] transition-colors duration-150">About</a>
          </nav>

          {/* Right Action Buttons */}
          <div className="hidden md:flex items-center gap-3">
            <Link to="/login">
              <Button variant="outline" size="md" className="font-semibold px-5 rounded-xl text-xs border-[#E2E8F0] bg-[#FFFFFF]/80 text-[#0F172A] hover:bg-[#FFFFFF] active:scale-95 transition-all duration-200 ease-ios">
                Login
              </Button>
            </Link>
            <Link to="/register">
              <Button variant="primary" size="md" className="font-semibold px-5 rounded-xl text-xs bg-[#0F172A] text-white hover:bg-[#1E293B] active:scale-95 transition-all duration-200 ease-ios shadow-xs hover:shadow-sm">
                Get Started
              </Button>
            </Link>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 text-[#111111] hover:bg-[#EEEEEE] rounded-xl transition-all duration-150 active:scale-95"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Dropdown (Liquid Glass) */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#E5E5E5]/80 bg-[#FFFFFF]/95 backdrop-blur-xl px-6 py-6 space-y-4 shadow-ios-md">
            <nav className="flex flex-col space-y-3 text-sm font-medium text-[#111111]">
              <a href="#home" onClick={() => setMobileMenuOpen(false)} className="py-1">Home</a>
              <a href="#platform" onClick={() => setMobileMenuOpen(false)} className="py-1">Platform</a>
              <a href="#features" onClick={() => setMobileMenuOpen(false)} className="py-1">Features</a>
              <a href="#pricing" onClick={() => setMobileMenuOpen(false)} className="py-1">Pricing</a>
              <a href="#about" onClick={() => setMobileMenuOpen(false)} className="py-1">About</a>
            </nav>
            <div className="pt-4 border-t border-[#E5E5E5] flex flex-col gap-2">
              <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="outline" className="w-full justify-center rounded-xl text-xs">
                  Login
                </Button>
              </Link>
              <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="primary" className="w-full justify-center rounded-xl text-xs">
                  Get Started
                </Button>
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* 2. HERO SECTION (Talent Intelligence Studio — Editorial Split + Interactive Talent Radar) */}
      <section id="home" className="relative py-14 sm:py-20 lg:py-24 border-b border-[#E2E8F0] bg-[#FAF9F6] overflow-hidden">
        {/* Restrained Soft Radial Atmospheric Lighting */}
        <div className="pointer-events-none absolute top-0 right-0 w-[680px] h-[520px] bg-[radial-gradient(circle_at_65%_35%,rgba(37,99,235,0.06),transparent_68%)]" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* LEFT SIDE: Editorial Copy & CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-5 space-y-6"
            >
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-[#FFFFFF] border border-[#E2E8F0] rounded-full text-[11px] font-mono font-semibold tracking-wider text-[#0F172A] shadow-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB]" />
                <span>INTELLIGENT TALENT DISCOVERY</span>
                <span className="text-[#CBD5E1]">&bull;</span>
                <span className="text-[#64748B]">INTELLIGENT ATS</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-bold tracking-[-0.035em] text-[#0F172A] leading-[1.06]">
                Find people.{' '}
                <span className="text-[#475569]">Not just resumes.</span>
              </h1>

              <p className="text-base sm:text-lg text-[#475569] leading-relaxed max-w-lg">
                Hire Flow AI surfaces high-fit engineering and product talent beneath keyword noise—combining layout-aware resume parsing, evidence-grounded scoring, and isolated hiring pipelines.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <Link to="/register">
                  <Button
                    variant="primary"
                    size="lg"
                    className="px-7 py-3 rounded-xl font-semibold gap-2 bg-[#0F172A] text-white hover:bg-[#1E293B] shadow-sm hover:shadow-md active:scale-[0.98] transition-all"
                  >
                    <span>Explore Hire Flow AI</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
                <a href="#how-it-works">
                  <Button
                    variant="outline"
                    size="lg"
                    className="px-6 py-3 rounded-xl font-semibold border-[#E2E8F0] bg-[#FFFFFF] text-[#0F172A] hover:border-[#94A3B8] hover:bg-[#F8FAFC] active:scale-[0.98] transition-all"
                  >
                    See How It Works
                  </Button>
                </a>
              </div>

              {/* Verified Architectural Capabilities Strip */}
              <div className="pt-6 border-t border-[#E2E8F0] grid grid-cols-3 gap-5 text-left">
                <div>
                  <div className="text-xl sm:text-2xl font-bold font-mono text-[#0F172A]">&lt; 1.5s</div>
                  <div className="text-[11px] text-[#64748B] mt-0.5">PyMuPDF Extraction</div>
                </div>
                <div>
                  <div className="text-xl sm:text-2xl font-bold font-mono text-[#0F172A]">100%</div>
                  <div className="text-[11px] text-[#64748B] mt-0.5">Tenant Isolation</div>
                </div>
                <div>
                  <div className="text-xl sm:text-2xl font-bold font-mono text-[#0F172A]">8 Tools</div>
                  <div className="text-[11px] text-[#64748B] mt-0.5">MCP Server Scope</div>
                </div>
              </div>
            </motion.div>

            {/* RIGHT SIDE (~55%): Signature Interactive Talent Radar */}
            <motion.div
              initial={{ opacity: 0.95, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-7"
            >
              <TalentRadar />
            </motion.div>
          </div>
        </div>
      </section>

      {/* 3. CONTINUOUS HORIZONTAL CARD MARQUEE STREAM */}
      <ContinuousCardMarquee />

      {/* 4. PLATFORM INTRODUCTION (TechLight Store Intro Split Layout Style) */}
      <section id="platform" className="py-20 bg-[#F5F6F7] border-b border-[#E5E5E5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            {/* Left: Product interface preview */}
            <div className="lg:col-span-6 order-2 lg:order-1">
              <div className="rounded-[28px] border border-[#E5E5E5] bg-[#FFFFFF] p-6 sm:p-8 shadow-ios-sm space-y-5">
                <div className="flex items-center justify-between pb-4 border-b border-[#E5E5E5]">
                  <div>
                    <h4 className="text-sm font-bold text-[#111111]">Hiring Intelligence Pipeline</h4>
                    <p className="text-xs text-[#777777]">Automated multi-criteria candidate evaluation</p>
                  </div>
                  <Badge variant="secondary" size="sm">Workspace Scope</Badge>
                </div>

                {/* Candidate Rows */}
                <div className="space-y-3">
                  <div className="p-3.5 rounded-2xl border border-[#E5E5E5] bg-[#FFFFFF] flex items-center justify-between hover:bg-[#F5F6F7] hover:shadow-xs hover:-translate-y-0.5 transition-all duration-200 ease-ios">
                    <div>
                      <div className="text-xs font-bold text-[#111111]">Marcus Chen</div>
                      <div className="text-[11px] text-[#777777]">Lead ML Engineer &bull; 8 YOE</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-semibold text-[#111111]">92% Fit</span>
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl border border-[#E5E5E5] bg-[#FFFFFF] flex items-center justify-between hover:bg-[#F5F6F7] hover:shadow-xs hover:-translate-y-0.5 transition-all duration-200 ease-ios">
                    <div>
                      <div className="text-xs font-bold text-[#111111]">Elena Rostova</div>
                      <div className="text-[11px] text-[#777777]">Principal UI/UX Designer &bull; 7 YOE</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-semibold text-[#111111]">95% Fit</span>
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl border border-[#E5E5E5] bg-[#FFFFFF] flex items-center justify-between hover:bg-[#F5F6F7] hover:shadow-xs hover:-translate-y-0.5 transition-all duration-200 ease-ios">
                    <div>
                      <div className="text-xs font-bold text-[#111111]">David Kim</div>
                      <div className="text-[11px] text-[#777777]">Distributed Cloud Architect &bull; 6 YOE</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-semibold text-[#111111]">89% Fit</span>
                      <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between text-xs text-[#777777]">
                  <span>Showing 3 of 48 evaluated candidates</span>
                  <Link to="/recruiter/candidates" className="font-semibold text-[#111111] hover:underline flex items-center gap-1">
                    <span>View all profiles</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            </div>

            {/* Right: Headline, description and highlights */}
            <div className="lg:col-span-6 order-1 lg:order-2 space-y-6">
              <span className="text-xs font-bold uppercase tracking-wider text-[#777777]">Platform Architecture</span>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#111111] leading-tight">
                Everything You Need to Hire Better.
              </h2>
              <p className="text-base text-[#777777] leading-relaxed">
                Hire Flow AI unifies modern talent acquisition into a single, high-performance operational cockpit. From candidate intake to AI-assisted resume qualification, Kanban pipeline management, and interview scheduling, every step is rigorously engineered for speed, privacy, and precision.
              </p>

              <div className="space-y-3.5 pt-2">
                <div className="flex items-start gap-3">
                  <div className="p-1 rounded bg-[#FFFFFF] border border-[#E5E5E5] text-[#111111] mt-0.5">
                    <Check className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h5 className="text-sm font-bold text-[#111111]">Evidence-Based Candidate Scoring</h5>
                    <p className="text-xs text-[#777777]">Every qualification score is linked to exact textual citations from candidate resumes without demographic assumptions.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="p-1 rounded bg-[#FFFFFF] border border-[#E5E5E5] text-[#111111] mt-0.5">
                    <Check className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h5 className="text-sm font-bold text-[#111111]">Multi-Tenant Workspace Security</h5>
                    <p className="text-xs text-[#777777]">Recruiters only access data within their own provisioned organization, guarded by database tenancy filters and audit logs.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="p-1 rounded bg-[#FFFFFF] border border-[#E5E5E5] text-[#111111] mt-0.5">
                    <Check className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h5 className="text-sm font-bold text-[#111111]">Model Context Protocol (MCP) Ready</h5>
                    <p className="text-xs text-[#777777]">Native integration with external AI clients such as Claude Desktop and Cursor for authorized workspace-scoped querying.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. FEATURES SECTION (Structured Grid with TechLight Styling) */}
      <section id="features" className="py-20 bg-[#FFFFFF] border-b border-[#E5E5E5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#777777]">Core Capabilities</span>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#111111]">
              Engineered for Modern Talent Teams
            </h2>
            <p className="text-sm sm:text-base text-[#777777]">
              Every module is backed by live production backend endpoints, strictly adhering to workspace isolation and objective evaluation standards.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={idx}
                  initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{
                    duration: prefersReducedMotion ? 0 : 0.45,
                    delay: prefersReducedMotion ? 0 : idx * 0.1,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="rounded-[22px] border border-[#E5E5E5] bg-[#F5F6F7] p-6 hover:bg-[#FFFFFF] hover:border-[#94A3B8] transition-all duration-300 ease-ios hover:-translate-y-1.5 hover:shadow-[0_14px_32px_-8px_rgba(15,23,42,0.10),0_4px_12px_-2px_rgba(15,23,42,0.04)] group flex flex-col justify-between cursor-pointer"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-xl bg-[#FFFFFF] border border-[#E5E5E5] flex items-center justify-center text-[#111111] group-hover:bg-[#111111] group-hover:text-white group-hover:border-[#111111] transition-colors duration-300 shadow-xs">
                        <Icon className="w-5 h-5 transition-transform duration-300 ease-ios group-hover:scale-110 group-hover:-rotate-3" />
                      </div>
                      <span className="text-xs font-mono font-bold text-[#777777]">{item.number}</span>
                    </div>

                    <h3 className="text-base font-bold text-[#111111]">
                      {item.title}
                    </h3>

                    <p className="text-xs text-[#777777] leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  <div className="pt-4 mt-4 border-t border-[#E5E5E5] flex items-center gap-1 text-xs font-semibold text-[#333333] group-hover:text-[#000000] transition-colors duration-300">
                    <span>Learn more</span>
                    <ArrowRight className="w-3 h-3 transition-transform duration-300 ease-ios group-hover:translate-x-1" />
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. HOW IT WORKS (4-Step Sequential TechLight Layout) */}
      <section id="how-it-works" className="py-20 bg-[#F5F6F7] border-b border-[#E5E5E5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#777777]">Workflow Walkthrough</span>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#111111]">
              How Hire Flow AI Works
            </h2>
            <p className="text-sm sm:text-base text-[#777777]">
              Four streamlined steps taking hiring teams from initial job vacancy to signed candidate offer letter.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((item, idx) => (
              <div key={idx} className="relative rounded-[22px] border border-[#E5E5E5] bg-[#FFFFFF] p-6 space-y-4 shadow-ios-sm hover:shadow-ios-md hover:-translate-y-0.5 transition-all duration-250 ease-ios">
                <div className="text-3xl font-mono font-extrabold text-[#111111]">
                  {item.step}
                </div>
                <h3 className="text-lg font-bold text-[#111111]">
                  {item.title}
                </h3>
                <p className="text-xs text-[#777777] leading-relaxed">
                  {item.description}
                </p>
                <div className="pt-3 border-t border-[#E5E5E5] text-[11px] font-medium text-[#111111] flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#111111]" />
                  <span>{item.detail}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. PRODUCT SHOWCASE (Interactive Recruitment Cockpit) */}
      <RecruitmentCockpitShowcase />

      {/* 8. WHY HIRE FLOW AI? (Clean Benefits Grid) */}
      <section className="py-20 bg-[#F5F6F7] border-b border-[#E5E5E5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#777777]">Verified Value</span>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#111111]">
              Why Hire Flow AI?
            </h2>
            <p className="text-sm sm:text-base text-[#777777]">
              Purpose-built for engineering velocity, compliance, and effortless collaboration.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {benefits.map((benefit, i) => (
              <div key={i} className="rounded-[22px] border border-[#E5E5E5] bg-[#FFFFFF] p-6 space-y-3 shadow-ios-sm hover:shadow-ios-md hover:-translate-y-0.5 transition-all duration-250 ease-ios">
                <div className="w-8 h-8 rounded-xl bg-[#F5F6F7] border border-[#E5E5E5] flex items-center justify-center text-[#111111]">
                  <Check className="w-4 h-4" />
                </div>
                <h4 className="text-base font-bold text-[#111111]">{benefit.title}</h4>
                <p className="text-xs sm:text-sm text-[#777777] leading-relaxed">
                  {benefit.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. PRICING SECTION (4-Plan Commercial SaaS Architecture) */}
      <section id="pricing" className="py-20 bg-[#FFFFFF] border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <PricingSection showComparisonTable={true} />
        </div>
      </section>

      {/* 10. FINAL CALL TO ACTION (TechLight Large Editorial Card) */}
      <section className="py-20 bg-[#FFFFFF] border-b border-[#E5E5E5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="rounded-[32px] border border-[#E5E5E5] bg-[#111111] text-white p-8 sm:p-14 text-center max-w-4xl mx-auto space-y-6 shadow-ios-lg">
            <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-tight">
              Build Your Next Great Team.
            </h2>
            <p className="text-sm sm:text-base text-neutral-300 max-w-xl mx-auto leading-relaxed">
              Bring your recruitment workflow together with Hire Flow AI. Launch your company workspace in less than two minutes.
            </p>
            <div className="pt-2">
              <Link to="/register">
                <Button variant="secondary" size="lg" className="bg-white text-[#111111] hover:bg-[#EEEEEE] font-bold px-8">
                  Get Started
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 10. FOOTER (TechLight Dark Charcoal Style) */}
      <footer id="about" className="bg-[#202124] text-neutral-300 pt-16 pb-12 border-t border-[#333333]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-neutral-800">
            {/* Brand Col */}
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center">
                <span className="font-semibold text-lg tracking-[-0.03em] text-white">
                  Hire Flow AI
                </span>
              </div>
              <p className="text-xs text-neutral-400 max-w-sm leading-relaxed">
                The intelligent recruitment and applicant tracking platform built for fast-moving companies. Backed by verifiable AI screening, workspace isolation, and Model Context Protocol.
              </p>
              <div className="flex items-center gap-3 text-neutral-400 pt-2">
                <a href="https://github.com" target="_blank" rel="noreferrer" className="hover:text-white transition-colors">
                  <Github className="w-4 h-4" />
                </a>
                <a href="https://linkedin.com" target="_blank" rel="noreferrer" className="hover:text-white transition-colors">
                  <Linkedin className="w-4 h-4" />
                </a>
                <a href="https://twitter.com" target="_blank" rel="noreferrer" className="hover:text-white transition-colors">
                  <Twitter className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* Platform Col */}
            <div className="space-y-3">
              <h5 className="text-xs font-bold uppercase tracking-wider text-white">Platform</h5>
              <ul className="space-y-2 text-xs text-neutral-400">
                <li><Link to="/login" className="hover:text-white transition-colors">Recruiter Overview</Link></li>
                <li><Link to="/login" className="hover:text-white transition-colors">Job Management</Link></li>
                <li><Link to="/login" className="hover:text-white transition-colors">Resume Analysis</Link></li>
                <li><Link to="/login" className="hover:text-white transition-colors">Applicant Directory</Link></li>
                <li><Link to="/login" className="hover:text-white transition-colors">Hiring Pipeline</Link></li>
                <li><a href="#pricing" className="hover:text-white transition-colors">Pricing & Plans</a></li>
              </ul>
            </div>

            {/* Features Col */}
            <div className="space-y-3">
              <h5 className="text-xs font-bold uppercase tracking-wider text-white">Features</h5>
              <ul className="space-y-2 text-xs text-neutral-400">
                <li><a href="#features" className="hover:text-white transition-colors">AI Resume Parser</a></li>
                <li><a href="#features" className="hover:text-white transition-colors">Candidate Matching</a></li>
                <li><a href="#features" className="hover:text-white transition-colors">Interview Scheduling</a></li>
                <li><a href="#features" className="hover:text-white transition-colors">Funnel Analytics</a></li>
                <li><a href="#features" className="hover:text-white transition-colors">MCP Protocol Server</a></li>
              </ul>
            </div>

            {/* Contact & Legal Col */}
            <div id="contact" className="space-y-3">
              <h5 className="text-xs font-bold uppercase tracking-wider text-white">Contact & Legal</h5>
              <ul className="space-y-2 text-xs text-neutral-400">
                <li className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-neutral-400" />
                  <span>support@hireflow.ai</span>
                </li>
                <li className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-neutral-400" />
                  <span>+1 (800) 555-HIRE</span>
                </li>
                <li id="privacy" className="pt-2"><a href="#privacy" className="hover:text-white transition-colors">Privacy Policy</a></li>
                <li id="terms"><a href="#terms" className="hover:text-white transition-colors">Terms of Service</a></li>
                <li><a href="#security" className="hover:text-white transition-colors">Security Disclosure</a></li>
              </ul>
            </div>
          </div>

          {/* Bottom Copyright */}
          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-neutral-500 gap-4">
            <div>&copy; {new Date().getFullYear()} Hire Flow AI Technologies Inc. All rights reserved.</div>
            <div className="flex items-center gap-6">
              <span>GDPR Compliant</span>
              <span>SOC2 Type II Ready</span>
              <span>Isolated Tenancy</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
