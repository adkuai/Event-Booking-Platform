import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ExternalLink,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MailCheck,
  User,
  UserPlus,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import OtpInput from '../components/OtpInput';

export default function RegisterPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { setAuthenticatedUser } = useAuth();
  const toast = useToast();

  const initialPendingEmail = location.state?.pendingEmail || '';
  const [step, setStep] = useState(initialPendingEmail ? 'verify' : 'form');
  const [name, setName] = useState('');
  const [email, setEmail] = useState(initialPendingEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState('');
  const [cooldown, setCooldown] = useState(initialPendingEmail ? 0 : 0);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const handleRegister = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/register', { name, email, password });
      toast.success(data.message || 'Verification code sent to your email.');
      setEmail(data.email || email);
      setPreviewUrl(data.previewUrl || null);
      setCooldown(60);
      setOtp('');
      setStep('verify');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    if (otp.length !== 6) {
      toast.error('Please enter the 6-digit verification code.');
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/verify-email', { email, otp });
      setAuthenticatedUser(data.user);
      toast.success('Email verified! Welcome to Event Booking Platform.');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/resend-otp', {
        email,
        purpose: 'verify_email',
      });
      toast.success(data.message || 'Verification code resent.');
      setPreviewUrl(data.previewUrl || null);
      setCooldown(60);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="hero-mesh flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-12">
      <div className="surface-card w-full max-w-md p-8 shadow-elevated">
        {step === 'form' ? (
          <>
            <div className="text-center">
              <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                <UserPlus className="h-6 w-6" />
              </span>
              <h1 className="mt-4 font-display text-2xl font-bold text-slate-900">
                Create account
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Join Event Booking Platform with OTP email verification
              </p>
            </div>

            <form onSubmit={handleRegister} className="mt-7 space-y-4">
              <div>
                <label
                  htmlFor="reg-name"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Full Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="reg-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your full name"
                    className="input-field !pl-10"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="reg-email"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="reg-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="input-field !pl-10"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="reg-password"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 8 chars, upper, lower & number"
                    className="input-field !pl-10 !pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <p className="mt-1.5 text-[11px] text-slate-400">
                  Must be at least 8 characters with uppercase, lowercase, and a number.
                </p>
              </div>

              <button type="submit" disabled={submitting} className="btn-primary mt-2 w-full !py-3">
                {submitting ? 'Sending OTP...' : 'Continue & Verify Email'}
              </button>
            </form>

            <p className="mt-6 text-center text-xs text-slate-500">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">
                Sign in
              </Link>
            </p>
          </>
        ) : (
          <>
            <div className="text-center">
              <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                <MailCheck className="h-6 w-6" />
              </span>
              <h1 className="mt-4 font-display text-2xl font-bold text-slate-900">
                Verify your email
              </h1>
              <p className="mt-1.5 text-sm text-slate-500">
                Enter the 6-digit code sent to{' '}
                <span className="font-semibold text-slate-700">{email}</span>
              </p>
              {previewUrl && (
                <a
                  href={previewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                >
                  Open development email preview
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>

            <form onSubmit={handleVerify} className="mt-7 space-y-6">
              <OtpInput value={otp} onChange={setOtp} disabled={submitting} />

              <button
                type="submit"
                disabled={submitting || otp.length !== 6}
                className="btn-primary w-full !py-3"
              >
                {submitting ? 'Verifying...' : 'Verify Email & Continue'}
              </button>

              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => setStep('form')}
                  className="font-medium text-slate-500 hover:text-slate-700"
                >
                  Use another email
                </button>
                <button
                  type="button"
                  disabled={cooldown > 0 || submitting}
                  onClick={handleResend}
                  className="font-semibold text-indigo-600 hover:text-indigo-700 disabled:text-slate-400"
                >
                  {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
