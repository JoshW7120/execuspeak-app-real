export type TrackId = 'ecommerce' | 'finance' | 'industry';
export type CefrLevel = 'B1' | 'C1';
export type AudioAccent = 'en-GB' | 'en-US';
export type PlanTier = 'free' | 'pro' | 'enterprise';

export interface TrackMeta {
  label: string;
  badge: string;
  title: string;
  desc: string;
}

export interface GlossaryEntry {
  phonetic: string;
  czech: string;
  trap: string;
  example: string;
}

export interface Briefing {
  key: string;
  index: number;
  track: TrackId;
  domain: string;
  title: string;
  text: string;
  textB1?: string;
  glossary: Record<string, GlossaryEntry>;
  glossaryB1?: Record<string, GlossaryEntry>;
  locked?: boolean;
}

export interface Scenario {
  key: string;
  index: number;
  track: TrackId;
  avatar: string;
  name: string;
  role: string;
  initialMessage: string;
  initialMessageB1?: string;
  czechTip: string;
  czechTipB1?: string;
  customFollowUp?: string;
  isCustom?: boolean;
  title?: string;
  pitchScript?: string;
  locked?: boolean;
}

export interface PitchTemplate {
  key: string;
  index: number;
  track: TrackId;
  label: string;
  c1: string;
  b1?: string;
  locked?: boolean;
}

export interface GrammarModule {
  id: string;
  category: string;
  level: string;
  title: string;
  formula: string;
  czech: string;
  trap: string;
  example: string;
  drillQuestion: string;
  drillOptions: string[];
  drillCorrect: number;
  locked?: boolean;
}

export interface QuizQuestion {
  track: TrackId;
  question: string;
  options: string[];
  correctIdx: number;
  explanation: string;
}

export interface DebatePrompt {
  track: TrackId;
  topic: string;
  teamA: string;
  teamB: string;
  locked?: boolean;
}

export interface ShootoutPair {
  track: TrackId;
  cz: string;
  en: string;
  locked?: boolean;
}

export interface SrsWord {
  id: string;
  track: TrackId | 'all';
  phrase: string;
  phonetic: string;
  category: string;
  level: string;
  czech: string;
  czenglishTrap: string;
  example: string;
  // SM-2 Spaced Repetition fields
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  lapses: number;
  nextReviewAt: string; // ISO timestamp
  lastReviewedAt?: string;
}

export interface CustomScenarioItem {
  id: string;
  title: string;
  name: string;
  role: string;
  avatar: string;
  initialMessage: string;
  customFollowUp: string;
  czechTip: string;
  pitchScript: string;
}

export interface RoleplayMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface CoachingScorecard {
  overallScore: number; // 0-100
  diplomacyScore: number; // 0-100
  clarityScore: number; // 0-100
  executiveRegisterScore: number; // 0-100
  strengths: string[];
  czenglishTraps: string[];
  cSuiteRewrite: string;
  tacticalNextTip: string;
  provider: 'gemini' | 'demo';
}

export interface BetaTrialInfo {
  active: boolean;
  code: string;
  grantedAt: string;
  expiresAt: string;
  daysRemaining: number;
  name: string | null;
  email: string | null;
}

export interface UserEntitlementContext {
  userId: string | null;
  email: string | null;
  fullName: string | null;
  plan: PlanTier;
  aiTurnsUsed: number;
  aiTurnsLimit: number | null; // null = unlimited
  isDemoMode: boolean;
  supabaseConfigured: boolean;
  stripeConfigured: boolean;
  geminiConfigured: boolean;
  trial?: BetaTrialInfo | null;
}

export interface GatedCurriculumPayload {
  tracks: Record<TrackId, TrackMeta>;
  briefings: Briefing[];
  scenarios: Scenario[];
  pitches: PitchTemplate[];
  grammar: GrammarModule[];
  quizzes: QuizQuestion[];
  debates: DebatePrompt[];
  shootouts: ShootoutPair[];
  starterVocab: SrsWord[];
}
