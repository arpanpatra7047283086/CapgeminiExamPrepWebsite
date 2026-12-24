import React, { useEffect, useState } from 'react';
import {
  X,
  Lock,
  Mail,
  User,
  GraduationCap,
  Eye,
  EyeOff,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  KeyRound,
  RefreshCw,
} from 'lucide-react';
import CapgeminiLogo from './CapgeminiLogo.jsx';
import { apiRequest, saveAuthSession } from '../lib/roundRobinClient.js';

export default function AuthModal({
  open,
  initialMode = 'login',
  reasonMessage = '',
  onClose,
  onSuccess,
}) {
  // mode: 'login' | 'signup' | 'signup-otp' | 'forgot' | 'reset'
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [previewCode, setPreviewCode] = useState('');
  const [emailSentLive, setEmailSentLive] = useState(false);
  const [college, setCollege] = useState('');
  const [targetTrack, setTargetTrack] = useState('Exceller SP (7.5+ LPA)');
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setError('');
      setSuccessMsg('');
      setPreviewCode('');
      setEmailSentLive(false);
      setOtpCode('');
    }
  }, [open, initialMode]);

  if (!open) return null;

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setSuccessMsg('');
    if (nextMode === 'login' || nextMode === 'signup') {
      setPreviewCode('');
      setEmailSentLive(false);
      setOtpCode('');
      setConfirmPassword('');
    }
  };

  const sendSignupOtp = async () => {
    const res = await apiRequest('/api/auth/signup/send-otp', {
      method: 'POST',
      body: { name, email, password, college, targetTrack },
    });
    if (!res?.ok) throw new Error(res?.error || 'Could not send signup OTP.');
    setEmailSentLive(Boolean(res.emailSent));
    setPreviewCode(res.resetPreviewCode || '');
    setOtpCode(res.resetPreviewCode || '');
    setSuccessMsg(res.message || 'Verification OTP sent to your email.');
    setMode('signup-otp');
  };

  const sendForgotOtp = async () => {
    const res = await apiRequest('/api/auth/forgot-password', {
      method: 'POST',
      body: { email },
    });
    if (!res?.ok) throw new Error(res?.error || 'Could not send reset OTP.');
    setEmailSentLive(Boolean(res.emailSent));
    setPreviewCode(res.resetPreviewCode || '');
    setOtpCode(res.resetPreviewCode || '');
    setSuccessMsg(res.message || 'Reset OTP sent to your email.');
    setMode('reset');
  };

  const handleResend = async () => {
    setError('');
    setSuccessMsg('');
    setSubmitting(true);
    try {
      if (mode === 'signup-otp') await sendSignupOtp();
      else if (mode === 'reset') await sendForgotOtp();
    } catch (err) {
      setError(err.message || 'Could not resend OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setSubmitting(true);

    try {
      if (mode === 'signup') {
        await sendSignupOtp();
        return;
      }

      if (mode === 'signup-otp') {
        const res = await apiRequest('/api/auth/signup/verify-otp', {
          method: 'POST',
          body: { email, code: otpCode },
        });
        if (!res?.ok || !res?.user) throw new Error(res?.error || 'OTP verification failed.');
        saveAuthSession({ token: res.token, user: res.user });
        if (onSuccess) onSuccess(res.user);
        setPassword('');
        setOtpCode('');
        return;
      }

      if (mode === 'forgot') {
        await sendForgotOtp();
        return;
      }

      if (mode === 'reset') {
        if (password !== confirmPassword) {
          throw new Error('New password and confirm password do not match.');
        }
        const res = await apiRequest('/api/auth/reset-password', {
          method: 'POST',
          body: { email, code: otpCode, newPassword: password },
        });
        if (!res?.ok) throw new Error(res?.error || 'Could not reset password.');
        setSuccessMsg(res.message || 'Password updated! Please log in.');
        setPassword('');
        setConfirmPassword('');
        setOtpCode('');
        setPreviewCode('');
        setEmailSentLive(false);
        setMode('login');
        return;
      }

      // Login
      const res = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      if (!res?.ok || !res?.user) throw new Error(res?.error || 'Authentication failed.');
      saveAuthSession({ token: res.token, user: res.user });
      if (onSuccess) onSuccess(res.user);
      setPassword('');
    } catch (err) {
      setError(err.message || 'Unable to reach authentication server.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = () => {
    switchMode('login');
    setEmail('demo@capprep.ai');
    setPassword('Demo@1234');
  };

  const isAuthTab = mode === 'login' || mode === 'signup';
  const isOtpStep = mode === 'signup-otp' || mode === 'reset';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian-950/65 p-4 backdrop-blur-sm">
      <div className="animate-fade-in w-full max-w-md overflow-hidden rounded-3xl border border-[#DCE3DD] bg-white shadow-2xl">
        {/* Top Obsidian Banner */}
        <div className="relative bg-obsidian-900 px-6 py-5 text-white">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 rounded-xl p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
            aria-label="Close authentication modal"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white shadow-sm">
              <CapgeminiLogo className="h-6 w-6" />
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-mint-400/30 bg-mint-400/10 px-2.5 py-0.5 text-[11px] font-semibold text-mint-400">
              <Sparkles className="h-3 w-3" />
              CapPrep AI • Email OTP Verified
            </div>
          </div>
          <h2 className="mt-2.5 text-xl font-extrabold tracking-tight">
            {mode === 'signup'
              ? 'Create Your Free Account'
              : mode === 'signup-otp'
                ? 'Verify Your Email OTP'
                : mode === 'forgot'
                  ? 'Reset Your Password'
                  : mode === 'reset'
                    ? 'Enter OTP & New Password'
                    : 'Welcome Back'}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            {mode === 'signup-otp'
              ? `We sent a 6-digit verification OTP to ${email}.`
              : mode === 'forgot'
                ? 'Enter your registered email to receive a 6-digit OTP via Gmail.'
                : mode === 'reset'
                  ? 'Verify the 6-digit OTP and set your new password.'
                  : reasonMessage ||
                    (mode === 'signup'
                      ? 'Verify with Gmail OTP to unlock your dashboard & Exam Arena.'
                      : 'Sign in to open your personalized score dashboard and Exam Arena.')}
          </p>
        </div>

        {/* Mode Switcher */}
        {isAuthTab ? (
          <div className="grid grid-cols-2 gap-1 border-b border-[#E3E7E0] bg-canvas p-1.5">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`rounded-xl py-2 text-xs font-bold transition ${
                mode === 'login' ? 'bg-white text-sage-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => switchMode('signup')}
              className={`rounded-xl py-2 text-xs font-bold transition ${
                mode === 'signup' ? 'bg-white text-sage-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Create Account
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between border-b border-[#E3E7E0] bg-canvas px-6 py-2.5">
            <button
              type="button"
              onClick={() => switchMode(mode === 'signup-otp' ? 'signup' : 'login')}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-sage-700 hover:text-obsidian-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {mode === 'signup-otp' ? 'Edit Signup Details' : 'Back to Login'}
            </button>
            {isOtpStep && (
              <button
                type="button"
                disabled={submitting}
                onClick={handleResend}
                className="inline-flex items-center gap-1 text-xs font-bold text-obsidian-900 hover:text-sage-700 disabled:opacity-50"
              >
                <RefreshCw className={`h-3 w-3 ${submitting ? 'animate-spin' : ''}`} />
                Resend OTP
              </button>
            )}
          </div>
        )}

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="space-y-3.5 p-6">
          {error && (
            <div className="flex flex-col gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
              {mode === 'signup' && /already exists/i.test(error) && (
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="self-start rounded-lg bg-rose-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-rose-700"
                >
                  Go to Login →
                </button>
              )}
            </div>
          )}

          {successMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Only shown when APPS_SCRIPT_OTP_URL is NOT configured yet */}
          {isOtpStep && !emailSentLive && previewCode && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
              <div className="font-bold">Temporary OTP (Apps Script URL not set yet)</div>
              <div className="mt-0.5 font-mono text-lg font-extrabold tracking-[0.25em] text-obsidian-900">
                {previewCode}
              </div>
              <div className="mt-0.5 text-[10px] text-amber-700">
                Paste your Web App URL in <code>Backend/.env</code> as <code>APPS_SCRIPT_OTP_URL</code> to send real Gmail OTPs.
              </div>
            </div>
          )}

          {mode === 'signup' && (
            <>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Arpan Patra"
                    className="w-full rounded-xl border border-[#D8DFD9] bg-[#FAFBF9] py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-sage-600 focus:bg-white focus:ring-2 focus:ring-sage-600/15"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">College (Optional)</label>
                  <div className="relative">
                    <GraduationCap className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      value={college}
                      onChange={(e) => setCollege(e.target.value)}
                      placeholder="Your college"
                      className="w-full rounded-xl border border-[#D8DFD9] bg-[#FAFBF9] py-2 pl-9 pr-3 text-xs text-slate-900 outline-none focus:border-sage-600 focus:bg-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Target Track</label>
                  <select
                    value={targetTrack}
                    onChange={(e) => setTargetTrack(e.target.value)}
                    className="w-full rounded-xl border border-[#D8DFD9] bg-[#FAFBF9] px-2.5 py-2 text-xs text-slate-900 outline-none focus:border-sage-600 focus:bg-white"
                  >
                    <option>Analyst (4.25 LPA)</option>
                    <option>Senior Analyst (5.75 LPA)</option>
                    <option>Exceller SP (7.5+ LPA)</option>
                  </select>
                </div>
              </div>
            </>
          )}

          {mode !== 'signup-otp' && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@gmail.com"
                  readOnly={mode === 'reset'}
                  className="w-full rounded-xl border border-[#D8DFD9] bg-[#FAFBF9] py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-sage-600 focus:bg-white focus:ring-2 focus:ring-sage-600/15 read-only:opacity-75"
                />
              </div>
            </div>
          )}

          {isOtpStep && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                6-Digit Email OTP
              </label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  required
                  maxLength={6}
                  pattern="\d{6}"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  className="w-full rounded-xl border border-[#D8DFD9] bg-[#FAFBF9] py-2.5 pl-9 pr-3 font-mono text-base font-bold tracking-[0.35em] text-slate-900 outline-none focus:border-sage-600 focus:bg-white"
                />
              </div>
            </div>
          )}

          {(mode === 'login' || mode === 'signup' || mode === 'reset') && (
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">
                  {mode === 'reset' ? 'New Password' : 'Password'}
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-[11px] font-bold text-sage-700 hover:text-obsidian-900 hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type={showPwd ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl border border-[#D8DFD9] bg-[#FAFBF9] py-2 pl-9 pr-10 text-sm text-slate-900 outline-none focus:border-sage-600 focus:bg-white focus:ring-2 focus:ring-sage-600/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700"
                  aria-label="Toggle password visibility"
                >
                  {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          )}

          {mode === 'reset' && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Confirm New Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type={showPwd ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full rounded-xl border border-[#D8DFD9] bg-[#FAFBF9] py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-sage-600 focus:bg-white focus:ring-2 focus:ring-sage-600/15"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-sage-600 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-sage-700 disabled:opacity-60"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'signup'
                ? 'Send Email OTP'
                : mode === 'signup-otp'
                  ? 'Verify OTP & Create Account'
                  : mode === 'forgot'
                    ? 'Send Reset OTP'
                    : mode === 'reset'
                      ? 'Update Password'
                      : 'Login to Dashboard'}
            <ArrowRight className="h-4 w-4" />
          </button>

          {isAuthTab && (
            <div className="flex items-center justify-between rounded-xl border border-[#DDE7DF] bg-sage-50 px-3.5 py-2.5 text-xs">
              <div className="flex items-center gap-1.5 text-sage-800">
                <CheckCircle2 className="h-3.5 w-3.5 text-sage-600" />
                <span>Want a quick preview?</span>
              </div>
              <button
                type="button"
                onClick={fillDemo}
                className="font-bold text-sage-700 underline underline-offset-2 hover:text-obsidian-900"
              >
                Use Demo Login
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
