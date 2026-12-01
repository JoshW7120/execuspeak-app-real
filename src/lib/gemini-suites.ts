import { GoogleGenAI } from '@google/genai';
import { CAMBRIDGE_LEVELS } from '@/data/cambridge';
import { isGeminiConfigured } from '@/lib/gemini';
import type {
  CambridgeLevel,
  CambridgeSpeakingGrade,
  CambridgeSpeakingTask,
  CambridgeWritingGrade,
  CambridgeWritingTask,
  EmailClinicResult,
  GeneratedMeetingPrep,
} from '@/types/cambridge';

function clamp(n: unknown, min: number, max: number, fallback: number): number {
  const num = Number(n);
  return Number.isFinite(num) ? Math.max(min, Math.min(max, Math.round(num))) : fallback;
}

function bandTotalToScale(level: CambridgeLevel, totalOutOf20: number): {
  scale: number;
  verdict: CambridgeWritingGrade['passVerdict'];
} {
  const meta = CAMBRIDGE_LEVELS[level];
  const ratio = Math.max(0, Math.min(1, totalOutOf20 / 20));
  const scale = Math.round(meta.minScale + ratio * (meta.maxScale - meta.minScale));
  let verdict: CambridgeWritingGrade['passVerdict'] = 'Needs Work';
  if (totalOutOf20 >= 17) verdict = 'Grade A (Above Level)';
  else if (totalOutOf20 >= 12) verdict = 'Pass (Exam Ready)';
  else if (totalOutOf20 >= 10) verdict = 'Borderline';
  return { scale, verdict };
}

/**
 * 1. Cambridge AI Writing Examiner (Official 0-5 Band Rubric)
 */
