import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Privacy & AI Data Policy (GDPR)',
  description: 'How ExecuSpeak processes account data, voice inputs, and AI coaching transcripts under EU GDPR.',
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 space-y-8">
      <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0d5c55] hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to ExecuSpeak
      </Link>

      <header className="space-y-2 border-b border-[#dddad0] pb-6">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#0d5c55]">
          EU GDPR &amp; AI Processing Notice
        </p>
        <h1 className="font-editorial text-3xl font-semibold text-[#14191f]">Privacy Policy</h1>
        <p className="text-xs text-[#6b7280]">Effective Date: November 2026</p>
      </header>

      <article className="space-y-6 text-sm leading-relaxed text-[#374151]">
        <section className="space-y-2">
          <h2 className="text-base font-bold text-[#14191f]">1. Data We Collect</h2>
          <p>
            When you create an ExecuSpeak account, we store your email address, display name, subscription status,
            saved Word Bank terms, Spaced Repetition schedules, custom negotiation scenarios, and learning progress.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-[#14191f]">2. AI Roleplay &amp; Voice Processing</h2>
          <p>
            When you submit text or dictated speech inside the Boardroom Simulator, your message is sent securely
            through our server-side API to Google Gemini solely to generate an in-character reply and your Executive
            Coaching Scorecard. Browser speech synthesis and teleprompter voice recordings remain local to your
            device unless explicitly exported by you.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-[#14191f]">3. Billing &amp; Sub-processors</h2>
          <p>
            Payments and EU VAT invoices are processed by Stripe. Authentication and database persistence are hosted
            on Supabase. We never sell personal data or training transcripts to third parties.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-[#14191f]">4. Your GDPR Rights</h2>
          <p>
            Under EU GDPR you have the right to access, export (JSON backup), rectify, or permanently delete your
            account and all associated learning data. Contact{' '}
            <a href="mailto:jwhyler1988@gmail.com" className="font-semibold text-[#0d5c55] underline">
              jwhyler1988@gmail.com
            </a>{' '}
            for data requests or Corporate Zero-Data-Retention agreements.
          </p>
        </section>
      </article>
    </div>
  );
}
