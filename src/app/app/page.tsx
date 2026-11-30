import { Suspense } from 'react';
import type { Metadata } from 'next';
import { ExecuSpeakApp } from '@/components/ExecuSpeakApp';
import { getCurriculumForPlan } from '@/data/curriculum';
import { getCurrentUserEntitlement } from '@/lib/supabase/server';

export const metadata: Metadata = {
  title: 'Executive Training Workspace',
  description:
    'Interactive executive briefings, Gemini AI boardroom roleplay with coaching scorecards, teleprompter studio, and SM-2 spaced repetition.',
};

interface AppPageProps {
  searchParams: Promise<{ plan?: string }>;
}

async function WorkspaceLoader({ searchParams }: AppPageProps) {
  const params = await searchParams;
  const entitlement = await getCurrentUserEntitlement(params.plan);
  const curriculum = getCurriculumForPlan(entitlement.plan);
  return <ExecuSpeakApp curriculum={curriculum} entitlement={entitlement} />;
}

export default function AppWorkspacePage({ searchParams }: AppPageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f6f5f1] text-xs font-medium text-[#4b5563]">
          Loading ExecuSpeak Workspace…
        </div>
      }
    >
      <WorkspaceLoader searchParams={searchParams} />
    </Suspense>
  );
}