export async function gradeCambridgeWriting(
  task: CambridgeWritingTask,
  essayText: string
): Promise<CambridgeWritingGrade> {
  const words = essayText.trim().split(/\s+/).filter(Boolean).length;

  if (isGeminiConfigured()) {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

      const systemInstruction = `You are a certified Cambridge English Writing Examiner grading a ${task.level} (${CAMBRIDGE_LEVELS[task.level].examName}) ${task.taskType} submission from a Central European (Czech/Slovak) learner.
Grade strictly on the 4 official Cambridge Assessment subscales (each integer 0 to 5):
- content
- communicativeAchievement
- organisation
- language

Return ONLY valid JSON:
{
  "content": number (0-5),
  "communicativeAchievement": number (0-5),
  "organisation": number (0-5),
  "language": number (0-5),
  "strengths": ["1-2 concrete strengths"],
  "czenglishIssues": ["1-3 specific grammar, register, or Czech-to-English errors found in the text"],
  "band5Rewrite": "A polished Band 5 model version of the learner's response within ${task.minWords}-${task.maxWords} words",
  "nextStudyAction": "One crisp high-impact improvement for the real exam"
}`;

      const res = await ai.models.generateContent({
        model,
        contents: `Task: ${task.title}\nPrompt: ${task.prompt}\nRequired points: ${task.bulletPoints.join('; ')}\nTarget length: ${task.minWords}-${task.maxWords} words (learner wrote ${words} words)\n\nLearner submission:\n"""\n${essayText}\n"""`,
        config: { systemInstruction, responseMimeType: 'application/json', temperature: 0.4 },
      });

      const parsed = JSON.parse(res.text?.trim() || '{}') as Partial<CambridgeWritingGrade>;
      const content = clamp(parsed.content, 0, 5, 3);
      const ca = clamp(parsed.communicativeAchievement, 0, 5, 3);
      const org = clamp(parsed.organisation, 0, 5, 3);
      const lang = clamp(parsed.language, 0, 5, 3);
      const totalOutOf20 = content + ca + org + lang;
      const { scale, verdict } = bandTotalToScale(task.level, totalOutOf20);

      return {
        content,
        communicativeAchievement: ca,
        organisation: org,
        language: lang,
        totalOutOf20,
        estimatedScaleScore: scale,
        passVerdict: verdict,
        strengths: Array.isArray(parsed.strengths) && parsed.strengths.length ? parsed.strengths.map(String) : ['Addressed the core task prompt clearly.'],
        czenglishIssues: Array.isArray(parsed.czenglishIssues) ? parsed.czenglishIssues.map(String) : [],
        band5Rewrite: String(parsed.band5Rewrite || essayText),
        nextStudyAction: String(parsed.nextStudyAction || 'Check paragraph linking and register consistency before submitting.'),
        provider: 'gemini',
      };
    } catch (err) {
      console.error('[Gemini Cambridge Writing Error]', err);
    }
  }

  // Smart deterministic local Cambridge grader fallback
  const lower = essayText.toLowerCase();
  const inRange = words >= task.minWords * 0.8 && words <= task.maxWords * 1.2;
  const hasParagraphs = essayText.trim().split(/\n\s*\n/).filter(Boolean).length >= 2;
  const hasLinkers = /(however|furthermore|moreover|consequently|on the other hand|in conclusion|although|despite|firstly)/i.test(essayText);

  const issues: string[] = [];
  if (words < task.minWords) {
    issues.push(`Word count is ${words} words (target: ${task.minWords}–${task.maxWords}). Short responses lose Content & Language marks.`);
  }
  if (/\baccording to me\b/i.test(lower)) {
    issues.push('Czenglish trap: replace "according to me" with "in my view" or "from my perspective".');
  }
  if (/\bif [a-z]+ would\b/i.test(lower)) {
    issues.push('Conditional error: avoid "if + would" (e.g., use "if companies adopted..." instead of "if companies would adopt").');
  }
  if (!hasLinkers && (task.level === 'B2' || task.level === 'C1')) {
    issues.push('Add higher-band cohesive devices (e.g., "Nevertheless,", "By contrast,", "Ultimately,") to push Organisation to Band 4–5.');
  }
  if (!hasParagraphs && words >= 70) {
    issues.push('Split your text into clear paragraphs (Introduction, Body 1, Body 2, Conclusion) for higher Organisation marks.');
  }

  const content = inRange ? 4 : words >= task.minWords * 0.5 ? 3 : 2;
  const communicativeAchievement = hasLinkers ? 4 : 3;
  const organisation = hasParagraphs && hasLinkers ? 4 : hasParagraphs ? 3 : 2;
  const language = Math.max(2, 4 - (issues.length >= 2 ? 1 : 0));
  const totalOutOf20 = content + communicativeAchievement + organisation + language;
  const { scale, verdict } = bandTotalToScale(task.level, totalOutOf20);

  return {
    content,
    communicativeAchievement,
    organisation,
    language,
    totalOutOf20,
    estimatedScaleScore: scale,
    passVerdict: verdict,
    strengths: [
      inRange
        ? `Strong length control (${words} words within target ${task.minWords}–${task.maxWords}).`
        : 'Clear attempt to address the exam prompt.',
      hasLinkers
        ? 'Effective use of discourse markers to connect arguments.'
        : 'Direct, readable sentence structure.',
    ],
    czenglishIssues: issues,
    band5Rewrite: `Model ${task.level} ${task.taskType} upgrade:\n\nTo begin with, addressing "${task.title}" requires balancing practical benefits with realistic constraints. ${essayText.trim().slice(0, 240)}${essayText.length > 240 ? '…' : ''}\n\nOn balance, taking a structured approach ensures measurable progress while avoiding common pitfalls.`,
    nextStudyAction: `Review your ${task.level} linking phrases and aim for ${task.minWords}–${task.maxWords} words across 3–4 clear paragraphs.`,
    provider: 'demo',
  };
}

/**
 * 2. Cambridge AI Speaking Examiner (Parts 1-4)
 */
