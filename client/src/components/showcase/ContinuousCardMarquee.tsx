import React from 'react';
import {
  CheckCircle2,
  FileText,
  Calendar,
  Clock,
  Briefcase,
  Check,
  Quote,
  TrendingUp,
  Brain,
  ShieldCheck,
  Building2,
  Star,
} from 'lucide-react';

export interface MarqueeCardProps {
  type:
    | 'candidate'
    | 'citation'
    | 'interview'
    | 'pipeline'
    | 'radar'
    | 'job'
    | 'offer'
    | 'mcp';
  data: any;
}

export function MarqueeCard({ type, data }: MarqueeCardProps) {
  switch (type) {
    case 'candidate':
      return (
        <div className="marquee-card rounded-[20px] p-5 w-[320px] sm:w-[360px] flex flex-col justify-between shrink-0 select-none">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#111111] text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                {data.initials}
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h4 className="text-xs sm:text-sm font-bold text-[#111111]">
                    {data.name}
                  </h4>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                </div>
                <p className="text-[11px] text-[#777777] line-clamp-1">{data.role}</p>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold font-mono bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
              {data.score}% Match
            </span>
          </div>

          <div className="py-2.5 space-y-1.5 text-[11px]">
            <p className="text-[#777777] flex items-center gap-1 text-[10px]">
              <Briefcase className="w-3 h-3 text-[#111111]" />
              <span>{data.experience} &bull; {data.location}</span>
            </p>
            <div className="flex flex-wrap gap-1 pt-0.5">
              {data.skills.map((skill: string, idx: number) => (
                <span
                  key={idx}
                  className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#F5F6F7] border border-[#E5E5E5] text-[#111111]"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>

          <div className="pt-2.5 border-t border-[#E5E5E5]/70 flex items-center justify-between text-[10px]">
            <span className="flex items-center gap-1 text-emerald-700 font-semibold">
              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              Verified PyMuPDF
            </span>
            <span className="text-[#777777] font-mono">{data.status}</span>
          </div>
        </div>
      );

    case 'citation':
      return (
        <div className="marquee-card rounded-[20px] p-5 w-[330px] sm:w-[380px] flex flex-col justify-between shrink-0 select-none">
          <div className="flex items-center justify-between pb-2 border-b border-[#E5E5E5]/70">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#111111]">
              <FileText className="w-3.5 h-3.5 text-[#111111]" />
              <span className="truncate max-w-[190px]">{data.fileName}</span>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white border border-[#E5E5E5] text-[#777777]">
              {data.score}
            </span>
          </div>

          <div className="py-2.5">
            <div className="p-2.5 rounded-xl bg-[#F5F6F7]/80 border border-[#E5E5E5]/60 text-[11px] text-[#111111] leading-relaxed relative">
              <Quote className="w-3 h-3 text-[#777777] mb-1 opacity-50" />
              &ldquo;{data.quote}&rdquo;
            </div>
          </div>

          <div className="flex items-center justify-between text-[10px] text-[#777777] pt-1">
            <span>{data.source}</span>
            <span className="text-emerald-700 font-semibold flex items-center gap-1">
              <Check className="w-3 h-3 text-emerald-600" /> Verbatim Citation
            </span>
          </div>
        </div>
      );

    case 'interview':
      return (
        <div className="marquee-card rounded-[20px] p-5 w-[320px] sm:w-[360px] flex flex-col justify-between shrink-0 select-none">
          <div className="flex items-center justify-between pb-2 border-b border-[#E5E5E5]/70">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-[#111111] text-white flex items-center justify-center">
                <Calendar className="w-3 h-3" />
              </div>
              <span className="text-xs font-bold text-[#111111]">{data.round}</span>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
              Confirmed
            </span>
          </div>

          <div className="py-2.5 space-y-1">
            <div className="text-xs font-bold text-[#111111] line-clamp-1">
              {data.candidate}
            </div>
            <div className="text-[11px] text-[#777777] flex items-center gap-1">
              <Clock className="w-3 h-3 text-[#111111]" />
              <span>{data.dateTime}</span>
            </div>
            <p className="text-[10px] text-[#777777]">{data.interviewers}</p>
          </div>

          <div className="pt-2 border-t border-[#E5E5E5]/70 flex items-center justify-between text-[10px]">
            <span className="font-semibold text-[#111111]">{data.platform}</span>
            <span className="text-emerald-700 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Calendar Synced
            </span>
          </div>
        </div>
      );

    case 'pipeline':
      return (
        <div className="marquee-card rounded-[20px] p-5 w-[320px] sm:w-[360px] flex flex-col justify-between shrink-0 select-none">
          <div className="flex items-center justify-between pb-2 border-b border-[#E5E5E5]/70">
            <span className="text-xs font-bold text-[#111111] flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-[#111111]" />
              Stage Transition
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#111111] text-white font-semibold">
              Live Event
            </span>
          </div>

          <div className="py-2 space-y-1">
            <div className="text-xs font-bold text-[#111111]">{data.candidate}</div>
            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-[#F5F6F7] border border-[#E5E5E5] text-[10px] font-medium text-[#111111]">
              <span>{data.from}</span>
              <span className="text-[#777777]">&rarr;</span>
              <span className="font-bold">{data.to}</span>
            </div>
            <p className="text-[10px] text-[#777777] italic line-clamp-1 pt-1">
              &ldquo;{data.note}&rdquo;
            </p>
          </div>

          <div className="pt-2 border-t border-[#E5E5E5]/70 flex items-center justify-between text-[10px] text-[#777777]">
            <span>{data.jobTitle}</span>
            <span className="font-mono text-emerald-700 font-semibold">{data.aiFit}</span>
          </div>
        </div>
      );

    case 'radar':
      return (
        <div className="marquee-card rounded-[20px] p-5 w-[310px] sm:w-[350px] flex flex-col justify-between shrink-0 select-none">
          <div className="flex items-center justify-between pb-2 border-b border-[#E5E5E5]/70">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#111111]">
              <Brain className="w-3.5 h-3.5 text-[#111111]" />
              <span>Semantic Fit Radar</span>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
              {data.score}%
            </span>
          </div>

          <div className="py-2 space-y-1.5 text-[10px]">
            <div className="font-bold text-[#111111] text-[11px] truncate">
              {data.role}
            </div>
            <div className="space-y-1 pt-0.5">
              {data.criteria.map((c: any, i: number) => (
                <div key={i} className="flex justify-between items-center text-[#777777]">
                  <span>{c.label}</span>
                  <div className="flex items-center gap-1.5">
                    <div className="w-16 h-1 bg-[#F5F6F7] rounded-full overflow-hidden border border-[#E5E5E5]">
                      <div
                        className="h-full bg-[#111111] rounded-full"
                        style={{ width: `${c.val}%` }}
                      />
                    </div>
                    <span className="font-mono font-bold text-[#111111]">{c.val}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-[#E5E5E5]/70 flex items-center justify-between text-[10px]">
            <span className="text-[#777777]">{data.candidate}</span>
            <span className="font-semibold text-emerald-700">Top 2% Fit</span>
          </div>
        </div>
      );

    case 'job':
      return (
        <div className="marquee-card rounded-[20px] p-5 w-[310px] sm:w-[350px] flex flex-col justify-between shrink-0 select-none">
          <div className="flex items-center justify-between pb-2 border-b border-[#E5E5E5]/70">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#111111]">
              <Building2 className="w-3.5 h-3.5 text-[#111111]" />
              <span>Active Requisition</span>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#F5F6F7] border border-[#E5E5E5] text-[#111111] font-semibold">
              Live
            </span>
          </div>

          <div className="py-2.5 space-y-1">
            <h4 className="text-xs font-bold text-[#111111] line-clamp-1">{data.title}</h4>
            <div className="text-[10px] text-[#777777]">
              {data.department} &bull; {data.location}
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1 text-center">
              <div className="p-1.5 rounded-lg bg-[#F5F6F7] border border-[#E5E5E5]/60">
                <div className="font-mono font-bold text-[#111111] text-xs">{data.applicants}</div>
                <div className="text-[9px] text-[#777777] uppercase">Applied</div>
              </div>
              <div className="p-1.5 rounded-lg bg-[#F5F6F7] border border-[#E5E5E5]/60">
                <div className="font-mono font-bold text-emerald-700 text-xs">{data.shortlisted}</div>
                <div className="text-[9px] text-[#777777] uppercase">Shortlist</div>
              </div>
              <div className="p-1.5 rounded-lg bg-[#F5F6F7] border border-[#E5E5E5]/60">
                <div className="font-mono font-bold text-[#111111] text-xs">{data.interviews}</div>
                <div className="text-[9px] text-[#777777] uppercase">Interview</div>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-[#E5E5E5]/70 flex items-center justify-between text-[10px] text-[#777777]">
            <span>Cap: {data.cap}</span>
            <span className="font-mono text-[#111111] font-semibold">Workspace Active</span>
          </div>
        </div>
      );

    case 'offer':
      return (
        <div className="marquee-card rounded-[20px] p-5 w-[310px] sm:w-[350px] flex flex-col justify-between shrink-0 select-none">
          <div className="flex items-center justify-between pb-2 border-b border-[#E5E5E5]/70">
            <span className="text-xs font-bold text-[#111111] flex items-center gap-1.5">
              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
              Offer Extended
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
              Final Stage
            </span>
          </div>

          <div className="py-2.5 space-y-1">
            <h4 className="text-xs font-bold text-[#111111]">{data.candidate}</h4>
            <p className="text-[11px] text-[#777777]">{data.role}</p>
            <div className="p-2 rounded-xl bg-[#F5F6F7] border border-[#E5E5E5] text-[10px] text-[#111111] flex justify-between items-center">
              <span>Comp Range:</span>
              <span className="font-mono font-bold">{data.comp}</span>
            </div>
          </div>

          <div className="pt-2 border-t border-[#E5E5E5]/70 flex items-center justify-between text-[10px]">
            <span className="text-[#777777]">SLA: {data.expiry}</span>
            <span className="font-semibold text-emerald-700">Audit Verified</span>
          </div>
        </div>
      );

    case 'mcp':
      return (
        <div className="marquee-card rounded-[20px] p-5 w-[330px] sm:w-[370px] flex flex-col justify-between shrink-0 select-none">
          <div className="flex items-center justify-between pb-2 border-b border-[#E5E5E5]/70">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#111111]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#111111]" />
              <span>MCP Client Protocol</span>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#111111] text-white font-semibold">
              Authorized
            </span>
          </div>

          <div className="py-2.5 space-y-1.5">
            <div className="font-mono text-[10px] p-2 rounded-lg bg-[#F5F6F7] border border-[#E5E5E5] text-[#111111] truncate">
              {data.query}
            </div>
            <p className="text-[10px] text-[#777777] leading-tight">
              {data.response}
            </p>
          </div>

          <div className="pt-2 border-t border-[#E5E5E5]/70 flex items-center justify-between text-[10px] text-[#777777]">
            <span>{data.client}</span>
            <span className="font-mono text-emerald-700 font-semibold">Token Isolated</span>
          </div>
        </div>
      );

    default:
      return null;
  }
}

// Dataset: Row 1 (Candidate Profiles & Resume Screening)
const ROW_1_CARDS = [
  {
    type: 'candidate',
    data: {
      initials: 'SV',
      name: 'Sophia Vance',
      role: 'Staff Systems Architect',
      score: 96,
      experience: '9+ YOE',
      location: 'San Francisco, CA',
      skills: ['Distributed Systems', 'Go', 'Kubernetes', 'gRPC'],
      status: 'Shortlisted for Panel',
    },
  },
  {
    type: 'citation',
    data: {
      fileName: 'david_kim_cloud_resume.pdf',
      score: '95/100 Criteria Fit',
      quote:
        'Spearheaded zero-downtime database migration for 14M MAU, reducing p99 latency from 240ms to 45ms across multi-region VPC.',
      source: 'Page 2, Section 3 • Verified Fact',
    },
  },
  {
    type: 'candidate',
    data: {
      initials: 'MC',
      name: 'Marcus Chen',
      role: 'Lead Machine Learning Engineer',
      score: 97,
      experience: '7+ YOE',
      location: 'Seattle, WA (Remote)',
      skills: ['PyTorch', 'Vector Search', 'LLMs', 'Python'],
      status: 'Top 1% Qualification',
    },
  },
  {
    type: 'radar',
    data: {
      role: 'Staff Frontend Engineer (#REQ-402)',
      score: 96,
      candidate: 'Sarah Lin, M.S.',
      criteria: [
        { label: 'Core Architecture', val: 98 },
        { label: 'TypeScript & React', val: 96 },
        { label: 'Team Leadership', val: 92 },
      ],
    },
  },
  {
    type: 'candidate',
    data: {
      initials: 'ER',
      name: 'Elena Rostova',
      role: 'Principal Product Designer',
      score: 94,
      experience: '8+ YOE',
      location: 'New York, NY',
      skills: ['Design Systems', 'Figma Tokens', 'iOS SF Pro', 'User Research'],
      status: 'Recommended for Hire',
    },
  },
  {
    type: 'citation',
    data: {
      fileName: 'liam_oconnor_sre.pdf',
      score: '93/100 Criteria Fit',
      quote:
        'Maintained 99.995% service uptime across global payment gateways over 18 consecutive months with zero security regressions.',
      source: 'Page 1, Paragraph 4 • Verbatim',
    },
  },
];

// Dataset: Row 2 (Live Pipeline Stages, Interviews & Offers)
const ROW_2_CARDS = [
  {
    type: 'interview',
    data: {
      round: 'Technical Architecture Deep Dive',
      candidate: 'Sophia Vance &bull; Staff Requisition',
      dateTime: 'Today &bull; 3:30 PM - 4:15 PM EST',
      interviewers: 'Alex Chen (VP Eng) + Lead Architect',
      platform: 'Google Meet',
    },
  },
  {
    type: 'pipeline',
    data: {
      candidate: 'Marcus Chen',
      from: 'AI Screening',
      to: 'Technical Interview',
      jobTitle: 'Lead ML Requisition',
      aiFit: '97% Match',
      note: 'Exceptional vector search depth, advancing directly to panel.',
    },
  },
  {
    type: 'offer',
    data: {
      candidate: 'Sarah Lin, M.S.',
      role: 'Principal Frontend Architect',
      comp: '₹42,00,000 / yr + Equity',
      expiry: '3 Business Days',
    },
  },
  {
    type: 'job',
    data: {
      title: 'Distributed Systems Tech Lead',
      department: 'Platform Core',
      location: 'Remote (US/EU)',
      applicants: 28,
      shortlisted: 6,
      interviews: 3,
      cap: '5 Active Roles',
    },
  },
  {
    type: 'mcp',
    data: {
      query: 'find_candidates(role="Security", minScore=90)',
      response: '2 verified candidates returned via authorized workspace token with zero data leakage.',
      client: 'Claude Desktop Integration',
    },
  },
  {
    type: 'interview',
    data: {
      round: 'System Design & Code Review',
      candidate: 'David Kim &bull; Cloud Infrastructure',
      dateTime: 'Tomorrow &bull; 11:00 AM EST',
      interviewers: 'Staff Infrastructure Lead',
      platform: 'Google Meet',
    },
  },
];

// Dataset: Row 3 (AI Verification, Live Quotas & Analytics)
const ROW_3_CARDS = [
  {
    type: 'citation',
    data: {
      fileName: 'sarah_lin_frontend_resume.pdf',
      score: '98/100 Criteria Fit',
      quote:
        'Architected next-generation multi-tenant UI component system serving 40+ production web applications, reducing bundle payload by 38%.',
      source: 'Page 2, Paragraph 3 • Verbatim Quote',
    },
  },
  {
    type: 'pipeline',
    data: {
      candidate: 'Elena Rostova',
      from: 'Portfolio Review',
      to: 'Executive Round',
      jobTitle: 'Principal Product Designer',
      aiFit: '95% Match',
      note: 'Superb design systems leadership; fast-tracking to Founder interview.',
    },
  },
  {
    type: 'candidate',
    data: {
      initials: 'AM',
      name: 'Aria Montgomery',
      role: 'Senior Engineering Manager',
      score: 93,
      experience: '10+ YOE',
      location: 'Boston, MA (Hybrid)',
      skills: ['Team Scaling', 'Engineering Culture', 'Agile', 'FinOps'],
      status: 'Background Checked',
    },
  },
  {
    type: 'radar',
    data: {
      role: 'Cloud Security Lead (#REQ-408)',
      score: 95,
      candidate: 'David Kim',
      criteria: [
        { label: 'Zero Trust & IAM', val: 99 },
        { label: 'Kubernetes Hardening', val: 94 },
        { label: 'SOC2 & FedRAMP', val: 92 },
      ],
    },
  },
  {
    type: 'job',
    data: {
      title: 'Principal Security Architect',
      department: 'Cybersecurity & Governance',
      location: 'Hybrid / On-site',
      applicants: 19,
      shortlisted: 4,
      interviews: 2,
      cap: 'Enterprise Quota',
    },
  },
  {
    type: 'offer',
    data: {
      candidate: 'Marcus Chen',
      role: 'Lead ML Engineer',
      comp: '₹48,00,000 / yr + Stock',
      expiry: '5 Business Days',
    },
  },
];

interface MarqueeRowProps {
  cards: any[];
  durationSeconds?: number;
  reverse?: boolean;
}

function MarqueeRow({ cards, durationSeconds = 38 }: MarqueeRowProps) {
  // Duplicate array to create a seamless infinite marquee
  const seamlessCards = [...cards, ...cards];

  return (
    <div className="marquee-container py-1.5 group">
      <div
        className="marquee-track"
        style={
          {
            '--marquee-duration': `${durationSeconds}s`,
          } as React.CSSProperties
        }
      >
        {seamlessCards.map((item, idx) => (
          <MarqueeCard key={idx} type={item.type} data={item.data} />
        ))}
      </div>
    </div>
  );
}

export function ContinuousCardMarquee() {
  return (
    <section className="py-20 sm:py-28 bg-[#FFFFFF] border-b border-[#E5E5E5] overflow-hidden relative">
      {/* Background Ambience & Grid Accent */}
      <div className="absolute inset-0 bg-[radial-gradient(#E5E5E5_1px,transparent_1px)] [background-size:24px_24px] opacity-40 pointer-events-none" />

      {/* Header & Context */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 mb-12 text-center relative z-10 space-y-3">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F5F6F7] border border-[#E5E5E5] text-xs font-semibold text-[#111111] shadow-xs">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>Real-Time Hiring Ecosystem</span>
        </div>
        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#111111]">
          Continuous Recruitment In Motion
        </h2>
        <p className="text-sm sm:text-base text-[#777777] max-w-2xl mx-auto leading-relaxed">
          Watch live candidate qualification, PyMuPDF resume parsing, interview scheduling, and pipeline progression flow continuously through Hire Flow AI.
        </p>
      </div>

      {/* Multi-Row Continuous Marquee Stream */}
      <div className="relative w-full space-y-4 sm:space-y-6">
        {/* Left & Right Smooth Edge Fade Overlays */}
        <div className="pointer-events-none absolute inset-y-0 left-0 w-16 sm:w-36 bg-gradient-to-r from-white via-white/80 to-transparent z-20" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-16 sm:w-36 bg-gradient-to-l from-white via-white/80 to-transparent z-20" />

        {/* Row 1: Candidate Ingestion & AI Resume Screening (42s duration) */}
        <MarqueeRow cards={ROW_1_CARDS} durationSeconds={42} />

        {/* Row 2: Live Pipeline Stages, Interviews & Offers (32s duration - faster, staggered) */}
        <MarqueeRow cards={ROW_2_CARDS} durationSeconds={32} />

        {/* Row 3: Verifiable Citations, Radar & Quotas (48s duration - slower parallax) */}
        <MarqueeRow cards={ROW_3_CARDS} durationSeconds={48} />
      </div>

      {/* Interactive Micro-Guidance Pill */}
      <div className="mt-8 text-center relative z-10">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F5F6F7] text-[11px] font-medium text-[#777777] border border-[#E5E5E5]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#111111]" />
          Hover over any card to pause the stream and inspect details
        </span>
      </div>
    </section>
  );
}
