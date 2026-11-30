'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Briefcase, CheckCircle2, Lock, Mail } from 'lucide-react';
import { createSupabaseBrowserClient, isSupabaseBrowserConfigured } from '@/lib/supabase/client';

export default function LoginPage() {
  const [mode, setMode] = useState<'magic' | 'password'>('magic');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const supabaseReady = isSupabaseBrowserConfigured();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setMessage({
        type: 'error',
        text: 'Supabase env vars are not configured yet. Use "Continue in Interactive Preview" below to explore the workspace right now.',
      });
      return;
    }

    setLoading(true);
    try {
      if (mode === 'magic') {
        const redirectTo = `${window.location.origin}/auth/callback?next=/app`;
        const { error } = await supabase.auth.signInWithOtp({
          email,
          options: { emailRedirectTo: redirectTo },
        });
        if (error) throw error;
        setMessage({
          type: 'success',
          text: `Magic sign-in link sent to ${email}. Check your inbox to open your synced workspace.`,
        });
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        window.location.href = '/app';
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in.';
      setMessage({ type: 'error', text: msg });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <Link href="/" className="flex items-center justify-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0d5c55] text-white shadow-xs">
            <Briefcase className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-base font-bold tracking-tight text-[#14191f]">ExecuSpeak</span>
            <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#4b5563]">
              Executive Workspace
            </span>
          </div>
        </Link>

        <div className="paper-card rounded-2xl p-7 space-y-5">
          <div className="text-center">
            <h1 className="font-editorial text-2xl font-semibold text-[#14191f]">
              Sign in to your account
            </h1>
            <p className="mt-1 text-xs text-[#4b5563]">
              Sync your SM-2 Word Bank, custom negotiations, and Executive Pro subscription across devices.
            </p>
          </div>

          <div className="grid grid-cols-2 rounded-lg bg-[#eeece5] p-1 text-xs">
            <button
              type="button"
              onClick={() => setMode('magic')}
              className={`rounded-md py-1.5 font-semibold transition ${
                mode === 'magic' ? 'bg-white text-[#14191f] shadow-xs' : 'text-[#4b5563]'
              }`}
            >
              Magic Link
            </button>
            <button
              type="button"
              onClick={() => setMode('password')}
              className={`rounded-md py-1.5 font-semibold transition ${
                mode === 'password' ? 'bg-white text-[#14191f] shadow-xs' : 'text-[#4b5563]'
              }`}
            >
              Password
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
            <div>
              <label htmlFor="auth-email" className="mb-1 block font-semibold text-[#1f2937]">
                Work Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#6b7280]" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full rounded-lg border border-[#d6d2c7] bg-[#faf9f6] py-2 pl-9 pr-3 text-[#14191f] focus:border-[#0d5c55] focus:outline-none"
                />
              </div>
            </div>

            {mode === 'password' && (
              <div>
                <label htmlFor="auth-password" className="mb-1 block font-semibold text-[#1f2937]">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#6b7280]" />
                  <input
                    id="auth-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-lg border border-[#d6d2c7] bg-[#faf9f6] py-2 pl-9 pr-3 text-[#14191f] focus:border-[#0d5c55] focus:outline-none"
                  />
                </div>
              </div>
            )}

            {message && (
              <div
                className={`flex items-start gap-2 rounded-lg border p-3 text-xs ${
                  message.type === 'success'
                    ? 'border-[#0d5c55]/30 bg-[#e6f2f0] text-[#094540]'
                    : 'border-rose-300 bg-rose-50 text-rose-900'
                }`}
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{message.text}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#0d5c55] py-2.5 font-semibold text-white hover:bg-[#094540] disabled:opacity-60 transition"
            >
              {loading
                ? 'Please wait…'
                : mode === 'magic'
                  ? 'Email Me a Sign-In Link'
                  : 'Sign In'}
            </button>
          </form>

          {!supabaseReady && (
            <div className="space-y-2.5 border-t border-[#e6e3da] pt-4 text-center">
              <p className="text-[11px] text-[#4b5563]">
                Running locally without Supabase keys configured yet? Try both tiers immediately:
              </p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <Link
                  href="/app?plan=free"
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#d6d2c7] bg-[#faf9f6] py-2 font-semibold text-[#14191f] hover:bg-[#eeece5] transition"
                >
                  Free Preview
                  <ArrowRight className="h-3 w-3" />
                </Link>
                <Link
                  href="/app?plan=pro"
                  className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#14191f] py-2 font-semibold text-white hover:bg-[#27303a] transition"
                >
                  Pro Preview
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          )}
        </div>

        <p className="text-center text-[11px] text-[#6b7280]">
          By signing in you agree to our{' '}
          <Link href="/legal/terms" className="underline hover:text-[#14191f]">
            Terms
          </Link>{' '}
          and{' '}
          <Link href="/legal/privacy" className="underline hover:text-[#14191f]">
            GDPR Privacy Policy
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