export async function gradeCambridgeSpeaking(
  task: CambridgeSpeakingTask,
  transcript: string
): Promise<CambridgeSpeakingGrade> {
  if (isGeminiConfigured()) {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

      const systemInstruction = `You are a warm, realistic Cambridge Speaking Examiner assessing a ${task.level} (${CAMBRIDGE_LEVELS[task.level].examName}) ${task.partLabel} answer.
Score each official Cambridge Speaking criterion from 0 to 5:
- grammarVocab
- discourseManagement
- pronunciationDelivery
- interactiveCommunication

Also provide a natural 1-2 sentence examiner follow-up question ("examinerReply") and a natural Band 5 sample answer ("band5Sample").
Return ONLY valid JSON:
{
  "grammarVocab": number (0-5),
  "discourseManagement": number (0-5),
  "pronunciationDelivery": number (0-5),
  "interactiveCommunication": number (0-5),
  "examinerReply": "string",
  "strengths": ["1-2 strengths"],
  "improvements": ["1-2 concrete exam tips or Czenglish fixes"],
  "band5Sample": "string"
}`;

      const res = await ai.models.generateContent({
        model,
        contents: `Exam Prompt: ${task.examinerPrompt}\nTarget phrases: ${task.targetPhrases.join(' | ')}\nCandidate spoken response:\n"${transcript}"`,
        config: { systemInstruction, responseMimeType: 'application/json', temperature: 0.6 },
      });

      const parsed = JSON.parse(res.text?.trim() || '{}') as Partial<CambridgeSpeakingGrade>;
      const gv = clamp(parsed.grammarVocab, 0, 5, 3);
      const dm = clamp(parsed.discourseManagement, 0, 5, 3);
      const pd = clamp(parsed.pronunciationDelivery, 0, 5, 3);
      const ic = clamp(parsed.interactiveCommunication, 0, 5, 3);
      const { scale } = bandTotalToScale(task.level, gv + dm + pd + ic);

      return {
        grammarVocab: gv,
        discourseManagement: dm,
        pronunciationDelivery: pd,
        interactiveCommunication: ic,
        estimatedScaleScore: scale,
        examinerReply: String(parsed.examinerReply || 'Thank you. Could you expand a little on why you feel that way?'),
        strengths: Array.isArray(parsed.strengths) && parsed.strengths.length ? parsed.strengths.map(String) : ['Clear, relevant response to the examiner question.'],
        improvements: Array.isArray(parsed.improvements) ? parsed.improvements.map(String) : [],
        band5Sample: String(parsed.band5Sample || `${task.targetPhrases[0] || 'In my view,'} ${transcript}`),
        provider: 'gemini',
      };
    } catch (err) {
      console.error('[Gemini Cambridge Speaking Error]', err);
    }
  }

  const words = transcript.trim().split(/\s+/).filter(Boolean).length;
  const hasCompare = /(whereas|by contrast|on the other hand|compared to|while|although|however)/i.test(transcript);
  const gv = words >= 25 && hasCompare ? 4 : 3;
  const dm = words >= 30 ? 4 : 3;
  const pd = 4;
  const ic = words >= 18 ? 4 : 3;
  const { scale } = bandTotalToScale(task.level, gv + dm + pd + ic);

  return {
    grammarVocab: gv,
    discourseManagement: dm,
    pronunciationDelivery: pd,
    interactiveCommunication: ic,
    estimatedScaleScore: scale,
    examinerReply:
      task.part === 2
        ? 'Thank you. And do you think most people in your country would share your view on this?'
        : 'Interesting point—could you give a brief real-life example to support that?',
    strengths: [
      words >= 25 ? `Good fluency and extension (${words} words).` : 'Direct answer that stays on topic.',
      hasCompare ? 'Strong use of contrasting discourse markers.' : 'Clear, intelligible phrasing.',
    ],
    improvements: [
      !hasCompare
        ? `Try weaving in a target phrase such as "${task.targetPhrases[0]}" to lift Discourse Management to Band 5.`
        : 'Add one speculative modal ("might well", "could easily") for even stronger lexical range.',
    ],
    band5Sample: `${task.targetPhrases[0] || 'On balance,'} ${transcript.trim()} ${task.targetPhrases[1] ? `${task.targetPhrases[1]} that makes a lasting difference in practice.` : ''}`.trim(),
    provider: 'demo',
  };
}

/**
 * 3. Executive Email & Slack/Teams Clinic
 */
