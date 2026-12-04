'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  BookmarkPlus,
  Briefcase,
  Calendar,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  Crown,
  Factory,
  GraduationCap,
  KeyRound,
  Landmark,
  Lock,
  LogOut,
  Mail,
  MessageSquareHeart,
  Mic,
  Pause,
  Pencil,
  Play,
  Presentation,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  User,
  Volume2,
} from 'lucide-react';
import { BetaFeedbackModal } from './BetaFeedbackModal';
import { DemoInquiryModal } from './DemoInquiryModal';
import { EmailClinic } from './EmailClinic';
import { RoleplayStudio } from './RoleplayStudio';
import { SrsWordBank } from './SrsWordBank';
import { FREE_LIMITS, isProPlan } from '@/lib/entitlements';
import { countDueWords } from '@/lib/srs';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import type {
  AudioAccent,
  CefrLevel,
  CustomScenarioItem,
  GatedCurriculumPayload,
  GlossaryEntry,
  SrsWord,
  TrackId,
  UserEntitlementContext,
} from '@/types/curriculum';

type TabId =
  | 'dashboard'
  | 'reading'
  | 'roleplay'
  | 'email'
  | 'teleprompter'
  | 'grammar'
  | 'vocab'
  | 'workshop'
  | 'custom';

interface ExecuSpeakAppProps {
  curriculum: GatedCurriculumPayload;
  entitlement: UserEntitlementContext;
}

const WORDS_KEY = 'execuspeak_v2_srs_words';
const SCENARIOS_KEY = 'execuspeak_v2_custom_scenarios';
const PROGRESS_KEY = 'execuspeak_v2_progress';
const PREFS_KEY = 'execuspeak_v2_prefs';

interface LocalProgress {
  briefingsRead: string[];
  quizBestByTrack: Partial<Record<TrackId, number>>;
  aiTurnsUsed: number;
}

