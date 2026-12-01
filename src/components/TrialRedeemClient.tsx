'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  GraduationCap,
  KeyRound,
  LogOut,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { BetaTrialInfo } from '@/types/curriculum';

interface TrialRedeemClientProps {
  initialCode: string;
  initialTrial: BetaTrialInfo | null;
  trialDays: number;
  betaEnabled: boolean;
}

export function TrialRedeemClient({
  initialCode,
  initialTrial,
  trialDays,
  betaEnabled,
}: TrialRedeemClientProps) {
  const [code, setCode] = useState(initialCode);
  const [name, setName] = useState(initialTrial?.name || '');
  const [email, setEmail] = useState(initialTrial?.email || '');
  const [activeTrial, setActiveTrial] = useState<BetaTrialInfo | null>(initialTrial);
  const [loading, setLoading] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRedeem(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/trial/redeem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, name, email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not activate invite code.');
        return;
      }
      setActiveTrial(data.trial);
    } catch {
      setError('Network error — please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleEndTrial() {
    setClearing(true);
    try {
      await fetch('/api/trial/redeem', { method: 'DELETE' });
      setActiveTrial(null);
    } finally {
      setClearing(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="paper-card rounded-2xl p-6 sm:p-9">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#0d5c55]/25 bg-[#e6f2f0] px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0d5c55]">
          <KeyRound className="h-3.5 w-3.5" />
          Friends &amp; Colleagues Private Beta
        </div>

        {activeTrial?.active ? (
          <div id="trial-active-card" className="mt-5 space-y-6">
            <div>
              <div className="flex items-center gap-2 text-emerald-700">
                <CheckCircle2 className="h-5 w-5" />
                <span className="text-xs font-bold uppercase tracking-wider">
                  Full Pro Access Unlocked
                </span>
              </div>
              <h1 className="mt-2 font-editorial text-3xl font-semibold text-[#14191f]">
                Welcome{activeTrial.name ? `, ${activeTrial.name}` : ' to ExecuSpeak Beta'}!
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#4b5563]">
                Your invite code{' '}
                <span className="rounded bg-[#eeece5] px-1.5 py-0.5 font-mono text-xs font-semibold text-[#14191f]">
                  {activeTrial.code}
                </span>{' '}
                is active for <strong>{activeTrial.daysRemaining} days</strong> (no credit card
                required). Both pathways — Executive Business and Cambridge A2–C1 — are completely
                unlocked.
              </p>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <Link
                id="trial-enter-executive"
                href="/app"
                className="group flex flex-col justify-between rounded-xl border border-[#0d5c55]/30 bg-[#0d5c55] p-5 text-white transition hover:bg-[#094540]"
              >
                <div>
                  <Briefcase className="h-5 w-5 text-[#99f6e4]" />
                  <h2 className="mt-3 text-base font-bold">Executive Business Pro</h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#d1fae5]">
                    AI Boardroom Roleplay, Email &amp; Slack Clinic, 1-Click Meeting Prep &amp;
                    30 executive briefings.
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold">
                  Open Executive Suite
                  <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                </span>
              </Link>

              <Link
                id="trial-enter-cambridge"
                href="/cambridge"
                className="group flex flex-col justify-between rounded-xl border border-[#d6d2c7] bg-white p-5 text-[#14191f] transition hover:border-[#0d5c55]"
              >
                <div>
                  <GraduationCap className="h-5 w-5 text-[#a16207]" />
                  <h2 className="mt-3 text-base font-bold">Cambridge Exam Prep A2–C1</h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#4b5563]">
                    A2 Key, B1 Preliminary, B2 First &amp; C1 Advanced — Use of English, 0–5 AI
                    Writing &amp; Speaking Examiners.
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0d5c55]">
                  Open Cambridge Suite
                  <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                </span>
              </Link>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e6e3da] bg-[#faf9f6] px-4 py-3 text-xs text-[#4b5563]">
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-[#0d5c55]" />
                Tip: Use the <strong>Feedback</strong> button in the top bar anytime to tell Josh
                what you think.
              </span>
              <button
                id="trial-end-btn"
                type="button"
                disabled={clearing}
                onClick={handleEndTrial}
                className="inline-flex items-center gap-1 font-semibold text-[#6b7280] hover:text-rose-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                {clearing ? 'Resetting…' : 'Leave Trial'}
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-6">
            <div>
              <h1 className="font-editorial text-3xl font-semibold text-[#14191f]">
                Activate Your Free {trialDays}-Day Beta Pass
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#4b5563]">
                Invited by Josh to try ExecuSpeak? Enter your private invite code below to unlock
                all Executive Business modules, AI Roleplay, Email Clinic, and the full Cambridge
                A2–C1 Exam Suite — no payment or card needed.
              </p>
            </div>

            {!betaEnabled ? (
              <div className="rounded-xl border border-amber-300 bg-[#fef6e4] p-4 text-xs text-amber-950">
                Private beta invite codes are currently paused. You can still start with Module 1
                free on the{' '}
                <Link href="/" className="font-semibold underline">
                  home page
                </Link>
                .
              </div>
            ) : (
              <form onSubmit={handleRedeem} className="space-y-4">
                <div>
                  <label
                    htmlFor="trial-code-input"
                    className="block text-xs font-semibold text-[#14191f]"
                  >
                    Private Invite Code *
                  </label>
                  <input
                    id="trial-code-input"
                    type="text"
                    required
                    autoComplete="off"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="e.g. FRIENDS2026"
                    className="mt-1.5 w-full rounded-xl border border-[#d6d2c7] bg-white px-4 py-3 font-mono text-sm uppercase tracking-wider text-[#14191f] focus:border-[#0d5c55] focus:outline-none"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="trial-name-input"
                      className="block text-xs font-semibold text-[#14191f]"
                    >
                      Your Name (optional)
                    </label>
                    <input
                      id="trial-name-input"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="First name"
                      className="mt-1.5 w-full rounded-xl border border-[#d6d2c7] bg-white px-3.5 py-2.5 text-xs text-[#14191f] focus:border-[#0d5c55] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="trial-email-input"
                      className="block text-xs font-semibold text-[#14191f]"
                    >
                      Your Email (optional)
                    </label>
                    <input
                      id="trial-email-input"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="mt-1.5 w-full rounded-xl border border-[#d6d2c7] bg-white px-3.5 py-2.5 text-xs text-[#14191f] focus:border-[#0d5c55] focus:outline-none"
                    />
                  </div>
                </div>

                {error && (
                  <div
                    id="trial-error-box"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
                  >
                    {error}
                  </div>
                )}

                <button
                  id="trial-submit-btn"
                  type="submit"
                  disabled={loading || !code.trim()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0d5c55] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#094540] disabled:opacity-50"
                >
                  <Sparkles className="h-4 w-4" />
                  {loading ? 'Activating Beta Pass…' : `Unlock Full Access for ${trialDays} Days`}
                </button>

                <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#6b7280]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#0d5c55]" />
                  No credit card · No automatic billing · Instant access on this browser
                </p>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
