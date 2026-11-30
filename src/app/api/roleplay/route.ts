import { NextRequest, NextResponse } from 'next/server';
import { getRawScenarioByKey } from '@/data/curriculum';
import { FREE_LIMITS, isModuleUnlocked, isProPlan } from '@/lib/entitlements';
import { generateRoleplayTurn } from '@/lib/gemini';
import { createSupabaseServerClient, getCurrentUserEntitlement } from '@/lib/supabase/server';
import type { CefrLevel, RoleplayMessage } from '@/types/curriculum';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      scenarioKey?: string;
      customScenario?: {
        name: string;
        role: string;
        initialMessage: string;
        czechTip?: string;
      };
      trackLabel?: string;
      cefrLevel?: CefrLevel;
      history?: RoleplayMessage[];
      userMessage?: string;
      demoPlan?: string;
      clientTurnsUsed?: number;
    };

    const userMessage = String(body.userMessage || '').trim();
    if (!userMessage || userMessage.length > 2000) {
      return NextResponse.json(
        { error: 'Please provide a response between 1 and 2000 characters.' },
        { status: 400 }
      );
    }

    const entitlement = await getCurrentUserEntitlement(body.demoPlan);
    const pro = isProPlan(entitlement.plan);

    // Resolve scenario details
    let personaName = body.customScenario?.name || 'Executive Counterpart';
    let personaRole = body.customScenario?.role || 'Board Stakeholder';
    let openingPrompt = body.customScenario?.initialMessage || '';
    let coachingTip = body.customScenario?.czechTip || 'Anchor your position in metrics and diplomatic framing.';

    if (body.scenarioKey && !body.customScenario) {
      const builtIn = getRawScenarioByKey(body.scenarioKey);
      if (!builtIn) {
        return NextResponse.json({ error: 'Scenario not found.' }, { status: 404 });
      }
      if (!isModuleUnlocked(entitlement.plan, builtIn.index)) {
        return NextResponse.json(
          { error: 'This boardroom scenario requires Executive Pro.', code: 'UPGRADE_REQUIRED' },
          { status: 403 }
        );
      }
      personaName = builtIn.name;
      personaRole = builtIn.role;
      openingPrompt =
        body.cefrLevel === 'B1' && builtIn.initialMessageB1
          ? builtIn.initialMessageB1
          : builtIn.initialMessage;
      coachingTip =
        body.cefrLevel === 'B1' && builtIn.czechTipB1 ? builtIn.czechTipB1 : builtIn.czechTip;
    }

    // Enforce free-tier turn limit
    const effectiveTurnsUsed = entitlement.userId
      ? entitlement.aiTurnsUsed
      : Math.max(0, Number(body.clientTurnsUsed || 0));

    if (!pro && effectiveTurnsUsed >= FREE_LIMITS.aiRoleplayTurns) {
      return NextResponse.json(
        {
          error: `You have reached the ${FREE_LIMITS.aiRoleplayTurns} free AI coaching turns. Upgrade to Executive Pro for unlimited Gemini AI simulations and scorecards.`,
          code: 'TURN_LIMIT_REACHED',
        },
        { status: 402 }
      );
    }

    const safeHistory: RoleplayMessage[] = Array.isArray(body.history)
      ? body.history
          .slice(-10)
          .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
          .map((m) => ({
            role: m.role,
            content: m.content.slice(0, 1500),
            timestamp: m.timestamp || new Date().toISOString(),
          }))
      : [];

    const result = await generateRoleplayTurn({
      personaName,
      personaRole,
      trackLabel: body.trackLabel || 'Corporate Leadership',
      cefrLevel: body.cefrLevel === 'B1' ? 'B1' : 'C1',
      openingPrompt,
      coachingTip,
      history: safeHistory,
      userMessage,
    });

    const newTurnsUsed = effectiveTurnsUsed + 1;

    // Persist turn count when signed in with Supabase
    if (entitlement.userId) {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        await supabase
          .from('profiles')
          .update({ ai_turns_used: newTurnsUsed, updated_at: new Date().toISOString() })
          .eq('id', entitlement.userId);
      }
    }

    return NextResponse.json({
      reply: result.reply,
      scorecard: result.scorecard,
      turnsUsed: newTurnsUsed,
      turnsRemaining: pro ? null : Math.max(0, FREE_LIMITS.aiRoleplayTurns - newTurnsUsed),
    });
  } catch (err) {
    console.error('[API /api/roleplay]', err);
    return NextResponse.json({ error: 'Unable to process roleplay turn.' }, { status: 500 });
  }
}