export function ExecuSpeakApp({ curriculum, entitlement }: ExecuSpeakAppProps) {
  const isPro = isProPlan(entitlement.plan);

  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [track, setTrack] = useState<TrackId>('ecommerce');
  const [level, setLevel] = useState<CefrLevel>('C1');
  const [accent, setAccent] = useState<AudioAccent>('en-GB');
  const [audioRate, setAudioRate] = useState(0.95);
  const [audioVolume, setAudioVolume] = useState(1);
  const [speechPaused, setSpeechPaused] = useState(false);

  const [words, setWords] = useState<SrsWord[]>(curriculum.starterVocab);
  const [customScenarios, setCustomScenarios] = useState<CustomScenarioItem[]>([]);
  const [progress, setProgress] = useState<LocalProgress>({
    briefingsRead: [],
    quizBestByTrack: {},
    aiTurnsUsed: entitlement.aiTurnsUsed,
  });

  // Track-scoped selection state
  const trackBriefings = useMemo(
    () => curriculum.briefings.filter((b) => b.track === track),
    [curriculum.briefings, track]
  );
  const trackScenarios = useMemo(
    () => curriculum.scenarios.filter((s) => s.track === track),
    [curriculum.scenarios, track]
  );
  const trackPitches = useMemo(
    () => curriculum.pitches.filter((p) => p.track === track),
    [curriculum.pitches, track]
  );
  const trackQuizzes = useMemo(
    () => curriculum.quizzes.filter((q) => q.track === track),
    [curriculum.quizzes, track]
  );
  const trackDebates = useMemo(
    () => curriculum.debates.filter((d) => d.track === track),
    [curriculum.debates, track]
  );
  const trackShootouts = useMemo(
    () => curriculum.shootouts.filter((s) => s.track === track),
    [curriculum.shootouts, track]
  );

  const [selectedBriefingKey, setSelectedBriefingKey] = useState(trackBriefings[0]?.key || '');
  const [selectedScenarioKey, setSelectedScenarioKey] = useState(trackScenarios[0]?.key || '');
  const [selectedPitchKey, setSelectedPitchKey] = useState(trackPitches[0]?.key || '');

  // Briefing Inspector & Read Aloud state
  const [inspectedWord, setInspectedWord] = useState<{
    phrase: string;
    phonetic: string;
    czech: string;
    trap: string;
    example: string;
    category: string;
  } | null>(null);
  const [readRecording, setReadRecording] = useState(false);
  const [matchedIndices, setMatchedIndices] = useState<Set<number>>(new Set());
  const readRecRef = useRef<{ stop: () => void } | null>(null);

  // Teleprompter state
  const [pitchText, setPitchText] = useState('');
  const [prompterSpeed, setPrompterSpeed] = useState(2);
  const [prompterScrolling, setPrompterScrolling] = useState(false);
  const [recordingPitch, setRecordingPitch] = useState(false);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const prompterRef = useRef<HTMLDivElement | null>(null);
  const mediaRecRef = useRef<MediaRecorder | null>(null);

  // Grammar filter & answered drills
  const [grammarFilter, setGrammarFilter] = useState('all');
  const [grammarAnswers, setGrammarAnswers] = useState<Record<string, number>>({});

  // Workshop state
  const [debateIdx, setDebateIdx] = useState(0);
  const [debateSeconds, setDebateSeconds] = useState(300);
  const [debateRunning, setDebateRunning] = useState(false);
  const [shootoutIdx, setShootoutIdx] = useState(0);
  const [shootoutRevealed, setShootoutRevealed] = useState(false);

  // Custom Scenario Builder & 1-Click AI Meeting Prep state
  const [editingScenarioId, setEditingScenarioId] = useState<string | null>(null);
  const [prepNotes, setPrepNotes] = useState('');
  const [generatingPrep, setGeneratingPrep] = useState(false);
  const [csTitle, setCsTitle] = useState('');
  const [csName, setCsName] = useState('');
  const [csRole, setCsRole] = useState('');
  const [csOpening, setCsOpening] = useState('');
  const [csFollowup, setCsFollowup] = useState('');
  const [csTip, setCsTip] = useState('');
  const [csPitch, setCsPitch] = useState('');

  // UI chrome
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<'nav' | 'track' | 'controls' | 'account' | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const [toast, setToast] = useState<{ title: string; body: string } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!openMenu) return;
    function handleOutsideClick(e: MouseEvent) {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpenMenu(null);
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenu]);

  function notify(title: string, body: string) {
    setToast({ title, body });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3200);
  }

  function scheduleCloudSync(payload: {
    words?: SrsWord[];
    customScenarios?: CustomScenarioItem[];
    progress?: LocalProgress;
  }) {
    if (!entitlement.userId) return;
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(() => {
      fetch('/api/user/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }).catch(() => {});
    }, 600);
  }

  // Hydrate persisted browser state + Supabase cloud state on mount
  useEffect(() => {
    try {
      const savedPrefs = localStorage.getItem(PREFS_KEY);
      if (savedPrefs) {
        const p = JSON.parse(savedPrefs);
        if (p.track && curriculum.tracks[p.track as TrackId]) setTrack(p.track);
        if (p.level === 'B1' || p.level === 'C1') setLevel(p.level);
        if (p.accent === 'en-GB' || p.accent === 'en-US') setAccent(p.accent);
      }
      const savedWords = localStorage.getItem(WORDS_KEY);
      if (savedWords) {
        const parsed = JSON.parse(savedWords);
        if (Array.isArray(parsed) && parsed.length > 0) setWords(parsed);
      }
      const savedScenarios = localStorage.getItem(SCENARIOS_KEY);
      if (savedScenarios) {
        const parsed = JSON.parse(savedScenarios);
        if (Array.isArray(parsed)) setCustomScenarios(parsed);
      }
      const savedProg = localStorage.getItem(PROGRESS_KEY);
      if (savedProg) {
        const parsed = JSON.parse(savedProg);
        setProgress({
          briefingsRead: Array.isArray(parsed.briefingsRead) ? parsed.briefingsRead : [],
          quizBestByTrack: parsed.quizBestByTrack || {},
          aiTurnsUsed:
            entitlement.userId !== null
              ? entitlement.aiTurnsUsed
              : typeof parsed.aiTurnsUsed === 'number'
                ? parsed.aiTurnsUsed
                : 0,
        });
      }
    } catch {
      // Ignore malformed localStorage
    }

    if (entitlement.userId) {
      fetch('/api/user/sync')
        .then((r) => r.json())
        .then((data) => {
          if (!data?.synced) return;
          if (Array.isArray(data.words) && data.words.length > 0) {
            setWords(data.words);
            try {
              localStorage.setItem(WORDS_KEY, JSON.stringify(data.words));
            } catch {}
          }
          if (Array.isArray(data.customScenarios)) {
            setCustomScenarios(data.customScenarios);
            try {
              localStorage.setItem(SCENARIOS_KEY, JSON.stringify(data.customScenarios));
            } catch {}
          }
          if (data.progress) {
            setProgress((prev) => ({
              ...prev,
              briefingsRead: data.progress.briefingsRead || prev.briefingsRead,
              quizBestByTrack: data.progress.quizBestByTrack || prev.quizBestByTrack,
            }));
          }
        })
        .catch(() => {});
    }
  }, [curriculum.tracks, entitlement.aiTurnsUsed, entitlement.userId]);

  function persistWords(next: SrsWord[]) {
    setWords(next);
    try {
      localStorage.setItem(WORDS_KEY, JSON.stringify(next));
    } catch {}
    scheduleCloudSync({ words: next });
  }

  function persistScenarios(next: CustomScenarioItem[]) {
    setCustomScenarios(next);
    try {
      localStorage.setItem(SCENARIOS_KEY, JSON.stringify(next));
    } catch {}
    scheduleCloudSync({ customScenarios: next });
  }

  function persistProgress(next: LocalProgress) {
    setProgress(next);
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
    } catch {}
    scheduleCloudSync({ progress: next });
  }

  function savePrefs(nextTrack: TrackId, nextLevel: CefrLevel, nextAccent: AudioAccent) {
    try {
      localStorage.setItem(
        PREFS_KEY,
        JSON.stringify({ track: nextTrack, level: nextLevel, accent: nextAccent })
      );
    } catch {}
  }

  // Keep selections valid when switching track
  useEffect(() => {
    setSelectedBriefingKey(trackBriefings[0]?.key || '');
    setSelectedScenarioKey(trackScenarios[0]?.key || '');
    setSelectedPitchKey(trackPitches[0]?.key || '');
    setDebateIdx(0);
    setShootoutIdx(0);
    setShootoutRevealed(false);
    setMatchedIndices(new Set());
  }, [track, trackBriefings, trackScenarios, trackPitches]);

  // Active Briefing & default inspected glossary term
  const activeBriefing =
    trackBriefings.find((b) => b.key === selectedBriefingKey) || trackBriefings[0];

  const briefingText = activeBriefing
    ? level === 'B1' && activeBriefing.textB1
      ? activeBriefing.textB1
      : activeBriefing.text
    : '';

  const briefingGlossary: Record<string, GlossaryEntry> = useMemo(() => {
    if (!activeBriefing) return {};
    return level === 'B1' && activeBriefing.glossaryB1
      ? activeBriefing.glossaryB1
      : activeBriefing.glossary;
  }, [activeBriefing, level]);

  useEffect(() => {
    if (!activeBriefing) return;
    const firstKey = Object.keys(briefingGlossary)[0];
    if (firstKey) {
      const entry = briefingGlossary[firstKey];
      setInspectedWord({
        phrase: firstKey,
        phonetic: entry.phonetic,
        czech: entry.czech,
        trap: entry.trap,
        example: entry.example,
        category: activeBriefing.domain,
      });
    } else {
      setInspectedWord(null);
    }
    setMatchedIndices(new Set());
  }, [activeBriefing, briefingGlossary]);

  // Sync Pitch Editor with selected pitch template / custom scenario
  useEffect(() => {
    const customMatch = customScenarios.find((c) => c.id === selectedPitchKey);
    if (customMatch) {
      setPitchText(customMatch.pitchScript);
      return;
    }
    const tmpl = trackPitches.find((p) => p.key === selectedPitchKey) || trackPitches[0];
    if (tmpl) {
      setPitchText(level === 'B1' && tmpl.b1 ? tmpl.b1 : tmpl.c1);
    }
  }, [selectedPitchKey, level, trackPitches, customScenarios]);

  // Teleprompter auto-scroll loop
  useEffect(() => {
    if (!prompterScrolling) return;
    const id = setInterval(() => {
      if (prompterRef.current) prompterRef.current.scrollTop += prompterSpeed;
    }, 40);
    return () => clearInterval(id);
  }, [prompterScrolling, prompterSpeed]);

  // Debate 5-minute countdown
  useEffect(() => {
    if (!debateRunning) return;
    const id = setInterval(() => {
      setDebateSeconds((s) => {
        if (s <= 1) {
          setDebateRunning(false);
          notify('Time Up', '5-minute executive debate completed.');
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [debateRunning]);

  // Audio helpers
  function speak(text: string) {
    if (typeof window === 'undefined' || !text || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = accent;
    u.rate = audioRate;
    u.volume = audioVolume;
    setSpeechPaused(false);
    u.onend = () => setSpeechPaused(false);
    window.speechSynthesis.speak(u);
  }

  function togglePauseSpeech() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
      setSpeechPaused(false);
    } else if (window.speechSynthesis.speaking) {
      window.speechSynthesis.pause();
      setSpeechPaused(true);
    }
  }

  function stopSpeech() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    setSpeechPaused(false);
  }

  function markBriefingDone(key: string) {
    if (!key || progress.briefingsRead.includes(key)) return;
    persistProgress({
      ...progress,
      briefingsRead: [...progress.briefingsRead, key],
    });
  }

  // Briefing Read Aloud (multiset word matching)
  const briefingTokens = useMemo(() => briefingText.split(/(\s+)/), [briefingText]);

  function toggleBriefingReadAloud() {
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) {
      notify('Browser Notice', 'Live speech recognition works best in Chrome or Edge.');
      return;
    }

    if (readRecording && readRecRef.current) {
      readRecRef.current.stop();
      setReadRecording(false);
      return;
    }

    const rec = new Ctor();
    rec.lang = accent;
    rec.continuous = true;
    rec.interimResults = true;

    const wordIndices: Array<{ idx: number; norm: string }> = [];
    briefingTokens.forEach((tok, idx) => {
      if (!/^\s+$/.test(tok)) {
        const norm = tok.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (norm) wordIndices.push({ idx, norm });
      }
    });

    rec.onresult = (event) => {
      let spoken = '';
      for (let i = 0; i < event.results.length; i++) {
        spoken += event.results[i][0].transcript + ' ';
      }
      const freq: Record<string, number> = Object.create(null);
      spoken
        .toLowerCase()
        .split(/\W+/)
        .filter(Boolean)
        .forEach((word) => {
          freq[word] = (freq[word] || 0) + 1;
        });

      const nextMatched = new Set<number>();
      wordIndices.forEach(({ idx, norm }) => {
        if (freq[norm] > 0) {
          freq[norm]--;
          nextMatched.add(idx);
        }
      });
      setMatchedIndices(nextMatched);
      const pct = Math.round((nextMatched.size / Math.max(1, wordIndices.length)) * 100);
      if (pct >= 70 && activeBriefing) {
        markBriefingDone(activeBriefing.key);
      }
    };

    rec.onend = () => setReadRecording(false);
    readRecRef.current = rec;
    setMatchedIndices(new Set());
    rec.start();
    setReadRecording(true);
  }

  function savePhraseToBank(phrase: string, context: string, extra?: Partial<SrsWord>) {
    const clean = phrase.trim();
    if (!clean) return;
    if (words.some((w) => w.phrase.toLowerCase() === clean.toLowerCase())) {
      notify('Already Saved', `"${clean}" is already in your SM-2 Word Bank.`);
      return;
    }
    const entry: SrsWord = {
      id: `saved_${Date.now()}`,
      track,
      phrase: clean,
      phonetic: extra?.phonetic || `/${clean.toLowerCase()}/`,
      category: extra?.category || 'Saved Executive Phrase',
      level: level === 'B1' ? 'B1–B2' : 'B2–C1',
      czech: extra?.czech || 'Uložený obchodní výraz z tréninku',
      czenglishTrap:
        extra?.czenglishTrap || 'Keep the English collocation intact instead of translating word-for-word.',
      example: extra?.example || context || clean,
      easeFactor: 2.5,
      intervalDays: 0,
      repetitions: 0,
      lapses: 0,
      nextReviewAt: new Date().toISOString(),
    };
    persistWords([entry, ...words]);
    notify('Saved to SM-2 Deck', `"${clean}" added to your Spaced Repetition Word Bank.`);
  }

  // Pitch audio recording
  async function togglePitchRecording() {
    if (recordingPitch && mediaRecRef.current) {
      mediaRecRef.current.stop();
      setRecordingPitch(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: BlobPart[] = [];
      const mr = new MediaRecorder(stream);
      mr.ondataavailable = (e) => chunks.push(e.data);
      mr.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        setRecordedAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
      };
      mediaRecRef.current = mr;
      mr.start();
      setRecordingPitch(true);
    } catch {
      notify('Microphone Access', 'Please allow microphone access in your browser.');
    }
  }

  // Custom Scenario CRUD
  function clearScenarioForm() {
    setEditingScenarioId(null);
    setCsTitle('');
    setCsName('');
    setCsRole('');
    setCsOpening('');
    setCsFollowup('');
    setCsTip('');
    setCsPitch('');
  }

  function handleSaveCustomScenario(launchNow: boolean) {
    if (!editingScenarioId && !isPro && customScenarios.length >= FREE_LIMITS.maxCustomScenarios) {
      notify(
        'Free Plan Limit',
        `Free plan includes ${FREE_LIMITS.maxCustomScenarios} custom scenario. Upgrade to Executive Pro for unlimited custom drills.`
      );
      return;
    }
    if (!csTitle.trim() || !csName.trim() || !csOpening.trim()) {
      notify('Missing Fields', 'Enter Scenario Title, Counterpart Name, and Opening Question.');
      return;
    }
    const initials =
      csName
        .trim()
        .split(/\s+/)
        .map((p) => p[0]?.toUpperCase() || '')
        .slice(0, 2)
        .join('') || 'CS';
    const id = editingScenarioId || `custom_${Date.now()}`;
    const item: CustomScenarioItem = {
      id,
      title: csTitle.trim(),
      name: csName.trim(),
      role: csRole.trim() || 'Executive Counterpart',
      avatar: initials,
      initialMessage: csOpening.trim(),
      customFollowUp: csFollowup.trim(),
      czechTip:
        csTip.trim() || 'Acknowledge their perspective diplomatically, then anchor in ROI or SLA metrics.',
      pitchScript:
        csPitch.trim() ||
        `The objective of today's discussion with ${csName.trim()} is to align on ${csTitle.trim()}.\n\nTo put our position into perspective, we have structured a proposal that protects quality, timeline, and margin.`,
    };

    const next = editingScenarioId
      ? customScenarios.map((c) => (c.id === editingScenarioId ? item : c))
      : [item, ...customScenarios];

    persistScenarios(next);
    clearScenarioForm();
    if (launchNow) {
      setSelectedScenarioKey(id);
      setSelectedPitchKey(id);
      setActiveTab('roleplay');
    } else {
      notify(editingScenarioId ? 'Scenario Updated' : 'Scenario Saved', `"${item.title}" is ready.`);
    }
  }

  function handleEditCustomScenario(item: CustomScenarioItem) {
    setEditingScenarioId(item.id);
    setCsTitle(item.title);
    setCsName(item.name);
    setCsRole(item.role);
    setCsOpening(item.initialMessage);
    setCsFollowup(item.customFollowUp);
    setCsTip(item.czechTip);
    setCsPitch(item.pitchScript);
  }

  function handleDeleteCustomScenario(item: CustomScenarioItem) {
    if (!window.confirm(`Delete custom scenario "${item.title}"?`)) return;
    if (editingScenarioId === item.id) clearScenarioForm();
    persistScenarios(customScenarios.filter((c) => c.id !== item.id));
    notify('Deleted', `"${item.title}" removed.`);
  }

  // Backup Export / Import
  function handleExportBackup() {
    const payload = {
      version: 2,
      exportedAt: new Date().toISOString(),
      prefs: { track, level, accent },
      progress,
      wordBank: words,
      customScenarios,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `execuspeak-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Backup Exported', 'Your SM-2 deck, progress, and scenarios were downloaded.');
  }

  function handleImportBackup(file: File) {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(String(e.target?.result || '{}'));
        if (Array.isArray(data.wordBank)) {
          const valid = data.wordBank.filter(
            (w: Partial<SrsWord>) => typeof w?.phrase === 'string' && typeof w?.czech === 'string'
          );
          if (valid.length) persistWords(valid);
        }
        if (Array.isArray(data.customScenarios)) {
          persistScenarios(data.customScenarios);
        }
        notify('Backup Restored', 'Imported your saved words and custom scenarios.');
      } catch {
        notify('Invalid File', 'Please select a valid ExecuSpeak JSON backup file.');
      }
    };
    reader.readAsText(file);
  }

  async function openBillingPortal() {
    try {
      const res = await fetch('/api/stripe/portal', { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.url) {
        window.location.href = data.url;
        return;
      }
      notify('Billing Portal', data.error || 'Stripe billing portal is available once subscribed.');
    } catch {
      notify('Billing Error', 'Could not reach billing portal.');
    }
  }

  async function handleSignOut() {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
      window.location.href = '/';
    }
  }

  // Stats
  const trackWords = useMemo(
    () => words.filter((w) => !w.track || w.track === 'all' || w.track === track),
    [words, track]
  );
  const dueTrackWords = useMemo(() => countDueWords(trackWords), [trackWords]);
  const trackBriefingsDone = progress.briefingsRead.filter(
    (k) => curriculum.briefings.find((b) => b.key === k)?.track === track
  ).length;
  const trackQuizBest = progress.quizBestByTrack[track];

  const pitchWordCount = pitchText.trim().split(/\s+/).filter(Boolean).length;
  const pitchSeconds = Math.round((pitchWordCount / 130) * 60);
  const activePitch = trackPitches.find((p) => p.key === selectedPitchKey);
  const isPitchLocked =
    !customScenarios.some((c) => c.id === selectedPitchKey) && Boolean(activePitch?.locked);

  const activeDebate = trackDebates[debateIdx % Math.max(1, trackDebates.length)];
  const activeShootout = trackShootouts[shootoutIdx % Math.max(1, trackShootouts.length)];
  const trackMeta = curriculum.tracks[track];

  const totalReadWordTokens = useMemo(
    () => briefingTokens.filter((t) => !/^\s+$/.test(t) && t.replace(/[^a-zA-Z0-9]/g, '')).length,
    [briefingTokens]
  );

  async function handleGenerateMeetingPrep() {
    if (prepNotes.trim().length < 10 || generatingPrep) {
      notify('Add Brief Notes', 'Describe your upcoming meeting in 1–3 sentences first.');
      return;
    }
    setGeneratingPrep(true);
    try {
      const res = await fetch('/api/meeting-prep', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: prepNotes, trackLabel: trackMeta.label }),
      });
      const data = await res.json();
      if (!res.ok || !data.scenario) {
        notify('Generator Notice', data.error || 'Could not generate scenario.');
        return;
      }
      const s = data.scenario;
      setCsTitle(s.title || '');
      setCsName(s.name || '');
      setCsRole(s.role || '');
      setCsOpening(s.initialMessage || '');
      setCsFollowup(s.customFollowUp || '');
      setCsTip(s.czechTip || '');
      setCsPitch(s.pitchScript || '');
      notify('Meeting Prep Ready', 'Auto-filled scenario, opening pushback & teleprompter script!');
    } catch {
      notify('Network Error', 'Unable to reach AI Meeting Prep API.');
    } finally {
      setGeneratingPrep(false);
    }
  }

  const navItems: Array<{
    id: TabId;
    label: string;
    desc: string;
    group: 'Core Practice' | 'Mastery & Drills';
    Icon: typeof Briefcase;
  }> = [
    {
      id: 'dashboard',
      label: 'Overview',
      desc: 'Track progress & launch next session',
      group: 'Core Practice',
      Icon: Briefcase,
    },
    {
      id: 'reading',
      label: 'Briefings',
      desc: 'Executive case studies with glossary',
      group: 'Core Practice',
      Icon: BookOpen,
    },
    {
      id: 'roleplay',
      label: 'AI Simulator',
      desc: 'Live boardroom pushback & scorecard',
      group: 'Core Practice',
      Icon: Mic,
    },
    {
      id: 'email',
      label: 'Email Clinic',
      desc: 'Polish drafts for C-suite & Slack',
      group: 'Core Practice',
      Icon: Mail,
    },
    {
      id: 'custom',
      label: '+ My Scenarios',
      desc: '1-Click AI Meeting Prep & custom briefs',
      group: 'Core Practice',
      Icon: Sparkles,
    },
    {
      id: 'teleprompter',
      label: 'Prompter',
      desc: 'Rehearse executive pitches aloud',
      group: 'Mastery & Drills',
      Icon: Presentation,
    },
    {
      id: 'grammar',
      label: 'Grammar',
      desc: 'Diplomatic hedging & Czenglish fixes',
      group: 'Mastery & Drills',
      Icon: CheckCircle2,
    },
    {
      id: 'vocab',
      label: `Word Bank (${dueTrackWords})`,
      desc: 'SM-2 spaced-repetition flashcards',
      group: 'Mastery & Drills',
      Icon: BookmarkPlus,
    },
    {
      id: 'workshop',
      label: 'Workshop',
      desc: 'Recall quizzes, debates & shootouts',
      group: 'Mastery & Drills',
      Icon: Calendar,
    },
  ];

  const trackOptions: Array<{
    id: TrackId;
    shortLabel: string;
    label: string;
    desc: string;
    Icon: typeof ShoppingBag;
  }> = [
    {
      id: 'ecommerce',
      shortLabel: 'E-Commerce',
      label: 'E-Commerce & Retail',
      desc: 'Omnichannel, margins & supplier negotiations',
      Icon: ShoppingBag,
    },
    {
      id: 'finance',
      shortLabel: 'Finance & M&A',
      label: 'Finance & M&A',
      desc: 'Board reporting, EBITDA & due diligence',
      Icon: Landmark,
    },
    {
      id: 'industry',
      shortLabel: 'Industry',
      label: 'Industry & Manufacturing',
      desc: 'Plant ops, quality audits & OEM escalations',
      Icon: Factory,
    },
  ];

  const activeNavItem = navItems.find((item) => item.id === activeTab) || navItems[0];
  const ActiveNavIcon = activeNavItem.Icon;
  const activeTrackOption = trackOptions.find((t) => t.id === track) || trackOptions[0];
  const ActiveTrackIcon = activeTrackOption.Icon;

  return (
    <div className="flex min-h-screen flex-col">
      {/* Clean Single-Row Corporate Header with Organized Dropdown Menus */}
      <header
        ref={headerRef}
        className="sticky top-0 z-40 border-b border-[#dddad0] bg-[#f6f5f1]/95 backdrop-blur"
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          {/* Left: Brand + Primary Dropdowns (Modules & Sector Track) */}
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <Link href="/" className="flex items-center gap-2.5 shrink-0 pr-1">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0d5c55] text-white shadow-xs">
                <Briefcase className="h-4 w-4" />
              </div>
              <div className="hidden sm:block">
                <span className="block text-sm font-bold tracking-tight text-[#14191f]">
                  ExecuSpeak
                </span>
                <span className="block font-mono text-[10px] uppercase tracking-wider text-[#4b5563]">
                  Executive Suite
                </span>
              </div>
            </Link>

            <div className="hidden h-6 w-px bg-[#dddad0] sm:block" />

            {/* Modules Dropdown Menu */}
            <div className="relative">
              <button
                id="exec-nav-dropdown"
                type="button"
                aria-expanded={openMenu === 'nav'}
                aria-haspopup="menu"
                onClick={() => setOpenMenu((m) => (m === 'nav' ? null : 'nav'))}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                  openMenu === 'nav'
                    ? 'border-[#0d5c55] bg-[#0d5c55] text-white shadow-xs'
                    : 'border-[#d6d2c7] bg-white text-[#14191f] hover:border-[#0d5c55]/50 hover:bg-[#faf9f6]'
                }`}
              >
                <ActiveNavIcon
                  className={`h-3.5 w-3.5 shrink-0 ${openMenu === 'nav' ? 'text-white' : 'text-[#0d5c55]'}`}
                />
                <span className="max-w-[120px] truncate sm:max-w-none">{activeNavItem.label}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 transition-transform ${openMenu === 'nav' ? 'rotate-180' : ''}`}
                />
              </button>

              {openMenu === 'nav' && (
                <div
                  id="exec-nav-menu"
                  role="menu"
                  className="fixed left-3 right-3 top-[68px] z-50 max-h-[80vh] overflow-y-auto rounded-2xl border border-[#d6d2c7] bg-white p-3 shadow-xl sm:absolute sm:left-0 sm:right-auto sm:top-full sm:mt-2 sm:max-h-none sm:w-[540px]"
                >
                  <div className="grid gap-3 sm:grid-cols-2">
                    {(['Core Practice', 'Mastery & Drills'] as const).map((groupName) => (
                      <div key={groupName} className="space-y-1">
                        <div className="px-2.5 pb-1 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#6b7280]">
                          {groupName}
                        </div>
                        {navItems
                          .filter((item) => item.group === groupName)
                          .map((item) => {
                            const ItemIcon = item.Icon;
                            const selected = activeTab === item.id;
                            return (
                              <button
                                key={item.id}
                                id={`nav-${item.id}`}
                                role="menuitem"
                                type="button"
                                onClick={() => {
                                  setActiveTab(item.id);
                                  setOpenMenu(null);
                                }}
                                className={`flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition ${
                                  selected
                                    ? 'bg-[#e6f2f0] text-[#0d5c55]'
                                    : 'text-[#14191f] hover:bg-[#f6f5f1]'
                                }`}
                              >
                                <div
                                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                                    selected
                                      ? 'bg-[#0d5c55] text-white'
                                      : 'bg-[#f6f5f1] text-[#0d5c55]'
                                  }`}
                                >
                                  <ItemIcon className="h-3.5 w-3.5" />
                                </div>
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold leading-tight">
                                    {item.label}
                                  </div>
                                  <div className="mt-0.5 text-[11px] leading-snug text-[#6b7280]">
                                    {item.desc}
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Sector Track Dropdown Menu */}
            <div className="relative">
              <button
                id="exec-track-dropdown"
                type="button"
                aria-expanded={openMenu === 'track'}
                aria-haspopup="menu"
                onClick={() => setOpenMenu((m) => (m === 'track' ? null : 'track'))}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition ${
                  openMenu === 'track'
                    ? 'border-[#0d5c55] bg-[#e6f2f0] text-[#0d5c55]'
                    : 'border-[#d6d2c7] bg-white text-[#374151] hover:border-[#0d5c55]/50 hover:bg-[#faf9f6]'
                }`}
              >
                <ActiveTrackIcon className="h-3.5 w-3.5 shrink-0 text-[#0d5c55]" />
                <span className="hidden md:inline">{activeTrackOption.shortLabel}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 transition-transform ${openMenu === 'track' ? 'rotate-180' : ''}`}
                />
              </button>

              {openMenu === 'track' && (
                <div
                  id="exec-track-menu"
                  role="menu"
                  className="fixed left-3 right-3 top-[68px] z-50 rounded-2xl border border-[#d6d2c7] bg-white p-2 shadow-xl sm:absolute sm:left-0 sm:right-auto sm:top-full sm:mt-2 sm:w-72"
                >
                  <div className="px-2.5 pb-1.5 pt-1 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#6b7280]">
                    Corporate Sector Track
                  </div>
                  <div className="space-y-1">
                    {trackOptions.map(({ id, label, desc, Icon }) => {
                      const selected = track === id;
                      return (
                        <button
                          key={id}
                          id={`track-btn-${id}`}
                          role="menuitem"
                          type="button"
                          onClick={() => {
                            setTrack(id);
                            savePrefs(id, level, accent);
                            setOpenMenu(null);
                          }}
                          className={`flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition ${
                            selected
                              ? 'bg-[#e6f2f0] text-[#0d5c55]'
                              : 'text-[#14191f] hover:bg-[#f6f5f1]'
                          }`}
                        >
                          <div
                            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                              selected ? 'bg-[#0d5c55] text-white' : 'bg-[#f6f5f1] text-[#0d5c55]'
                            }`}
                          >
                            <Icon className="h-3.5 w-3.5" />
                          </div>
                          <div>
                            <div className="text-xs font-semibold leading-tight">{label}</div>
                            <div className="mt-0.5 text-[11px] leading-snug text-[#6b7280]">
                              {desc}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Level/Audio Popover, Cambridge Switch, Feedback & Account Dropdown */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Level & Audio Settings Popover */}
            <div className="relative">
              <button
                id="exec-controls-dropdown"
                type="button"
                aria-expanded={openMenu === 'controls'}
                aria-haspopup="menu"
                onClick={() => setOpenMenu((m) => (m === 'controls' ? null : 'controls'))}
                title="Level & Audio Settings"
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition ${
                  openMenu === 'controls'
                    ? 'border-[#0d5c55] bg-[#e6f2f0] text-[#0d5c55]'
                    : 'border-[#d6d2c7] bg-white text-[#374151] hover:bg-[#eeece5]'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#0d5c55]" />
                <span className="hidden lg:inline">
                  {level === 'C1' ? 'B2–C1' : 'B1–B2'} · {accent === 'en-GB' ? 'UK' : 'US'}
                </span>
                <ChevronDown
                  className={`hidden h-3 w-3 lg:inline transition-transform ${openMenu === 'controls' ? 'rotate-180' : ''}`}
                />
              </button>

              {openMenu === 'controls' && (
                <div
                  id="exec-controls-menu"
                  className="fixed left-3 right-3 top-[68px] z-50 rounded-2xl border border-[#d6d2c7] bg-white p-4 shadow-xl space-y-4 sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-72"
                >
                  <div>
                    <div className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#6b7280]">
                      Executive Register Level
                    </div>
                    <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                      {(
                        [
                          { val: 'C1' as CefrLevel, label: 'B2–C1 C-Suite' },
                          { val: 'B1' as CefrLevel, label: 'B1–B2 Ops' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() => {
                            setLevel(opt.val);
                            savePrefs(track, opt.val, accent);
                            notify(
                              'Level Adjusted',
                              opt.val === 'B1' ? 'B1–B2 Operational English' : 'B2–C1 C-Suite English'
                            );
                          }}
                          className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                            level === opt.val
                              ? 'border-[#0d5c55] bg-[#0d5c55] text-white'
                              : 'border-[#d6d2c7] bg-[#faf9f6] text-[#374151] hover:bg-[#eeece5]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#6b7280]">
                      Voice Accent &amp; Speed
                    </div>
                    <div className="mt-1.5 flex items-center gap-1.5">
                      {(
                        [
                          { val: 'en-GB' as AudioAccent, label: 'UK English' },
                          { val: 'en-US' as AudioAccent, label: 'US English' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() => {
                            setAccent(opt.val);
                            savePrefs(track, level, opt.val);
                          }}
                          className={`flex-1 rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition ${
                            accent === opt.val
                              ? 'border-[#0d5c55] bg-[#e6f2f0] text-[#0d5c55]'
                              : 'border-[#d6d2c7] bg-[#faf9f6] text-[#374151] hover:bg-[#eeece5]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <div className="mt-2 grid grid-cols-3 gap-1.5">
                      {[
                        { val: 0.75, label: '0.75x' },
                        { val: 0.95, label: '1.0x' },
                        { val: 1.15, label: '1.15x' },
                      ].map((spd) => (
                        <button
                          key={spd.val}
                          type="button"
                          onClick={() => setAudioRate(spd.val)}
                          className={`rounded-lg border py-1 text-[11px] font-semibold transition ${
                            audioRate === spd.val
                              ? 'border-[#0d5c55] bg-[#e6f2f0] text-[#0d5c55]'
                              : 'border-[#d6d2c7] bg-[#faf9f6] text-[#374151] hover:bg-[#eeece5]'
                          }`}
                        >
                          {spd.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-[#eeece5] pt-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#4b5563]">
                      <span className="inline-flex items-center gap-1">
                        <Volume2 className="h-3.5 w-3.5 text-[#0d5c55]" />
                        Volume
                      </span>
                      <input
                        aria-label="Volume"
                        type="range"
                        min={0}
                        max={1}
                        step={0.1}
                        value={audioVolume}
                        onChange={(e) => setAudioVolume(parseFloat(e.target.value))}
                        className="w-32 accent-[#0d5c55]"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={togglePauseSpeech}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#d6d2c7] bg-[#faf9f6] px-2.5 py-1.5 text-[11px] font-semibold text-[#374151] hover:bg-[#eeece5]"
                      >
                        <Pause className="h-3 w-3" />
                        {speechPaused ? 'Resume Audio' : 'Pause Audio'}
                      </button>
                      <button
                        type="button"
                        onClick={stopSpeech}
                        title="Stop audio"
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#d6d2c7] bg-[#faf9f6] px-2.5 py-1.5 text-[11px] font-semibold text-[#374151] hover:bg-[#eeece5]"
                      >
                        <Square className="h-3 w-3" />
                        Stop
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Switch to Cambridge Pathway (desktop/tablet; also inside mobile Account menu) */}
            <Link
              href={isPro && entitlement.isDemoMode ? '/cambridge?plan=pro' : '/cambridge'}
              title="Switch to Cambridge A2–C1 Exam Prep"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#d6d2c7] bg-white px-2.5 py-2 text-xs font-semibold text-[#14191f] hover:bg-[#eeece5] transition"
            >
              <GraduationCap className="h-3.5 w-3.5 text-[#a16207]" />
              <span>Cambridge</span>
            </Link>

            {/* Beta Feedback Trigger (desktop/tablet; also inside mobile Account menu) */}
            <button
              id="exec-feedback-btn"
              type="button"
              onClick={() => {
                setOpenMenu(null);
                setFeedbackOpen(true);
              }}
              title="Send Beta Feedback"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#d6d2c7] bg-white px-2.5 py-2 text-xs font-semibold text-[#0d5c55] hover:bg-[#e6f2f0] transition"
            >
              <MessageSquareHeart className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Feedback</span>
            </button>

            {/* Account & Plan Dropdown */}
            <div className="relative">
              <button
                id={entitlement.trial?.active ? 'exec-trial-badge' : 'exec-account-dropdown'}
                type="button"
                aria-expanded={openMenu === 'account'}
                aria-haspopup="menu"
                onClick={() => setOpenMenu((m) => (m === 'account' ? null : 'account'))}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-2 text-xs font-semibold transition ${
                  entitlement.trial?.active
                    ? 'bg-[#0d5c55] text-white hover:bg-[#094540]'
                    : isPro
                      ? 'bg-[#14191f] text-white hover:bg-[#27303a]'
                      : 'border border-amber-300 bg-[#fef6e4] text-[#a16207] hover:bg-amber-100'
                }`}
              >
                {entitlement.trial?.active ? (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Beta · {entitlement.trial.daysRemaining}d</span>
                  </>
                ) : isPro ? (
                  <>
                    <Crown className="h-3.5 w-3.5" />
                    <span>
                      Pro
                      {entitlement.isDemoMode && (
                        <span className="hidden sm:inline"> Preview</span>
                      )}
                    </span>
                  </>
                ) : (
                  <>
                    <Crown className="h-3.5 w-3.5" />
                    <span>Free</span>
                  </>
                )}
                <ChevronDown
                  className={`h-3 w-3 transition-transform ${openMenu === 'account' ? 'rotate-180' : ''}`}
                />
              </button>

              {openMenu === 'account' && (
                <div
                  id="exec-account-menu"
                  role="menu"
                  className="fixed left-3 right-3 top-[68px] z-50 rounded-2xl border border-[#d6d2c7] bg-white p-2 shadow-xl space-y-1 sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-64"
                >
                  {entitlement.email && (
                    <div className="border-b border-[#eeece5] px-2.5 pb-2 pt-1">
                      <div className="truncate text-xs font-semibold text-[#14191f]">
                        {entitlement.fullName || 'Executive Learner'}
                      </div>
                      <div className="truncate text-[11px] text-[#6b7280]">{entitlement.email}</div>
                    </div>
                  )}

                  {/* Mobile-only shortcuts for Cambridge & Feedback */}
                  <div className="border-b border-[#eeece5] pb-1 sm:hidden space-y-1">
                    <Link
                      href={isPro && entitlement.isDemoMode ? '/cambridge?plan=pro' : '/cambridge'}
                      onClick={() => setOpenMenu(null)}
                      className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-[#14191f] hover:bg-[#f6f5f1]"
                    >
                      <GraduationCap className="h-3.5 w-3.5 text-[#a16207]" />
                      Switch to Cambridge A2–C1
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu(null);
                        setFeedbackOpen(true);
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold text-[#0d5c55] hover:bg-[#e6f2f0]"
                    >
                      <MessageSquareHeart className="h-3.5 w-3.5" />
                      Send Beta Feedback
                    </button>
                  </div>

                  {entitlement.trial?.active ? (
                    <Link
                      href="/trial"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-[#0d5c55] hover:bg-[#e6f2f0]"
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      Beta Pass ({entitlement.trial.code}) · {entitlement.trial.daysRemaining}d left
                    </Link>
                  ) : entitlement.isDemoMode && !entitlement.supabaseConfigured ? (
                    <Link
                      href={isPro ? '/app?plan=free' : '/app?plan=pro'}
                      onClick={() => setOpenMenu(null)}
                      className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-[#14191f] hover:bg-[#f6f5f1]"
                    >
                      <Crown className="h-3.5 w-3.5 text-[#a16207]" />
                      {isPro ? 'Switch to Free Preview' : 'Preview Pro Tier'}
                    </Link>
                  ) : isPro ? (
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu(null);
                        openBillingPortal();
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold text-[#14191f] hover:bg-[#f6f5f1]"
                    >
                      <CreditCard className="h-3.5 w-3.5 text-[#0d5c55]" />
                      Manage Billing
                    </button>
                  ) : (
                    <Link
                      href="/pricing"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-center gap-2 rounded-xl bg-[#e6f2f0] px-2.5 py-2 text-xs font-semibold text-[#0d5c55] hover:bg-[#d4ebe7]"
                    >
                      <Crown className="h-3.5 w-3.5" />
                      Upgrade to Executive Pro
                    </Link>
                  )}

                  {!entitlement.trial?.active && (
                    <Link
                      href="/trial"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-[#374151] hover:bg-[#f6f5f1]"
                    >
                      <KeyRound className="h-3.5 w-3.5 text-[#0d5c55]" />
                      Redeem Beta Invite Code
                    </Link>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      setDemoModalOpen(true);
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-[#374151] hover:bg-[#f6f5f1]"
                  >
                    <Briefcase className="h-3.5 w-3.5 text-[#0d5c55]" />
                    Corporate Team Demo
                  </button>

                  <div className="border-t border-[#eeece5] pt-1">
                    {entitlement.userId ? (
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          handleSignOut();
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-rose-700 hover:bg-rose-50"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Sign Out
                      </button>
                    ) : (
                      <Link
                        href="/login"
                        onClick={() => setOpenMenu(null)}
                        className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-[#374151] hover:bg-[#f6f5f1]"
                      >
                        <User className="h-3.5 w-3.5 text-[#4b5563]" />
                        Sign In / Create Account
                      </Link>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        {/* TAB 0: OVERVIEW */}
        {activeTab === 'dashboard' && (
          <div className="space-y-8">
            <div className="paper-card rounded-2xl p-7 sm:p-10">
              <div className="max-w-2xl space-y-3">
                <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0d5c55]">
                  {trackMeta.badge}
                </div>
                <h1 className="font-editorial text-3xl font-semibold leading-tight tracking-tight text-[#14191f] sm:text-4xl">
                  {trackMeta.title}
                </h1>
                <p className="text-sm leading-relaxed text-[#4b5563]">{trackMeta.desc}</p>
                <div className="flex flex-wrap gap-3 pt-3">
                  <button
                    type="button"
                    onClick={() => setActiveTab('reading')}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#0d5c55] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#094540] transition"
                  >
                    <BookOpen className="h-4 w-4" />
                    Open Track Briefings
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('roleplay')}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#d6d2c7] bg-[#faf9f6] px-5 py-2.5 text-sm font-semibold text-[#14191f] hover:bg-[#eeece5] transition"
                  >
                    <Mic className="h-4 w-4 text-[#0d5c55]" />
                    Launch AI Boardroom Simulator
                  </button>
                </div>
              </div>
            </div>

            {/* 4 Live Progress KPI Cards */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <button
                type="button"
                onClick={() => setActiveTab('vocab')}
                className="paper-card rounded-xl p-4 text-left hover:border-[#0d5c55] transition"
              >
                <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#6b7280]">
                  SM-2 Due Now
                </div>
                <div className="mt-1 font-mono text-2xl font-bold text-[#0d5c55]">{dueTrackWords}</div>
                <div className="text-[11px] text-[#4b5563]">{trackWords.length} terms in track deck</div>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('reading')}
                className="paper-card rounded-xl p-4 text-left hover:border-[#0d5c55] transition"
              >
                <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#6b7280]">
                  Briefings Practiced
                </div>
                <div className="mt-1 font-mono text-2xl font-bold text-[#14191f]">
                  {trackBriefingsDone}
                  <span className="text-sm font-medium text-[#6b7280]"> / 10</span>
                </div>
                <div className="text-[11px] text-[#4b5563]">In {trackMeta.label}</div>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('vocab')}
                className="paper-card rounded-xl p-4 text-left hover:border-[#0d5c55] transition"
              >
                <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#6b7280]">
                  Recall Best Score
                </div>
                <div className="mt-1 font-mono text-2xl font-bold text-[#14191f]">
                  {typeof trackQuizBest === 'number' ? `${trackQuizBest}%` : '—'}
                </div>
                <div className="text-[11px] text-[#4b5563]">Sector recall quiz</div>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('custom')}
                className="paper-card rounded-xl p-4 text-left hover:border-[#0d5c55] transition"
              >
                <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#6b7280]">
                  Custom Scenarios
                </div>
                <div className="mt-1 font-mono text-2xl font-bold text-[#14191f]">
                  {customScenarios.length}
                </div>
                <div className="text-[11px] text-[#4b5563]">
                  {isPro ? 'Unlimited on Pro' : `Up to ${FREE_LIMITS.maxCustomScenarios} on Free`}
                </div>
              </button>
            </div>

            {/* Upgrade / Corporate Banner */}
            <div className="paper-card flex flex-col items-start justify-between gap-4 rounded-2xl border-[#0d5c55]/30 p-6 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#0d5c55]">
                  Corporate &amp; HR Leadership Teams
                </div>
                <h3 className="text-base font-bold text-[#14191f]">
                  Want a branded portal with your company&apos;s KPIs and live workshops?
                </h3>
                <p className="max-w-xl text-xs text-[#4b5563]">
                  Includes dedicated company glossaries, real vendor/audit scenarios, seat analytics, and EU VAT / IČO / DIČ invoicing.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDemoModalOpen(true)}
                className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#0d5c55] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#094540] transition"
              >
                <Calendar className="h-4 w-4" />
                Request 20-Min Corporate Demo
              </button>
            </div>
          </div>
        )}

        {/* TAB 1: EXECUTIVE BRIEFINGS */}
        {activeTab === 'reading' && activeBriefing && (
          <div className="space-y-6">
            <div className="flex flex-col items-start justify-between gap-4 border-b border-[#dddad0] pb-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-editorial text-2xl font-semibold text-[#14191f]">
                  Executive Briefings
                </h2>
                <p className="mt-0.5 text-xs text-[#4b5563]">
                  Click any highlighted term to inspect Czech meaning, traps, and add it directly to your SM-2 deck.
                </p>
              </div>

              <select
                aria-label="Select Briefing"
                value={selectedBriefingKey}
                onChange={(e) => {
                  const key = e.target.value;
                  setSelectedBriefingKey(key);
                  const idx = trackBriefings.findIndex((b) => b.key === key);
                  if (idx >= 0) {
                    if (trackScenarios[idx]) setSelectedScenarioKey(trackScenarios[idx].key);
                    if (trackPitches[idx]) setSelectedPitchKey(trackPitches[idx].key);
                  }
                }}
                className="max-w-xs rounded-lg border border-[#d6d2c7] bg-white px-3 py-2 text-xs font-medium text-[#14191f] sm:max-w-sm"
              >
                {trackBriefings.map((b, i) => (
                  <option key={b.key} value={b.key}>
                    {b.locked ? '🔒 ' : ''}
                    {i + 1}. {b.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              <div className="paper-card rounded-2xl p-6 space-y-4 lg:col-span-8">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e6e3da] pb-3">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-[#e6f2f0] px-2.5 py-0.5 text-xs font-semibold text-[#0d5c55]">
                      {activeBriefing.domain}
                    </span>
                    <span className="rounded bg-[#eeece5] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#374151]">
                      {level === 'B1' ? 'B1–B2' : 'B2–C1'}
                    </span>
                  </div>

                  {!activeBriefing.locked && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          markBriefingDone(activeBriefing.key);
                          speak(briefingText);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#eeece5] px-3 py-1.5 text-xs font-semibold text-[#14191f] hover:bg-[#e3e0d6]"
                      >
                        <Volume2 className="h-3.5 w-3.5 text-[#0d5c55]" />
                        Listen
                      </button>
                      <button
                        type="button"
                        onClick={toggleBriefingReadAloud}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition ${
                          readRecording ? 'bg-rose-600 hover:bg-rose-700' : 'bg-[#0d5c55] hover:bg-[#094540]'
                        }`}
                      >
                        <Mic className="h-3.5 w-3.5" />
                        {readRecording ? 'Stop' : 'Read Aloud'}
                      </button>
                    </div>
                  )}
                </div>

                <h3 className="font-editorial text-xl font-semibold text-[#14191f]">
                  {activeBriefing.title}
                </h3>

                {activeBriefing.locked ? (
                  <div className="space-y-4 rounded-xl border border-amber-200 bg-[#fef6e4]/60 p-6">
                    <p className="text-sm leading-relaxed text-[#4b5563]">{briefingText}</p>
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-amber-200 pt-4">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#a16207]">
                        <Lock className="h-4 w-4" />
                        Full dossier &amp; interactive glossary unlocked on Executive Pro
                      </div>
                      <Link
                        href="/pricing"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#0d5c55] px-4 py-2 text-xs font-semibold text-white hover:bg-[#094540]"
                      >
                        Upgrade to Pro
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="min-h-[200px] rounded-xl border border-[#e6e3da] bg-[#faf9f6] p-5 text-sm leading-relaxed text-[#14191f] sm:text-base">
                      {briefingTokens.map((token, idx) => {
                        if (/^\s+$/.test(token)) return <span key={idx}>{token}</span>;
                        const cleanKey = token.toLowerCase().replace(/[^a-z0-9-]/g, '');
                        const glossaryEntry = briefingGlossary[cleanKey];
                        const isMatched = matchedIndices.has(idx);
                        return (
                          <span
                            key={idx}
                            onClick={() =>
                              setInspectedWord({
                                phrase: token.replace(/[^a-zA-Z0-9-]/g, ''),
                                phonetic: glossaryEntry ? glossaryEntry.phonetic : `/${cleanKey}/`,
                                czech: glossaryEntry
                                  ? glossaryEntry.czech
                                  : 'Klíčový obchodní výraz z kontextu',
                                trap: glossaryEntry
                                  ? glossaryEntry.trap
                                  : 'Keep the English collocation intact instead of translating word-for-word.',
                                example: glossaryEntry ? glossaryEntry.example : briefingText.slice(0, 180),
                                category: activeBriefing.domain,
                              })
                            }
                            className={`cursor-pointer rounded px-0.5 transition ${
                              isMatched
                                ? 'bg-emerald-500/25 text-emerald-950'
                                : glossaryEntry
                                  ? 'border-b-2 border-[#0d5c55] bg-[#e6f2f0] px-1 font-semibold text-[#094540] hover:bg-[#d2eae5]'
                                  : 'hover:bg-[#eeece5]'
                            }`}
                          >
                            {token}
                          </span>
                        );
                      })}
                    </div>

                    {readRecording && (
                      <div className="flex items-center justify-between rounded-lg border border-[#0d5c55]/30 bg-[#e6f2f0] px-4 py-2.5 text-xs">
                        <span className="font-medium text-[#094540]">
                          Listening ({accent})… Read the dossier aloud clearly.
                        </span>
                        <span className="font-mono font-bold text-[#0d5c55]">
                          Match: {Math.round((matchedIndices.size / Math.max(1, totalReadWordTokens)) * 100)}% (
                          {matchedIndices.size}/{totalReadWordTokens})
                        </span>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e6e3da] pt-3">
                      <span className="text-[11px] font-semibold text-[#4b5563]">
                        Continue this exact topic:
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveTab('roleplay')}
                          className="rounded-lg border border-[#d6d2c7] bg-[#faf9f6] px-3 py-1.5 text-xs font-semibold text-[#14191f] hover:bg-[#0d5c55] hover:text-white transition"
                        >
                          2. Defend in AI Simulator →
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('teleprompter')}
                          className="rounded-lg border border-[#d6d2c7] bg-[#faf9f6] px-3 py-1.5 text-xs font-semibold text-[#14191f] hover:bg-[#0d5c55] hover:text-white transition"
                        >
                          3. Pitch in Prompter →
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Word Inspector */}
              <div className="lg:col-span-4">
                <div className="paper-card sticky top-24 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between border-b border-[#e6e3da] pb-2.5">
                    <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#0d5c55]">
                      Word Inspector
                    </span>
                    <span className="rounded bg-[#eeece5] px-2 py-0.5 font-mono text-[10px] font-semibold">
                      {level === 'B1' ? 'B1–B2' : 'B2–C1'}
                    </span>
                  </div>

                  {inspectedWord ? (
                    <>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="font-editorial text-2xl font-semibold text-[#14191f]">
                            {inspectedWord.phrase}
                          </h4>
                          <div className="font-mono text-xs text-[#6b7280]">{inspectedWord.phonetic}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => speak(inspectedWord.phrase)}
                          className="rounded-lg bg-[#eeece5] p-2 text-[#0d5c55] hover:bg-[#e6f2f0]"
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="space-y-3 border-t border-[#e6e3da] pt-3 text-xs">
                        <div>
                          <div className="font-mono text-[10px] font-semibold uppercase text-[#6b7280]">
                            Czech Meaning
                          </div>
                          <p className="mt-0.5 text-sm font-bold text-[#14191f]">{inspectedWord.czech}</p>
                        </div>
                        <div>
                          <div className="font-mono text-[10px] font-semibold uppercase text-[#6b7280]">
                            Common Czech Trap
                          </div>
                          <p className="mt-1 rounded-lg border border-[#e6e3da] bg-[#faf9f6] p-2.5 text-[#374151]">
                            {inspectedWord.trap}
                          </p>
                        </div>
                        <div>
                          <div className="font-mono text-[10px] font-semibold uppercase text-[#0d5c55]">
                            Example in Context
                          </div>
                          <p className="mt-1 rounded-lg border border-[#0d5c55]/20 bg-[#e6f2f0]/60 p-2.5 italic text-[#14191f]">
                            &ldquo;{inspectedWord.example}&rdquo;
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          savePhraseToBank(inspectedWord.phrase, inspectedWord.example, {
                            phonetic: inspectedWord.phonetic,
                            czech: inspectedWord.czech,
                            czenglishTrap: inspectedWord.trap,
                            category: inspectedWord.category,
                          })
                        }
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0d5c55] py-2.5 text-xs font-semibold text-white hover:bg-[#094540] transition"
                      >
                        <BookmarkPlus className="h-4 w-4" />
                        Save to SM-2 Word Bank
                      </button>
                    </>
                  ) : (
                    <p className="text-xs text-[#6b7280]">
                      Select an unlocked briefing and click any highlighted term to inspect it.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: AI ROLEPLAY SIMULATOR */}
        {activeTab === 'roleplay' && (
          <RoleplayStudio
            track={track}
            trackLabel={trackMeta.label}
            level={level}
            accent={accent}
            scenarios={trackScenarios}
            customScenarios={customScenarios}
            selectedKey={selectedScenarioKey}
            onSelectKey={setSelectedScenarioKey}
            isPro={isPro}
            demoPlan={entitlement.plan}
            aiTurnsUsed={progress.aiTurnsUsed}
            aiTurnsLimit={entitlement.aiTurnsLimit}
            onTurnsUsedChange={(turns) => persistProgress({ ...progress, aiTurnsUsed: turns })}
            onSpeak={speak}
            onSavePhrase={(phrase, context) => savePhraseToBank(phrase, context)}
            onJumpTab={(t) => setActiveTab(t)}
            onNotify={notify}
          />
        )}

        {/* TAB 2B: EXECUTIVE EMAIL & TEAMS CLINIC */}
        {activeTab === 'email' && (
          <EmailClinic
            onSavePhrase={(phrase, context) => savePhraseToBank(phrase, context)}
            onNotify={notify}
          />
        )}

        {/* TAB 3: PITCH & TELEPROMPTER STUDIO */}
        {activeTab === 'teleprompter' && (
          <div className="space-y-6">
            <div className="flex flex-col items-start justify-between gap-4 border-b border-[#dddad0] pb-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-editorial text-2xl font-semibold text-[#14191f]">
                  Pitch &amp; Prompter Studio
                </h2>
                <p className="mt-0.5 text-xs text-[#4b5563]">
                  Rehearse structured boardroom presentations with pacing estimates and local voice playback.
                </p>
              </div>
              <select
                aria-label="Select Pitch Template"
                value={selectedPitchKey}
                onChange={(e) => setSelectedPitchKey(e.target.value)}
                className="max-w-xs rounded-lg border border-[#d6d2c7] bg-white px-3 py-2 text-xs font-medium text-[#14191f] sm:max-w-sm"
              >
                {customScenarios.map((c, i) => (
                  <option key={c.id} value={c.id}>
                    ★ Custom {i + 1}: {c.title}
                  </option>
                ))}
                {trackPitches.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.locked ? '🔒 ' : ''}
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            {isPitchLocked && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-[#fef6e4] px-4 py-3 text-xs text-[#a16207]">
                <div className="flex items-center gap-2 font-semibold">
                  <Lock className="h-4 w-4" />
                  Preview excerpt shown. Upgrade to Executive Pro for all 30 full pitch scripts.
                </div>
                <Link
                  href="/pricing"
                  className="rounded-lg bg-[#0d5c55] px-3.5 py-1.5 font-semibold text-white"
                >
                  Upgrade to Pro
                </Link>
              </div>
            )}

            <div className="grid gap-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-5">
                <div className="paper-card rounded-2xl p-5 space-y-3">
                  <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#0d5c55]">
                    Insert Executive Signpost
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-xs">
                    {[
                      ["+ Opening", "The purpose of today's briefing is to..."],
                      ["+ Context", "To put this into perspective..."],
                      ["+ Data Pivot", "If you direct your attention to slide 4..."],
                      ["+ Q&A Close", "I will now open the floor for questions."],
                    ].map(([label, phrase]) => (
                      <button
                        key={label}
                        type="button"
                        onClick={() => setPitchText((prev) => `${prev.trim()}\n\n${phrase}`)}
                        className="rounded-lg bg-[#eeece5] px-2.5 py-1.5 font-medium text-[#14191f] hover:bg-[#e6f2f0] hover:text-[#0d5c55]"
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="paper-card rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between text-xs text-[#4b5563]">
                    <span className="font-semibold text-[#14191f]">Your Script</span>
                    <span className="font-mono">
                      <strong>{pitchWordCount}</strong> words · ~
                      <strong className="text-[#0d5c55]">
                        {Math.floor(pitchSeconds / 60)}m {pitchSeconds % 60}s
                      </strong>
                    </span>
                  </div>
                  <textarea
                    rows={9}
                    value={pitchText}
                    onChange={(e) => setPitchText(e.target.value)}
                    className="w-full rounded-xl border border-[#d6d2c7] bg-[#faf9f6] p-3.5 text-xs leading-relaxed text-[#14191f] focus:border-[#0d5c55] focus:outline-none"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => speak(pitchText)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#eeece5] px-3.5 py-2 text-xs font-semibold text-[#14191f] hover:bg-[#e3e0d6]"
                    >
                      <Volume2 className="h-3.5 w-3.5 text-[#0d5c55]" />
                      Listen
                    </button>
                    <button
                      type="button"
                      onClick={togglePitchRecording}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white ${
                        recordingPitch ? 'bg-rose-600' : 'bg-[#0d5c55]'
                      }`}
                    >
                      <Mic className="h-3.5 w-3.5" />
                      {recordingPitch ? 'Stop Recording' : 'Record Voice'}
                    </button>
                  </div>
                  {recordedAudioUrl && <audio controls src={recordedAudioUrl} className="mt-2 h-8 w-full" />}
                </div>
              </div>

              <div className="paper-card flex min-h-[450px] flex-col justify-between rounded-2xl p-6 lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e6e3da] pb-3">
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#0d5c55]">
                    Teleprompter
                  </span>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-[#4b5563]">Speed:</span>
                    <input
                      type="range"
                      min={1}
                      max={5}
                      value={prompterSpeed}
                      onChange={(e) => setPrompterSpeed(Number(e.target.value))}
                      className="w-16 accent-[#0d5c55]"
                    />
                    <button
                      type="button"
                      onClick={() => setPrompterScrolling((s) => !s)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#0d5c55] px-3 py-1.5 font-semibold text-white"
                    >
                      <Play className="h-3.5 w-3.5" />
                      {prompterScrolling ? 'Pause' : 'Start Scroll'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPrompterScrolling(false);
                        if (prompterRef.current) prompterRef.current.scrollTop = 0;
                      }}
                      className="rounded-lg bg-[#eeece5] px-2.5 py-1.5 font-medium text-[#14191f]"
                    >
                      Top
                    </button>
                  </div>
                </div>

                <div
                  ref={prompterRef}
                  className="my-3 flex-1 overflow-y-auto rounded-xl border border-[#e6e3da] bg-[#faf9f6] p-5"
                >
                  <div className="font-editorial space-y-5 text-2xl font-medium leading-relaxed text-[#14191f]">
                    {pitchText
                      .split(/\n\s*\n/)
                      .filter(Boolean)
                      .map((p, idx) => (
                        <p key={idx}>{p}</p>
                      ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: GRAMMAR */}
        {activeTab === 'grammar' && (
          <div className="space-y-6">
            <div className="flex flex-col items-start justify-between gap-4 border-b border-[#dddad0] pb-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-editorial text-2xl font-semibold text-[#14191f]">
                  Executive Grammar &amp; Syntax (10 Modules)
                </h2>
                <p className="mt-0.5 text-xs text-[#4b5563]">
                  High-impact boardroom structures engineered to eliminate Czech-to-English traps.
                </p>
              </div>
              <select
                value={grammarFilter}
                onChange={(e) => setGrammarFilter(e.target.value)}
                className="rounded-lg border border-[#d6d2c7] bg-white px-3 py-2 text-xs font-medium text-[#14191f]"
              >
                <option value="all">All 10 Structures</option>
                <option value="Negotiation & Conditionals">Negotiation &amp; Conditionals</option>
                <option value="Diplomatic Softening">Diplomatic Softening</option>
                <option value="Reporting & Trends">Reporting &amp; Trends</option>
                <option value="Czech Grammar Traps">Czech Grammar Traps</option>
              </select>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              {curriculum.grammar
                .filter((m) => grammarFilter === 'all' || m.category === grammarFilter)
                .map((mod) => (
                  <div
                    key={mod.id}
                    className="paper-card flex flex-col justify-between rounded-2xl p-5 space-y-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded bg-[#e6f2f0] px-2.5 py-0.5 text-[11px] font-semibold text-[#0d5c55]">
                          {mod.category}
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-[#6b7280]">
                          {mod.locked ? '🔒 Pro · ' : ''}
                          {mod.level}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-[#14191f]">{mod.title}</h3>
                      <div className="rounded-lg border border-[#e6e3da] bg-[#faf9f6] p-2.5 font-mono text-xs font-semibold text-[#0d5c55]">
                        {mod.formula}
                      </div>
                      <p className="text-xs leading-relaxed text-[#374151]">{mod.czech}</p>
                      <div className="rounded-lg border border-[#e6e3da] bg-[#faf9f6] p-2.5 text-xs text-[#4b5563]">
                        <strong className="text-[#14191f]">Trap:</strong> {mod.trap}
                      </div>

                      {mod.locked ? (
                        <div className="flex items-center justify-between rounded-lg border border-amber-200 bg-[#fef6e4]/70 p-3 text-xs">
                          <span className="font-medium text-[#a16207]">Pro Grammar Drill</span>
                          <Link href="/pricing" className="font-semibold text-[#0d5c55] underline">
                            Unlock Pro →
                          </Link>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-start justify-between gap-2 rounded-lg border border-[#0d5c55]/20 bg-[#e6f2f0]/60 p-3 text-xs italic text-[#14191f]">
                            <span>&ldquo;{mod.example}&rdquo;</span>
                            <button
                              type="button"
                              onClick={() => speak(mod.example)}
                              className="shrink-0 rounded bg-white p-1.5 text-[#0d5c55]"
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <div className="space-y-1.5 border-t border-[#e6e3da] pt-2">
                            <div className="text-[11px] font-semibold text-[#374151]">
                              {mod.drillQuestion}
                            </div>
                            {mod.drillOptions.map((opt, idx) => {
                              const picked = grammarAnswers[mod.id];
                              const isPicked = picked === idx;
                              const isRight = idx === mod.drillCorrect;
                              return (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => {
                                    setGrammarAnswers((prev) => ({ ...prev, [mod.id]: idx }));
                                    notify(
                                      isRight ? 'Correct Structure' : 'Watch the Trap',
                                      isRight
                                        ? 'Spot on — natural executive phrasing.'
                                        : 'Check the formula and Czech trap note above.'
                                    );
                                  }}
                                  className={`w-full rounded-lg border p-2 text-left text-[11px] transition ${
                                    isPicked
                                      ? isRight
                                        ? 'border-[#0d5c55] bg-[#0d5c55] font-semibold text-white'
                                        : 'border-rose-400 bg-rose-50 text-rose-900'
                                      : 'border-[#d6d2c7] bg-[#faf9f6] text-[#14191f] hover:border-[#0d5c55]'
                                  }`}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                        </>
                      )}
                    </div>

                    {!mod.locked && (
                      <button
                        type="button"
                        onClick={() =>
                          savePhraseToBank(mod.formula, mod.example, {
                            phonetic: mod.title,
                            czech: mod.czech,
                            czenglishTrap: mod.trap,
                            category: `Grammar · ${mod.category}`,
                          })
                        }
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0d5c55] py-2 text-xs font-semibold text-white hover:bg-[#094540]"
                      >
                        <BookmarkPlus className="h-3.5 w-3.5" />
                        Add Structure to SM-2 Word Bank
                      </button>
                    )}
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* TAB 5: SM-2 WORD BANK & RECALL QUIZ */}
        {activeTab === 'vocab' && (
          <SrsWordBank
            track={track}
            trackLabel={trackMeta.label}
            level={level}
            words={words}
            trackQuizzes={trackQuizzes}
            onUpdateWords={persistWords}
            onResetDefault={() => {
              if (!window.confirm('Restore default starter deck? Custom words will be removed.')) return;
              persistWords(curriculum.starterVocab);
              notify('Deck Reset', 'Restored default executive starter deck.');
            }}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onSpeak={speak}
            onRecordQuizScore={(pct) => {
              const prev = progress.quizBestByTrack[track];
              if (typeof prev !== 'number' || pct > prev) {
                persistProgress({
                  ...progress,
                  quizBestByTrack: { ...progress.quizBestByTrack, [track]: pct },
                });
              }
            }}
            onNotify={notify}
          />
        )}

        {/* TAB 6: IN-CLASS WORKSHOP */}
        {activeTab === 'workshop' && (
          <div className="space-y-6">
            <div className="border-b border-[#dddad0] pb-4">
              <h2 className="font-editorial text-2xl font-semibold text-[#14191f]">
                In-Class Corporate Workshop
              </h2>
              <p className="mt-0.5 text-xs text-[#4b5563]">
                Timed 5-minute executive debates and rapid Czech-to-English phrasing shootouts.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              {activeDebate && (
                <div className="paper-card rounded-2xl p-6 space-y-5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#0d5c55]">
                      5-Minute Debate ({(debateIdx % trackDebates.length) + 1}/{trackDebates.length})
                    </span>
                    <span className="font-mono text-2xl font-bold text-[#14191f]">
                      {String(Math.floor(debateSeconds / 60)).padStart(2, '0')}:
                      {String(debateSeconds % 60).padStart(2, '0')}
                    </span>
                  </div>

                  <div className="rounded-xl border border-[#e6e3da] bg-[#faf9f6] p-4 space-y-2.5">
                    <p className="text-sm font-bold text-[#14191f]">&ldquo;{activeDebate.topic}&rdquo;</p>
                    <div className="space-y-1 text-xs text-[#4b5563]">
                      <div>{activeDebate.teamA}</div>
                      <div>{activeDebate.teamB}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDebateRunning((r) => !r)}
                      className="flex-1 rounded-xl bg-[#0d5c55] py-2.5 text-xs font-semibold text-white"
                    >
                      {debateRunning ? 'Pause' : debateSeconds < 300 ? 'Resume' : 'Start'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDebateRunning(false);
                        setDebateSeconds(300);
                      }}
                      className="rounded-xl bg-[#eeece5] px-3.5 py-2.5 text-xs font-semibold text-[#14191f]"
                    >
                      Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDebateIdx((i) => i + 1);
                        setDebateRunning(false);
                        setDebateSeconds(300);
                      }}
                      className="rounded-xl bg-[#eeece5] px-3.5 py-2.5 text-xs font-semibold text-[#14191f]"
                    >
                      Next →
                    </button>
                  </div>
                </div>
              )}

              {activeShootout && (
                <div className="paper-card rounded-2xl p-6 space-y-5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#0d5c55]">
                      Rapid Shootout ({(shootoutIdx % trackShootouts.length) + 1}/{trackShootouts.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setShootoutIdx((i) => i + 1);
                        setShootoutRevealed(false);
                      }}
                      className="text-xs font-semibold text-[#0d5c55] hover:underline"
                    >
                      Next Phrase →
                    </button>
                  </div>

                  <div className="rounded-xl border border-[#e6e3da] bg-[#faf9f6] p-4 space-y-3">
                    <div>
                      <span className="font-mono text-[10px] font-semibold uppercase text-[#6b7280]">
                        Czech Prompt:
                      </span>
                      <p className="mt-0.5 text-sm font-bold text-[#14191f]">
                        &ldquo;{activeShootout.cz}&rdquo;
                      </p>
                    </div>
                    <div className="border-t border-[#e6e3da] pt-3">
                      <span className="font-mono text-[10px] font-semibold uppercase text-[#0d5c55]">
                        Executive English:
                      </span>
                      {shootoutRevealed ? (
                        <p className="mt-1 text-xs font-semibold italic text-[#14191f]">
                          &ldquo;{activeShootout.en}&rdquo;
                        </p>
                      ) : (
                        <p className="mt-1 text-xs italic text-[#6b7280]">
                          Click below to reveal the C-suite phrasing…
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const next = !shootoutRevealed;
                      setShootoutRevealed(next);
                      if (next && !activeShootout.locked) speak(activeShootout.en);
                    }}
                    className="w-full rounded-xl bg-[#eeece5] py-2.5 text-xs font-semibold text-[#14191f] hover:bg-[#e3e0d6]"
                  >
                    {shootoutRevealed ? 'Hide Answer' : 'Reveal & Listen'}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 7: CUSTOM SCENARIOS STUDIO */}
        {activeTab === 'custom' && (
          <div className="space-y-6">
            <div className="border-b border-[#dddad0] pb-4">
              <h2 className="font-editorial text-2xl font-semibold text-[#14191f]">
                My Custom Scenarios &amp; Pitch Studio
              </h2>
              <p className="mt-0.5 text-xs text-[#4b5563]">
                Prepare for your real upcoming negotiation, vendor renewal, or board pitch—or paste 2 sentences and let AI build the drill for you.
              </p>
            </div>

            {/* 1-Click AI Meeting Prep Generator */}
            <div className="paper-card rounded-2xl border-[#0d5c55]/30 bg-[#e6f2f0]/40 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#0d5c55]" />
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#0d5c55]">
                    1-Click AI Meeting Prep Generator
                  </span>
                </div>
                <span className="text-[11px] text-[#374151]">
                  Auto-fills counterpart, opening pushback &amp; teleprompter script below
                </span>
              </div>
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <input
                  id="ai-meeting-prep-notes"
                  type="text"
                  value={prepNotes}
                  onChange={(e) => setPrepNotes(e.target.value)}
                  placeholder="e.g., Tomorrow I'm negotiating a 5% polymer surcharge with a BMW buyer in Munich; I want to anchor on our 24h JIT delivery and zero-defect audit."
                  className="flex-1 rounded-xl border border-[#d6d2c7] bg-white px-3.5 py-2.5 text-xs text-[#14191f] focus:border-[#0d5c55] focus:outline-none"
                />
                <button
                  id="ai-meeting-prep-btn"
                  type="button"
                  disabled={generatingPrep || prepNotes.trim().length < 10}
                  onClick={handleGenerateMeetingPrep}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#0d5c55] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#094540] disabled:opacity-50 transition"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {generatingPrep ? 'Generating…' : 'Generate Drill'}
                </button>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              <div className="paper-card rounded-2xl p-6 space-y-4 lg:col-span-6">
                <div className="border-b border-[#e6e3da] pb-3 font-mono text-xs font-bold uppercase tracking-wider text-[#0d5c55]">
                  {editingScenarioId ? 'Edit Custom Drill' : 'Create New Custom Drill'}
                </div>
                <div className="space-y-3 text-xs">
                  <div>
                    <label className="mb-1 block font-semibold text-[#1f2937]">Scenario Title *</label>
                    <input
                      type="text"
                      value={csTitle}
                      onChange={(e) => setCsTitle(e.target.value)}
                      placeholder="e.g., Q4 Price Renegotiation with Bosch Buyer"
                      className="w-full rounded-lg border border-[#d6d2c7] bg-[#faf9f6] px-3 py-2 text-[#14191f]"
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-semibold text-[#1f2937]">Counterpart Name *</label>
                      <input
                        type="text"
                        value={csName}
                        onChange={(e) => setCsName(e.target.value)}
                        placeholder="Thomas Weber"
                        className="w-full rounded-lg border border-[#d6d2c7] bg-[#faf9f6] px-3 py-2 text-[#14191f]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-[#1f2937]">Role / Company</label>
                      <input
                        type="text"
                        value={csRole}
                        onChange={(e) => setCsRole(e.target.value)}
                        placeholder="Lead Buyer (Stuttgart)"
                        className="w-full rounded-lg border border-[#d6d2c7] bg-[#faf9f6] px-3 py-2 text-[#14191f]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-[#1f2937]">Opening Pushback *</label>
                    <textarea
                      rows={3}
                      value={csOpening}
                      onChange={(e) => setCsOpening(e.target.value)}
                      placeholder="Your surcharge is 6% above target. Why shouldn't we shift volume?"
                      className="w-full rounded-lg border border-[#d6d2c7] bg-[#faf9f6] p-3 text-[#14191f]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-[#1f2937]">Key Argument Reminder</label>
                    <input
                      type="text"
                      value={csTip}
                      onChange={(e) => setCsTip(e.target.value)}
                      placeholder="Highlight 24h JIT delivery and zero-defect IATF score."
                      className="w-full rounded-lg border border-[#d6d2c7] bg-[#faf9f6] px-3 py-2 text-[#14191f]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-[#1f2937]">Prepared Pitch Script</label>
                    <textarea
                      rows={3}
                      value={csPitch}
                      onChange={(e) => setCsPitch(e.target.value)}
                      placeholder="Optional response script for Teleprompter rehearsal…"
                      className="w-full rounded-lg border border-[#d6d2c7] bg-[#faf9f6] p-3 text-[#14191f]"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => handleSaveCustomScenario(true)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0d5c55] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#094540]"
                  >
                    <Play className="h-3.5 w-3.5" />
                    {editingScenarioId ? 'Update & Practice' : 'Save & Practice Now'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveCustomScenario(false)}
                    className="rounded-xl border border-[#d6d2c7] bg-white px-4 py-2.5 text-xs font-semibold text-[#14191f]"
                  >
                    {editingScenarioId ? 'Save Changes' : 'Save to List'}
                  </button>
                  {editingScenarioId && (
                    <button
                      type="button"
                      onClick={clearScenarioForm}
                      className="rounded-xl border border-[#d6d2c7] bg-white px-3 py-2.5 text-xs font-medium text-[#4b5563]"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>

              <div className="paper-card rounded-2xl p-6 space-y-4 lg:col-span-6">
                <div className="flex items-center justify-between border-b border-[#e6e3da] pb-3">
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#0d5c55]">
                    Your Saved Scenarios ({customScenarios.length})
                  </span>
                </div>

                {customScenarios.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#d6d2c7] bg-[#faf9f6] p-6 text-center text-xs text-[#6b7280]">
                    No custom scenarios yet. Add an upcoming meeting on the left to rehearse it with AI coaching.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {customScenarios.map((item) => (
                      <div key={item.id} className="rounded-xl border border-[#e6e3da] bg-[#faf9f6] p-4 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-sm font-bold text-[#14191f]">{item.title}</div>
                            <div className="text-[11px] font-semibold text-[#0d5c55]">
                              {item.name} · {item.role}
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleEditCustomScenario(item)}
                              title="Edit"
                              className="rounded p-1 text-[#6b7280] hover:bg-[#eeece5] hover:text-[#0d5c55]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteCustomScenario(item)}
                              title="Delete"
                              className="rounded p-1 text-[#9ca3af] hover:bg-rose-50 hover:text-rose-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="text-xs italic text-[#4b5563]">&ldquo;{item.initialMessage}&rdquo;</p>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedScenarioKey(item.id);
                              setActiveTab('roleplay');
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#0d5c55] px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            <Mic className="h-3 w-3" />
                            Practice in AI Simulator
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedPitchKey(item.id);
                              setActiveTab('teleprompter');
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#d6d2c7] bg-white px-3 py-1.5 text-xs font-semibold text-[#14191f]"
                          >
                            <Presentation className="h-3 w-3 text-[#0d5c55]" />
                            Rehearse in Prompter
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      <DemoInquiryModal
        open={demoModalOpen}
        onClose={() => setDemoModalOpen(false)}
        defaultTrack={track}
      />

      <BetaFeedbackModal
        open={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
        defaultPathway="executive"
        entitlement={entitlement}
      />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-3 rounded-xl border border-[#d6d2c7] bg-white px-4 py-3 text-xs shadow-lg">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-[#0d5c55]" />
          <div>
            <div className="font-bold text-[#14191f]">{toast.title}</div>
            <div className="text-[#4b5563]">{toast.body}</div>
          </div>
        </div>
      )}
    </div>
  );
}
