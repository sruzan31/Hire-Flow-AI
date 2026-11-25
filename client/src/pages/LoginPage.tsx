import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles, Mail, Lock, ArrowRight, ShieldCheck, User } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

export function LoginPage() {
  const [role, setRole] = useState<'recruiter' | 'applicant'>('recruiter');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    // In Phase 1: Presentation & Routing demonstration
    setTimeout(() => {
      setLoading(false);
      if (role === 'recruiter') {
        navigate('/recruiter/overview');
      } else {
        navigate('/applicant/dashboard');
      }
    }, 600);
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between p-4 sm:p-6 lg:p-8">
      {/* Top Navbar */}
      <div className="max-w-6xl w-full mx-auto flex items-center justify-between py-2">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-400 p-0.5 flex items-center justify-center shadow-md shadow-indigo-500/20">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="font-extrabold text-sm tracking-tight text-foreground">
            HIRE FLOW AI
          </span>
        </Link>
        <ThemeToggle />
      </div>

      {/* Main Auth Form Container */}
      <div className="w-full max-w-md mx-auto my-auto">
        <div className="rounded-2xl border border-border/80 bg-card p-6 sm:p-8 shadow-2xl">
          {/* Header */}
          <div className="text-center mb-6">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              Welcome Back
            </h1>
            <p className="text-xs text-muted-foreground mt-1">
              Sign in to your Hire Flow AI account
            </p>
          </div>

          {/* Role Selector Tabs */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-secondary/50 border border-border/60 mb-6 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setRole('recruiter')}
              className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition ${
                role === 'recruiter'
                  ? 'bg-card text-foreground shadow-sm border border-border/80'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-primary" />
              <span>Recruiter</span>
            </button>
            <button
              type="button"
              onClick={() => setRole('applicant')}
              className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition ${
                role === 'applicant'
                  ? 'bg-card text-foreground shadow-sm border border-border/80'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <User className="w-3.5 h-3.5 text-cyan-400" />
              <span>Applicant</span>
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email Address"
              type="email"
              required
              placeholder={role === 'recruiter' ? 'sarah@company.com' : 'alex@example.com'}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leftIcon={<Mail className="w-4 h-4" />}
            />

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-300">
                  Password
                </label>
                <a
                  href="#forgot"
                  onClick={(e) => {
                    e.preventDefault();
                    alert('Password recovery workflow will be connected with backend auth.');
                  }}
                  className="text-[11px] text-primary hover:underline"
                >
                  Forgot password?
                </a>
              </div>
              <Input
                type="password"
                required
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                leftIcon={<Lock className="w-4 h-4" />}
              />
            </div>

            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-2 cursor-pointer select-none text-muted-foreground">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-border text-primary focus:ring-primary/20"
                />
                <span>Remember me for 30 days</span>
              </label>
            </div>

            <Button
              type="submit"
              className="w-full mt-2"
              size="lg"
              loading={loading}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Sign In as {role === 'recruiter' ? 'Recruiter' : 'Applicant'}
            </Button>
          </form>

          {/* Sign up prompt */}
          <div className="text-center mt-6 text-xs text-muted-foreground">
            Don't have an account yet?{' '}
            <Link to="/register" className="text-primary font-semibold hover:underline">
              Create an account
            </Link>
          </div>

          {/* Phase 1 disclaimer notice */}
          <div className="mt-6 p-2.5 rounded-xl bg-secondary/40 border border-border/50 text-[11px] text-muted-foreground text-center">
            <span className="font-semibold text-foreground">Phase 1 Design Preview:</span> Submitting navigates directly to the chosen dashboard shell.
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="text-center text-xs text-muted-foreground py-2">
        Hire Flow AI &copy; 2026. Secure Recruiter & Applicant Authentication.
      </footer>
    </div>
  );
}
