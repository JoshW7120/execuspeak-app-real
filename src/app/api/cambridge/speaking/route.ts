import { NextRequest, NextResponse } from 'next/server';
import { getRawSpeakingTaskById } from '@/data/cambridge';
import { FREE_LIMITS, isProPlan } from '@/lib/entitlements';
import { gradeCambridgeSpeaking } from '@/lib/gemini-suites';
import { getCurrentUserEntitlement } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      taskId?: string;
      transcript?: string;
      demoPlan?: string;
      clientTurnsUsed?: number;
    };

    const transcript = String(body.transcript || '').trim();
    if (!body.taskId || transcript.length < 8 || transcript.length > 2500) {
      return NextResponse.json(
        { error: 'Please speak or type a response (at least 8 characters) for the examiner to assess.' },
        { status: 400 }
      );
    }

    const task = getRawSpeakingTaskById(body.taskId);
    if (!task) {
      return NextResponse.json({ error: 'Speaking task not found.' }, { status: 404 });
    }

    const entitlement = await getCurrentUserEntitlement(body.demoPlan);
    const pro = isProPlan(entitlement.plan);
    const used = entitlement.userId ? entitlement.aiTurnsUsed : Number(body.clientTurnsUsed || 0);

    if (!pro && used >= FREE_LIMITS.aiRoleplayTurns) {
      return NextResponse.json(
        {
          error:
            'You have used your 5 free AI examiner evaluations. Upgrade to the €49 3-Month Exam Pass or Executive Pro for unlimited Cambridge Speaking mock exams.',
          code: 'UPGRADE_REQUIRED',
        },
        { status: 402 }
      );
    }

    const grade = await gradeCambridgeSpeaking(task, transcript);
    return NextResponse.json({ grade, turnsUsed: used + 1 });
  } catch (err) {
    console.error('[API /api/cambridge/speaking]', err);
    return NextResponse.json({ error: 'Unable to grade speaking response right now.' }, { status: 500 });
  }
}
