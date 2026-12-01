import { NextRequest, NextResponse } from 'next/server';
import { getRawWritingTaskById } from '@/data/cambridge';
import { FREE_LIMITS, isProPlan } from '@/lib/entitlements';
import { gradeCambridgeWriting } from '@/lib/gemini-suites';
import { getCurrentUserEntitlement } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      taskId?: string;
      essayText?: string;
      demoPlan?: string;
      clientTurnsUsed?: number;
    };

    const essayText = String(body.essayText || '').trim();
    if (!body.taskId || essayText.length < 15 || essayText.length > 4000) {
      return NextResponse.json(
        { error: 'Please write at least 15 characters before submitting to the Cambridge Examiner.' },
        { status: 400 }
      );
    }

    const task = getRawWritingTaskById(body.taskId);
    if (!task) {
      return NextResponse.json({ error: 'Writing task not found.' }, { status: 404 });
    }

    const entitlement = await getCurrentUserEntitlement(body.demoPlan);
    const pro = isProPlan(entitlement.plan);
    const used = entitlement.userId ? entitlement.aiTurnsUsed : Number(body.clientTurnsUsed || 0);

    if (!pro && used >= FREE_LIMITS.aiRoleplayTurns) {
      return NextResponse.json(
        {
          error:
            'You have used your 5 free AI examiner evaluations. Upgrade to the €49 3-Month Exam Pass or Executive Pro for unlimited Cambridge grading.',
          code: 'UPGRADE_REQUIRED',
        },
        { status: 402 }
      );
    }

    const grade = await gradeCambridgeWriting(task, essayText);
    return NextResponse.json({ grade, turnsUsed: used + 1 });
  } catch (err) {
    console.error('[API /api/cambridge/writing]', err);
    return NextResponse.json({ error: 'Unable to grade writing submission right now.' }, { status: 500 });
  }
}