export async function polishExecutiveEmail(
  draft: string,
  tone: 'diplomatic' | 'board' | 'escalation' | 'concise',
  channel: 'email' | 'slack'
): Promise<EmailClinicResult> {
  const toneLabels: Record<typeof tone, string> = {
    diplomatic: 'Diplomatic Pushback (firm boundary, warm relationship)',
    board: 'Boardroom Executive Summary (metric-led, concise, authoritative)',
    escalation: 'Vendor / Stakeholder Escalation (clear SLA accountability, calm urgency)',
    concise: 'Crisp C-Suite Clarity (zero fluff, action-oriented)',
  };

  if (isGeminiConfigured()) {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

      const systemInstruction = `You are a C-suite executive communication coach polishing a ${channel === 'slack' ? 'Slack/Teams message' : 'corporate email'} from a Czech/Central European leader.
Target tone: ${toneLabels[tone]}.
Eliminate Czenglish traps (e.g., "according to me", "please be informed", "we must make a meeting", overly abrupt phrasing) and make it sound crisp, natural, and senior.

Return ONLY valid JSON:
{
  "subjectLine": "Crisp subject line (or brief Slack opener)",
  "rewrittenEmail": "The polished message ready to send",
  "czenglishFixes": ["1-3 specific Czenglish or tone issues fixed"],
  "toneSummary": "One sentence summarizing how the register was elevated",
  "keyUpgrades": ["2-3 reusable C-suite phrases used in the rewrite"]
}`;

      const res = await ai.models.generateContent({
        model,
        contents: `Original draft:\n"""\n${draft}\n"""`,
        config: { systemInstruction, responseMimeType: 'application/json', temperature: 0.5 },
      });

      const parsed = JSON.parse(res.text?.trim() || '{}') as Partial<EmailClinicResult>;
      return {
        subjectLine: String(parsed.subjectLine || 'Alignment on Next Steps'),
        rewrittenEmail: String(parsed.rewrittenEmail || draft),
        czenglishFixes: Array.isArray(parsed.czenglishFixes) ? parsed.czenglishFixes.map(String) : [],
        toneSummary: String(parsed.toneSummary || `Elevated to ${toneLabels[tone]}.`),
        keyUpgrades: Array.isArray(parsed.keyUpgrades) ? parsed.keyUpgrades.map(String) : [],
        provider: 'gemini',
      };
    } catch (err) {
      console.error('[Gemini Email Clinic Error]', err);
    }
  }

  // Deterministic smart fallback
  const fixes: string[] = [];
  if (/please be informed|hereby|i would like to inform/i.test(draft)) {
    fixes.push('Removed stiff bureaucratic phrasing ("Please be informed") in favor of direct executive openings.');
  }
  if (/according to me|i think that maybe/i.test(draft)) {
    fixes.push('Replaced hesitant/Czenglish framing with confident commercial wording ("In our assessment...").');
  }
  if (/don't agree|impossible|cannot accept|bad/i.test(draft)) {
    fixes.push('Softened confrontational language while preserving a clear commercial boundary.');
  }
  if (!fixes.length) {
    fixes.push('Tightened sentence structure and anchored the closing in a clear decision/next step.');
  }

  const openingMap: Record<typeof tone, string> = {
    diplomatic: 'Thank you for sharing your perspective. We see the merit in moving quickly; however, we want to align on two commercial parameters before signing off:',
    board: 'Executive Summary — Key Decision & Impact:\n\nTo put our Q4 position into perspective, here is the concise update and recommended path forward:',
    escalation: 'Flagging a time-sensitive SLA risk that requires alignment today so we protect delivery commitments:',
    concise: 'Quick alignment on next steps:',
  };

  const cleanedDraft = draft.trim().replace(/^(hi|hello|dear [^,\n]+),?\s*/i, '');
  const rewrittenEmail =
    channel === 'slack'
      ? `${openingMap[tone]}\n\n${cleanedDraft}\n\nCould you confirm by 16:00 CET so we can lock execution?`
      : `Hi [Name],\n\n${openingMap[tone]}\n\n${cleanedDraft}\n\nNext step: Let us confirm alignment by Thursday 14:00 CET so both teams can execute cleanly.\n\nBest regards,\n[Your Name]`;

  return {
    subjectLine:
      tone === 'escalation'
        ? 'Action Required: SLA Alignment & Delivery Timeline'
        : tone === 'board'
          ? 'Executive Brief: Recommended Path Forward & KPI Impact'
          : 'Alignment on Commercial Terms & Next Steps',
    rewrittenEmail,
    czenglishFixes: fixes,
    toneSummary: `Reframed for ${toneLabels[tone]}.`,
    keyUpgrades: ['To put this into perspective', 'Align on commercial parameters', 'Confirm alignment by 14:00 CET'],
    provider: 'demo',
  };
}

