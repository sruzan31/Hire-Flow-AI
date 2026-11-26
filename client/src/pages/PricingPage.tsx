import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronDown,
  Mail,
  Phone,
  Twitter,
  Linkedin,
  Github,
  Menu,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { PricingSection } from '@/components/pricing/PricingSection';

const faqs = [
  {
    question: 'How does the 14-day free trial work for paid plans?',
    answer:
      'You get full access to all features of your selected tier (Starter or Professional) for 14 days without restriction. No payment is taken upfront, and you can switch between tiers or cancel at any time directly in your dashboard.',
  },
  {
    question: 'What happens when I reach my active job or candidate profile limits?',
    answer:
      'When your active published job limit is reached, draft jobs can still be composed and saved. To publish additional openings, you can close finished roles or upgrade seamlessly to the next tier. Candidate applications beyond plan limits will trigger an upgrade reminder without losing applicant data.',
  },
  {
    question: 'Can I switch between monthly and yearly billing anytime?',
    answer:
      'Yes. When switching from monthly to annual billing, your 20% discount is applied immediately and prorated against any remaining monthly credits.',
  },
  {
    question: 'Are candidate evaluations and AI citations verifiable?',
    answer:
      'Absolutely. Hire Flow AI links every criteria score directly to verbatim textual citations extracted from candidate resumes, providing full explainability for recruiters and hiring managers.',
  },
  {
    question: 'What integrations are included with Enterprise?',
    answer:
      'Enterprise includes custom integrations with Workday, Greenhouse, Lever, BambooHR, and SAP SuccessFactors, as well as dedicated Model Context Protocol (MCP) server endpoints for authorized LLM querying.',
  },
];

