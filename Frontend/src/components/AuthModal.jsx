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
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { apiRequest, saveAuthSession } from '../lib/roundRobinClient.js';

export default function AuthModal({
  open,
  initialMode = 'login',
  reasonMessage = '',
  onClose,
  onSuccess,
}) {
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [college, setCollege] = useState('');
  const [targetTrack, setTargetTrack] = useState('Exceller SP (7.5+ LPA)');
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setError('');
    }
  }, [open, initialMode]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const endpoint = mode === 'signup' ? '/api/auth/signup' : '/api/auth/login';
      const payload =
        mode === 'signup'
          ? { name, email, password, college, targetTrack }
          : { email, password };

      const res = await apiRequest(endpoint, { method: 'POST', body: payload });
      if (!res?.ok || !res?.user) {
        throw new Error(res?.error || 'Authentication failed.');
      }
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
    setMode('login');
    setEmail('demo@capprep.ai');
    setPassword('Demo@1234');
    setError('');
  };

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
          <div className="inline-flex items-center gap-1.5 rounded-full border border-mint-400/30 bg-mint-400/10 px-2.5 py-0.5 text-[11px] font-semibold text-mint-400">
            <Sparkles className="h-3 w-3" />
            CapPrep AI • Candidate Access
          </div>
          <h2 className="mt-2.5 text-xl font-extrabold tracking-tight">
            {mode === 'signup' ? 'Create Your Free Account' : 'Welcome Back'}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            {reasonMessage ||
              (mode === 'signup'
                ? 'Save scores, unlock analytics, and practice real Capgemini RAG questions.'
                : 'Sign in to open your personalized score dashboard and Exam Arena.')}
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-1 border-b border-[#E3E7E0] bg-canvas p-1.5">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`rounded-xl py-2 text-xs font-bold transition ${
              mode === 'login'
                ? 'bg-white text-sage-700 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError('');
            }}
            className={`rounded-xl py-2 text-xs font-bold transition ${
              mode === 'signup'
                ? 'bg-white text-sage-700 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="space-y-3.5 p-6">
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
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
                    className="w-full rounded-xl border border-[#D8DFD9] bg-[#FAFBF9] py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition focus:border-sage-600 focus:bg-white focus:ring-2 focus:ring-sage-600/15"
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
                      className="w-full rounded-xl border border-[#D8DFD9] bg-[#FAFBF9] py-2 pl-9 pr-3 text-xs text-slate-900 outline-none transition focus:border-sage-600 focus:bg-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Target Track</label>
                  <select
                    value={targetTrack}
                    onChange={(e) => setTargetTrack(e.target.value)}
                    className="w-full rounded-xl border border-[#D8DFD9] bg-[#FAFBF9] px-2.5 py-2 text-xs text-slate-900 outline-none transition focus:border-sage-600 focus:bg-white"
                  >
                    <option>Analyst (4.25 LPA)</option>
                    <option>Senior Analyst (5.75 LPA)</option>
                    <option>Exceller SP (7.5+ LPA)</option>
                  </select>
                </div>
              </div>
            </>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@college.edu"
                className="w-full rounded-xl border border-[#D8DFD9] bg-[#FAFBF9] py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition focus:border-sage-600 focus:bg-white focus:ring-2 focus:ring-sage-600/15"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type={showPwd ? 'text' : 'password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-xl border border-[#D8DFD9] bg-[#FAFBF9] py-2 pl-9 pr-10 text-sm text-slate-900 outline-none transition focus:border-sage-600 focus:bg-white focus:ring-2 focus:ring-sage-600/15"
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

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-sage-600 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-sage-700 disabled:opacity-60"
          >
            {submitting
              ? 'Authenticating...'
              : mode === 'signup'
                ? 'Create Account & Open Dashboard'
                : 'Login to Dashboard'}
            <ArrowRight className="h-4 w-4" />
          </button>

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
        </form>
      </div>
    </div>
  );
}
