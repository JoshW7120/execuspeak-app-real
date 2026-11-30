import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'ExecuSpeak subscription, licensing, and acceptable use terms.',
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 space-y-8">
      <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0d5c55] hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to ExecuSpeak
      </Link>

      <header className="space-y-2 border-b border-[#dddad0] pb-6">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#0d5c55]">
          Subscription &amp; Corporate Licensing
        </p>
        <h1 className="font-editorial text-3xl font-semibold text-[#14191f]">Terms of Service</h1>
        <p className="text-xs text-[#6b7280]">Effective Date: November 2026</p>
      </header>

      <article className="space-y-6 text-sm leading-relaxed text-[#374151]">
        <section className="space-y-2">
          <h2 className="text-base font-bold text-[#14191f]">1. Service Scope</h2>
          <p>
            ExecuSpeak provides executive business English briefings, AI-assisted roleplay simulations, coaching
            scorecards, presentation rehearsal tools, and spaced repetition training for individual and corporate
            subscribers.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-[#14191f]">2. Subscriptions, Renewals &amp; Cancellation</h2>
          <p>
            Executive Pro subscriptions renew monthly or annually via Stripe until canceled. You may cancel at any
            time through the Billing Portal and retain access through the end of your paid billing period.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-[#14191f]">3. Curriculum Intellectual Property</h2>
          <p>
            All ExecuSpeak sector dossiers, roleplay scripts, grammar drills, and assessment prompts remain the
            intellectual property of ExecuSpeak and may not be resold, scraped, or redistributed outside your licensed
            seats. You retain full ownership of any custom scenarios and vocabulary notes you author.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-[#14191f]">4. Contact</h2>
          <p>
            For B2B licensing, invoicing, or support inquiries, email{' '}
            <a href="mailto:jwhyler1988@gmail.com" className="font-semibold text-[#0d5c55] underline">
              jwhyler1988@gmail.com
            </a>
            .
          </p>
        </section>
      </article>
    </div>
  );
}
