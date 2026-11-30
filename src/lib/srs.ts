import type { SrsWord } from '@/types/curriculum';

export type SrsRating = 1 | 2 | 3 | 4; // 1=Again, 2=Hard, 3=Good, 4=Easy

export interface SrsScheduleResult {
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  lapses: number;
  nextReviewAt: string;
  lastReviewedAt: string;
}

/**
 * Pure SM-2 Spaced Repetition scheduler adapted for executive vocabulary mastery.
 */
export function calculateNextSrsState(word: SrsWord, rating: SrsRating, now = new Date()): SrsScheduleResult {
  let ease = typeof word.easeFactor === 'number' && !Number.isNaN(word.easeFactor) ? word.easeFactor : 2.5;
  let interval = typeof word.intervalDays === 'number' ? word.intervalDays : 0;
  let reps = typeof word.repetitions === 'number' ? word.repetitions : 0;
  let lapses = typeof word.lapses === 'number' ? word.lapses : 0;

  let nextMs: number;

  if (rating === 1) {
    // Again: reset streak, re-queue in 10 minutes
    reps = 0;
    interval = 0;
    lapses += 1;
    ease = Math.max(1.3, Number((ease - 0.2).toFixed(2)));
    nextMs = now.getTime() + 10 * 60 * 1000;
  } else if (rating === 2) {
    // Hard
    reps = Math.max(1, reps + 1);
    interval = interval <= 0 ? 1 : Math.max(1, Math.round(interval * 1.2));
    ease = Math.max(1.3, Number((ease - 0.15).toFixed(2)));
    nextMs = now.getTime() + interval * 24 * 60 * 60 * 1000;
  } else if (rating === 3) {
    // Good
    if (reps === 0) interval = 1;
    else if (reps === 1) interval = 6;
    else interval = Math.max(2, Math.round(interval * ease));
    reps += 1;
    nextMs = now.getTime() + interval * 24 * 60 * 60 * 1000;
  } else {
    // Easy
    if (reps === 0) interval = 4;
    else if (reps === 1) interval = 10;
    else interval = Math.max(4, Math.round(interval * ease * 1.3));
    reps += 1;
    ease = Math.min(3.2, Number((ease + 0.15).toFixed(2)));
    nextMs = now.getTime() + interval * 24 * 60 * 60 * 1000;
  }

  return {
    easeFactor: ease,
    intervalDays: interval,
    repetitions: reps,
    lapses,
    nextReviewAt: new Date(nextMs).toISOString(),
    lastReviewedAt: now.toISOString(),
  };
}

export function previewIntervalLabel(word: SrsWord, rating: SrsRating): string {
  if (rating === 1) return '10 min';
  const next = calculateNextSrsState(word, rating);
  if (next.intervalDays <= 1) return '1 day';
  if (next.intervalDays < 30) return `${next.intervalDays} days`;
  const months = Math.round(next.intervalDays / 30);
  return months === 1 ? '1 mo' : `${months} mos`;
}

export function isWordDue(word: SrsWord, now = new Date()): boolean {
  if (!word.nextReviewAt) return true;
  const dueTime = Date.parse(word.nextReviewAt);
  if (Number.isNaN(dueTime)) return true;
  return dueTime <= now.getTime();
}

export function countDueWords(words: SrsWord[], now = new Date()): number {
  return words.filter((w) => isWordDue(w, now)).length;
}
