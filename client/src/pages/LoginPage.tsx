import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles, Mail, Lock, ArrowRight, ShieldCheck, User, AlertCircle, KeyRound, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Dialog } from '@/components/ui/Dialog';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/services/api';

export function LoginPage() {
  const [role, setRole] = useState<'recruiter' | 'applicant'>('recruiter');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Forgot password modal state
  const [forgotModalOpen, setForgotModalOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotSuccess, setForgotSuccess] = useState<string | null>(null);
  const [devResetToken, setDevResetToken] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [resetSuccess, setResetSuccess] = useState<string | null>(null);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setLoading(true);

    try {
      await login(email, password);
      if (role === 'recruiter') {
        navigate('/recruiter/overview');
      } else {
        navigate('/applicant/dashboard');
      }
    } catch (err) {
      setErrorMessage((err as Error).message || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotLoading(true);
    setForgotSuccess(null);
    try {
      const res = await api.post('/auth/forgot-password', { email: forgotEmail });
      setForgotSuccess(res.data.message);
      if (res.data.devResetToken) {
        setDevResetToken(res.data.devResetToken);
      }
    } catch (err) {
      setErrorMessage((err as Error).message);
    } finally {
      setForgotLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!devResetToken) return;
    setForgotLoading(true);
    try {
      const res = await api.post('/auth/reset-password', {
        token: devResetToken,
        newPassword,
      });
      setResetSuccess(res.data.message);
      setDevResetToken(null);
    } catch (err) {
      setErrorMessage((err as Error).message);
    } finally {
      setForgotLoading(false);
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
              <span>Recruiter</span>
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
              <span>Applicant</span>
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email Address"
              type="email"
              required
              placeholder={role === 'recruiter' ? 'sarah.recruiter@cyberdyne.io' : 'alex.applicant@domain.com'}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leftIcon={<Mail className="w-4 h-4" />}
            />

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-300">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotModalOpen(true);
                    setForgotEmail(email);
                    setForgotSuccess(null);
                    setDevResetToken(null);
                  }}
                  className="text-[11px] text-primary hover:underline"
                >
                  Forgot password?
                </button>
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
        </div>
      </div>

      {/* Forgot / Reset Password Dialog */}
      <Dialog
        open={forgotModalOpen}
        onClose={() => setForgotModalOpen(false)}
        title="Reset Password"
        description="Enter your registered email address to receive a secure password recovery token."
        maxWidth="md"
      >
        <div className="space-y-4 pt-2">
          {resetSuccess ? (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-400 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{resetSuccess}</span>
            </div>
          ) : devResetToken ? (
            <form onSubmit={handleResetPassword} className="space-y-3">
              <div className="p-3 rounded-xl bg-[#FF6B02]/10 border border-[#FF6B02]/25 text-xs text-[#FF6B02] font-mono">
                Development Token Generated: {devResetToken}
              </div>
              <Input
                label="Enter New Password"
                type="password"
                required
                placeholder="Min 8 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                leftIcon={<KeyRound className="w-4 h-4" />}
              />
              <Button type="submit" size="sm" className="w-full" loading={forgotLoading}>
                Update Password
              </Button>
            </form>
          ) : (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              {forgotSuccess && (
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-400">
                  {forgotSuccess}
                </div>
              )}
              <Input
                label="Account Email"
                type="email"
                required
                placeholder="you@company.com"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                leftIcon={<Mail className="w-4 h-4" />}
              />
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/40">
                <Button variant="outline" size="sm" type="button" onClick={() => setForgotModalOpen(false)}>
                  Cancel
                </Button>
                <Button size="sm" type="submit" loading={forgotLoading}>
                  Send Reset Link
                </Button>
              </div>
            </form>
          )}
        </div>
      </Dialog>

      {/* Footer */}
      <footer className="text-center text-xs text-muted-foreground py-2">
        Hire Flow AI &copy; 2026. Secure Recruiter & Applicant Authentication.
      </footer>
    </div>
  );
}
