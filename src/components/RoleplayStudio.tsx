'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  BookmarkPlus,
  CheckCircle2,
  Lock,
  Mic,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type {
  AudioAccent,
  CefrLevel,
  CoachingScorecard,
  CustomScenarioItem,
  RoleplayMessage,
  Scenario,
  TrackId,
} from '@/types/curriculum';

interface RoleplayStudioProps {
  track: TrackId;
  trackLabel: string;
  level: CefrLevel;
  accent: AudioAccent;
  scenarios: Scenario[];
  customScenarios: CustomScenarioItem[];
  selectedKey: string;
  onSelectKey: (key: string) => void;
  isPro: boolean;
  demoPlan: string;
  aiTurnsUsed: number;
  aiTurnsLimit: number | null;
  onTurnsUsedChange: (turnsUsed: number) => void;
  onSpeak: (text: string) => void;
  onSavePhrase: (phrase: string, context: string) => void;
  onJumpTab: (tab: 'reading' | 'teleprompter') => void;
  onNotify: (title: string, body: string) => void;
}

interface SpeechRecLike {
  lang: string;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function RoleplayStudio({
  trackLabel,
  level,
  accent,
  scenarios,
  customScenarios,
  selectedKey,
  onSelectKey,
  isPro,
  demoPlan,
  aiTurnsUsed,
  aiTurnsLimit,
  onTurnsUsedChange,
  onSpeak,
  onSavePhrase,
  onJumpTab,
  onNotify,
}: RoleplayStudioProps) {
  const activeCustom = customScenarios.find((c) => c.id === selectedKey);
  const activeBuiltIn = scenarios.find((s) => s.key === selectedKey) || scenarios[0];

  const isLocked = !activeCustom && Boolean(activeBuiltIn?.locked);
  const personaName = activeCustom?.name || activeBuiltIn?.name || 'Executive Counterpart';
  const personaRole = activeCustom?.role || activeBuiltIn?.role || 'Board Stakeholder';
  const personaAvatar = activeCustom?.avatar || activeBuiltIn?.avatar || 'EX';
  const openingText = activeCustom
    ? activeCustom.initialMessage
    : level === 'B1' && activeBuiltIn?.initialMessageB1
      ? activeBuiltIn.initialMessageB1
      : activeBuiltIn?.initialMessage || '';
  const coachingTip = activeCustom
    ? activeCustom.czechTip
    : level === 'B1' && activeBuiltIn?.czechTipB1
      ? activeBuiltIn.czechTipB1
      : activeBuiltIn?.czechTip || '';

  const [messages, setMessages] = useState<RoleplayMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [scorecard, setScorecard] = useState<CoachingScorecard | null>(null);
  const [turnError, setTurnError] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);

