'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  BookOpenCheck,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Crown,
  GraduationCap,
  Lock,
  MessageSquareHeart,
  Mic,
  PenTool,
  RotateCcw,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { BetaFeedbackModal } from './BetaFeedbackModal';
import type { GatedCambridgePayload } from '@/data/cambridge';
import { isProPlan } from '@/lib/entitlements';
import type {
  CambridgeLevel,
  CambridgeSpeakingGrade,
  CambridgeWritingGrade,
} from '@/types/cambridge';
import type { UserEntitlementContext } from '@/types/curriculum';

interface CambridgeAppProps {
  curriculum: GatedCambridgePayload;
  entitlement: UserEntitlementContext;
  initialLevel?: CambridgeLevel;
}

type PaperTab = 'uoe' | 'writing' | 'speaking';

const CAMBRIDGE_PREFS_KEY = 'execuspeak_cambridge_prefs_v1';

interface SpeechRecLike {
  lang: string;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function CambridgeApp({ curriculum, entitlement, initialLevel = 'B2' }: CambridgeAppProps) {
  const isPro = isProPlan(entitlement.plan);
  const [level, setLevel] = useState<CambridgeLevel>(initialLevel);
  const [paper, setPaper] = useState<PaperTab>('uoe');
  const [examDate, setExamDate] = useState('');
  const [latestScaleScore, setLatestScaleScore] = useState<number | null>(null);
  const [turnsUsed, setTurnsUsed] = useState(entitlement.aiTurnsUsed);
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  // Use of English state
  const levelUoe = useMemo(
    () => curriculum.useOfEnglish.filter((i) => i.level === level),
    [curriculum.useOfEnglish, level]
  );
  const [uoeInputs, setUoeInputs] = useState<Record<string, string>>({});
  const [uoeChecked, setUoeChecked] = useState<Record<string, boolean>>({});

  // Writing state
  const levelWriting = useMemo(
    () => curriculum.writingTasks.filter((t) => t.level === level),
    [curriculum.writingTasks, level]
  );
  const [selectedWritingId, setSelectedWritingId] = useState(levelWriting[0]?.id || '');
  const [essayText, setEssayText] = useState('');
  const [gradingWriting, setGradingWriting] = useState(false);
  const [writingGrade, setWritingGrade] = useState<CambridgeWritingGrade | null>(null);
  const [writingError, setWritingError] = useState<string | null>(null);

  // Speaking state
  const levelSpeaking = useMemo(
    () => curriculum.speakingTasks.filter((t) => t.level === level),
    [curriculum.speakingTasks, level]
  );
  const [selectedSpeakingId, setSelectedSpeakingId] = useState(levelSpeaking[0]?.id || '');
  const [speakingText, setSpeakingText] = useState('');
  const [gradingSpeaking, setGradingSpeaking] = useState(false);
  const [speakingGrade, setSpeakingGrade] = useState<CambridgeSpeakingGrade | null>(null);
  const [speakingError, setSpeakingError] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [speakTimer, setSpeakTimer] = useState(60);
  const [timerRunning, setTimerRunning] = useState(false);
  const recRef = useRef<SpeechRecLike | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(CAMBRIDGE_PREFS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.examDate) setExamDate(parsed.examDate);
        if (typeof parsed.latestScaleScore === 'number') setLatestScaleScore(parsed.latestScaleScore);
      }
    } catch {}
  }, []);

  useEffect(() => {
    setSelectedWritingId(levelWriting[0]?.id || '');
    setWritingGrade(null);
    setWritingError(null);
    setSelectedSpeakingId(levelSpeaking[0]?.id || '');
    setSpeakingGrade(null);
    setSpeakingError(null);
    setSpeakTimer(levelSpeaking[0]?.speakSeconds || 60);
    setTimerRunning(false);
  }, [level, levelWriting, levelSpeaking]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setSpeakTimer((s) => {
        if (s <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  function saveCambridgePrefs(nextDate: string, nextScore: number | null) {
    try {
      localStorage.setItem(
        CAMBRIDGE_PREFS_KEY,
        JSON.stringify({ examDate: nextDate, latestScaleScore: nextScore })
      );
    } catch {}
  }

  function speakText(text: string) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-GB';
    u.rate = 0.94;
    window.speechSynthesis.speak(u);
  }

  const daysUntilExam = useMemo(() => {
    if (!examDate) return null;
    const diff = Date.parse(examDate) - Date.now();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  }, [examDate]);

  const activeWriting =
    levelWriting.find((t) => t.id === selectedWritingId) || levelWriting[0];
  const activeSpeaking =
    levelSpeaking.find((t) => t.id === selectedSpeakingId) || levelSpeaking[0];
  const levelMeta = curriculum.levels[level];

  const essayWordCount = essayText.trim().split(/\s+/).filter(Boolean).length;

  async function submitWriting() {
    if (!activeWriting || activeWriting.locked || gradingWriting) return;
    setGradingWriting(true);
    setWritingError(null);
    try {
      const res = await fetch('/api/cambridge/writing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskId: activeWriting.id,
          essayText,
          demoPlan: entitlement.plan,
          clientTurnsUsed: turnsUsed,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setWritingError(data.error || 'Unable to grade submission.');
        return;
      }
      setWritingGrade(data.grade);
      if (typeof data.turnsUsed === 'number') setTurnsUsed(data.turnsUsed);
      if (data.grade?.estimatedScaleScore) {
        setLatestScaleScore(data.grade.estimatedScaleScore);
        saveCambridgePrefs(examDate, data.grade.estimatedScaleScore);
      }
    } catch {
      setWritingError('Network error contacting Cambridge Writing Examiner.');
    } finally {
      setGradingWriting(false);
    }
  }

  async function submitSpeaking() {
    if (!activeSpeaking || activeSpeaking.locked || gradingSpeaking) return;
    setGradingSpeaking(true);
    setSpeakingError(null);
    try {
      const res = await fetch('/api/cambridge/speaking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskId: activeSpeaking.id,
          transcript: speakingText,
          demoPlan: entitlement.plan,
          clientTurnsUsed: turnsUsed,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSpeakingError(data.error || 'Unable to grade speaking answer.');
        return;
      }
      setSpeakingGrade(data.grade);
      if (typeof data.turnsUsed === 'number') setTurnsUsed(data.turnsUsed);
      if (data.grade?.estimatedScaleScore) {
        setLatestScaleScore(data.grade.estimatedScaleScore);
        saveCambridgePrefs(examDate, data.grade.estimatedScaleScore);
      }
      if (data.grade?.examinerReply) speakText(data.grade.examinerReply);
    } catch {
      setSpeakingError('Network error contacting Cambridge Speaking Examiner.');
    } finally {
      setGradingSpeaking(false);
    }
  }

  function toggleSpeakingMic() {
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecLike;
      webkitSpeechRecognition?: new () => SpeechRecLike;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) return;
    if (recording && recRef.current) {
      recRef.current.stop();
      setRecording(false);
      return;
    }
    const rec = new Ctor();
    rec.lang = 'en-GB';
    rec.onresult = (e) => {
      const t = e.results[0]?.[0]?.transcript || '';
      if (t) setSpeakingText((prev) => (prev ? `${prev} ${t}` : t));
    };
    rec.onend = () => setRecording(false);
    recRef.current = rec;
    rec.start();
    setRecording(true);
  }

  return (
    <div className="flex min-h-screen flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-[#dddad0] bg-[#f6f5f1]/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0d5c55] text-white">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-sm font-bold tracking-tight text-[#14191f]">
                ExecuSpeak Cambridge
              </span>
              <span className="block font-mono text-[10px] uppercase tracking-wider text-[#4b5563]">
                {levelMeta.examName}
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href={isPro && entitlement.isDemoMode ? '/app?plan=pro' : '/app'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#d6d2c7] bg-white px-3 py-1.5 text-xs font-semibold text-[#14191f] hover:bg-[#eeece5] transition"
            >
              <Briefcase className="h-3.5 w-3.5 text-[#0d5c55]" />
              <span className="hidden sm:inline">Switch to Executive Business</span>
              <span className="sm:hidden">Business</span>
            </Link>

            <button
              id="cambridge-feedback-btn"
              type="button"
              onClick={() => setFeedbackOpen(true)}
              title="Send Beta Feedback"
              className="inline-flex items-center gap-1 rounded-lg border border-[#d6d2c7] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0d5c55] hover:bg-[#e6f2f0] transition"
            >
              <MessageSquareHeart className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Feedback</span>
            </button>

            {entitlement.trial?.active ? (
              <Link
                id="cambridge-trial-badge"
                href="/trial"
                title={`Private Beta Pass (${entitlement.trial.code}) — ${entitlement.trial.daysRemaining} days left`}
                className="inline-flex items-center gap-1 rounded-lg bg-[#0d5c55] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#094540]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Beta · {entitlement.trial.daysRemaining}d
              </Link>
            ) : entitlement.isDemoMode && !entitlement.supabaseConfigured ? (
              <Link
                href={isPro ? `/cambridge?level=${level}&plan=free` : `/cambridge?level=${level}&plan=pro`}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                  isPro
                    ? 'bg-[#14191f] text-white'
                    : 'border border-amber-300 bg-[#fef6e4] text-[#a16207]'
                }`}
              >
                <Crown className="h-3.5 w-3.5" />
                {isPro ? 'Pass Active' : 'Free → Unlock Pass'}
              </Link>
            ) : !isPro ? (
              <Link
                href="/pricing"
                className="inline-flex items-center gap-1 rounded-lg bg-[#0d5c55] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#094540]"
              >
                €49 Exam Pass
              </Link>
            ) : null}
          </div>
        </div>

        {/* Cambridge Level Switcher Bar */}
        <div className="border-t border-[#e6e3da] bg-white px-4 py-2.5 sm:px-6">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['A2', 'B1', 'B2', 'C1'] as CambridgeLevel[]).map((lvl) => (
                <button
                  key={lvl}
                  id={`cambridge-level-${lvl}`}
                  type="button"
                  onClick={() => setLevel(lvl)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                    level === lvl
                      ? 'bg-[#0d5c55] text-white shadow-xs'
                      : 'bg-[#f6f5f1] text-[#374151] hover:bg-[#eeece5]'
                  }`}
                >
                  {curriculum.levels[lvl].examName}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 text-xs">
              <div className="flex items-center gap-1.5 text-[#4b5563]">
                <CalendarClock className="h-3.5 w-3.5 text-[#0d5c55]" />
                <span className="hidden sm:inline">Exam Date:</span>
                <input
                  type="date"
                  aria-label="Target Cambridge Exam Date"
                  value={examDate}
                  onChange={(e) => {
                    setExamDate(e.target.value);
                    saveCambridgePrefs(e.target.value, latestScaleScore);
                  }}
                  className="rounded border border-[#d6d2c7] bg-[#faf9f6] px-2 py-1 font-mono text-[11px] text-[#14191f]"
                />
                {daysUntilExam !== null && (
                  <span className="rounded bg-[#e6f2f0] px-2 py-0.5 font-mono text-[11px] font-bold text-[#0d5c55]">
                    {daysUntilExam}d left
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-8 sm:px-6">
        {/* Level Overview & Paper Tabs */}
        <div className="paper-card flex flex-col justify-between gap-5 rounded-2xl p-6 md:flex-row md:items-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0d5c55]">
              <span>Cambridge English Qualifications</span>
              <span>·</span>
              <span>Target Scale: {levelMeta.scaleRange}</span>
            </div>
            <h1 className="font-editorial text-2xl font-semibold text-[#14191f] sm:text-3xl">
              {levelMeta.examName} Exam Trainer
            </h1>
            <p className="max-w-xl text-xs leading-relaxed text-[#4b5563]">{levelMeta.tagline}</p>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="rounded-xl border border-[#e6e3da] bg-[#faf9f6] px-4 py-3 text-center">
              <div className="font-mono text-[10px] font-semibold uppercase text-[#6b7280]">
                Est. Cambridge Scale
              </div>
              <div className="font-mono text-2xl font-bold text-[#0d5c55]">
                {latestScaleScore ?? '—'}
              </div>
              <div className="text-[10px] text-[#4b5563]">Pass: {levelMeta.passScore}+</div>
            </div>
          </div>
        </div>

        {/* 3 Official Paper Tabs */}
        <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#d6d2c7] bg-white p-1.5 text-xs">
          {(
            [
              { id: 'uoe' as PaperTab, label: 'Use of English', sub: 'Cloze · Word Formation · Transformations', Icon: BookOpenCheck },
              { id: 'writing' as PaperTab, label: 'AI Writing Examiner', sub: 'Official 0–5 Band Rubric', Icon: PenTool },
              { id: 'speaking' as PaperTab, label: 'AI Speaking Examiner', sub: 'Timed Parts 1–4 Mock Exam', Icon: Mic },
            ]
          ).map(({ id, label, sub, Icon }) => (
            <button
              key={id}
              id={`cambridge-tab-${id}`}
              type="button"
              onClick={() => setPaper(id)}
              className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-left transition ${
                paper === id
                  ? 'bg-[#0d5c55] text-white shadow-xs'
                  : 'text-[#374151] hover:bg-[#f6f5f1]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <div>
                <div className="font-semibold leading-tight">{label}</div>
                <div className={`hidden text-[10px] sm:block ${paper === id ? 'text-teal-100' : 'text-[#6b7280]'}`}>
                  {sub}
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* PAPER 1: USE OF ENGLISH */}
        {paper === 'uoe' && (
          <div className="grid gap-4 md:grid-cols-2">
            {levelUoe.map((item, idx) => {
              const userVal = uoeInputs[item.id] || '';
              const isChecked = Boolean(uoeChecked[item.id]);
              const isCorrect =
                isChecked &&
                item.acceptedAnswers.some(
                  (a) => a.toLowerCase().trim() === userVal.toLowerCase().trim()
                );

              return (
                <div key={item.id} className="paper-card rounded-2xl p-5 space-y-3.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="rounded bg-[#e6f2f0] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#0d5c55]">
                      Task {idx + 1} · {item.type.replace('-', ' ')}
                    </span>
                    {item.keyword && !item.locked && (
                      <span className="rounded bg-[#14191f] px-2 py-0.5 font-mono text-[11px] font-bold tracking-wider text-white">
                        {item.keyword}
                      </span>
                    )}
                  </div>

                  <div className="text-[11px] font-medium text-[#6b7280]">{item.prompt}</div>

                  {item.locked ? (
                    <div className="space-y-3 rounded-xl border border-amber-200 bg-[#fef6e4]/70 p-4">
                      <div className="flex items-center gap-2 font-semibold text-[#a16207]">
                        <Lock className="h-4 w-4" />
                        Unlocked on the €49 3-Month Exam Pass or Executive Pro
                      </div>
                      <Link
                        href="/pricing"
                        className="inline-flex items-center gap-1 font-semibold text-[#0d5c55] underline"
                      >
                        Unlock full {levelMeta.examName} bank →
                      </Link>
                    </div>
                  ) : (
                    <>
                      <p className="rounded-xl border border-[#e6e3da] bg-[#faf9f6] p-3.5 text-sm font-medium leading-relaxed text-[#14191f]">
                        {item.sentence}
                      </p>

                      {item.options ? (
                        <div className="grid grid-cols-2 gap-2">
                          {item.options.map((opt) => {
                            const chosen = userVal === opt;
                            const rightOpt = item.acceptedAnswers.includes(opt);
                            let cls =
                              'border-[#d6d2c7] bg-white text-[#14191f] hover:border-[#0d5c55]';
                            if (isChecked) {
                              if (rightOpt) cls = 'border-[#0d5c55] bg-[#0d5c55] text-white font-semibold';
                              else if (chosen) cls = 'border-rose-400 bg-rose-50 text-rose-900';
                            } else if (chosen) {
                              cls = 'border-[#0d5c55] bg-[#e6f2f0] font-semibold text-[#094540]';
                            }
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => {
                                  setUoeInputs((p) => ({ ...p, [item.id]: opt }));
                                  setUoeChecked((p) => ({ ...p, [item.id]: true }));
                                }}
                                className={`rounded-lg border px-3 py-2 text-left transition ${cls}`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={userVal}
                            onChange={(e) => {
                              setUoeInputs((p) => ({ ...p, [item.id]: e.target.value }));
                              setUoeChecked((p) => ({ ...p, [item.id]: false }));
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') setUoeChecked((p) => ({ ...p, [item.id]: true }));
                            }}
                            placeholder="Type your exact answer…"
                            className="flex-1 rounded-lg border border-[#d6d2c7] bg-[#faf9f6] px-3 py-2 text-xs text-[#14191f] focus:border-[#0d5c55] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setUoeChecked((p) => ({ ...p, [item.id]: true }))}
                            className="rounded-lg bg-[#0d5c55] px-3.5 py-2 font-semibold text-white hover:bg-[#094540]"
                          >
                            Check
                          </button>
                        </div>
                      )}

                      {isChecked && (
                        <div
                          className={`space-y-1.5 rounded-xl border p-3 ${
                            isCorrect
                              ? 'border-[#0d5c55]/30 bg-[#e6f2f0] text-[#094540]'
                              : 'border-rose-300 bg-rose-50 text-rose-950'
                          }`}
                        >
                          <div className="font-bold">
                            {isCorrect
                              ? '✓ Correct (Full Cambridge Marks)'
                              : `Expected answer: "${item.acceptedAnswers[0]}"`}
                          </div>
                          <div>{item.explanation}</div>
                          <div className="text-[11px] opacity-90">
                            <strong>Czech Trap:</strong> {item.czechTrap}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* PAPER 2: AI WRITING EXAMINER */}
        {paper === 'writing' && activeWriting && (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="paper-card rounded-2xl p-6 space-y-4 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e6e3da] pb-3">
                <span className="font-mono text-xs font-bold uppercase text-[#0d5c55]">
                  {activeWriting.taskType}
                </span>
                <select
                  value={selectedWritingId}
                  onChange={(e) => {
                    setSelectedWritingId(e.target.value);
                    setWritingGrade(null);
                  }}
                  className="rounded-lg border border-[#d6d2c7] bg-[#faf9f6] px-2.5 py-1.5 text-xs font-medium text-[#14191f]"
                >
                  {levelWriting.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.locked ? '🔒 ' : ''}
                      {t.taskType}: {t.title}
                    </option>
                  ))}
                </select>
              </div>

              <h2 className="font-editorial text-xl font-semibold text-[#14191f]">
                {activeWriting.title}
              </h2>
              <p className="text-xs leading-relaxed text-[#374151]">{activeWriting.prompt}</p>
              <ul className="space-y-1 rounded-xl border border-[#e6e3da] bg-[#faf9f6] p-3.5 text-xs text-[#374151]">
                {activeWriting.bulletPoints.map((bp) => (
                  <li key={bp} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0d5c55]" />
                    <span>{bp}</span>
                  </li>
                ))}
              </ul>

              {activeWriting.locked ? (
                <div className="rounded-xl border border-amber-200 bg-[#fef6e4] p-5 text-center space-y-2.5">
                  <div className="text-xs font-bold text-[#a16207]">
                    Additional writing tasks unlock with the €49 3-Month Exam Pass or Executive Pro.
                  </div>
                  <Link
                    href="/pricing"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0d5c55] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Unlock All Writing Tasks
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#14191f]">Your Exam Response</span>
                    <span
                      className={`font-mono font-semibold ${
                        essayWordCount >= activeWriting.minWords && essayWordCount <= activeWriting.maxWords
                          ? 'text-[#0d5c55]'
                          : 'text-[#6b7280]'
                      }`}
                    >
                      {essayWordCount} words (Target: {activeWriting.minWords}–{activeWriting.maxWords})
                    </span>
                  </div>
                  <textarea
                    id="cambridge-writing-input"
                    rows={10}
                    value={essayText}
                    onChange={(e) => setEssayText(e.target.value)}
                    placeholder={`Write your ${levelMeta.examName} ${activeWriting.taskType.toLowerCase()} here…`}
                    className="w-full rounded-xl border border-[#d6d2c7] bg-[#faf9f6] p-4 text-xs leading-relaxed text-[#14191f] focus:border-[#0d5c55] focus:outline-none"
                  />

                  {writingError && (
                    <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
                      {writingError}
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEssayText('');
                        setWritingGrade(null);
                      }}
                      className="rounded-xl border border-[#d6d2c7] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#4b5563]"
                    >
                      Clear
                    </button>
                    <button
                      id="cambridge-writing-submit"
                      type="button"
                      disabled={gradingWriting || essayText.trim().length < 15}
                      onClick={submitWriting}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#0d5c55] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#094540] disabled:opacity-50"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      {gradingWriting ? 'Examiner Grading…' : 'Grade with Cambridge Rubric'}
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Official 0-5 Band Report */}
            <div id="cambridge-writing-report" className="paper-card rounded-2xl p-6 space-y-4 lg:col-span-5">
              <div className="flex items-center justify-between border-b border-[#e6e3da] pb-3">
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#0d5c55]">
                  Official 0–5 Band Assessment
                </span>
                {writingGrade && (
                  <span className="rounded bg-[#e6f2f0] px-2 py-0.5 font-mono text-[10px] font-bold text-[#0d5c55]">
                    {writingGrade.passVerdict}
                  </span>
                )}
              </div>

              {!writingGrade ? (
                <div className="rounded-xl border border-dashed border-[#d6d2c7] bg-[#faf9f6] p-6 text-center text-xs text-[#6b7280]">
                  Submit your writing on the left to receive scores across Content, Communicative Achievement, Organisation, and Language (0–5 each), plus a Band 5 model rewrite.
                </div>
              ) : (
                <div className="space-y-4 text-xs">
                  <div className="flex items-center justify-between rounded-xl border border-[#0d5c55]/25 bg-[#e6f2f0] px-4 py-3">
                    <div>
                      <div className="font-mono text-[10px] font-semibold uppercase text-[#0d5c55]">
                        Estimated Cambridge Scale
                      </div>
                      <div className="font-mono text-2xl font-bold text-[#14191f]">
                        {writingGrade.estimatedScaleScore}
                      </div>
                    </div>
                    <div className="text-right font-mono">
                      <div className="text-lg font-bold text-[#0d5c55]">{writingGrade.totalOutOf20} / 20</div>
                      <div className="text-[10px] text-[#374151]">Band Total</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {[
                      ['Content', writingGrade.content],
                      ['Comm. Achievement', writingGrade.communicativeAchievement],
                      ['Organisation', writingGrade.organisation],
                      ['Language', writingGrade.language],
                    ].map(([label, score]) => (
                      <div key={String(label)} className="rounded-lg border border-[#e6e3da] bg-[#faf9f6] p-2.5">
                        <div className="text-[10px] text-[#6b7280]">{label}</div>
                        <div className="font-mono text-base font-bold text-[#14191f]">{score} / 5</div>
                      </div>
                    ))}
                  </div>

                  {writingGrade.czenglishIssues.length > 0 && (
                    <div className="space-y-1 rounded-xl border border-amber-200 bg-amber-50/70 p-3">
                      <div className="font-mono text-[10px] font-bold uppercase text-amber-900">
                        Examiner Corrections
                      </div>
                      {writingGrade.czenglishIssues.map((issue) => (
                        <div key={issue} className="flex items-start gap-1.5 text-amber-950">
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                          <span>{issue}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="space-y-1.5 rounded-xl border border-[#0d5c55]/25 bg-[#e6f2f0]/50 p-3.5">
                    <div className="font-mono text-[10px] font-bold uppercase text-[#0d5c55]">
                      Band 5 Model Rewrite
                    </div>
                    <p className="whitespace-pre-wrap leading-relaxed text-[#14191f]">
                      {writingGrade.band5Rewrite}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* PAPER 3: AI SPEAKING EXAMINER */}
        {paper === 'speaking' && activeSpeaking && (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="paper-card rounded-2xl p-6 space-y-4 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e6e3da] pb-3">
                <span className="font-mono text-xs font-bold uppercase text-[#0d5c55]">
                  {activeSpeaking.partLabel}
                </span>
                <div className="flex items-center gap-2">
                  <select
                    value={selectedSpeakingId}
                    onChange={(e) => {
                      setSelectedSpeakingId(e.target.value);
                      const next = levelSpeaking.find((s) => s.id === e.target.value);
                      setSpeakTimer(next?.speakSeconds || 60);
                      setTimerRunning(false);
                      setSpeakingGrade(null);
                    }}
                    className="rounded-lg border border-[#d6d2c7] bg-[#faf9f6] px-2.5 py-1.5 text-xs font-medium"
                  >
                    {levelSpeaking.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.locked ? '🔒 ' : ''}
                        {s.partLabel}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="rounded-xl border border-[#0d5c55]/25 bg-[#e6f2f0]/60 p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold uppercase text-[#0d5c55]">
                    Examiner Prompt
                  </span>
                  <button
                    type="button"
                    onClick={() => speakText(activeSpeaking.examinerPrompt)}
                    className="inline-flex items-center gap-1 rounded bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0d5c55]"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Hear Examiner
                  </button>
                </div>
                <p className="font-editorial text-lg leading-snug text-[#14191f]">
                  &ldquo;{activeSpeaking.examinerPrompt}&rdquo;
                </p>
                {activeSpeaking.cueCardPoints && (
                  <ul className="space-y-1 pt-1 text-xs text-[#2f4f4b]">
                    {activeSpeaking.cueCardPoints.map((pt) => (
                      <li key={pt}>• {pt}</li>
                    ))}
                  </ul>
                )}
              </div>

              {activeSpeaking.locked ? (
                <div className="rounded-xl border border-amber-200 bg-[#fef6e4] p-5 text-center space-y-2">
                  <div className="text-xs font-bold text-[#a16207]">
                    Unlock all Speaking Parts 1–4 with the €49 Exam Pass or Executive Pro.
                  </div>
                  <Link
                    href="/pricing"
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0d5c55] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Upgrade →
                  </Link>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e6e3da] bg-[#faf9f6] px-4 py-2.5 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-lg font-bold text-[#14191f]">
                        00:{String(speakTimer).padStart(2, '0')}
                      </span>
                      <button
                        type="button"
                        onClick={() => setTimerRunning((r) => !r)}
                        className="rounded-md bg-[#0d5c55] px-2.5 py-1 font-semibold text-white"
                      >
                        {timerRunning ? 'Pause' : 'Start Exam Timer'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTimerRunning(false);
                          setSpeakTimer(activeSpeaking.speakSeconds);
                        }}
                        className="rounded-md bg-[#eeece5] p-1 text-[#374151]"
                        title="Reset Timer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={toggleSpeakingMic}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold text-white ${
                        recording ? 'bg-rose-600' : 'bg-[#14191f]'
                      }`}
                    >
                      <Mic className="h-3.5 w-3.5" />
                      {recording ? 'Stop Dictation' : 'Speak Answer'}
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    {activeSpeaking.targetPhrases.map((tp) => (
                      <button
                        key={tp}
                        type="button"
                        onClick={() => setSpeakingText((prev) => (prev ? `${prev} ${tp}` : tp))}
                        className="rounded-md bg-[#eeece5] px-2.5 py-1 text-[#374151] hover:bg-[#e6f2f0] hover:text-[#0d5c55]"
                      >
                        + &ldquo;{tp}&rdquo;
                      </button>
                    ))}
                  </div>

                  <textarea
                    rows={5}
                    value={speakingText}
                    onChange={(e) => setSpeakingText(e.target.value)}
                    placeholder="Dictate with the microphone or type your spoken exam answer…"
                    className="w-full rounded-xl border border-[#d6d2c7] bg-[#faf9f6] p-3.5 text-xs leading-relaxed text-[#14191f] focus:border-[#0d5c55] focus:outline-none"
                  />

                  {speakingError && (
                    <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
                      {speakingError}
                    </div>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={gradingSpeaking || speakingText.trim().length < 8}
                      onClick={submitSpeaking}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#0d5c55] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#094540] disabled:opacity-50"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      {gradingSpeaking ? 'Assessing…' : 'Submit to Cambridge Examiner'}
                    </button>
                  </div>
                </>
              )}
            </div>

            <div className="paper-card rounded-2xl p-6 space-y-4 lg:col-span-5">
              <div className="border-b border-[#e6e3da] pb-3 font-mono text-xs font-bold uppercase tracking-wider text-[#0d5c55]">
                Speaking Examiner Feedback
              </div>
              {!speakingGrade ? (
                <div className="rounded-xl border border-dashed border-[#d6d2c7] bg-[#faf9f6] p-6 text-center text-xs text-[#6b7280]">
                  Speak or type your answer to receive Cambridge 0–5 scores across Grammar &amp; Vocabulary, Discourse Management, Delivery, and Interactive Communication.
                </div>
              ) : (
                <div className="space-y-4 text-xs">
                  <div className="rounded-xl border border-[#0d5c55]/25 bg-[#e6f2f0] p-3.5">
                    <div className="font-mono text-[10px] font-bold uppercase text-[#0d5c55]">
                      Examiner Follow-Up
                    </div>
                    <p className="mt-1 font-medium text-[#14191f]">&ldquo;{speakingGrade.examinerReply}&rdquo;</p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {[
                      ['Grammar & Vocab', speakingGrade.grammarVocab],
                      ['Discourse Mgmt', speakingGrade.discourseManagement],
                      ['Delivery', speakingGrade.pronunciationDelivery],
                      ['Interaction', speakingGrade.interactiveCommunication],
                    ].map(([lbl, val]) => (
                      <div key={String(lbl)} className="rounded-lg border border-[#e6e3da] bg-[#faf9f6] p-2.5">
                        <div className="text-[10px] text-[#6b7280]">{lbl}</div>
                        <div className="font-mono text-base font-bold text-[#14191f]">{val} / 5</div>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-xl border border-[#0d5c55]/20 bg-[#e6f2f0]/50 p-3.5 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] font-bold uppercase text-[#0d5c55]">
                        Band 5 Sample Answer
                      </span>
                      <button
                        type="button"
                        onClick={() => speakText(speakingGrade.band5Sample)}
                        className="rounded bg-white px-2 py-0.5 text-[10px] font-semibold text-[#0d5c55]"
                      >
                        Listen
                      </button>
                    </div>
                    <p className="italic leading-relaxed text-[#14191f]">
                      &ldquo;{speakingGrade.band5Sample}&rdquo;
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <BetaFeedbackModal
        open={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
        defaultPathway="cambridge"
        entitlement={entitlement}
      />
    </div>
  );
}
