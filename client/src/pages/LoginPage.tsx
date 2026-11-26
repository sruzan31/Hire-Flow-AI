import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  ArrowRight,
  ShieldCheck,
  User,
  AlertCircle,
  KeyRound,
  CheckCircle2,
  Eye,
  EyeOff,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Dialog } from '@/components/ui/Dialog';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/services/api';

export function LoginPage() {
  const [role, setRole] = useState<'recruiter' | 'applicant'>('recruiter');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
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
    <div className="min-h-screen bg-[#FFFFFF] text-[#111111] flex flex-col justify-between p-4 sm:p-6 lg:p-8 font-sans">
      {/* Top Header */}
      <div className="max-w-6xl w-full mx-auto flex items-center justify-between py-2 border-b border-[#E5E5E5] pb-4">
        <Link to="/" className="text-lg font-semibold tracking-[-0.03em] text-[#111111] hover:opacity-80 transition-opacity">
          Hire Flow AI
        </Link>
        <Link to="/" className="text-xs font-semibold text-[#777777] hover:text-[#111111] transition-colors">
          &larr; Back to Platform
        </Link>
      </div>

      {/* Main Auth Form Container */}
      <div className="w-full max-w-md mx-auto my-auto py-8">
        <div className="rounded-[24px] border border-[#E5E5E5] bg-[#FFFFFF] p-6 sm:p-8 shadow-ios-md transition-all duration-300">
          {/* Header */}
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold tracking-tight text-[#111111]">
              Welcome Back
            </h1>
            <p className="text-xs text-[#777777] mt-1.5">
              Sign in to continue your hiring workflow.
            </p>
          </div>

          {/* Error Alert */}
          {errorMessage && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Role Selector Tabs */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-[#F5F6F7] border border-[#E5E5E5] mb-6 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setRole('recruiter')}
              className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all duration-200 ease-ios active:scale-95 ${
                role === 'recruiter'
                  ? 'bg-[#111111] text-white shadow-xs'
                  : 'text-[#777777] hover:text-[#111111]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Hiring Manager</span>
            </button>
            <button
              type="button"
              onClick={() => setRole('applicant')}
              className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all duration-200 ease-ios active:scale-95 ${
                role === 'applicant'
                  ? 'bg-[#111111] text-white shadow-xs'
                  : 'text-[#777777] hover:text-[#111111]'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Job Seeker</span>
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="email-address" className="block text-xs font-semibold text-[#111111]">
                Email Address
              </label>
              <Input
                id="email-address"
                type="email"
                required
                placeholder={role === 'recruiter' ? 'sarah.recruiter@domain.com' : 'alex.applicant@domain.com'}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                leftIcon={<Mail className="w-4 h-4 text-[#777777]" />}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[#111111]">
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
                  className="text-[11px] text-[#777777] hover:text-[#111111] underline transition-colors"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  leftIcon={<Lock className="w-4 h-4 text-[#777777]" />}
                  rightIcon={
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="text-[#777777] hover:text-[#111111]"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  }
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-2 cursor-pointer select-none text-[#777777]">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-[#E5E5E5] text-[#111111] focus:ring-[#111111]"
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
          <div className="text-center mt-6 text-xs text-[#777777]">
            Don't have an account yet?{' '}
            <Link to="/register" className="text-[#111111] font-bold underline hover:text-[#202124]">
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
            <div className="p-3 rounded bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{resetSuccess}</span>
            </div>
          ) : devResetToken ? (
            <form onSubmit={handleResetPassword} className="space-y-3">
              <div className="p-3 rounded bg-[#F5F6F7] border border-[#E5E5E5] text-xs text-[#111111] font-mono">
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
                <div className="p-3 rounded bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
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
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E5E5E5]">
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
      <footer className="text-center text-xs text-[#777777] py-2 border-t border-[#E5E5E5]">
        Hire Flow AI &copy; {new Date().getFullYear()}. Secure Recruiter & Applicant Authentication.
      </footer>
    </div>
  );
}
