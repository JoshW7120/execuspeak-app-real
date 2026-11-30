import Link from 'next/link';
import { ArrowRight, BookOpen, Briefcase, Mic, Presentation, Repeat, ShieldCheck } from 'lucide-react';
import {
  BeforeAfterShowcase,
  CorporateDemoTriggerButton,
  PricingSection,
} from '@/components/LandingInteractive';

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Editorial Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-[#dddad0] bg-[#f6f5f1]/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0d5c55] text-white shadow-xs">
              <Briefcase className="h-4 w-4" />
            </div>
            <div>
              <span className="block text-sm font-bold tracking-tight text-[#14191f]">ExecuSpeak</span>
              <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#4b5563]">
                Executive English
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-7 text-xs font-medium text-[#374151] md:flex">
            <a href="#workflow" className="hover:text-[#0d5c55] transition">
              How It Works
            </a>
            <a href="#tracks" className="hover:text-[#0d5c55] transition">
              Sector Tracks
            </a>
            <Link href="/pricing" className="hover:text-[#0d5c55] transition">
              Pricing
            </Link>
            <CorporateDemoTriggerButton
              label="For HR & Teams"
              className="hover:text-[#0d5c55] transition cursor-pointer"
            />
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="rounded-lg px-3 py-2 text-xs font-semibold text-[#374151] hover:bg-[#eeece5] transition"
            >
              Sign In
            </Link>
            <Link
              href="/app"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0d5c55] px-4 py-2 text-xs font-semibold text-white hover:bg-[#094540] transition shadow-xs"
            >
              Try Module 1 Free
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="border-b border-[#dddad0] py-16 sm:py-24">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-6">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#0d5c55]">
                Central European C-Suite Communication
              </p>
              <h1 className="font-editorial text-4xl font-semibold leading-[1.08] tracking-[-0.02em] text-[#14191f] sm:text-5xl lg:text-[54px]">
                Sound like a peer in every international boardroom.
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-[#4b5563]">
                ExecuSpeak trains retail, finance, and manufacturing leaders to eliminate Czenglish traps,
                handle live AI stakeholder pushback, and deliver decisive presentations—in 15 minutes a day.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/app"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0d5c55] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#094540] transition shadow-sm"
                >
                  Launch Free Module 1
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <CorporateDemoTriggerButton
                  label="Request Corporate Demo"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#cfc9bc] bg-white px-5 py-3.5 text-sm font-semibold text-[#14191f] hover:bg-[#eeece5] transition cursor-pointer"
                />
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-[#4b5563]">
                <span>30 Sector Dossiers</span>
                <span>·</span>
                <span>Live Gemini AI Coaching Scorecards</span>
                <span>·</span>
                <span>SM-2 Spaced Repetition</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <BeforeAfterShowcase />
            </div>
          </div>
        </section>

        {/* 3-Step Boardroom Method */}
        <section id="workflow" className="border-b border-[#dddad0] bg-white py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#0d5c55]">
                The 3-Step Executive Loop
              </p>
              <h2 className="font-editorial mt-2 text-3xl font-semibold tracking-tight text-[#14191f] sm:text-4xl">
                Read the brief. Defend under pressure. Lock in the phrasing.
              </h2>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  step: '01',
                  icon: BookOpen,
                  title: 'Executive Briefings',
                  body: '10 sector dossiers per track adapted to B1–B2 or B2–C1. Click any term to inspect Czech meaning, pronunciation, and common traps.',
                },
                {
                  step: '02',
                  icon: Mic,
                  title: 'Gemini AI Simulator',
                  body: 'Negotiate against a realistic VP, PE partner, or German OEM buyer. Every turn generates a Diplomacy, Clarity, and C-Suite Rewrite scorecard.',
                },
                {
                  step: '03',
                  icon: Presentation,
                  title: 'Teleprompter Studio',
                  body: 'Rehearse linked board presentations with pacing estimates, voice recording playback, and custom meeting scripts.',
                },
                {
                  step: '04',
                  icon: Repeat,
                  title: 'SM-2 Spaced Repetition',
                  body: 'Save phrases directly from text and rate recall (Again / Hard / Good / Easy) so high-impact collocations stay automatic under stress.',
                },
              ].map((item) => (
                <div key={item.step} className="rounded-2xl border border-[#e6e3da] bg-[#faf9f6] p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-[#0d5c55]">{item.step}</span>
                    <item.icon className="h-4 w-4 text-[#0d5c55]" />
                  </div>
                  <h3 className="text-base font-bold text-[#14191f]">{item.title}</h3>
                  <p className="text-xs leading-relaxed text-[#4b5563]">{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Sector Tracks */}
        <section id="tracks" className="border-b border-[#dddad0] py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div className="max-w-xl">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#0d5c55]">
                  Vertical Industry Tracks
                </p>
                <h2 className="font-editorial mt-2 text-3xl font-semibold tracking-tight text-[#14191f] sm:text-4xl">
                  Built around real Central European P&amp;Ls, not textbook small talk.
                </h2>
              </div>
              <Link
                href="/app"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0d5c55] hover:underline"
              >
                Explore all 3 tracks in the workspace
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {[
                {
                  id: 'ecommerce',
                  label: 'Track 01',
                  title: 'E-Commerce & Omnichannel Retail',
                  desc: 'Marketplace defense against Allegro/Temu, vendor back-end rebates, Black Friday fulfillment SLAs, Click & Collect synergies, and private-label margin growth.',
                },
                {
                  id: 'finance',
                  label: 'Track 02',
                  title: 'Corporate Finance, M&A & Governance',
                  desc: 'EBITDA bridge defense, EUR/CZK FX hedging, earn-out structuring, bank covenant headroom, working capital cycles, and boardroom pushback.',
                },
                {
                  id: 'industry',
                  label: 'Track 03',
                  title: 'Industry & Automotive Manufacturing',
                  desc: 'Tier-1 German OEM audits, IATF 8D corrective actions, OEE & scrap reduction, tooling CAPEX amortization, polymer indexation clauses, and ESG energy recovery.',
                },
              ].map((t) => (
                <div key={t.id} className="paper-card flex flex-col justify-between rounded-2xl p-6 space-y-4">
                  <div className="space-y-2.5">
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0d5c55]">
                      {t.label}
                    </span>
                    <h3 className="font-editorial text-xl font-semibold text-[#14191f]">{t.title}</h3>
                    <p className="text-xs leading-relaxed text-[#4b5563]">{t.desc}</p>
                  </div>
                  <div className="border-t border-[#e6e3da] pt-3 font-mono text-[11px] text-[#4b5563]">
                    10 Briefings · 10 AI Roleplays · 10 Pitches · 10 Quizzes
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing */}
        <PricingSection />

        {/* Security & GDPR Reassurance */}
        <section className="border-t border-[#dddad0] bg-white py-12">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0d5c55]" />
              <div className="text-xs text-[#4b5563]">
                <strong className="text-[#14191f]">Built for EU Enterprise Compliance.</strong>{' '}
                GDPR-ready data handling, transparent AI/voice processing disclosures, and Stripe EU VAT / IČO / DIČ corporate invoicing.
              </div>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold text-[#0d5c55]">
              <Link href="/legal/privacy" className="hover:underline">
                Privacy &amp; AI Policy
              </Link>
              <Link href="/legal/terms" className="hover:underline">
                Terms of Service
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#dddad0] bg-[#f6f5f1] py-8 text-xs text-[#4b5563]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
          <div>ExecuSpeak · Corporate English Mastery for Central European Leaders</div>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/app" className="hover:text-[#14191f]">
              Workspace
            </Link>
            <Link href="/pricing" className="hover:text-[#14191f]">
              Pricing
            </Link>
            <Link href="/login" className="hover:text-[#14191f]">
              Sign In
            </Link>
            <Link href="/legal/privacy" className="hover:text-[#14191f]">
              Privacy
            </Link>
            <Link href="/legal/terms" className="hover:text-[#14191f]">
              Terms
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
