import rawData from './curriculum.json';
import { FREE_LIMITS, isGrammarUnlocked, isModuleUnlocked, isProPlan } from '@/lib/entitlements';
import type {
  Briefing,
  DebatePrompt,
  GatedCurriculumPayload,
  GlossaryEntry,
  GrammarModule,
  PitchTemplate,
  PlanTier,
  QuizQuestion,
  Scenario,
  ShootoutPair,
  SrsWord,
  TrackId,
  TrackMeta,
} from '@/types/curriculum';

interface RawCurriculumFile {
  TRACK_META: Record<TrackId, TrackMeta>;
  VOCAB_DATABASE: Array<{
    id: string;
    track: TrackId | 'all';
    phrase: string;
    phonetic: string;
    category: string;
    level: string;
    czech: string;
    czenglishTrap: string;
    example: string;
  }>;
  GRAMMAR_MODULES: GrammarModule[];
  EXECUTIVE_BRIEFINGS: Record<
    string,
    {
      track: TrackId;
      domain: string;
      title: string;
      text: string;
      textB1?: string;
      glossary: Record<string, GlossaryEntry>;
      glossaryB1?: Record<string, GlossaryEntry>;
    }
  >;
  SCENARIOS: Record<
    string,
    {
      track: TrackId;
      avatar: string;
      name: string;
      role: string;
      initialMessage: string;
      initialMessageB1?: string;
      czechTip: string;
      czechTipB1?: string;
    }
  >;
  PITCH_TEMPLATES: Record<
    string,
    {
      track: TrackId;
      label: string;
      c1: string;
      b1?: string;
    }
  >;
  QUIZ_QUESTIONS: QuizQuestion[];
  DEBATE_PROMPTS: DebatePrompt[];
  SHOOTOUT_PAIRS: ShootoutPair[];
}

const curriculum = rawData as unknown as RawCurriculumFile;

export function getRawScenarioByKey(key: string): Scenario | null {
  const entry = curriculum.SCENARIOS[key];
  if (!entry) return null;
  const trackEntries = Object.keys(curriculum.SCENARIOS).filter((k) => curriculum.SCENARIOS[k].track === entry.track);
  const index = trackEntries.indexOf(key);
  return { key, index, ...entry };
}

/**
 * Server-side curriculum projection that enforces Free vs Pro gating so locked
 * curriculum content is never shipped in full to unauthenticated or Free clients.
 */
export function getCurriculumForPlan(plan: PlanTier): GatedCurriculumPayload {
  const pro = isProPlan(plan);
  const trackOrder: TrackId[] = ['ecommerce', 'finance', 'industry'];

  const briefings: Briefing[] = [];
  const scenarios: Scenario[] = [];
  const pitches: PitchTemplate[] = [];
  const quizzes: QuizQuestion[] = [];
  const debates: DebatePrompt[] = [];
  const shootouts: ShootoutPair[] = [];

  for (const track of trackOrder) {
    Object.entries(curriculum.EXECUTIVE_BRIEFINGS)
      .filter(([, b]) => b.track === track)
      .forEach(([key, b], idx) => {
        const unlocked = isModuleUnlocked(plan, idx);
        briefings.push({
          key,
          index: idx,
          track: b.track,
          domain: b.domain,
          title: b.title,
          text: unlocked ? b.text : `${b.text.slice(0, 145)}…`,
          textB1: unlocked ? b.textB1 : b.textB1 ? `${b.textB1.slice(0, 145)}…` : undefined,
          glossary: unlocked ? b.glossary : {},
          glossaryB1: unlocked ? b.glossaryB1 : undefined,
          locked: !unlocked,
        });
      });

    Object.entries(curriculum.SCENARIOS)
      .filter(([, s]) => s.track === track)
      .forEach(([key, s], idx) => {
        const unlocked = isModuleUnlocked(plan, idx);
        scenarios.push({
          key,
          index: idx,
          track: s.track,
          avatar: s.avatar,
          name: s.name,
          role: s.role,
          initialMessage: unlocked ? s.initialMessage : 'Upgrade to Executive Pro to unlock this boardroom simulation with live Gemini AI coaching.',
          initialMessageB1: unlocked ? s.initialMessageB1 : undefined,
          czechTip: unlocked ? s.czechTip : 'Locked on Free tier — available in Executive Pro.',
          czechTipB1: unlocked ? s.czechTipB1 : undefined,
          locked: !unlocked,
        });
      });

    Object.entries(curriculum.PITCH_TEMPLATES)
      .filter(([, p]) => p.track === track)
      .forEach(([key, p], idx) => {
        const unlocked = isModuleUnlocked(plan, idx);
        pitches.push({
          key,
          index: idx,
          track: p.track,
          label: p.label,
          c1: unlocked ? p.c1 : `${p.c1.slice(0, 150)}…\n\n[Upgrade to Executive Pro to unlock the full teleprompter script.]`,
          b1: unlocked ? p.b1 : undefined,
          locked: !unlocked,
        });
      });

    const trackQuizzes = curriculum.QUIZ_QUESTIONS.filter((q) => q.track === track);
    quizzes.push(...(pro ? trackQuizzes : trackQuizzes.slice(0, FREE_LIMITS.quizzesPerTrack)));

    curriculum.DEBATE_PROMPTS.filter((d) => d.track === track).forEach((d, idx) => {
      const unlocked = isModuleUnlocked(plan, idx);
      debates.push(
        unlocked
          ? { ...d, locked: false }
          : {
              track: d.track,
              topic: d.topic,
              teamA: 'Unlock Executive Pro for full workshop debate briefs.',
              teamB: 'Unlock Executive Pro for full workshop debate briefs.',
              locked: true,
            }
      );
    });

    curriculum.SHOOTOUT_PAIRS.filter((s) => s.track === track).forEach((s, idx) => {
      const unlocked = isModuleUnlocked(plan, idx);
      shootouts.push(
        unlocked
          ? { ...s, locked: false }
          : {
              track: s.track,
              cz: s.cz,
              en: 'Upgrade to Executive Pro to reveal all 30 C-suite shootout translations.',
              locked: true,
            }
      );
    });
  }

  const grammar: GrammarModule[] = curriculum.GRAMMAR_MODULES.map((g, idx) => {
    const unlocked = isGrammarUnlocked(plan, idx);
    return unlocked
      ? { ...g, locked: false }
      : {
          ...g,
          example: 'Upgrade to Executive Pro to unlock full example & interactive drill.',
          drillOptions: ['Locked on Free tier'],
          locked: true,
        };
  });

  const nowIso = new Date().toISOString();
  const starterVocab: SrsWord[] = curriculum.VOCAB_DATABASE.map((v) => ({
    ...v,
    easeFactor: 2.5,
    intervalDays: 0,
    repetitions: 0,
    lapses: 0,
    nextReviewAt: nowIso,
  }));

  return {
    tracks: curriculum.TRACK_META,
    briefings,
    scenarios,
    pitches,
    grammar,
    quizzes,
    debates,
    shootouts,
    starterVocab,
  };
}
