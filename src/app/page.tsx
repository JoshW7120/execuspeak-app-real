import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  GraduationCap,
  Mail,
  Mic,
  Presentation,
  Repeat,
  ShieldCheck,
} from 'lucide-react';
import { PathwayFunnelAndDiagnostic } from '@/components/DiagnosticFunnel';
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
                Business &amp; Cambridge
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-6 text-xs font-medium text-[#374151] md:flex">
            <a href="#choose-pathway" className="hover:text-[#0d5c55] transition">
              Choose Path
            </a>
            <Link href="/app" className="hover:text-[#0d5c55] transition">
              Executive Business
            </Link>
            <Link href="/cambridge" className="hover:text-[#0d5c55] transition">
              Cambridge A2–C1
            </Link>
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
            <a
              href="#choose-pathway"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0d5c55] px-4 py-2 text-xs font-semibold text-white hover:bg-[#094540] transition shadow-xs"
            >
              Start Free
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section with Direct Dual-Pathway CTAs */}
        <section className="border-b border-[#dddad0] py-16 sm:py-22">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-6">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#0d5c55]">
                Central European English Mastery
              </p>
              <h1 className="font-editorial text-4xl font-semibold leading-[1.08] tracking-[-0.02em] text-[#14191f] sm:text-5xl lg:text-[52px]">
                Command international boardrooms—or ace your Cambridge exam.
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-[#4b5563]">
                Two dedicated tracks built to eliminate Czech-to-English traps with live Gemini AI coaching,
                official Cambridge 0–5 band grading, executive email clinics, and SM-2 spaced repetition.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/app"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0d5c55] px-5 py-3.5 text-sm font-semibold text-white hover:bg-[#094540] transition shadow-sm"
                >
                  <Briefcase className="h-4 w-4" />
                  Executive Business (B1–C1)
                </Link>
                <Link
                  href="/cambridge"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#14191f] px-5 py-3.5 text-sm font-semibold text-white hover:bg-[#27303a] transition shadow-sm"
                >
                  <GraduationCap className="h-4 w-4" />
                  Cambridge Prep (A2–C1)
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs text-[#4b5563]">
                <span>Free Module 1 &amp; 60s Level Check</span>
                <span>·</span>
                <span>No credit card required</span>
                <span>·</span>
                <span>EU GDPR compliant</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <BeforeAfterShowcase />
            </div>
          </div>
        </section>

        {/* Visitor Pathway Funnel + Free 60s Placement Diagnostic */}
        <PathwayFunnelAndDiagnostic />

        {/* 4-Pillar Coaching Engine */}
        <section id="workflow" className="border-b border-[#dddad0] py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#0d5c55]">
                Why Learners Pay &amp; Stay
              </p>
              <h2 className="font-editorial mt-2 text-3xl font-semibold tracking-tight text-[#14191f] sm:text-4xl">
                Built for measurable fluency—not passive vocabulary scrolling.
              </h2>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  step: '01',
                  icon: BookOpen,
                  title: 'Briefings & Use of English',
                  body: '30 C-suite sector dossiers plus official-format Cambridge Key Word Transformations, Word Formation, and Cloze drills.',
                },
                {
                  step: '02',
                  icon: Mic,
                  title: 'Gemini AI Examiners & VPs',
                  body: 'Practice realistic boardroom pushback or Cambridge Speaking Parts 1–4 with instant 0–100 or 0–5 band scorecards.',
                },
                {
                  step: '03',
                  icon: Presentation,
                  title: 'Email Clinic & Meeting Prep',
                  body: 'Rewrite rough corporate emails in one click, or turn 3 meeting bullets into a tailored negotiation drill and teleprompter script.',
                },
                {
                  step: '04',
                  icon: Repeat,
                  title: 'SM-2 Spaced Repetition',
                  body: 'Save idioms, phrasal verbs, and C-suite rewrites straight to your cloud-synced SM-2 flashcard queue.',
                },
              ].map((item) => (
                <div key={item.step} className="paper-card rounded-2xl p-6 space-y-3">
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

        {/* Pricing */}
        <PricingSection />

        {/* Human Trainer Authority + Hybrid Coaching Upsell */}
        <section className="border-t border-[#dddad0] bg-white py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="paper-card grid items-center gap-8 rounded-2xl bg-[#faf9f6] p-7 sm:p-10 md:grid-cols-12">
              <div className="space-y-3 md:col-span-8">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#0d5c55]">
                  Human Expertise + Daily AI Practice
                </p>
                <h2 className="font-editorial text-2xl font-semibold text-[#14191f] sm:text-3xl">
                  Designed by a Central European corporate &amp; Cambridge English specialist.
                </h2>
                <p className="text-xs leading-relaxed text-[#4b5563] sm:text-sm">
                  Unlike generic global apps, every drill in ExecuSpeak targets the exact syntax, diplomatic softening,
                  and phrasing traps Czech and Slovak speakers face in international boardrooms and Cambridge exams.
                  Need live human mock exams or a custom company workshop? Pair the platform with direct 1-on-1 or small-group coaching.
                </p>
              </div>
              <div className="flex flex-col gap-2.5 md:col-span-4">
                <CorporateDemoTriggerButton
                  label="Book Corporate / 1-on-1 Coaching"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0d5c55] px-5 py-3 text-xs font-semibold text-white hover:bg-[#094540] transition cursor-pointer"
                />
                <a
                  href="mailto:jwhyler1988@gmail.com"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#d6d2c7] bg-white px-4 py-2.5 text-xs font-semibold text-[#14191f] hover:bg-[#eeece5] transition"
                >
                  <Mail className="h-3.5 w-3.5 text-[#0d5c55]" />
                  jwhyler1988@gmail.com
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Security & GDPR Strip */}
        <section className="border-t border-[#dddad0] bg-[#f6f5f1] py-10">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0d5c55]" />
              <div className="text-xs text-[#4b5563]">
                <strong className="text-[#14191f]">Built for EU Compliance &amp; Peace of Mind.</strong>{' '}
                7-day money-back guarantee · GDPR data controls · Stripe EU VAT / IČO / DIČ invoicing.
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
          <div>ExecuSpeak · Executive Corporate English &amp; Cambridge A2–C1 Certification Prep</div>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/app" className="hover:text-[#14191f]">
              Executive Business
            </Link>
            <Link href="/cambridge" className="hover:text-[#14191f]">
              Cambridge Prep
            </Link>
            <Link href="/pricing" className="hover:text-[#14191f]">
              Pricing
            </Link>
            <Link href="/login" className="hover:text-[#14191f]">
              Sign In
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
