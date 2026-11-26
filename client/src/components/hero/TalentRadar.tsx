import React, { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { Compass, Sparkles, X, CheckCircle2, Briefcase } from 'lucide-react';

export interface SampleCandidate {
  id: string;
  initials: string;
  name: string;
  designation: string;
  matchScore: number;
  tenure: string;
  location: string;
  skills: string[];
  summary: string;
  // Coordinates (%) for desktop radial positioning
  xPct: number;
  yPct: number;
  // Position class for card alignment relative to anchor
  cardAlignClass: string;
  floatDelay: number;
}

const SAMPLE_CANDIDATES: SampleCandidate[] = [
  {
    id: 'elena',
    initials: 'EV',
    name: 'Elena Vance',
    designation: 'Staff Systems Architect',
    matchScore: 97,
    tenure: '9+ yrs experience',
    location: 'San Francisco, CA',
    skills: ['Distributed Systems', 'Go', 'Kubernetes', 'gRPC'],
    summary: 'Architected multi-region event mesh handling 4.2B daily events with 99.995% availability.',
    xPct: 24,
    yPct: 24,
    cardAlignClass: 'top-[10%] left-[3%] sm:left-[4%]',
    floatDelay: 0,
  },
  {
    id: 'marcus',
    initials: 'MC',
    name: 'Marcus Chen',
    designation: 'Principal Backend Engineer',
    matchScore: 92,
    tenure: '8 yrs experience',
    location: 'Seattle, WA',
    skills: ['PostgreSQL', 'Rust', 'Kafka', 'AWS'],
    summary: 'Led zero-downtime database sharding across 14M monthly active enterprise accounts.',
    xPct: 76,
    yPct: 26,
    cardAlignClass: 'top-[12%] right-[3%] sm:right-[4%]',
    floatDelay: 0.6,
  },
  {
    id: 'sophia',
    initials: 'SL',
    name: 'Sophia Lindqvist',
    designation: 'Staff Frontend Architect',
    matchScore: 89,
    tenure: '7 yrs experience',
    location: 'New York, NY',
    skills: ['TypeScript', 'React 19', 'Design Systems', 'GraphQL'],
    summary: 'Unified multi-product design system across 40+ web apps, cutting bundle size by 38%.',
    xPct: 23,
    yPct: 74,
    cardAlignClass: 'bottom-[11%] left-[3%] sm:left-[4%]',
    floatDelay: 1.2,
  },
  {
    id: 'aria',
    initials: 'AP',
    name: 'Aria Patel',
    designation: 'Cloud Security Lead',
    matchScore: 84,
    tenure: '6 yrs experience',
    location: 'Austin, TX (Remote)',
    skills: ['Zero Trust', 'Terraform', 'SOC 2', 'IAM'],
    summary: 'Automated continuous compliance pipelines and hardened multi-tenant Kubernetes clusters.',
    xPct: 77,
    yPct: 75,
    cardAlignClass: 'bottom-[11%] right-[3%] sm:right-[4%]',
    floatDelay: 1.8,
  },
];

export function TalentRadar() {
  const prefersReducedMotion = useReducedMotion();
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedCandidate, setSelectedCandidate] = useState<SampleCandidate | null>(null);

  // Cursor-responsive 3D perspective
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothX = useSpring(mouseX, { stiffness: 120, damping: 20 });
  const smoothY = useSpring(mouseY, { stiffness: 120, damping: 20 });
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-2.5, 2.5]);
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [2.5, -2.5]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(nx);
    mouseY.set(ny);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const activeFocusId = hoveredId || selectedCandidate?.id || null;

  return (
    <div className="relative w-full [perspective:1200px]">
      <motion.div
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={prefersReducedMotion ? undefined : { rotateX, rotateY }}
        className="relative rounded-[28px] border border-[#E2E8F0] bg-[#FFFFFF]/80 backdrop-blur-xl shadow-[0_24px_60px_-15px_rgba(15,23,42,0.10),0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden"
      >
        {/* Top Studio Bar */}
        <div className="px-5 py-3.5 border-b border-[#E2E8F0]/80 bg-[#FAF9F6]/90 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#2563EB]" />
            <span className="text-[11px] font-mono font-semibold tracking-wider uppercase text-[#0F172A]">
              Talent Radar
            </span>
          </div>
          <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-[#FFFFFF] border border-[#E2E8F0] text-[#64748B]">
            Illustrative Sample Profiles
          </span>
        </div>

        {/* DESKTOP RADIAL CANVAS (md and up) */}
        <div className="hidden md:block relative h-[480px] lg:h-[520px] w-full overflow-hidden bg-[radial-gradient(circle_at_50%_50%,rgba(37,99,235,0.06)_0%,rgba(250,249,246,0.6)_58%,#FFFFFF_100%)]">
          {/* Concentric Radar Rings */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <motion.div
              animate={prefersReducedMotion ? undefined : { rotate: 360 }}
              transition={{ duration: 80, repeat: Infinity, ease: 'linear' }}
              className="w-[410px] h-[410px] lg:w-[440px] lg:h-[440px] rounded-full border border-dashed border-[#CBD5E1]/70"
            />
            <div className="absolute w-[290px] h-[290px] lg:w-[315px] lg:h-[315px] rounded-full border border-[#E2E8F0]" />
            <div className="absolute w-[170px] h-[170px] rounded-full border border-[#2563EB]/15 bg-[#2563EB]/[0.02]" />
          </div>

          {/* SVG Connecting Lines from Center (50, 50) to Each Candidate */}
          <svg
            className="pointer-events-none absolute inset-0 w-full h-full z-10"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            {SAMPLE_CANDIDATES.map((cand) => {
              const isHighlighted = activeFocusId === cand.id;
              return (
                <g key={cand.id}>
                  <line
                    x1="50"
                    y1="50"
                    x2={cand.xPct}
                    y2={cand.yPct}
                    stroke={isHighlighted ? '#2563EB' : '#CBD5E1'}
                    strokeWidth={isHighlighted ? '0.45' : '0.22'}
                    strokeDasharray={isHighlighted ? '1.2 0.8' : '0.8 0.8'}
                    strokeOpacity={isHighlighted ? 0.9 : 0.65}
                  />
                  {isHighlighted && !prefersReducedMotion && (
                    <motion.circle
                      r="0.7"
                      fill="#2563EB"
                      initial={{ cx: 50, cy: 50 }}
                      animate={{ cx: [50, cand.xPct], cy: [50, cand.yPct] }}
                      transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
                    />
                  )}
                </g>
              );
            })}
          </svg>

          {/* Central Talent Discovery Intelligence Hub */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20">
            <motion.div
              animate={prefersReducedMotion ? undefined : { scale: [1, 1.025, 1] }}
              transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
              className="w-28 h-28 rounded-full bg-[#FFFFFF]/95 backdrop-blur-xl border border-[#E2E8F0] shadow-[0_14px_38px_-8px_rgba(15,23,42,0.14)] flex flex-col items-center justify-center text-center p-3 ring-4 ring-[#2563EB]/[0.06]"
            >
              <div className="w-8 h-8 rounded-full bg-[#0F172A] text-white flex items-center justify-center mb-1.5 shadow-xs">
                <Compass className="w-4 h-4 text-[#93C5FD]" />
              </div>
              <div className="text-[11px] font-bold text-[#0F172A] leading-tight">
                Talent Core
              </div>
              <div className="text-[9px] font-mono text-[#64748B] mt-0.5">
                Role Fit Radar
              </div>
            </motion.div>
          </div>

          {/* Orbiting Candidate Profile Cards */}
          {SAMPLE_CANDIDATES.map((cand) => {
            const isHovered = hoveredId === cand.id;
            const isSelected = selectedCandidate?.id === cand.id;
            const isHighlighted = isHovered || isSelected;

            return (
              <motion.div
                key={cand.id}
                onMouseEnter={() => setHoveredId(cand.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => setSelectedCandidate(cand)}
                initial={{ opacity: 1, scale: 0.98 }}
                animate={{
                  opacity: 1,
                  scale: isHighlighted ? 1.04 : 1,
                  y: prefersReducedMotion || isHighlighted ? 0 : [0, -4, 0],
                }}
                transition={{
                  scale: { type: 'spring', stiffness: 320, damping: 24 },
                  y: {
                    duration: 4.5,
                    delay: cand.floatDelay,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  },
                }}
                style={{ zIndex: isHighlighted ? 35 : 25 }}
                className={`absolute ${cand.cardAlignClass} w-[215px] lg:w-[232px] rounded-2xl border p-3.5 bg-[#FFFFFF]/92 backdrop-blur-xl cursor-pointer transition-colors duration-200 ${
                  isHighlighted
                    ? 'border-[#2563EB]/60 shadow-[0_18px_40px_-10px_rgba(37,99,235,0.18)] ring-2 ring-[#2563EB]/10'
                    : 'border-[#E2E8F0] shadow-[0_10px_28px_-8px_rgba(15,23,42,0.08)] hover:border-[#94A3B8]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center text-[11px] font-bold shrink-0 transition-colors ${
                        isHighlighted
                          ? 'bg-[#0F172A] text-white'
                          : 'bg-[#FAF9F6] text-[#0F172A] border border-[#E2E8F0]'
                      }`}
                    >
                      {cand.initials}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#0F172A] truncate">
                        {cand.name}
                      </div>
                      <div className="text-[10px] text-[#64748B] truncate">
                        {cand.designation}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold shrink-0 ${
                      isHighlighted
                        ? 'bg-[#2563EB] text-white'
                        : 'bg-[#F1F5F9] text-[#0F172A]'
                    }`}
                  >
                    {cand.matchScore}%
                  </span>
                </div>

                {/* Primary skill tags (always show top 2, expand all on hover) */}
                <div className="mt-2.5 flex flex-wrap gap-1">
                  {(isHovered ? cand.skills : cand.skills.slice(0, 2)).map((skill) => (
                    <span
                      key={skill}
                      className="px-2 py-0.5 rounded-full text-[9.5px] font-medium bg-[#FAF9F6] border border-[#E2E8F0] text-[#334155]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>

                {/* Expanded hover hint */}
                <AnimatePresence initial={false}>
                  {isHovered && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.18 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-2 pt-2 border-t border-[#E2E8F0] flex items-center justify-between text-[10px] text-[#2563EB] font-semibold">
                        <span>{cand.tenure}</span>
                        <span>Click to inspect &rarr;</span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>

        {/* MOBILE / SMALL TABLET STACKED RADAR VIEW (< md) */}
        <div className="md:hidden p-4 space-y-3 bg-[#FAF9F6]/60">
          <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-xs">
            <div className="w-9 h-9 rounded-full bg-[#0F172A] text-white flex items-center justify-center shrink-0">
              <Compass className="w-4 h-4 text-[#93C5FD]" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#0F172A]">Talent Core Discovery</div>
              <div className="text-[11px] text-[#64748B]">Tap any sample candidate to inspect match profile</div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {SAMPLE_CANDIDATES.map((cand) => (
              <button
                key={cand.id}
                type="button"
                onClick={() => setSelectedCandidate(cand)}
                className={`text-left rounded-2xl border p-3.5 bg-[#FFFFFF] transition-all ${
                  selectedCandidate?.id === cand.id
                    ? 'border-[#2563EB] ring-2 ring-[#2563EB]/10'
                    : 'border-[#E2E8F0]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-[#0F172A] text-white flex items-center justify-center text-[11px] font-bold shrink-0">
                      {cand.initials}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#0F172A] truncate">{cand.name}</div>
                      <div className="text-[10px] text-[#64748B] truncate">{cand.designation}</div>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#F1F5F9] text-[#0F172A]">
                    {cand.matchScore}%
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {cand.skills.slice(0, 3).map((skill) => (
                    <span
                      key={skill}
                      className="px-2 py-0.5 rounded-full text-[9.5px] font-medium bg-[#FAF9F6] border border-[#E2E8F0] text-[#334155]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* SELECTED CANDIDATE DETAILED PREVIEW DRAWER */}
        <AnimatePresence>
          {selectedCandidate && (
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 18 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="border-t border-[#E2E8F0] bg-[#FFFFFF]/95 backdrop-blur-xl p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#0F172A] text-white flex items-center justify-center text-xs font-bold">
                    {selectedCandidate.initials}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-sm font-bold text-[#0F172A]">
                        {selectedCandidate.name}
                      </h4>
                      <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#2563EB] border border-blue-200/70 text-[10px] font-mono font-bold">
                        {selectedCandidate.matchScore}% Role Fit
                      </span>
                      <span className="text-[10px] font-mono text-[#64748B]">
                        Sample Profile
                      </span>
                    </div>
                    <p className="text-xs text-[#64748B] flex items-center gap-1.5 mt-0.5">
                      <Briefcase className="w-3 h-3" />
                      <span>
                        {selectedCandidate.designation} &bull; {selectedCandidate.tenure} &bull; {selectedCandidate.location}
                      </span>
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedCandidate(null)}
                  className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition"
                  aria-label="Close candidate preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-[#334155] leading-relaxed bg-[#FAF9F6] border border-[#E2E8F0] rounded-xl p-3">
                {selectedCandidate.summary}
              </p>

              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {selectedCandidate.skills.map((skill) => (
                    <span
                      key={skill}
                      className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#F1F5F9] text-[#0F172A] border border-[#E2E8F0]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2563EB]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Illustrative Match Breakdown</span>
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom Studio Footer Strip */}
        <div className="px-5 py-2.5 border-t border-[#E2E8F0]/80 bg-[#FAF9F6]/90 flex items-center justify-between text-[10px] font-mono text-[#64748B]">
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3 h-3 text-[#2563EB]" />
            <span>Hover a node to reveal skills &bull; Click to inspect profile</span>
          </span>
          <span className="hidden sm:inline">4 Sample Candidates</span>
        </div>
      </motion.div>
    </div>
  );
}
