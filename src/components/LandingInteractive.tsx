'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Building2, Check, Volume2 } from 'lucide-react';
import { DemoInquiryModal } from './DemoInquiryModal';
import type { TrackId } from '@/types/curriculum';

const EXAMPLES: Record<
  TrackId,
  {
    sector: string;
    context: string;
    czenglish: string;
    csuite: string;
    why: string;
    metrics: { diplomacy: number; register: number };
  }
> = {
  ecommerce: {
    sector: 'E-Commerce & Retail',
    context: 'Defending margin against cross-border marketplaces',
    czenglish: 'We do not want to make cheap prices like Allegro because our shops cost more.',
    csuite:
      'Rather than engaging in a race to the bottom on price, we bundle installation and 30-minute Click & Collect to protect gross margin.',
    why: 'Replaces literal Czech phrasing ("make cheap prices") with investor-grade retail collocations.',
    metrics: { diplomacy: 92, register: 95 },
  },
  finance: {
    sector: 'Finance & M&A',
    context: 'Pushing back on an aggressive Q4 budget forecast',
    czenglish: "I don't agree with your budget numbers at all—the risk is too big.",
    csuite:
      'I see the merit in your top-line projections; however, we need to ring-fence downside exposure before committing full CAPEX.',
    why: 'Uses diplomatic softening ("I see the merit; however...") while asserting strict financial discipline.',
    metrics: { diplomacy: 96, register: 94 },
  },
  industry: {
    sector: 'Industry & Manufacturing',
    context: 'Addressing German OEM lead-time pressure',
    czenglish: 'It is impossible to finish a new steel mold in six weeks without bad quality.',
    csuite:
      'Compressing tooling lead time below ten weeks would jeopardize dimensional validation and PPAP sign-off.',
    why: 'Anchors refusal in objective IATF / PPAP quality gates instead of sounding defensive.',
    metrics: { diplomacy: 91, register: 97 },
  },
};

export function BeforeAfterShowcase() {
  const [active, setActive] = useState<TrackId>('ecommerce');
  const item = EXAMPLES[active];

  function speakCsuite() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(item.csuite);
    u.lang = 'en-GB';
    u.rate = 0.95;
    window.speechSynthesis.speak(u);
  }

  return (
    <div className="paper-card rounded-2xl p-6 sm:p-7 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e6e3da] pb-4">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0d5c55]">
          Live Register Upgrade
        </span>
        <div className="flex items-center gap-1 rounded-lg bg-[#eeece5] p-1 text-xs">
          {(['ecommerce', 'finance', 'industry'] as TrackId[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setActive(t)}
              className={`rounded-md px-2.5 py-1 font-medium transition ${
                active === t
                  ? 'bg-white text-[#14191f] shadow-xs font-semibold'
                  : 'text-[#4b5563] hover:text-[#14191f]'
              }`}
            >
              {t === 'ecommerce' ? 'Retail' : t === 'finance' ? 'Finance' : 'Industry'}
            </button>
          ))}
        </div>
      </div>

      <div className="text-xs font-medium text-[#4b5563]">Scenario: {item.context}</div>

      <div className="space-y-3">
        <div className="rounded-xl border border-rose-200/80 bg-rose-50/50 p-4">
          <div className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-rose-800">
            Common Czenglish Trap
          </div>
          <p className="text-sm text-[#374151] line-through decoration-rose-400/70">
            &ldquo;{item.czenglish}&rdquo;
          </p>
        </div>

        <div className="rounded-xl border border-[#0d5c55]/25 bg-[#e6f2f0]/65 p-4">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0d5c55]">
              C-Suite Executive Phrasing
            </span>
            <button
              type="button"
              onClick={speakCsuite}
              className="inline-flex items-center gap-1 rounded-md bg-white/90 px-2 py-1 text-[11px] font-semibold text-[#0d5c55] hover:bg-white transition border border-[#0d5c55]/20"
            >
              <Volume2 className="h-3.5 w-3.5" />
              Listen
            </button>
          </div>
          <p className="font-editorial text-lg leading-snug text-[#14191f]">
            &ldquo;{item.csuite}&rdquo;
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e6e3da] pt-4 text-xs text-[#4b5563]">
        <p className="max-w-sm leading-relaxed">{item.why}</p>
        <div className="flex items-center gap-3 font-mono text-[11px]">
          <span className="rounded-md bg-[#eeece5] px-2 py-1 text-[#14191f]">
            Diplomacy <strong>{item.metrics.diplomacy}</strong>
          </span>
          <span className="rounded-md bg-[#eeece5] px-2 py-1 text-[#14191f]">
            Register <strong>{item.metrics.register}</strong>
          </span>
        </div>
      </div>
    </div>
  );
}

