import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Briefcase } from 'lucide-react';
import { PricingSection } from '@/components/LandingInteractive';

export const metadata: Metadata = {
  title: 'Pricing & Corporate Licensing',
  description:
    'Start with Module 1 free, upgrade to Executive Pro with Stripe EU VAT invoicing, or request a custom Corporate Edition for your leadership team.',
};

export default function PricingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-[#dddad0] bg-[#f6f5f1]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0d5c55] text-white">
              <Briefcase className="h-4 w-4" />
            </div>
            <span className="text-sm font-bold tracking-tight text-[#14191f]">ExecuSpeak</span>
          </Link>

          <Link
            href="/app"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0d5c55] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Open Training Workspace
          </Link>
        </div>
      </header>

      <main className="flex-1 py-14">
        <PricingSection compact />

        <div className="mx-auto mt-10 max-w-4xl px-4 sm:px-6">
          <div className="paper-card flex flex-wrap items-center justify-between gap-4 rounded-2xl border-[#0d5c55]/25 bg-[#e6f2f0]/50 px-6 py-4">
            <div>
              <p className="text-sm font-bold text-[#14191f]">
                Have a Friends &amp; Colleagues invite code?
              </p>
              <p className="text-xs text-[#4b5563]">
                Unlock a free beta trial of both Executive Business Pro and Cambridge A2–C1 — no card needed.
              </p>
            </div>
            <Link
              href="/trial"
              className="inline-flex items-center rounded-xl bg-[#0d5c55] px-4 py-2 text-xs font-semibold text-white hover:bg-[#094540]"
            >
              Redeem Invite Code
            </Link>
          </div>
        </div>

        <section className="mx-auto mt-16 max-w-4xl px-4 sm:px-6">
          <h2 className="font-editorial text-2xl font-semibold text-[#14191f]">
            Billing &amp; Enterprise FAQ
          </h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            {[
              {
                q: 'Can my company pay with EU VAT / IČO / DIČ invoicing?',
                a: 'Yes. Stripe Checkout automatically collects company VAT IDs (DIČ) and issues compliant EU invoices. For teams of 5+ seats, we also support annual Czech/EU bank-transfer invoicing.',
              },
              {
                q: 'What happens to confidential boardroom prompts?',
                a: 'We never sell your practice transcripts. Enterprise Corporate Editions include a zero-data-retention AI configuration designed for strict NDA and ISO/IATF environments.',
              },
              {
                q: 'Can I switch between B1–B2 and B2–C1 anytime?',
                a: 'Yes. Every briefing, AI persona prompt, pitch script, and vocabulary filter adapts immediately when you switch CEFR level.',
              },
              {
                q: 'Can I cancel Executive Pro anytime?',
                a: 'Yes. Manage or cancel your subscription in two clicks via the Stripe Customer Billing Portal with no lock-in.',
              },
            ].map((item) => (
              <div key={item.q} className="paper-card rounded-xl p-5 space-y-1.5">
                <h3 className="text-sm font-bold text-[#14191f]">{item.q}</h3>
                <p className="text-xs leading-relaxed text-[#4b5563]">{item.a}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
