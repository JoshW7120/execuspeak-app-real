'use client';

import { useMemo, useState } from 'react';
import {
  Award,
  BookmarkPlus,
  ChevronLeft,
  ChevronRight,
  Download,
  Pencil,
  RotateCcw,
  Search,
  Shuffle,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import {
  calculateNextSrsState,
  countDueWords,
  isWordDue,
  previewIntervalLabel,
  type SrsRating,
} from '@/lib/srs';
import type { CefrLevel, QuizQuestion, SrsWord, TrackId } from '@/types/curriculum';

interface SrsWordBankProps {
  track: TrackId;
  trackLabel: string;
  level: CefrLevel;
  words: SrsWord[];
  trackQuizzes: QuizQuestion[];
  onUpdateWords: (next: SrsWord[]) => void;
  onResetDefault: () => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  onSpeak: (text: string) => void;
  onRecordQuizScore: (pct: number) => void;
  onNotify: (title: string, body: string) => void;
}

type VocabSubMode = 'flashcards' | 'quiz' | 'list' | 'add';

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

interface ActiveQuizItem {
  question: string;
  options: string[];
  correctIdx: number;
  explanation: string;
}

export function SrsWordBank({
  track,
  trackLabel,
  level,
  words,
  trackQuizzes,
  onUpdateWords,
  onResetDefault,
  onExportBackup,
  onImportBackup,
  onSpeak,
  onRecordQuizScore,
  onNotify,
}: SrsWordBankProps) {
  const [subMode, setSubMode] = useState<VocabSubMode>('flashcards');
  const [dueOnly, setDueOnly] = useState(false);
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [search, setSearch] = useState('');

  // Add / Edit Word form
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formEnglish, setFormEnglish] = useState('');
  const [formCzech, setFormCzech] = useState('');
  const [formCategory, setFormCategory] = useState('');
  const [formTrap, setFormTrap] = useState('');
  const [formExample, setFormExample] = useState('');

  // Quiz state
  const [quizSource, setQuizSource] = useState<'track' | 'wordbank'>('track');
  const [quizPool, setQuizPool] = useState<ActiveQuizItem[]>([]);
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [quizFinished, setQuizFinished] = useState(false);

  const trackFilteredWords = useMemo(() => {
    const list = words.filter((w) => !w.track || w.track === 'all' || w.track === track);
    if (level === 'B1') {
      const b1 = list.filter((w) => w.level.includes('B1') || w.level.includes('B2'));
      return b1.length ? b1 : list;
    }
    return list;
  }, [words, track, level]);

  const dueCount = useMemo(() => countDueWords(trackFilteredWords), [trackFilteredWords]);

  const deckWords = useMemo(() => {
    if (!dueOnly) return trackFilteredWords;
    return trackFilteredWords.filter((w) => isWordDue(w));
  }, [trackFilteredWords, dueOnly]);

  const safeIdx = deckWords.length ? ((cardIdx % deckWords.length) + deckWords.length) % deckWords.length : 0;
  const activeCard = deckWords[safeIdx] || null;

  function buildQuiz(source: 'track' | 'wordbank') {
    let items: ActiveQuizItem[] = [];
    if (source === 'wordbank') {
      const pool = trackFilteredWords.length >= 4 ? trackFilteredWords : words;
      if (pool.length < 4) {
        onNotify('Need More Words', 'Save at least 4 words to generate a dynamic Word Bank quiz.');
        source = 'track';
      } else {
        items = shuffle(pool)
          .slice(0, 10)
          .map((item) => {
            const distractors = shuffle(
              pool.filter((o) => o.id !== item.id && o.phrase.toLowerCase() !== item.phrase.toLowerCase())
            )
              .slice(0, 3)
              .map((d) => d.phrase);
            const indexed = shuffle([item.phrase, ...distractors].map((text, i) => ({ text, isCorrect: i === 0 })));
            return {
              question: `Which executive phrase matches: "${item.czech}"?`,
              options: indexed.map((o) => o.text),
              correctIdx: indexed.findIndex((o) => o.isCorrect),
              explanation: `"${item.phrase}" — Example: "${item.example}"`,
            };
          });
      }
    }

    if (source === 'track') {
      items = shuffle(trackQuizzes).map((q) => {
        const indexed = shuffle(q.options.map((text, i) => ({ text, isCorrect: i === q.correctIdx })));
        return {
          question: q.question,
          options: indexed.map((o) => o.text),
          correctIdx: indexed.findIndex((o) => o.isCorrect),
          explanation: q.explanation,
        };
      });
    }

    setQuizSource(source);
    setQuizPool(items);
    setQuizIdx(0);
    setQuizScore(0);
    setSelectedOpt(null);
    setQuizFinished(false);
  }

  function openMode(mode: VocabSubMode) {
    setSubMode(mode);
    if (mode !== 'add' && editingId) {
      resetWordForm();
    }
    if (mode === 'quiz') {
      buildQuiz(quizSource);
    }
  }

  function handleSrsRate(rating: SrsRating) {
    if (!activeCard) return;
    const schedule = calculateNextSrsState(activeCard, rating);
    const updated = words.map((w) => (w.id === activeCard.id ? { ...w, ...schedule } : w));
    onUpdateWords(updated);
    setFlipped(false);
    if (!dueOnly) {
      setCardIdx((i) => i + 1);
    }
    const labelMap: Record<SrsRating, string> = {
      1: 'Queued again in 10 min',
      2: `Scheduled in ${schedule.intervalDays}d (Hard)`,
      3: `Scheduled in ${schedule.intervalDays}d (Good)`,
      4: `Scheduled in ${schedule.intervalDays}d (Easy)`,
    };
    onNotify('SM-2 Review Logged', `"${activeCard.phrase}" — ${labelMap[rating]}.`);
  }

  function resetWordForm() {
    setEditingId(null);
    setFormEnglish('');
    setFormCzech('');
    setFormCategory('');
    setFormTrap('');
    setFormExample('');
  }

  function startEditWord(item: SrsWord) {
    setEditingId(item.id);
    setFormEnglish(item.phrase);
    setFormCzech(item.czech);
    setFormCategory(item.category);
    setFormTrap(item.czenglishTrap);
    setFormExample(item.example);
    setSubMode('add');
  }

  function handleDeleteWord(item: SrsWord) {
    if (!window.confirm(`Remove "${item.phrase}" from your Word Bank?`)) return;
    onUpdateWords(words.filter((w) => w.id !== item.id));
    onNotify('Word Removed', `"${item.phrase}" deleted.`);
  }

  function handleSaveWord(goToFlashcards: boolean) {
    const phrase = formEnglish.trim();
    const czech = formCzech.trim();
    if (!phrase || !czech) {
      onNotify('Missing Fields', 'Please enter both the English phrase and Czech meaning.');
      return;
    }
    const category = formCategory.trim() || 'My Custom Vocabulary';
    const trap = formTrap.trim() || 'Keep the natural English collocation intact.';
    const example = formExample.trim() || phrase;

    if (editingId) {
      const next = words.map((w) =>
        w.id === editingId
          ? {
              ...w,
              phrase,
              phonetic: w.phrase === phrase ? w.phonetic : `/${phrase.toLowerCase()}/`,
              category,
              czech,
              czenglishTrap: trap,
              example,
            }
          : w
      );
      onUpdateWords(next);
      resetWordForm();
      setSubMode('list');
      onNotify('Word Updated', `Updated "${phrase}" in your Word Bank.`);
      return;
    }

    if (words.some((w) => w.phrase.toLowerCase() === phrase.toLowerCase())) {
      onNotify('Already Exists', `"${phrase}" is already in your Word Bank.`);
      return;
    }

    const newWord: SrsWord = {
      id: `word_${Date.now()}`,
      track: 'all',
      phrase,
      phonetic: `/${phrase.toLowerCase()}/`,
      category,
      level: level === 'B1' ? 'B1–B2' : 'B2–C1',
      czech,
      czenglishTrap: trap,
      example,
      easeFactor: 2.5,
      intervalDays: 0,
      repetitions: 0,
      lapses: 0,
      nextReviewAt: new Date().toISOString(),
    };
    onUpdateWords([newWord, ...words]);
    resetWordForm();
    if (goToFlashcards) {
      setCardIdx(0);
      setDueOnly(false);
      setSubMode('flashcards');
      onNotify('Added to Deck', `"${phrase}" added to your SM-2 flashcards.`);
    } else {
      onNotify('Word Added', `"${phrase}" saved. Ready to add another.`);
    }
  }

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return trackFilteredWords;
    return trackFilteredWords.filter(
      (item) =>
        item.phrase.toLowerCase().includes(q) ||
        item.czech.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [trackFilteredWords, search]);

  const currentQ = quizPool[quizIdx];

  function selectQuizOption(idx: number) {
    if (selectedOpt !== null || !currentQ) return;
    setSelectedOpt(idx);
    if (idx === currentQ.correctIdx) {
      setQuizScore((s) => s + 1);
    }
  }

  function advanceQuiz() {
    if (quizIdx + 1 >= quizPool.length) {
      const pct = Math.round((quizScore / Math.max(1, quizPool.length)) * 100);
      if (quizSource === 'track') onRecordQuizScore(pct);
      setQuizFinished(true);
    } else {
      setQuizIdx((i) => i + 1);
      setSelectedOpt(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-start justify-between gap-4 border-b border-[#dddad0] pb-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-editorial text-2xl font-semibold text-[#14191f]">
              Spaced Repetition Word Bank
            </h2>
            <span className="rounded-md bg-[#e6f2f0] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#0d5c55]">
              {trackLabel}
            </span>
            <span className="rounded-md bg-[#fef6e4] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#a16207]">
              {dueCount} due for review
            </span>
          </div>
          <p className="mt-1 text-xs text-[#4b5563]">
            SM-2 scheduled flashcards, dynamic recall quizzes, and full vocabulary editing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl border border-[#d6d2c7] bg-white p-1 text-xs">
            {(
              [
                ['flashcards', 'SRS Flashcards'],
                ['quiz', 'Recall Test'],
                ['list', `All (${trackFilteredWords.length})`],
                ['add', editingId ? 'Edit Word' : '+ Add Word'],
              ] as [VocabSubMode, string][]
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => openMode(m)}
                className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                  subMode === m
                    ? 'bg-[#0d5c55] text-white'
                    : 'text-[#374151] hover:bg-[#eeece5]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onExportBackup}
            title="Export JSON Backup"
            className="inline-flex items-center gap-1 rounded-lg border border-[#d6d2c7] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#0d5c55] hover:bg-[#e6f2f0] transition"
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </button>
          <label
            title="Import JSON Backup"
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#d6d2c7] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#0d5c55] hover:bg-[#e6f2f0] transition"
          >
            <Upload className="h-3.5 w-3.5" />
            Import
            <input
              type="file"
              accept=".json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImportBackup(file);
                e.target.value = '';
              }}
            />
          </label>
          <button
            type="button"
            onClick={onResetDefault}
            className="rounded-lg border border-[#d6d2c7] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#6b7280] hover:bg-[#eeece5] transition"
          >
            Reset
          </button>
        </div>
      </div>

      {/* SUBVIEW 1: SM-2 FLASHCARDS */}
      {subMode === 'flashcards' && (
        <div className="mx-auto max-w-xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="inline-flex rounded-lg border border-[#d6d2c7] bg-white p-0.5">
              <button
                type="button"
                onClick={() => {
                  setDueOnly(false);
                  setCardIdx(0);
                  setFlipped(false);
                }}
                className={`rounded-md px-2.5 py-1 font-semibold transition ${
                  !dueOnly ? 'bg-[#14191f] text-white' : 'text-[#4b5563]'
                }`}
              >
                All Deck ({trackFilteredWords.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setDueOnly(true);
                  setCardIdx(0);
                  setFlipped(false);
                }}
                className={`rounded-md px-2.5 py-1 font-semibold transition ${
                  dueOnly ? 'bg-[#0d5c55] text-white' : 'text-[#4b5563]'
                }`}
              >
                Due Now ({dueCount})
              </button>
            </div>

            {activeCard && (
              <div className="flex items-center gap-3 text-[#4b5563]">
                <span>
                  Card <strong className="text-[#14191f]">{safeIdx + 1}</strong> / {deckWords.length}
                </span>
                <button
                  type="button"
                  onClick={() => startEditWord(activeCard)}
                  className="font-semibold text-[#0d5c55] hover:underline"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteWord(activeCard)}
                  className="font-semibold text-rose-700 hover:underline"
                >
                  Delete
                </button>
              </div>
            )}
          </div>

          {!activeCard ? (
            <div className="paper-card rounded-2xl p-8 text-center space-y-3">
              <div className="font-editorial text-xl font-semibold text-[#14191f]">
                {dueOnly ? 'All caught up for now!' : 'No cards in this track yet'}
              </div>
              <p className="text-xs text-[#4b5563]">
                {dueOnly
                  ? 'You have reviewed every due card in this track. Switch to All Deck or add new executive phrases.'
                  : 'Add your own executive phrasing or restore the default deck.'}
              </p>
              <div className="flex justify-center gap-2 pt-1">
                {dueOnly && (
                  <button
                    type="button"
                    onClick={() => setDueOnly(false)}
                    className="rounded-lg bg-[#0d5c55] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Browse All Deck
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openMode('add')}
                  className="rounded-lg border border-[#d6d2c7] bg-white px-4 py-2 text-xs font-semibold text-[#14191f]"
                >
                  + Add Word
                </button>
              </div>
            </div>
          ) : (
            <>
              <div
                className="card-flip h-[330px] w-full cursor-pointer"
                onClick={() => setFlipped((f) => !f)}
              >
                <div className={`card-inner relative h-full w-full ${flipped ? 'flipped' : ''}`}>
                  {/* Front */}
                  <div className="card-front paper-card absolute inset-0 flex flex-col justify-between rounded-2xl p-7">
                    <div className="flex items-center justify-between">
                      <span className="rounded-md bg-[#e6f2f0] px-2.5 py-1 text-xs font-semibold text-[#0d5c55]">
                        {activeCard.category}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSpeak(activeCard.phrase);
                        }}
                        className="rounded-lg bg-[#eeece5] p-2 text-[#0d5c55] hover:bg-[#e6f2f0] transition"
                        title="Listen"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="my-auto text-center">
                      <div className="font-editorial text-2xl font-semibold tracking-tight text-[#14191f] sm:text-3xl">
                        {activeCard.phrase}
                      </div>
                      <div className="mt-2 font-mono text-xs text-[#6b7280]">{activeCard.phonetic}</div>
                    </div>

                    <div className="flex items-center justify-between border-t border-[#e6e3da] pt-3 text-xs text-[#6b7280]">
                      <span>
                        Level: <strong className="text-[#14191f]">{activeCard.level}</strong> · Reps:{' '}
                        <strong className="text-[#14191f]">{activeCard.repetitions}</strong>
                      </span>
                      <span>Click to reveal &amp; grade →</span>
                    </div>
                  </div>

                  {/* Back */}
                  <div className="card-back paper-card absolute inset-0 flex flex-col justify-between rounded-2xl border-[#0d5c55]/40 p-7">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0d5c55]">
                          Czech Meaning
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSpeak(activeCard.phrase);
                          }}
                          className="rounded-lg bg-[#eeece5] p-1.5 text-[#0d5c55]"
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="text-lg font-bold text-[#14191f]">{activeCard.czech}</div>
                      <div className="rounded-lg border border-[#e6e3da] bg-[#faf9f6] p-2.5 text-xs text-[#374151]">
                        <strong className="text-[#14191f]">Avoid:</strong> {activeCard.czenglishTrap}
                      </div>
                      <div className="rounded-lg border border-[#0d5c55]/20 bg-[#e6f2f0]/60 p-3 text-xs italic text-[#14191f]">
                        &ldquo;{activeCard.example}&rdquo;
                      </div>
                    </div>
                    <div className="border-t border-[#e6e3da] pt-2 text-center text-[11px] text-[#6b7280]">
                      Rate your recall below to schedule the next SM-2 review
                    </div>
                  </div>
                </div>
              </div>

              {/* SM-2 Rating Controls when flipped, Prev/Next otherwise */}
              {flipped ? (
                <div className="grid grid-cols-4 gap-2 text-xs">
                  {(
                    [
                      { rating: 1 as SrsRating, label: 'Again', cls: 'border-rose-300 bg-rose-50 text-rose-900 hover:bg-rose-100' },
                      { rating: 2 as SrsRating, label: 'Hard', cls: 'border-amber-300 bg-amber-50 text-amber-950 hover:bg-amber-100' },
                      { rating: 3 as SrsRating, label: 'Good', cls: 'border-[#0d5c55]/40 bg-[#e6f2f0] text-[#094540] hover:bg-[#d3eae6]' },
                      { rating: 4 as SrsRating, label: 'Easy', cls: 'border-[#0d5c55] bg-[#0d5c55] text-white hover:bg-[#094540]' },
                    ]
                  ).map((btn) => (
                    <button
                      key={btn.rating}
                      type="button"
                      onClick={() => handleSrsRate(btn.rating)}
                      className={`rounded-xl border py-2.5 font-semibold transition ${btn.cls}`}
                    >
                      <div>{btn.label}</div>
                      <div className="font-mono text-[10px] opacity-80">
                        {previewIntervalLabel(activeCard, btn.rating)}
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setCardIdx((i) => i - 1);
                      setFlipped(false);
                    }}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#d6d2c7] bg-white py-2.5 text-xs font-semibold text-[#14191f] hover:bg-[#eeece5] transition"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCardIdx((i) => i + 1);
                      setFlipped(false);
                    }}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0d5c55] py-2.5 text-xs font-semibold text-white hover:bg-[#094540] transition"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* SUBVIEW 2: RECALL TEST */}
      {subMode === 'quiz' && (
        <div className="mx-auto max-w-xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#d6d2c7] bg-white p-2 text-xs">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => buildQuiz('track')}
                className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                  quizSource === 'track' ? 'bg-[#0d5c55] text-white' : 'text-[#4b5563] hover:bg-[#eeece5]'
                }`}
              >
                Track Scenarios ({trackQuizzes.length})
              </button>
              <button
                type="button"
                onClick={() => buildQuiz('wordbank')}
                className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                  quizSource === 'wordbank' ? 'bg-[#0d5c55] text-white' : 'text-[#4b5563] hover:bg-[#eeece5]'
                }`}
              >
                My Word Bank
              </button>
            </div>
            <button
              type="button"
              onClick={() => buildQuiz(quizSource)}
              className="inline-flex items-center gap-1 rounded-lg bg-[#eeece5] px-2.5 py-1.5 font-semibold text-[#14191f] hover:bg-[#e3e0d6] transition"
            >
              <Shuffle className="h-3.5 w-3.5" />
              Shuffle
            </button>
          </div>

          {quizFinished ? (
            <div className="paper-card rounded-2xl p-8 text-center space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#e6f2f0] text-[#0d5c55]">
                <Award className="h-6 w-6" />
              </div>
              <h3 className="font-editorial text-2xl font-semibold text-[#14191f]">
                Recall Round Complete
              </h3>
              <div className="font-mono text-3xl font-bold text-[#0d5c55]">
                {quizScore} / {quizPool.length} (
                {Math.round((quizScore / Math.max(1, quizPool.length)) * 100)}%)
              </div>
              <div className="flex justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => buildQuiz(quizSource)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0d5c55] px-4 py-2.5 text-xs font-semibold text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Shuffle &amp; Retake
                </button>
                <button
                  type="button"
                  onClick={() => openMode('flashcards')}
                  className="rounded-xl border border-[#d6d2c7] bg-white px-4 py-2.5 text-xs font-semibold text-[#14191f]"
                >
                  Review Flashcards
                </button>
              </div>
            </div>
          ) : currentQ ? (
            <div className="paper-card rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-[#e6e3da] pb-3 text-xs text-[#4b5563]">
                <span className="font-semibold text-[#0d5c55]">
                  {quizSource === 'wordbank' ? 'Dynamic Word Bank Quiz' : `${trackLabel} Recall Test`}
                </span>
                <div className="flex items-center gap-3 font-mono">
                  <span>
                    Score: <strong className="text-[#0d5c55]">{quizScore}</strong>
                  </span>
                  <span>
                    Q<strong>{quizIdx + 1}</strong>/{quizPool.length}
                  </span>
                </div>
              </div>

              <div className="text-base font-bold text-[#14191f]">{currentQ.question}</div>

              <div className="space-y-2">
                {currentQ.options.map((opt, idx) => {
                  const answered = selectedOpt !== null;
                  const isCorrect = idx === currentQ.correctIdx;
                  const isChosen = idx === selectedOpt;
                  let style =
                    'border-[#d6d2c7] bg-[#faf9f6] text-[#14191f] hover:border-[#0d5c55]';
                  if (answered) {
                    if (isCorrect) style = 'border-[#0d5c55] bg-[#0d5c55] text-white font-semibold';
                    else if (isChosen) style = 'border-rose-400 bg-rose-50 text-rose-900';
                    else style = 'border-[#e6e3da] bg-[#faf9f6] text-[#6b7280] opacity-60';
                  }
                  return (
                    <button
                      key={`${quizIdx}-${idx}`}
                      type="button"
                      disabled={answered}
                      onClick={() => selectQuizOption(idx)}
                      className={`w-full rounded-xl border p-3.5 text-left text-xs transition ${style}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {selectedOpt !== null && (
                <div
                  className={`rounded-xl border p-3.5 text-xs ${
                    selectedOpt === currentQ.correctIdx
                      ? 'border-[#0d5c55]/30 bg-[#e6f2f0] text-[#094540]'
                      : 'border-rose-300 bg-rose-50 text-rose-950'
                  }`}
                >
                  <strong>{selectedOpt === currentQ.correctIdx ? 'Correct: ' : 'Better Alternative: '}</strong>
                  {currentQ.explanation}
                </div>
              )}

              {selectedOpt !== null && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={advanceQuiz}
                    className="rounded-xl bg-[#0d5c55] px-4 py-2 text-xs font-semibold text-white hover:bg-[#094540] transition"
                  >
                    {quizIdx + 1 >= quizPool.length ? 'View Final Score' : 'Next Question →'}
                  </button>
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}

      {/* SUBVIEW 3: ALL ITEMS LIST */}
      {subMode === 'list' && (
        <div className="space-y-4">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#6b7280]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search English terms, Czech meaning, or category…"
              className="w-full rounded-xl border border-[#d6d2c7] bg-white py-2 pl-9 pr-4 text-xs text-[#14191f] focus:border-[#0d5c55] focus:outline-none"
            />
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {filteredList.map((item) => (
              <div key={item.id} className="paper-card rounded-xl p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold text-[#0d5c55]">
                    {item.category} · {item.level}
                    {isWordDue(item) ? ' · Due' : ` · ${item.intervalDays}d`}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onSpeak(item.phrase)}
                      title="Listen"
                      className="rounded p-1 text-[#6b7280] hover:bg-[#eeece5] hover:text-[#0d5c55]"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => startEditWord(item)}
                      title="Edit"
                      className="rounded p-1 text-[#6b7280] hover:bg-[#eeece5] hover:text-[#0d5c55]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteWord(item)}
                      title="Delete"
                      className="rounded p-1 text-[#9ca3af] hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <div className="text-sm font-bold text-[#14191f]">{item.phrase}</div>
                <div className="text-xs font-medium text-[#374151]">{item.czech}</div>
                <div className="text-xs italic text-[#6b7280]">&ldquo;{item.example}&rdquo;</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBVIEW 4: ADD / EDIT WORD */}
      {subMode === 'add' && (
        <div className="mx-auto max-w-xl">
          <div className="paper-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#e6e3da] pb-3">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#0d5c55]">
                {editingId ? 'Edit Saved Phrase' : 'Add Custom Phrase to SM-2 Deck'}
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-[#1f2937]">English Phrase *</label>
                <input
                  type="text"
                  value={formEnglish}
                  onChange={(e) => setFormEnglish(e.target.value)}
                  placeholder="e.g., Renegotiate payment terms"
                  className="w-full rounded-lg border border-[#d6d2c7] bg-[#faf9f6] px-3 py-2 text-[#14191f] focus:border-[#0d5c55] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#1f2937]">Czech Meaning *</label>
                <input
                  type="text"
                  value={formCzech}
                  onChange={(e) => setFormCzech(e.target.value)}
                  placeholder="e.g., Znovu vyjednat platební podmínky"
                  className="w-full rounded-lg border border-[#d6d2c7] bg-[#faf9f6] px-3 py-2 text-[#14191f] focus:border-[#0d5c55] focus:outline-none"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-[#1f2937]">Category</label>
                  <input
                    type="text"
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    placeholder="e.g., Vendor Negotiation"
                    className="w-full rounded-lg border border-[#d6d2c7] bg-[#faf9f6] px-3 py-2 text-[#14191f] focus:border-[#0d5c55] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-[#1f2937]">Czenglish Trap</label>
                  <input
                    type="text"
                    value={formTrap}
                    onChange={(e) => setFormTrap(e.target.value)}
                    placeholder="e.g., Saying 'make new pay rules'"
                    className="w-full rounded-lg border border-[#d6d2c7] bg-[#faf9f6] px-3 py-2 text-[#14191f] focus:border-[#0d5c55] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#1f2937]">Example Sentence</label>
                <textarea
                  rows={2}
                  value={formExample}
                  onChange={(e) => setFormExample(e.target.value)}
                  placeholder="We plan to renegotiate payment terms from 30 to 60 days."
                  className="w-full rounded-lg border border-[#d6d2c7] bg-[#faf9f6] p-3 text-[#14191f] focus:border-[#0d5c55] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={() => handleSaveWord(true)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0d5c55] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#094540] transition"
              >
                <BookmarkPlus className="h-3.5 w-3.5" />
                {editingId ? 'Save Changes' : 'Save & Practice'}
              </button>
              {!editingId ? (
                <button
                  type="button"
                  onClick={() => handleSaveWord(false)}
                  className="rounded-xl border border-[#d6d2c7] bg-white px-4 py-2.5 text-xs font-semibold text-[#14191f] hover:bg-[#eeece5] transition"
                >
                  Save &amp; Add Another
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    resetWordForm();
                    setSubMode('list');
                  }}
                  className="rounded-xl border border-[#d6d2c7] bg-white px-4 py-2.5 text-xs font-semibold text-[#4b5563]"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
