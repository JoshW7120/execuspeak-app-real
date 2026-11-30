import type { PlanTier } from '@/types/curriculum';

export const FREE_LIMITS = {
  modulesPerTrack: 1, // Module 1 unlocked free in every sector track
  grammarModules: 3, // First 3 grammar structures free
  quizzesPerTrack: 3, // First 3 recall questions per track free
  aiRoleplayTurns: 5, // 5 live Gemini AI coaching turns free
  maxCustomScenarios: 1,
} as const;

export function isProPlan(plan: PlanTier): boolean {
  return plan === 'pro' || plan === 'enterprise';
}

export function isModuleUnlocked(plan: PlanTier, zeroBasedIndex: number): boolean {
  if (isProPlan(plan)) return true;
  return zeroBasedIndex < FREE_LIMITS.modulesPerTrack;
}

export function isGrammarUnlocked(plan: PlanTier, zeroBasedIndex: number): boolean {
  if (isProPlan(plan)) return true;
  return zeroBasedIndex < FREE_LIMITS.grammarModules;
}