export function PricingSection({ compact = false }: { compact?: boolean }) {
  const [interval, setInterval] = useState<'monthly' | 'annual'>('annual');
  const [loadingCheckout, setLoadingCheckout] = useState(false);
  const [checkoutNotice, setCheckoutNotice] = useState<string | null>(null);
  const [demoModalOpen, setDemoModalOpen] = useState(false);

  async function startProCheckout() {
    setLoadingCheckout(true);
    setCheckoutNotice(null);
    try {
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ interval }),
      });
      const data = await res.json();
      if (res.ok && data.url) {
        window.location.href = data.url;
        return;
      }
      if (data.code === 'AUTH_REQUIRED') {
        window.location.href = '/login?next=/pricing';
        return;
      }
      if (data.demoUnlockUrl) {
        setCheckoutNotice(
          'Stripe keys are not added to .env.local yet. Launching the interactive Pro preview so you can test every unlocked feature right now.'
        );
        setTimeout(() => {
          window.location.href = data.demoUnlockUrl;
        }, 1200);
        return;
      }
      setCheckoutNotice(data.error || 'Unable to start checkout.');
    } catch {
      setCheckoutNotice('Network error while starting checkout.');
    } finally {
      setLoadingCheckout(false);
    }
  }

  return (
    <>
      <section id="pricing" className={compact ? 'space-y-8' : 'py-20 sm:py-24'}>
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-xl">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#0d5c55]">
                Transparent Pricing
              </p>
              <h2 className="font-editorial mt-2 text-3xl font-semibold tracking-tight text-[#14191f] sm:text-4xl">
                Built for individual executives and corporate leadership teams.
              </h2>
            </div>

            <div className="inline-flex items-center rounded-xl border border-[#d6d2c7] bg-white p-1 text-xs">
              <button
                type="button"
                onClick={() => setInterval('monthly')}
                className={`rounded-lg px-3.5 py-2 font-semibold transition ${
                  interval === 'monthly'
                    ? 'bg-[#14191f] text-white'
                    : 'text-[#4b5563] hover:text-[#14191f]'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setInterval('annual')}
                className={`rounded-lg px-3.5 py-2 font-semibold transition ${
                  interval === 'annual'
                    ? 'bg-[#14191f] text-white'
                    : 'text-[#4b5563] hover:text-[#14191f]'
                }`}
              >
                Annual <span className="ml-1 text-[10px] opacity-80">Save 25%</span>
              </button>
            </div>
          </div>

          {checkoutNotice && (
            <div className="mt-6 rounded-xl border border-[#0d5c55]/30 bg-[#e6f2f0] px-4 py-3 text-xs font-medium text-[#094540]">
              {checkoutNotice}
            </div>
          )}

          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {/* Free Tier */}
            <div className="paper-card flex flex-col justify-between rounded-2xl p-7">
              <div className="space-y-5">
                <div>
                  <h3 className="text-base font-bold text-[#14191f]">Executive Starter</h3>
                  <p className="mt-1 text-xs text-[#4b5563]">
                    Test the workflow on real sector dossiers with zero credit card required.
                  </p>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="font-editorial text-4xl font-semibold text-[#14191f]">€0</span>
                  <span className="text-xs text-[#6b7280]">/ forever</span>
                </div>
                <ul className="space-y-2.5 border-t border-[#e6e3da] pt-5 text-xs text-[#374151]">
                  {[
                    'Module 1 unlocked in all 3 sector tracks',
                    '5 live Gemini AI negotiation turns & scorecards',
                    '3 Executive Grammar drills & 9 Recall questions',
                    'SM-2 Spaced Repetition Word Bank',
                    'B1–B2 and B2–C1 level toggle',
                  ].map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0d5c55]" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href="/app"
                className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#14191f] bg-white px-4 py-3 text-xs font-semibold text-[#14191f] hover:bg-[#f6f5f1] transition"
              >
                Start Free Module 1
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Executive Pro */}
            <div className="relative flex flex-col justify-between rounded-2xl border-2 border-[#0d5c55] bg-[#14191f] p-7 text-white shadow-lg">
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold">Executive Pro</h3>
                  <span className="rounded-md bg-[#0d5c55] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-white">
                    Most Popular
                  </span>
                </div>
                <p className="text-xs text-[#cbd5e1]">
                  Full access for managers preparing weekly international meetings, audits, and board reviews.
                </p>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-editorial text-4xl font-semibold">
                    {interval === 'annual' ? '€29' : '€39'}
                  </span>
                  <span className="text-xs text-[#94a3b8]">
                    / month {interval === 'annual' ? '(billed €349/yr)' : '· cancel anytime'}
                  </span>
                </div>
                <ul className="space-y-2.5 border-t border-white/15 pt-5 text-xs text-[#e2e8f0]">
                  {[
                    'All 30 Executive Briefings, 30 Roleplays & 30 Pitch Scripts',
                    'Unlimited Gemini AI Roleplay + C-Suite Rewrite Scorecards',
                    'Unlimited Custom Negotiation & Presentation Scenarios',
                    'Full 30-question Recall Tests + Dynamic Word Bank Quizzes',
                    'Cloud sync across laptop & mobile + EU VAT invoices (DIČ)',
                  ].map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5eead4]" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={startProCheckout}
                disabled={loadingCheckout}
                className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0d5c55] px-4 py-3 text-xs font-semibold text-white hover:bg-[#11756c] disabled:opacity-60 transition"
              >
                {loadingCheckout ? 'Opening Checkout…' : 'Upgrade to Executive Pro'}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* B2B Corporate Custom Edition */}
            <div className="paper-card flex flex-col justify-between rounded-2xl p-7">
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-[#14191f]">Corporate &amp; HR Teams</h3>
                  <Building2 className="h-4 w-4 text-[#0d5c55]" />
                </div>
                <p className="text-xs text-[#4b5563]">
                  Custom-branded training portal tailored to your company&apos;s products, KPIs, and leadership team.
                </p>
                <div className="flex items-baseline gap-1">
                  <span className="font-editorial text-4xl font-semibold text-[#14191f]">Custom</span>
                  <span className="text-xs text-[#6b7280]">/ 5+ seats</span>
                </div>
                <ul className="space-y-2.5 border-t border-[#e6e3da] pt-5 text-xs text-[#374151]">
                  {[
                    'Dedicated company glossary & real vendor/client scenarios',
                    'Live small-group workshops for Czech & Slovak managers',
                    'Seat management & quarterly L&D progress reporting',
                    'Zero-data-retention AI option for strict NDA compliance',
                    'Annual Czech/EU B2B invoice (IČO / DIČ) via bank transfer',
                  ].map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0d5c55]" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={() => setDemoModalOpen(true)}
                className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#eeece5] px-4 py-3 text-xs font-semibold text-[#14191f] hover:bg-[#e3e0d6] transition"
              >
                Request 20-Min Corporate Demo
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      <DemoInquiryModal open={demoModalOpen} onClose={() => setDemoModalOpen(false)} />
    </>
  );
}

export function CorporateDemoTriggerButton({ label = 'Book Corporate Demo', className = '' }: { label?: string; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        {label}
      </button>
      <DemoInquiryModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}
