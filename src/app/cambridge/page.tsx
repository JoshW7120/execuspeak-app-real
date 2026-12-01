import { Suspense } from 'react';
import type { Metadata } from 'next';
import { CambridgeApp } from '@/components/CambridgeApp';
import { getCambridgeCurriculumForPlan } from '@/data/cambridge';
import { getCurrentUserEntitlement } from '@/lib/supabase/server';
import type { CambridgeLevel } from '@/types/cambridge';

export const metadata: Metadata = {
  title: 'Cambridge Exam Prep (A2 Key · B1 PET · B2 First · C1 Advanced)',
  description:
    'Prepare for Cambridge A2, B1, B2 First (FCE), and C1 Advanced (CAE) with Use of English Key Word Transformations, Gemini AI 0–5 Writing grading, and Speaking mock exams.',
};

interface CambridgePageProps {
  searchParams: Promise<{ level?: string; plan?: string }>;
}

async function CambridgeLoader({ searchParams }: CambridgePageProps) {
  const params = await searchParams;
  const entitlement = await getCurrentUserEntitlement(params.plan);
  const curriculum = getCambridgeCurriculumForPlan(entitlement.plan);
  const rawLvl = (params.level || '').toUpperCase();
  const initialLevel: CambridgeLevel =
    rawLvl === 'A2' || rawLvl === 'B1' || rawLvl === 'B2' || rawLvl === 'C1' ? rawLvl : 'B2';

  return (
    <CambridgeApp
      curriculum={curriculum}
      entitlement={entitlement}
      initialLevel={initialLevel}
    />
  );
}

export default function CambridgePage({ searchParams }: CambridgePageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f6f5f1] text-xs font-medium text-[#4b5563]">
          Loading Cambridge Exam Trainer…
        </div>
      }
    >
      <CambridgeLoader searchParams={searchParams} />
    </Suspense>
  );
}
