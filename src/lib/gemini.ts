import { GoogleGenAI } from '@google/genai';
import type { CefrLevel, CoachingScorecard, RoleplayMessage } from '@/types/curriculum';

export interface RoleplayRequestContext {
  personaName: string;
  personaRole: string;
  trackLabel: string;
  cefrLevel: CefrLevel;
  openingPrompt: string;
  coachingTip: string;
  history: RoleplayMessage[];
  userMessage: string;
}

export interface RoleplayResponsePayload {
  reply: string;
  scorecard: CoachingScorecard;
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 10);
}

/**
 * Calls Google Gemini to produce both an in-character boardroom reply and a
 * structured executive English coaching scorecard (with Czenglish trap detection).
 * Falls back cleanly to a deterministic heuristic coach when GEMINI_API_KEY is unset.
 */
export async function generateRoleplayTurn(ctx: RoleplayRequestContext): Promise<RoleplayResponsePayload> {
  if (!isGeminiConfigured()) {
    return generateLocalDemoTurn(ctx);
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

    const transcriptText = ctx.history
      .slice(-8)
      .map((m) => `${m.role === 'user' ? 'EXECUTIVE (User)' : ctx.personaName}: ${m.content}`)
      .join('\n');

    const levelDescription =
      ctx.cefrLevel === 'B1'
        ? 'B1–B2 Operational Management English (clear, practical, natural business English without overly obscure idioms)'
        : 'B2–C1 C-Suite Boardroom English (polished, diplomatic, concise, metric-anchored executive phrasing)';

    const systemInstruction = `You are dual-acting in ExecuSpeak, an executive English simulator for Central European (Czech/Slovak) business leaders.
1) First, stay 100% in character as ${ctx.personaName} (${ctx.personaRole}) in the ${ctx.trackLabel} sector. Reply directly to the user's latest argument in 2–4 sharp, realistic sentences: acknowledge what they actually said, challenge weak assumptions, and ask a concrete follow-up question.
2) Second, act as an executive English coach specializing in eliminating Czech-to-English ("Czenglish") traps (e.g., "according to me", "make a decision/campaign", "I don't agree", missing diplomatic softening, literal word-for-word phrasing) and elevating tone to ${levelDescription}.

Return ONLY valid JSON matching this exact schema:
{
  "reply": "string (in-character response from ${ctx.personaName})",
  "scorecard": {
    "overallScore": number (0-100),
    "diplomacyScore": number (0-100),
    "clarityScore": number (0-100),
    "executiveRegisterScore": number (0-100),
    "strengths": ["1-2 concise strengths observed in the user's message"],
    "czenglishTraps": ["0-2 concrete phrasing/grammar/directness traps caught, or empty array if spotless"],
    "cSuiteRewrite": "A polished 1-3 sentence executive rewrite of what the user actually tried to say",
    "tacticalNextTip": "One actionable tip for answering ${ctx.personaName}'s follow-up"
  }
}`;

    const prompt = `Scenario opening challenge: ${ctx.openingPrompt}
Coaching focus: ${ctx.coachingTip}

Recent conversation:
${transcriptText}

Latest user message to respond to and grade:
"${ctx.userMessage}"`;

    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        temperature: 0.65,
      },
    });

    const rawText = response.text?.trim() || '';
    const parsed = JSON.parse(rawText) as {
      reply?: string;
      scorecard?: Partial<CoachingScorecard>;
    };

    if (!parsed.reply || !parsed.scorecard) {
      return generateLocalDemoTurn(ctx);
    }

    const sc = parsed.scorecard;
    const clamp = (n: unknown, fallback: number) => {
      const num = Number(n);
      return Number.isFinite(num) ? Math.max(0, Math.min(100, Math.round(num))) : fallback;
    };

    return {
      reply: String(parsed.reply).trim(),
      scorecard: {
        overallScore: clamp(sc.overallScore, 78),
        diplomacyScore: clamp(sc.diplomacyScore, 76),
        clarityScore: clamp(sc.clarityScore, 80),
        executiveRegisterScore: clamp(sc.executiveRegisterScore, 78),
        strengths: Array.isArray(sc.strengths) && sc.strengths.length ? sc.strengths.slice(0, 3).map(String) : ['Clear commercial intent and direct engagement with the challenge.'],
        czenglishTraps: Array.isArray(sc.czenglishTraps) ? sc.czenglishTraps.slice(0, 3).map(String) : [],
        cSuiteRewrite: String(sc.cSuiteRewrite || ctx.userMessage),
        tacticalNextTip: String(sc.tacticalNextTip || 'Anchor your next answer in a concrete 90-day KPI or downside mitigation step.'),
        provider: 'gemini',
      },
    };
  } catch (err) {
    console.error('[ExecuSpeak Gemini Error]', err);
    return generateLocalDemoTurn(ctx);
  }
}

/**
 * Responsive local coaching engine used when GEMINI_API_KEY is not configured yet.
 * Analyses real linguistic signals (softening, metrics, Czenglish traps) so the
 * full SaaS workflow can be evaluated locally before adding API keys.
 */
