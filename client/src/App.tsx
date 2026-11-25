import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { api } from './services/api';
import { SystemHealth } from './types';
import { 
  Sparkles, 
  Activity, 
  Server, 
  Layers, 
  Users, 
  CheckCircle2 
} from 'lucide-react';

function LandingPage() {
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.get<SystemHealth>('/health')
      .then((res) => {
        setHealth(res.data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100 flex flex-col">
      {/* Top Navigation */}
      <header className="border-b border-slate-800/80 backdrop-blur-md sticky top-0 z-50 bg-slate-950/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-400 p-0.5 flex items-center justify-center shadow-lg shadow-indigo-500/25">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-bold text-xl tracking-tight bg-gradient-to-r from-white via-slate-100 to-indigo-200 bg-clip-text text-transparent">
                HIRE FLOW AI
              </span>
              <span className="ml-2 text-xs font-mono px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                v1.0.0
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-xs font-mono px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800">
              <span className="relative flex h-2 w-2">
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${loading ? 'bg-amber-400' : error ? 'bg-rose-400' : 'bg-emerald-400'}`}></span>
                <span className={`relative inline-flex rounded-full h-2 w-2 ${loading ? 'bg-amber-500' : error ? 'bg-rose-500' : 'bg-emerald-500'}`}></span>
              </span>
              <span className="text-slate-400">API:</span>
              <span className={loading ? 'text-amber-400' : error ? 'text-rose-400' : 'text-emerald-400'}>
                {loading ? 'Connecting...' : error ? 'Offline' : 'Operational'}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 flex flex-col justify-center">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-sm font-medium mb-6">
            <Sparkles className="w-4 h-4 text-cyan-400" />
            <span>AI-Powered Talent Acquisition & ATS</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight mb-6 leading-tight">
            Recruitment at the <br />
            <span className="bg-gradient-to-r from-indigo-400 via-cyan-300 to-emerald-400 bg-clip-text text-transparent">
              Speed of Intelligence
            </span>
          </h1>

          <p className="text-slate-400 text-lg sm:text-xl leading-relaxed mb-8">
            End-to-end recruitment platform with Google Gemini resume screening, 
            weighted candidate ranking, interactive hiring kanban, and seamless applicant portal.
          </p>

          {/* Quick status card */}
          <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 backdrop-blur-xl shadow-2xl text-left">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Server className="w-4 h-4 text-indigo-400" />
                <h3 className="font-semibold text-sm text-slate-200">Phase 0 Architecture Verification</h3>
              </div>
              <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded">
                Foundation Ready
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-mono">
              <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800/80">
                <div className="text-slate-500 mb-1">Frontend</div>
                <div className="text-slate-200 font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> React 18 + Vite + TS
                </div>
              </div>

              <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800/80">
                <div className="text-slate-500 mb-1">Backend</div>
                <div className="text-slate-200 font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Express + Node TS
                </div>
              </div>

              <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800/80">
                <div className="text-slate-500 mb-1">AI Engine</div>
                <div className="text-slate-200 font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" /> Google Gemini API
                </div>
              </div>
            </div>

            {health && (
              <div className="mt-4 pt-3 border-t border-slate-800/80 text-xs text-slate-400 flex items-center justify-between">
                <span>Server Uptime: <strong className="text-slate-200">{health.uptimeSeconds}s</strong></span>
                <span>Database State: <strong className={health.database === 'connected' ? 'text-emerald-400' : 'text-amber-400'}>{health.database}</strong></span>
                <span>Response: <strong className="text-slate-200">{health.service}</strong></span>
              </div>
            )}
          </div>
        </div>

        {/* Feature Architecture Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="p-5 rounded-xl bg-slate-900/40 border border-slate-800/80 hover:border-indigo-500/40 transition">
            <div className="w-10 h-10 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center mb-3">
              <Users className="w-5 h-5" />
            </div>
            <h4 className="font-semibold text-slate-200 mb-1">Dual Portals</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Recruiter workspace with ATS workflow & applicant portal with real-time job application tracking.
            </p>
          </div>

          <div className="p-5 rounded-xl bg-slate-900/40 border border-slate-800/80 hover:border-indigo-500/40 transition">
            <div className="w-10 h-10 rounded-lg bg-cyan-500/10 text-cyan-400 flex items-center justify-center mb-3">
              <Sparkles className="w-5 h-5" />
            </div>
            <h4 className="font-semibold text-slate-200 mb-1">Gemini AI Screening</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Weighted scoring (skills 35%, exp 25%, edu 10%, proj 20%) with factual resume evidence verification.
            </p>
          </div>

          <div className="p-5 rounded-xl bg-slate-900/40 border border-slate-800/80 hover:border-indigo-500/40 transition">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center mb-3">
              <Layers className="w-5 h-5" />
            </div>
            <h4 className="font-semibold text-slate-200 mb-1">Kanban Hiring Pipeline</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Drag-and-drop candidate progression from Applied, Screening, Interview to Offer and Hired.
            </p>
          </div>

          <div className="p-5 rounded-xl bg-slate-900/40 border border-slate-800/80 hover:border-indigo-500/40 transition">
            <div className="w-10 h-10 rounded-lg bg-violet-500/10 text-violet-400 flex items-center justify-center mb-3">
              <Activity className="w-5 h-5" />
            </div>
            <h4 className="font-semibold text-slate-200 mb-1">Real-Time Analytics</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Recruitment funnel, time-to-hire metrics, candidate velocity and source conversion charts.
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 py-6 text-center text-xs text-slate-500">
        Hire Flow AI Platform &copy; 2026. Enterprise Recruitment Architecture.
      </footer>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;
