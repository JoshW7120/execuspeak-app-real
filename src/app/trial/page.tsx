import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Briefcase } from 'lucide-react';
import { cookies } from 'next/headers';
import { TrialRedeemClient } from '@/components/TrialRedeemClient';
import {
  TRIAL_COOKIE_NAME,
  getBetaTrialDays,
  isBetaTrialEnabled,
  verifySignedTrialToken,
} from '@/lib/trial';

export const metadata: Metadata = {
  title: 'Friends & Colleagues Beta Trial',
  description:
    'Redeem your private ExecuSpeak beta invite code to unlock full Executive Business Pro and Cambridge A2–C1 exam prep with no credit card.',
};

interface TrialPageProps {
  searchParams: Promise<{ code?: string }>;
}

async function TrialLoader({ searchParams }: TrialPageProps) {
  const params = await searchParams;
  const cookieStore = await cookies();
  const token = cookieStore.get(TRIAL_COOKIE_NAME)?.value;
  const activeTrial = verifySignedTrialToken(token);

  return (
    <TrialRedeemClient
      initialCode={params.code ? params.code.trim().toUpperCase() : ''}
      initialTrial={activeTrial}
      trialDays={getBetaTrialDays()}
      betaEnabled={isBetaTrialEnabled()}
    />
  );
}

export default function TrialPage({ searchParams }: TrialPageProps) {
  return (
    <div className="min-h-screen flex flex-col bg-[#f6f5f1]">
      <header className="border-b border-[#dddad0] bg-[#f6f5f1]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0d5c55] text-white">
              <Briefcase className="h-4 w-4" />
            </div>
            <span className="text-sm font-bold tracking-tight text-[#14191f]">ExecuSpeak</span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0d5c55] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>
        </div>
      </header>

      <main className="flex-1">
        <Suspense
          fallback={
            <div className="flex min-h-[50vh] items-center justify-center text-xs font-medium text-[#4b5563]">
              Loading Private Beta Pass…
            </div>
          }
        >
          <TrialLoader searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}
