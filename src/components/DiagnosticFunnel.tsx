'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Briefcase, CheckCircle2, GraduationCap, RotateCcw, Sparkles } from 'lucide-react';
import { DIAGNOSTIC_QUESTIONS } from '@/data/cambridge';

export function PathwayFunnelAndDiagnostic() {
  const [pathway, setPathway] = useState<'executive' | 'cambridge' | null>(null);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [finished, setFinished] = useState(false);

  const questions = pathway
    ? DIAGNOSTIC_QUESTIONS.filter((q) => q.pathway === pathway)
    : [];
  const currentQ = questions[step];

  function startDiagnostic(nextPathway: 'executive' | 'cambridge') {
    setPathway(nextPathway);
    setStep(0);
    setAnswers([]);
    setFinished(false);
  }

  function pickOption(optIdx: number) {
    const nextAnswers = [...answers, optIdx];
    setAnswers(nextAnswers);
    if (step + 1 >= questions.length) {
      setFinished(true);
    } else {
      setStep((s) => s + 1);
    }
  }

  const score = answers.reduce(
    (acc, ans, idx) => acc + (questions[idx]?.correctIdx === ans ? 1 : 0),
    0
  );

  const recommendedCambridgeLevel =
    score >= 5 ? 'C1' : score >= 3 ? 'B2' : score >= 2 ? 'B1' : 'A2';
  const estimatedScale =
    score >= 5 ? 186 : score === 4 ? 172 : score === 3 ? 162 : score === 2 ? 148 : 128;

  return (
    <section id="choose-pathway" className="border-b border-[#dddad0] bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#0d5c55]">
            Choose Your Learning Path
          </p>
          <h2 className="font-editorial mt-2 text-3xl font-semibold tracking-tight text-[#14191f] sm:text-4xl">
            Two specialized tracks—one intelligent coaching engine.
          </h2>
          <p className="mt-2 text-sm text-[#4b5563]">
            Select your goal below to enter the tailored workspace immediately, or take our free 60-second placement check first.
          </p>
        </div>

        {/* Two Distinct Visitor Funnel Cards */}
        <div className="grid gap-6 md:grid-cols-2">
          {/* Option 1: Executive & Corporate Business */}
          <div className="paper-card flex flex-col justify-between rounded-2xl border-2 border-[#0d5c55]/25 p-7 space-y-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#0d5c55] text-white">
                  <Briefcase className="h-5 w-5" />
                </span>
                <span className="rounded-md bg-[#e6f2f0] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#0d5c55]">
                  B1–C1 Business &amp; C-Suite
                </span>
              </div>
              <h3 className="font-editorial text-2xl font-semibold text-[#14191f]">
                Executive &amp; Corporate English
              </h3>
              <p className="text-xs leading-relaxed text-[#4b5563]">
                Built for managers, directors, and enterprise teams leading board reviews, vendor negotiations, M&amp;A calls, and international audits.
              </p>
              <ul className="space-y-1.5 pt-1 text-xs text-[#374151]">
                <li>• 30 Sector Dossiers (Retail, Finance &amp; M&amp;A, Manufacturing)</li>
                <li>• Live Gemini AI Boardroom Pushback &amp; Coaching Scorecards</li>
                <li>• Executive Email &amp; Teams Clinic + 1-Click Meeting Prep</li>
              </ul>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <Link
                id="funnel-enter-executive"
                href="/app"
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0d5c55] px-4 py-3 text-xs font-semibold text-white hover:bg-[#094540] transition"
              >
                Enter Executive Workspace
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <button
                id="funnel-diag-executive"
                type="button"
                onClick={() => startDiagnostic('executive')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#d6d2c7] bg-[#faf9f6] px-4 py-3 text-xs font-semibold text-[#14191f] hover:bg-[#eeece5] transition"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#0d5c55]" />
                60s Business Check
              </button>
            </div>
          </div>

          {/* Option 2: Cambridge Exam Prep A2-C1 */}
          <div className="paper-card flex flex-col justify-between rounded-2xl border-2 border-[#a16207]/25 p-7 space-y-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#14191f] text-white">
                  <GraduationCap className="h-5 w-5" />
                </span>
                <span className="rounded-md bg-[#fef6e4] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#a16207]">
                  A2 · B1 · B2 · C1 Cambridge
                </span>
              </div>
              <h3 className="font-editorial text-2xl font-semibold text-[#14191f]">
                Cambridge Exam Certification Prep
              </h3>
              <p className="text-xs leading-relaxed text-[#4b5563]">
                Built for learners, university applicants, and professionals aiming to pass A2 Key, B1 Preliminary, B2 First (FCE), or C1 Advanced (CAE).
              </p>
              <ul className="space-y-1.5 pt-1 text-xs text-[#374151]">
                <li>• Use of English (Key Word Transformations, Word Formation, Cloze)</li>
                <li>• AI Writing Examiner graded on official 0–5 Cambridge bands</li>
                <li>• Timed AI Speaking Examiner (Parts 1–4) + Exam Countdown</li>
              </ul>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <Link
                id="funnel-enter-cambridge"
                href="/cambridge"
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#14191f] px-4 py-3 text-xs font-semibold text-white hover:bg-[#27303a] transition"
              >
                Enter Cambridge Trainer
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <button
                id="funnel-diag-cambridge"
                type="button"
                onClick={() => startDiagnostic('cambridge')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#d6d2c7] bg-[#faf9f6] px-4 py-3 text-xs font-semibold text-[#14191f] hover:bg-[#eeece5] transition"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#a16207]" />
                Find My Level (A2–C1)
              </button>
            </div>
          </div>
        </div>

        {/* Interactive 5-Question Placement Diagnostic Drawer */}
        {pathway && (
          <div id="landing-diagnostic-box" className="paper-card rounded-2xl border-[#0d5c55]/35 bg-[#faf9f6] p-6 sm:p-7">
            {finished ? (
              <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-[#0d5c55]">
                    <CheckCircle2 className="h-4 w-4" />
                    Diagnostic Complete — {score} / {questions.length}
                  </div>
                  <h3 className="font-editorial text-2xl font-semibold text-[#14191f]">
                    {pathway === 'cambridge'
                      ? `Recommended Target: Cambridge ${recommendedCambridgeLevel} (Est. Scale ${estimatedScale})`
                      : score >= 4
                        ? 'Recommended Track: B2–C1 C-Suite Executive English'
                        : 'Recommended Track: B1–B2 Operational Management English'}
                  </h3>
                  <p className="max-w-xl text-xs text-[#4b5563]">
                    {pathway === 'cambridge'
                      ? `Jump straight into the ${recommendedCambridgeLevel} Use of English, AI Writing 0–5 Examiner, and Speaking mock exam workspace.`
                      : 'Start with Module 1 free—practice live Gemini AI stakeholder pushback, Email Clinic rewrites, and SM-2 vocabulary retention.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <Link
                    href={
                      pathway === 'cambridge'
                        ? `/cambridge?level=${recommendedCambridgeLevel}`
                        : '/app'
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0d5c55] px-5 py-3 text-xs font-semibold text-white hover:bg-[#094540]"
                  >
                    Launch Matched Workspace
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => startDiagnostic(pathway)}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#d6d2c7] bg-white px-3.5 py-3 text-xs font-semibold text-[#374151]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Retake
                  </button>
                </div>
              </div>
            ) : currentQ ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-[#e6e3da] pb-3 text-xs">
                  <span className="font-mono font-bold uppercase text-[#0d5c55]">
                    {pathway === 'cambridge' ? 'Cambridge A2–C1 Placement' : 'Executive Readiness Check'} ·{' '}
                    {currentQ.skillArea} ({currentQ.levelTag})
                  </span>
                  <span className="font-mono font-semibold text-[#4b5563]">
                    Question {step + 1} / {questions.length}
                  </span>
                </div>

                <div className="text-base font-bold text-[#14191f]">{currentQ.question}</div>

                <div className="grid gap-2">
                  {currentQ.options.map((opt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => pickOption(idx)}
                      className="w-full rounded-xl border border-[#d6d2c7] bg-white p-3.5 text-left text-xs font-medium text-[#14191f] hover:border-[#0d5c55] hover:bg-[#e6f2f0]/50 transition"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </section>
  );
}