  const recRef = useRef<SpeechRecLike | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Reset conversation whenever scenario or level changes
  useEffect(() => {
    setMessages(
      openingText
        ? [{ role: 'assistant', content: openingText, timestamp: new Date().toISOString() }]
        : []
    );
    setScorecard(null);
    setTurnError(null);
    setInput('');
  }, [selectedKey, level, openingText]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, sending]);

  function resetConversation() {
    setMessages(
      openingText
        ? [{ role: 'assistant', content: openingText, timestamp: new Date().toISOString() }]
        : []
    );
    setScorecard(null);
    setTurnError(null);
  }

  async function handleSend() {
    const trimmed = input.trim();
    if (!trimmed || sending || isLocked) return;

    const userMsg: RoleplayMessage = {
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setSending(true);
    setTurnError(null);

    try {
      const res = await fetch('/api/roleplay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenarioKey: activeCustom ? undefined : activeBuiltIn?.key,
          customScenario: activeCustom
            ? {
                name: activeCustom.name,
                role: activeCustom.role,
                initialMessage: activeCustom.initialMessage,
                czechTip: activeCustom.czechTip,
              }
            : undefined,
          trackLabel,
          cefrLevel: level,
          history: messages,
          userMessage: trimmed,
          demoPlan,
          clientTurnsUsed: aiTurnsUsed,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setTurnError(data.error || 'Unable to generate response.');
        return;
      }

      const aiMsg: RoleplayMessage = {
        role: 'assistant',
        content: data.reply,
        timestamp: new Date().toISOString(),
      };
      setMessages([...nextHistory, aiMsg]);
      if (data.scorecard) setScorecard(data.scorecard);
      if (typeof data.turnsUsed === 'number') onTurnsUsedChange(data.turnsUsed);
      onSpeak(data.reply);
    } catch {
      setTurnError('Connection error while contacting the coaching API.');
    } finally {
      setSending(false);
    }
  }

  function toggleVoiceDictation() {
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecLike;
      webkitSpeechRecognition?: new () => SpeechRecLike;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) {
      onNotify('Browser Notice', 'Live speech-to-text works best in Chrome or Edge.');
      return;
    }

    if (recording && recRef.current) {
      recRef.current.stop();
      setRecording(false);
      return;
    }

    const rec = new Ctor();
    rec.lang = accent;
    rec.onresult = (e) => {
      const transcript = e.results[0]?.[0]?.transcript || '';
      if (transcript) setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    rec.onend = () => setRecording(false);
    recRef.current = rec;
    rec.start();
    setRecording(true);
  }

  const turnsRemaining =
    aiTurnsLimit === null ? null : Math.max(0, aiTurnsLimit - aiTurnsUsed);

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col items-start justify-between gap-4 border-b border-[#dddad0] pb-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-editorial text-2xl font-semibold text-[#14191f]">
              AI Boardroom Simulator
            </h2>
            <span className="rounded-md bg-[#e6f2f0] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#0d5c55]">
              {trackLabel}
            </span>
            <span className="rounded-md bg-[#eeece5] px-2 py-0.5 font-mono text-[11px] font-medium text-[#374151]">
              {isPro
                ? 'Unlimited Gemini AI'
                : `${turnsRemaining} / ${aiTurnsLimit} Free AI Turns Left`}
            </span>
          </div>
          <p className="mt-1 text-xs text-[#4b5563]">
            Defend your position in real time. Every turn produces an Executive Coaching Scorecard with a C-suite rewrite.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="sim-scenario-select" className="text-xs font-semibold text-[#374151]">
            Scenario:
          </label>
          <select
            id="sim-scenario-select"
            value={selectedKey}
            onChange={(e) => onSelectKey(e.target.value)}
            className="max-w-xs rounded-lg border border-[#d6d2c7] bg-white px-3 py-2 text-xs font-medium text-[#14191f] focus:border-[#0d5c55] focus:outline-none sm:max-w-sm"
          >
            {customScenarios.map((c, i) => (
              <option key={c.id} value={c.id}>
                ★ Custom {i + 1}: {c.title} ({c.name})
              </option>
            ))}
            {scenarios.map((s, i) => (
              <option key={s.key} value={s.key}>
                {s.locked ? '🔒 ' : ''}
                {i + 1}. {s.name} — {s.role}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Interactive Conversation */}
        <div className="paper-card flex h-[540px] flex-col rounded-2xl lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#e6e3da] bg-[#faf9f6] px-5 py-3.5 rounded-t-2xl">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0d5c55] font-mono text-xs font-bold text-white">
                {personaAvatar}
              </div>
              <div>
                <div className="text-sm font-bold text-[#14191f]">{personaName}</div>
                <div className="text-[11px] text-[#4b5563]">{personaRole}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={resetConversation}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#4b5563] hover:bg-[#eeece5] hover:text-[#14191f] transition"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>

          {isLocked ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#fef6e4] text-[#a16207]">
                <Lock className="h-5 w-5" />
              </div>
              <div className="max-w-sm space-y-1.5">
                <h3 className="font-editorial text-xl font-semibold text-[#14191f]">
                  Executive Pro Scenario
                </h3>
                <p className="text-xs leading-relaxed text-[#4b5563]">
                  Module 1 in each sector is unlocked free. Upgrade to Executive Pro to practice all 30 boardroom simulations with unlimited Gemini AI coaching.
                </p>
              </div>
              <Link
                href="/pricing"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0d5c55] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#094540] transition"
              >
                Unlock All 30 Scenarios
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <>
              <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto bg-[#f6f5f1]/60 p-5 text-xs">
                {messages.map((m, idx) => (
                  <div
                    key={`${m.timestamp}-${idx}`}
                    className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] space-y-1.5 rounded-2xl p-3.5 ${
                        m.role === 'user'
                          ? 'bg-[#0d5c55] text-white'
                          : 'border border-[#e2dfd5] bg-white text-[#14191f] shadow-xs'
                      }`}
                    >
                      <div
                        className={`flex items-center justify-between gap-3 text-[11px] font-semibold ${
                          m.role === 'user' ? 'text-teal-100' : 'text-[#4b5563]'
                        }`}
                      >
                        <span>{m.role === 'user' ? 'You' : personaName}</span>
                        {m.role === 'assistant' && (
                          <button
                            type="button"
                            onClick={() => onSpeak(m.content)}
                            className="inline-flex items-center gap-1 text-[#0d5c55] hover:underline"
                          >
                            <Volume2 className="h-3 w-3" />
                            Listen
                          </button>
                        )}
                      </div>
                      <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
                    </div>
                  </div>
                ))}

                {sending && (
                  <div className="flex justify-start">
                    <div className="rounded-2xl border border-[#e2dfd5] bg-white px-4 py-3 text-xs text-[#4b5563]">
                      {personaName} is reviewing your argument and grading executive register…
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2.5 border-t border-[#e6e3da] bg-white p-3.5 rounded-b-2xl">
                {turnError && (
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] text-amber-950">
                    <span>{turnError}</span>
                    <Link href="/pricing" className="shrink-0 font-semibold text-[#0d5c55] underline">
                      Upgrade
                    </Link>
                  </div>
                )}

                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 text-[11px]">
                  <span className="font-semibold text-[#6b7280] whitespace-nowrap">Softeners:</span>
                  {[
                    'I see the merit in your numbers; however, cutting investment now jeopardizes Q4 deliverables.',
                    'If we look at the underlying unit economics, this achieves full payback within 12 months.',
                  ].map((opener) => (
                    <button
                      key={opener}
                      type="button"
                      onClick={() => setInput(opener)}
                      className="whitespace-nowrap rounded-md bg-[#eeece5] px-2.5 py-1 text-[#374151] hover:bg-[#e6f2f0] hover:text-[#0d5c55] transition"
                    >
                      &ldquo;{opener.slice(0, 34)}…&rdquo;
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleVoiceDictation}
                    title="Dictate response (Chrome/Edge)"
                    className={`rounded-lg border p-2.5 transition ${
                      recording
                        ? 'border-rose-500 bg-rose-50 text-rose-700'
                        : 'border-[#d6d2c7] bg-[#faf9f6] text-[#0d5c55] hover:bg-[#e6f2f0]'
                    }`}
                  >
                    <Mic className="h-4 w-4" />
                  </button>
                  <input
                    id="ai-roleplay-input"
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSend();
                    }}
                    placeholder={
                      recording
                        ? 'Listening in English…'
                        : 'Type your boardroom response or click mic to speak…'
                    }
                    className="flex-1 rounded-lg border border-[#d6d2c7] bg-[#faf9f6] px-3.5 py-2 text-xs text-[#14191f] focus:border-[#0d5c55] focus:outline-none"
                  />
                  <button
                    id="ai-roleplay-send"
                    type="button"
                    onClick={handleSend}
                    disabled={sending || !input.trim()}
                    className="inline-flex items-center justify-center rounded-lg bg-[#0d5c55] p-2.5 text-white hover:bg-[#094540] disabled:opacity-50 transition"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Right: Live Executive Coaching Scorecard & Strategy */}
        <div className="space-y-4 lg:col-span-5">
          {/* Coaching Scorecard */}
          <div id="coaching-scorecard-card" className="paper-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#e6e3da] pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#0d5c55]" />
                <span className="text-xs font-bold uppercase tracking-wider text-[#14191f]">
                  Executive Coaching Scorecard
                </span>
              </div>
              {scorecard && (
                <span className="rounded-md bg-[#e6f2f0] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#0d5c55]">
                  {scorecard.provider === 'gemini' ? 'Gemini AI' : 'Smart Coach'}
                </span>
              )}
            </div>

            {!scorecard ? (
              <div className="rounded-xl border border-dashed border-[#d6d2c7] bg-[#faf9f6] p-5 text-center space-y-1.5">
                <div className="text-xs font-bold text-[#14191f]">Ready to grade your next turn</div>
                <p className="text-[11px] leading-relaxed text-[#4b5563]">
                  Send a reply to {personaName} to receive live scores on Diplomacy, Clarity, Executive Register, Czenglish trap checks, and a C-suite rewrite.
                </p>
              </div>
            ) : (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-4 gap-2 text-center">
                  {[
                    { label: 'Overall', val: scorecard.overallScore, highlight: true },
                    { label: 'Diplomacy', val: scorecard.diplomacyScore },
                    { label: 'Clarity', val: scorecard.clarityScore },
                    { label: 'Register', val: scorecard.executiveRegisterScore },
                  ].map((m) => (
                    <div
                      key={m.label}
                      className={`rounded-xl border p-2.5 ${
                        m.highlight
                          ? 'border-[#0d5c55]/30 bg-[#e6f2f0]'
                          : 'border-[#e6e3da] bg-[#faf9f6]'
                      }`}
                    >
                      <div className="font-mono text-lg font-bold text-[#14191f]">{m.val}</div>
                      <div className="text-[10px] font-medium text-[#4b5563]">{m.label}</div>
                    </div>
                  ))}
                </div>

                {scorecard.strengths.length > 0 && (
                  <div className="space-y-1">
                    <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0d5c55]">
                      Strengths
                    </div>
                    {scorecard.strengths.map((s) => (
                      <div key={s} className="flex items-start gap-1.5 text-[#374151]">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0d5c55]" />
                        <span>{s}</span>
                      </div>
                    ))}
                  </div>
                )}

                {scorecard.czenglishTraps.length > 0 && (
                  <div className="space-y-1 rounded-xl border border-amber-200 bg-amber-50/70 p-3">
                    <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-amber-900">
                      Traps &amp; Improvements
                    </div>
                    {scorecard.czenglishTraps.map((t) => (
                      <div key={t} className="flex items-start gap-1.5 text-amber-950">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                        <span>{t}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-2 rounded-xl border border-[#0d5c55]/25 bg-[#e6f2f0]/60 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0d5c55]">
                      C-Suite Rewrite
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSpeak(scorecard.cSuiteRewrite)}
                        className="rounded bg-white px-2 py-0.5 text-[10px] font-semibold text-[#0d5c55] border border-[#0d5c55]/20 hover:bg-[#faf9f6]"
                      >
                        Listen
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onSavePhrase(scorecard.cSuiteRewrite.slice(0, 120), `Rewrite for ${personaName}`)
                        }
                        className="inline-flex items-center gap-1 rounded bg-[#0d5c55] px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-[#094540]"
                      >
                        <BookmarkPlus className="h-3 w-3" />
                        Save
                      </button>
                    </div>
                  </div>
                  <p className="italic leading-relaxed text-[#14191f]">
                    &ldquo;{scorecard.cSuiteRewrite}&rdquo;
                  </p>
                </div>

                <div className="text-[11px] text-[#4b5563]">
                  <strong className="text-[#14191f]">Next Turn Tip:</strong> {scorecard.tacticalNextTip}
                </div>
              </div>
            )}
          </div>

          {/* Speaking Strategy + Workflow Links */}
          <div className="paper-card rounded-2xl p-5 space-y-3 text-xs">
            <div className="font-bold text-[#14191f]">Tactical Guidance</div>
            <p className="leading-relaxed text-[#4b5563]">{coachingTip}</p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => onJumpTab('reading')}
                className="rounded-lg border border-[#d6d2c7] bg-[#faf9f6] px-3 py-2 text-left font-semibold text-[#14191f] hover:bg-[#eeece5] transition"
              >
                ← Linked Briefing
              </button>
              <button
                type="button"
                onClick={() => onJumpTab('teleprompter')}
                className="rounded-lg bg-[#14191f] px-3 py-2 text-left font-semibold text-white hover:bg-[#27303a] transition"
              >
                Rehearse Pitch →
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
