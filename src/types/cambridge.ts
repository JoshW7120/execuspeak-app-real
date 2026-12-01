export type CambridgeLevel = 'A2' | 'B1' | 'B2' | 'C1';

export type UseOfEnglishType = 'transformation' | 'word-formation' | 'cloze';

export interface CambridgeLevelMeta {
  level: CambridgeLevel;
  examName: string;
  shortName: string;
  scaleRange: string;
  passScore: number;
  minScale: number;
  maxScale: number;
  tagline: string;
  writingWordRange: string;
}

export interface UseOfEnglishItem {
  id: string;
  level: CambridgeLevel;
  type: UseOfEnglishType;
  prompt: string;
  /** For transformation: the sentence with a blank. For word-formation: sentence with (ROOT). For cloze: sentence with ____ */
  sentence: string;
  keyword?: string; // Key word for Key Word Transformation or Root word for Word Formation
  options?: string[]; // Present for multiple-choice cloze
  acceptedAnswers: string[];
  explanation: string;
  czechTrap: string;
  locked?: boolean;
}

export interface CambridgeWritingTask {
  id: string;
  level: CambridgeLevel;
  taskType: string; // Essay, Email, Report, Proposal, Review, Story
  title: string;
  prompt: string;
  bulletPoints: string[];
  minWords: number;
  maxWords: number;
  locked?: boolean;
}

export interface CambridgeWritingGrade {
  content: number; // 0-5
  communicativeAchievement: number; // 0-5
  organisation: number; // 0-5
  language: number; // 0-5
  totalOutOf20: number;
  estimatedScaleScore: number;
  passVerdict: 'Grade A (Above Level)' | 'Pass (Exam Ready)' | 'Borderline' | 'Needs Work';
  strengths: string[];
  czenglishIssues: string[];
  band5Rewrite: string;
  nextStudyAction: string;
  provider: 'gemini' | 'demo';
}

export interface CambridgeSpeakingTask {
  id: string;
  level: CambridgeLevel;
  part: 1 | 2 | 3 | 4;
  partLabel: string;
  examinerPrompt: string;
  cueCardPoints?: string[];
  prepSeconds?: number;
  speakSeconds: number;
  targetPhrases: string[];
  locked?: boolean;
}

export interface CambridgeSpeakingGrade {
  grammarVocab: number; // 0-5
  discourseManagement: number; // 0-5
  pronunciationDelivery: number; // 0-5
  interactiveCommunication: number; // 0-5
  estimatedScaleScore: number;
  examinerReply: string;
  strengths: string[];
  improvements: string[];
  band5Sample: string;
  provider: 'gemini' | 'demo';
}

export interface EmailClinicResult {
  subjectLine: string;
  rewrittenEmail: string;
  czenglishFixes: string[];
  toneSummary: string;
  keyUpgrades: string[];
  provider: 'gemini' | 'demo';
}

export interface GeneratedMeetingPrep {
  title: string;
  name: string;
  role: string;
  initialMessage: string;
  customFollowUp: string;
  czechTip: string;
  pitchScript: string;
  provider: 'gemini' | 'demo';
}

export interface DiagnosticQuestion {
  id: string;
  pathway: 'executive' | 'cambridge';
  levelTag: string;
  skillArea: string;
  question: string;
  options: string[];
  correctIdx: number;
  explanation: string;
}