/**
 * 4. 1-Click AI Meeting Prep Generator
 */
export async function generateMeetingPrepScenario(
  notes: string,
  trackLabel: string
): Promise<GeneratedMeetingPrep> {
  if (isGeminiConfigured()) {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

      const systemInstruction = `You convert an executive's rough meeting notes into a complete ExecuSpeak practice scenario (Boardroom Simulator counterpart + Teleprompter pitch script) in the ${trackLabel} sector.
Return ONLY valid JSON:
{
  "title": "Short crisp meeting title",
  "name": "Realistic international counterpart name (e.g. Markus Lindner)",
  "role": "Counterpart job title & city (e.g. VP Procurement — Munich)",
  "initialMessage": "A tough, realistic 2-3 sentence opening pushback question from the counterpart",
  "customFollowUp": "A sharp follow-up question pressing on ROI, risk, or timeline",
  "czechTip": "Concise tactical coaching advice for a Czech/Central European executive",
  "pitchScript": "A 3-paragraph C-suite prepared response script (120-160 words) ready for the Teleprompter"
}`;

      const res = await ai.models.generateContent({
        model,
        contents: `Executive meeting notes:\n"${notes}"`,
        config: { systemInstruction, responseMimeType: 'application/json', temperature: 0.7 },
      });

      const parsed = JSON.parse(res.text?.trim() || '{}') as Partial<GeneratedMeetingPrep>;
      if (parsed.title && parsed.name && parsed.initialMessage) {
        return {
          title: String(parsed.title),
          name: String(parsed.name),
          role: String(parsed.role || 'Executive Counterpart'),
          initialMessage: String(parsed.initialMessage),
          customFollowUp: String(parsed.customFollowUp || 'What concrete 90-day KPI will prove this delivers full payback?'),
          czechTip: String(parsed.czechTip || 'Acknowledge their concern diplomatically, then anchor in hard unit economics.'),
          pitchScript: String(parsed.pitchScript || ''),
          provider: 'gemini',
        };
      }
    } catch (err) {
      console.error('[Gemini Meeting Prep Error]', err);
    }
  }

  const snippet = notes.trim().slice(0, 90);
  return {
    title: `Meeting Prep: ${snippet.slice(0, 42)}${snippet.length > 42 ? '…' : ''}`,
    name: 'Markus Lindner',
    role: `Senior Commercial Director (${trackLabel})`,
    initialMessage: `Thanks for setting this up. Looking closely at your proposal regarding "${snippet}", our leadership team still sees downside margin risk. Why should we sign off on these terms today rather than deferring to next quarter?`,
    customFollowUp: 'If we agree in principle, what exact 90-day KPI milestone and risk cap will you commit to in writing?',
    czechTip: 'Avoid defensive explanations. Open with "I see the merit in your caution; however..." and anchor immediately in ROI, SLA reliability, and payback.',
    pitchScript: `Thank you for making time today. The purpose of this briefing is to align cleanly on ${snippet}.\n\nTo put our proposal into perspective, we structured the terms to protect both margin resilience and execution speed while ring-fencing downside exposure.\n\nIf we sign off on phase one this week, our team will report validated KPI traction at the 90-day milestone. I welcome your questions on the commercial structure.`,
    provider: 'demo',
  };
}
