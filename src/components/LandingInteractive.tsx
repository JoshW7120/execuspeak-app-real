'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Building2, Check, GraduationCap, ShieldCheck, Volume2 } from 'lucide-react';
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
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [checkoutNotice, setCheckoutNotice] = useState<string | null>(null);
  const [demoModalOpen, setDemoModalOpen] = useState(false);

  async function startCheckout(planType: 'pro_monthly' | 'pro_annual' | 'exam_pass') {
    setLoadingPlan(planType);
    setCheckoutNotice(null);
    try {
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planType }),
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
          'Stripe keys are not added in Vercel yet—opening the interactive Pro preview so you can test every unlocked feature right now.'
        );
        setTimeout(() => {
          window.location.href = data.demoUnlockUrl;
        }, 1100);
        return;
      }
      setCheckoutNotice(data.error || 'Unable to start checkout.');
    } catch {
      setCheckoutNotice('Network error while starting checkout.');
    } finally {
      setLoadingPlan(null);
    }
  }

  return (
    <>
      <section id="pricing" className={compact ? 'space-y-8' : 'py-20 sm:py-24'}>
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-xl">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#0d5c55]">
                Simple, High-Value Plans
              </p>
              <h2 className="font-editorial mt-2 text-3xl font-semibold tracking-tight text-[#14191f] sm:text-4xl">
                One-time exam sprint passes, individual Pro, or corporate seats.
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

          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {/* 1. Free Starter */}
            <div className="paper-card flex flex-col justify-between rounded-2xl p-6">
              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-bold text-[#14191f]">Free Starter</h3>
                  <p className="mt-1 text-xs text-[#4b5563]">
                    Try Business Module 1 and Cambridge A2–C1 demos with no card.
                  </p>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="font-editorial text-4xl font-semibold text-[#14191f]">€0</span>
                  <span className="text-xs text-[#6b7280]">/ forever</span>
                </div>
                <ul className="space-y-2 border-t border-[#e6e3da] pt-4 text-xs text-[#374151]">
                  {[
                    'Module 1 in all 3 business tracks',
                    'Sample A2–C1 Cambridge drills',
                    '5 live Gemini AI coaching turns',
                    'SM-2 Spaced Repetition deck',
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
                className="mt-6 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#14191f] bg-white px-4 py-2.5 text-xs font-semibold text-[#14191f] hover:bg-[#f6f5f1] transition"
              >
                Start Free
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* 2. Cambridge 3-Month Exam Sprint Pass (One-Time!) */}
            <div className="paper-card flex flex-col justify-between rounded-2xl border-2 border-[#a16207]/40 p-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-[#14191f]">Cambridge Exam Pass</h3>
                  <GraduationCap className="h-4 w-4 text-[#a16207]" />
                </div>
                <p className="text-xs text-[#4b5563]">
                  One-time payment—no recurring subscription. Ideal for A2–C1 exam prep.
                </p>
                <div className="flex items-baseline gap-1">
                  <span className="font-editorial text-4xl font-semibold text-[#14191f]">€49</span>
                  <span className="text-xs text-[#6b7280]">/ 3 months (once)</span>
                </div>
                <ul className="space-y-2 border-t border-[#e6e3da] pt-4 text-xs text-[#374151]">
                  {[
                    'All A2 Key, B1 PET, B2 First & C1 Advanced banks',
                    'Unlimited AI Writing 0–5 band grading',
                    'Unlimited AI Speaking Parts 1–4 mock exams',
                    'Exam countdown & Cambridge Scale tracker',
                    'Full Business track access included',
                  ].map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#a16207]" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={() => startCheckout('exam_pass')}
                disabled={loadingPlan !== null}
                className="mt-6 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#a16207] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#854d0e] disabled:opacity-60 transition"
              >
                {loadingPlan === 'exam_pass' ? 'Opening…' : 'Get 3-Month Exam Pass'}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* 3. Executive Pro (Subscription) */}
            <div className="relative flex flex-col justify-between rounded-2xl border-2 border-[#0d5c55] bg-[#14191f] p-6 text-white shadow-lg">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold">Executive Pro</h3>
                  <span className="rounded-md bg-[#0d5c55] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-white">
                    All-Access
                  </span>
                </div>
                <p className="text-xs text-[#cbd5e1]">
                  Complete Executive Business + Cambridge A2–C1 access with cloud sync.
                </p>
                <div className="flex items-baseline gap-1">
                  <span className="font-editorial text-4xl font-semibold">
                    {interval === 'annual' ? '€29' : '€39'}
                  </span>
                  <span className="text-xs text-[#94a3b8]">
                    / mo {interval === 'annual' ? '(€349/yr)' : ''}
                  </span>
                </div>
                <ul className="space-y-2 border-t border-white/15 pt-4 text-xs text-[#e2e8f0]">
                  {[
                    'All 30 Briefings, 30 AI Roleplays & 30 Pitches',
                    'Executive Email & Slack/Teams Clinic',
                    '1-Click AI Meeting Prep Generator',
                    'Full Cambridge A2–C1 Exam Suite included',
                    'Cloud sync + EU VAT invoices (DIČ)',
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
                onClick={() => startCheckout(interval === 'annual' ? 'pro_annual' : 'pro_monthly')}
                disabled={loadingPlan !== null}
                className="mt-6 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0d5c55] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#11756c] disabled:opacity-60 transition"
              >
                {loadingPlan?.startsWith('pro_') ? 'Opening…' : 'Upgrade to Pro'}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* 4. Corporate & HR Teams */}
            <div className="paper-card flex flex-col justify-between rounded-2xl p-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-[#14191f]">Corporate Teams</h3>
                  <Building2 className="h-4 w-4 text-[#0d5c55]" />
                </div>
                <p className="text-xs text-[#4b5563]">
                  Custom-branded portal with your company KPIs, workshops, and seat billing.
                </p>
                <div className="flex items-baseline gap-1">
                  <span className="font-editorial text-4xl font-semibold text-[#14191f]">Custom</span>
                  <span className="text-xs text-[#6b7280]">/ 5+ seats</span>
                </div>
                <ul className="space-y-2 border-t border-[#e6e3da] pt-4 text-xs text-[#374151]">
                  {[
                    'Dedicated company glossary & scenarios',
                    'Live small-group workshops & mock exams',
                    'Quarterly L&D progress reporting',
                    'Annual EU/Czech B2B invoice (IČO / DIČ)',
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
                className="mt-6 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#eeece5] px-4 py-2.5 text-xs font-semibold text-[#14191f] hover:bg-[#e3e0d6] transition"
              >
                Request Corporate Demo
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-center gap-2 text-xs text-[#4b5563]">
            <ShieldCheck className="h-4 w-4 text-[#0d5c55]" />
            <span>
              <strong>7-Day Money-Back Guarantee</strong> on all individual plans · Cancel anytime in two clicks.
            </span>
          </div>
        </div>
      </section>

      <DemoInquiryModal open={demoModalOpen} onClose={() => setDemoModalOpen(false)} />
    </>
  );
}

export function CorporateDemoTriggerButton({
  label = 'Book Corporate Demo',
  className = '',
}: {
  label?: string;
  className?: string;
}) {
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
