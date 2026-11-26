import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  User,
  Building2,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  Eye,
  EyeOff,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/context/AuthContext';

export function RegisterPage() {
  const [role, setRole] = useState<'recruiter' | 'applicant'>('recruiter');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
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
    if (confirmPassword && password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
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

      {/* Main Registration Container */}
      <div className="w-full max-w-md mx-auto my-auto py-8">
        <div className="rounded-[24px] border border-[#E5E5E5] bg-[#FFFFFF] p-6 sm:p-8 shadow-ios-md transition-all duration-300">
          {/* Header */}
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold tracking-tight text-[#111111]">
              Create Your Account
            </h1>
            <p className="text-xs text-[#777777] mt-1.5">
              Join Hire Flow AI as a Recruiter or Job Applicant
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
              <label htmlFor="full-name" className="block text-xs font-semibold text-[#111111]">
                Full Name
              </label>
              <Input
                id="full-name"
                type="text"
                required
                placeholder="Sarah Connor"
                value={name}
                onChange={(e) => setName(e.target.value)}
                leftIcon={<User className="w-4 h-4 text-[#777777]" />}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="email-address" className="block text-xs font-semibold text-[#111111]">
                Email Address
              </label>
              <Input
                id="email-address"
                type="email"
                required
                placeholder="sarah@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                leftIcon={<Mail className="w-4 h-4 text-[#777777]" />}
              />
            </div>

            {role === 'recruiter' && (
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#111111]">
                  Organization / Company Name
                </label>
                <Input
                  type="text"
                  required
                  placeholder="Acme Technologies"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  leftIcon={<Building2 className="w-4 h-4 text-[#777777]" />}
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#111111]">
                Password (min 8 characters)
              </label>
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

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#111111]">
                Confirm Password
              </label>
              <Input
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                leftIcon={<Lock className="w-4 h-4 text-[#777777]" />}
              />
            </div>

            <div className="flex items-start gap-2 text-xs pt-1">
              <input
                id="terms"
                type="checkbox"
                required
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-0.5 rounded border-[#E5E5E5] text-[#111111] focus:ring-[#111111]"
              />
              <label htmlFor="terms" className="text-[#777777] cursor-pointer select-none leading-tight">
                I agree to the <span className="text-[#111111] underline">Terms of Service</span> and <span className="text-[#111111] underline">Privacy Policy</span>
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
          <div className="text-center mt-6 text-xs text-[#777777]">
            Already have an account?{' '}
            <Link to="/login" className="text-[#111111] font-bold underline hover:text-[#202124]">
              Sign in
            </Link>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="text-center text-xs text-[#777777] py-2 border-t border-[#E5E5E5]">
        Hire Flow AI &copy; {new Date().getFullYear()}. Secure Recruiter & Applicant Authentication.
      </footer>
    </div>
  );
}