export function PricingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const toggleFaq = (index: number) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#111111] font-sans antialiased selection:bg-[#EEEEEE] selection:text-[#111111]">
      {/* 1. FLOATING LIQUID GLASS NAVIGATION PILL */}
      <header className="fixed top-4 inset-x-0 z-50 flex justify-center px-4 sm:px-6 pointer-events-none">
        <motion.div
          initial={{ y: -24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-auto w-full max-w-5xl rounded-full glass-nav-pill px-6 sm:px-8 py-3.5 flex items-center justify-between"
        >
          {/* Wordmark (Text-Only, Apple SF Pro Style) */}
          <Link to="/" className="flex items-center py-1 group select-none">
            <span className="text-[18px] sm:text-[19px] font-semibold tracking-[-0.03em] text-[#111111] transition-opacity duration-200 group-hover:opacity-75">
              Hire Flow AI
            </span>
          </Link>

          {/* Center Navigation Links */}
          <nav className="hidden md:flex items-center gap-7 text-[13px] font-medium tracking-[-0.01em] text-[#111111]">
            <Link to="/" className="hover:text-[#777777] transition-colors duration-150">Home</Link>
            <Link to="/#platform" className="hover:text-[#777777] transition-colors duration-150">Platform</Link>
            <Link to="/#features" className="hover:text-[#777777] transition-colors duration-150">Features</Link>
            <Link to="/pricing" className="text-[#111111] font-semibold">Pricing</Link>
            <a href="#faq" className="hover:text-[#777777] transition-colors duration-150">FAQ</a>
          </nav>

          {/* Right Action Buttons */}
          <div className="hidden md:flex items-center gap-3">
            <Link to="/login">
              <Button variant="outline" size="md" className="font-semibold px-4.5 py-1.5 rounded-full text-xs active:scale-95 transition-all duration-200 border-[#E5E5E5] bg-white/70 hover:bg-[#EEEEEE]">
                Login
              </Button>
            </Link>
            <Link to="/register">
              <Button variant="primary" size="md" className="font-semibold px-5 py-1.5 rounded-full text-xs active:scale-95 transition-all duration-200 shadow-sm hover:shadow-md">
                Get Started
              </Button>
            </Link>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 text-[#111111] hover:bg-[#EEEEEE] rounded-full transition-all duration-150 active:scale-95"
            aria-label="Toggle navigation"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5 text-[#111111]" />}
          </button>
        </motion.div>

        {/* Mobile Dropdown (Liquid Glass) */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.2 }}
              className="pointer-events-auto absolute top-20 inset-x-4 max-w-lg mx-auto rounded-3xl glass-surface-elevated p-6 shadow-2xl space-y-4"
            >
              <nav className="flex flex-col space-y-3 text-sm font-medium text-[#111111]">
                <Link to="/" onClick={() => setMobileMenuOpen(false)} className="py-1 hover:text-[#777777]">Home</Link>
                <Link to="/pricing" onClick={() => setMobileMenuOpen(false)} className="py-1 font-semibold">Pricing</Link>
                <a href="#faq" onClick={() => setMobileMenuOpen(false)} className="py-1 hover:text-[#777777]">FAQ</a>
              </nav>
              <div className="pt-4 border-t border-[#E5E5E5]/80 flex flex-col gap-2">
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
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* 2. HERO & MAIN PRICING SECTION */}
      <main className="relative pt-36 sm:pt-44 pb-24 px-4 sm:px-8 max-w-7xl mx-auto">
        {/* Subtle Ambient Background Mesh */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none -z-10">
          <div className="absolute top-12 left-1/2 -translate-x-1/2 w-[850px] h-[450px] bg-gradient-to-b from-[#F5F6F7] to-transparent rounded-full blur-3xl opacity-80" />
          <div className="absolute top-64 -left-20 w-[380px] h-[380px] bg-[#EEEEEE]/50 rounded-full blur-3xl opacity-70" />
          <div className="absolute top-48 -right-20 w-[420px] h-[420px] bg-[#F5F6F7] rounded-full blur-3xl opacity-80" />
        </div>

        <PricingSection showComparisonTable={true} />

        {/* 3. FREQUENTLY ASKED QUESTIONS ACCORDION */}
        <section id="faq" className="pt-28 max-w-3xl mx-auto space-y-8">
          <div className="text-center space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#777777]">
              Got Questions?
            </span>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111111]">
              Frequently Asked Questions
            </h3>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-[#E5E5E5] bg-[#FFFFFF] shadow-ios-sm overflow-hidden transition-all duration-200"
              >
                <button
                  type="button"
                  onClick={() => toggleFaq(idx)}
                  className="w-full p-5 text-left flex items-center justify-between text-sm font-bold text-[#111111] hover:bg-[#F5F6F7]/50 transition-colors"
                >
                  <span>{faq.question}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#777777] transition-transform duration-200 ${
                      openFaq === idx ? 'rotate-180 text-[#111111]' : ''
                    }`}
                  />
                </button>
                <AnimatePresence>
                  {openFaq === idx && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="px-5 pb-5 text-xs text-[#777777] leading-relaxed border-t border-[#E5E5E5]/50 pt-3"
                    >
                      {faq.answer}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* 4. FOOTER */}
      <footer className="bg-[#202124] text-neutral-300 pt-16 pb-12 border-t border-[#333333]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-neutral-800">
            <div className="lg:col-span-2 space-y-4">
              <span className="font-semibold text-lg tracking-[-0.03em] text-white">
                Hire Flow AI
              </span>
              <p className="text-xs text-neutral-400 max-w-sm leading-relaxed">
                The intelligent recruitment and applicant tracking platform built for fast-moving companies.
                Backed by verifiable AI screening, workspace isolation, and Model Context Protocol.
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

            <div className="space-y-3">
              <h5 className="text-xs font-bold uppercase tracking-wider text-white">Platform</h5>
              <ul className="space-y-2 text-xs text-neutral-400">
                <li><Link to="/login" className="hover:text-white transition-colors">Recruiter Overview</Link></li>
                <li><Link to="/login" className="hover:text-white transition-colors">Job Management</Link></li>
                <li><Link to="/login" className="hover:text-white transition-colors">Resume Analysis</Link></li>
                <li><Link to="/pricing" className="hover:text-white transition-colors">Pricing & Plans</Link></li>
              </ul>
            </div>

            <div className="space-y-3">
              <h5 className="text-xs font-bold uppercase tracking-wider text-white">Features</h5>
              <ul className="space-y-2 text-xs text-neutral-400">
                <li><Link to="/#features" className="hover:text-white transition-colors">AI Resume Parser</Link></li>
                <li><Link to="/#features" className="hover:text-white transition-colors">Candidate Matching</Link></li>
                <li><Link to="/#features" className="hover:text-white transition-colors">Interview Scheduling</Link></li>
                <li><Link to="/#features" className="hover:text-white transition-colors">MCP Protocol Server</Link></li>
              </ul>
            </div>

            <div className="space-y-3">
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
                <li className="pt-2"><Link to="/#privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
                <li><Link to="/#terms" className="hover:text-white transition-colors">Terms of Service</Link></li>
              </ul>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-neutral-500 gap-4">
            <div>&copy; {new Date().getFullYear()} Hire Flow AI Inc. All rights reserved.</div>
            <div className="flex items-center gap-4">
              <span>GDPR Compliant</span>
              <span>&bull;</span>
              <span>SOC2 Type II Certified</span>
              <span>&bull;</span>
              <span>Workspace Isolated</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
