import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles, Mail, Lock, User, Building2, ArrowRight, ShieldCheck, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useAuth } from '@/context/AuthContext';

export function RegisterPage() {
  const [role, setRole] = useState<'recruiter' | 'applicant'>('recruiter');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [password, setPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreed) {
      setErrorMessage('Please accept the Terms of Service to continue.');
      return;
    }
    setErrorMessage(null);
    setLoading(true);

    try {
      await register({
        name,
        email,
        password,
        role,
        companyName: role === 'recruiter' ? companyName : undefined,
      });

      if (role === 'recruiter') {
        navigate('/recruiter/overview');
      } else {
        navigate('/applicant/dashboard');
      }
    } catch (err) {
      setErrorMessage((err as Error).message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between p-4 sm:p-6 lg:p-8">
      {/* Top Navbar */}
      <div className="max-w-6xl w-full mx-auto flex items-center justify-between py-2">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#FF6B02] via-orange-500 to-amber-400 p-0.5 flex items-center justify-center shadow-md shadow-[#FF6B02]/25">
            <Sparkles className="w-4 h-4 text-[#020108]" />
          </div>
          <span className="font-extrabold text-sm tracking-tight text-foreground">
            HIRE FLOW AI
          </span>
        </Link>
        <ThemeToggle />
      </div>

      {/* Main Registration Container */}
      <div className="w-full max-w-md mx-auto my-auto">
        <div className="rounded-2xl border border-border/80 bg-card p-6 sm:p-8 shadow-2xl">
          {/* Header */}
          <div className="text-center mb-6">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              Create Your Account
            </h1>
            <p className="text-xs text-muted-foreground mt-1">
              Join Hire Flow AI as a Recruiter or Job Applicant
            </p>
          </div>

          {/* Error Alert */}
          {errorMessage && (
            <div className="mb-4 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-xs text-destructive flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Role Selector Tabs */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-secondary/50 border border-border/60 mb-6 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setRole('recruiter')}
              className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition ${
                role === 'recruiter'
                  ? 'bg-[#FF6B02]/15 text-[#FF6B02] border border-[#FF6B02]/30 shadow-sm'
                  : 'text-[#77717F] hover:text-[#F5F3F7]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#FF6B02]" />
              <span>Hiring Manager</span>
            </button>
            <button
              type="button"
              onClick={() => setRole('applicant')}
              className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition ${
                role === 'applicant'
                  ? 'bg-[#FF6B02]/15 text-[#FF6B02] border border-[#FF6B02]/30 shadow-sm'
                  : 'text-[#77717F] hover:text-[#F5F3F7]'
              }`}
            >
              <User className="w-3.5 h-3.5 text-[#FF6B02]" />
              <span>Job Seeker</span>
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Full Name"
              type="text"
              required
              placeholder="Sarah Connor"
              value={name}
              onChange={(e) => setName(e.target.value)}
              leftIcon={<User className="w-4 h-4" />}
            />

            <Input
              label="Email Address"
              type="email"
              required
              placeholder="sarah@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leftIcon={<Mail className="w-4 h-4" />}
            />

            {role === 'recruiter' && (
              <Input
                label="Company / Workspace Name"
                type="text"
                required
                placeholder="Acme Technologies"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                leftIcon={<Building2 className="w-4 h-4" />}
              />
            )}

            <Input
              label="Password (min 8 characters)"
              type="password"
              required
              placeholder="••••••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              leftIcon={<Lock className="w-4 h-4" />}
            />

            <div className="flex items-start gap-2 text-xs pt-1">
              <input
                id="terms"
                type="checkbox"
                required
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-0.5 rounded border-border text-primary focus:ring-primary/20"
              />
              <label htmlFor="terms" className="text-muted-foreground cursor-pointer select-none leading-tight">
                I agree to the <span className="text-foreground underline">Terms of Service</span> and <span className="text-foreground underline">Privacy Policy</span>
              </label>
            </div>

            <Button
              type="submit"
              className="w-full mt-2"
              size="lg"
              loading={loading}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Create {role === 'recruiter' ? 'Recruiter' : 'Applicant'} Account
            </Button>
          </form>

          {/* Sign in prompt */}
          <div className="text-center mt-6 text-xs text-muted-foreground">
            Already have an account?{' '}
            <Link to="/login" className="text-primary font-semibold hover:underline">
              Sign in
            </Link>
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