function generateLocalDemoTurn(ctx: RoleplayRequestContext): RoleplayResponsePayload {
  const msg = ctx.userMessage.trim();
  const lower = msg.toLowerCase();
  const wordCount = msg.split(/\s+/).filter(Boolean).length;

  const traps: string[] = [];
  const strengths: string[] = [];

  const hasSoftening = /(i see|merit|however|understand|valid point|perspective|appreciate|while|although)/i.test(msg);
  const hasNumbers = /(\d+%|\d+\s?(months|days|weeks|k|m|eur|czk|million|quarter|q[1-4]))/i.test(msg);
  const hasExecVocab = /(margin|ebitda|roi|payback|sla|unit economics|capex|opex|oee|buffer|synerg|footprint|ring-fence|leverage|pipeline|mitigat)/i.test(msg);

  if (/\b(i don't agree|i disagree completely|impossible|wrong|no way|you must)\b/i.test(lower)) {
    traps.push('Direct confrontation ("I don\'t agree" / "impossible") can sound abrupt in international boardrooms. Soften with "I see the merit in your view; however..."');
  }
  if (/\baccording to me\b/i.test(lower)) {
    traps.push('Czenglish trap: "according to me" (podle mě). Use "from our perspective" or "in our assessment".');
  }
  if (/\bmake a (campaign|decision|audit|discount|change)\b/i.test(lower)) {
    traps.push('Avoid generic "make a..." collocations. Use stronger executive verbs: "roll out a campaign", "conduct an audit", or "authorize a discount".');
  }
  if (/\b(will be|we will)\b/i.test(lower) && wordCount < 14) {
    traps.push('Response is quite brief—add a supporting commercial rationale or timeline milestone.');
  }

  if (hasSoftening) strengths.push('Strong diplomatic framing that acknowledges the counterpart before pivoting.');
  if (hasNumbers) strengths.push('Anchored the argument with concrete quantitative metrics or timelines.');
  if (hasExecVocab) strengths.push('Used authentic C-suite commercial terminology.');
  if (!strengths.length) strengths.push('Engaged directly with the stakeholder challenge and stated a clear position.');

  const diplomacyScore = Math.min(96, (hasSoftening ? 84 : 62) - (traps.length > 0 ? 8 : 0) + (wordCount > 18 ? 6 : 0));
  const clarityScore = Math.min(96, wordCount >= 12 ? 82 : 66);
  const executiveRegisterScore = Math.min(96, (hasExecVocab ? 86 : 68) + (hasNumbers ? 6 : 0));
  const overallScore = Math.round((diplomacyScore + clarityScore + executiveRegisterScore) / 3);

  const rewrite =
    ctx.cefrLevel === 'B1'
      ? `I understand your concern on this point. However, based on our latest numbers, ${msg.charAt(0).toLowerCase() + msg.slice(1).replace(/\.$/, '')}. This protects our margin and gives us clear results within 90 days.`
      : `I see the merit in your perspective; however, looking at the underlying unit economics, ${msg.charAt(0).toLowerCase() + msg.slice(1).replace(/\.$/, '')}. We can ring-fence downside risk through a 90-day KPI checkpoint.`;

  // Contextual follow-up based on turn count and whether user provided numbers
  const userTurns = ctx.history.filter((m) => m.role === 'user').length + 1;
  let reply: string;
  if (!hasNumbers && userTurns === 1) {
    reply =
      ctx.cefrLevel === 'B1'
        ? `I hear your point, and I appreciate the clear position. Before I take this back to headquarters, what specific numbers or payback timeline can you put behind that commitment?`
        : `I appreciate the rationale, though the board will press immediately on the numbers. What concrete payback horizon and downside-protection metrics are you committing to over the next two quarters?`;
  } else if (userTurns === 1) {
    reply =
      ctx.cefrLevel === 'B1'
        ? `Those figures help clarify your plan. Still, what happens if Q4 demand softens across Central Europe—how do we limit our operational exposure?`
        : `Those unit economics are constructive. Still, how do we ring-fence downside exposure if Central European demand softens by 10–15% in Q4?`;
  } else if (userTurns === 2) {
    reply = `Fair mitigation plan. If we sign off on these terms in principle today, which single operational bottleneck does your team need to resolve in the next 14 days to guarantee execution?`;
  } else {
    reply = `That gives me what I need to brief our executive committee. Summarize your final proposal in two crisp sentences—scope, KPI accountability, and next review date—so we can lock alignment.`;
  }

  return {
    reply,
    scorecard: {
      overallScore,
      diplomacyScore,
      clarityScore,
      executiveRegisterScore,
      strengths,
      czenglishTraps: traps,
      cSuiteRewrite: rewrite,
      tacticalNextTip: hasNumbers
        ? 'Quantify your downside risk cap and propose a concrete 90-day governance milestone.'
        : 'Include at least one hard figure (margin %, payback months, or SLA target) in your next turn.',
      provider: 'demo',
    },
  };
}
