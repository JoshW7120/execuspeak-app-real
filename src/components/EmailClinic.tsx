'use client';

import { useState } from 'react';
import { BookmarkPlus, CheckCircle2, Copy, Mail, MessageSquare, Sparkles } from 'lucide-react';
import type { EmailClinicResult } from '@/types/cambridge';

interface EmailClinicProps {
  onSavePhrase: (phrase: string, context: string) => void;
  onNotify: (title: string, body: string) => void;
}

const SAMPLE_DRAFT =
  'Hello Thomas, please be informed that we cannot accept your 6% price discount because according to me our energy and polymer costs went up too much. We must make a meeting next week to talk about new conditions.';

export function EmailClinic({ onSavePhrase, onNotify }: EmailClinicProps) {
  const [channel, setChannel] = useState<'email' | 'slack'>('email');
  const [tone, setTone] = useState<'diplomatic' | 'board' | 'escalation' | 'concise'>('diplomatic');
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<EmailClinicResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handlePolish() {
    if (draft.trim().length < 10 || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/email-clinic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ draft, tone, channel }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not rewrite message.');
        return;
      }
      setResult(data.result);
    } catch {
      setError('Connection error while contacting Email Clinic.');
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    if (!result) return;
    const text =
      channel === 'email'
        ? `Subject: ${result.subjectLine}\n\n${result.rewrittenEmail}`
        : result.rewrittenEmail;
    try {
      await navigator.clipboard.writeText(text);
      onNotify('Copied', 'Polished message copied to clipboard.');
    } catch {
      onNotify('Copy Notice', 'Please select and copy the text manually.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-[#dddad0] pb-4">
        <h2 className="font-editorial text-2xl font-semibold text-[#14191f]">
          Executive Email &amp; Teams Clinic
        </h2>
        <p className="mt-0.5 text-xs text-[#4b5563]">
          Paste a rough corporate email or Slack/Teams message. Gemini strips out Czenglish phrasing and upgrades it to your chosen executive tone.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="paper-card rounded-2xl p-6 space-y-4 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-lg border border-[#d6d2c7] bg-[#faf9f6] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setChannel('email')}
                className={`inline-flex items-center gap-1 rounded-md px-3 py-1.5 font-semibold ${
                  channel === 'email' ? 'bg-[#0d5c55] text-white' : 'text-[#4b5563]'
                }`}
              >
                <Mail className="h-3.5 w-3.5" />
                Email
              </button>
              <button
                type="button"
                onClick={() => setChannel('slack')}
                className={`inline-flex items-center gap-1 rounded-md px-3 py-1.5 font-semibold ${
                  channel === 'slack' ? 'bg-[#0d5c55] text-white' : 'text-[#4b5563]'
                }`}
              >
                <MessageSquare className="h-3.5 w-3.5" />
                Slack / Teams
              </button>
            </div>

            <button
              type="button"
              onClick={() => setDraft(SAMPLE_DRAFT)}
              className="text-xs font-semibold text-[#0d5c55] hover:underline"
            >
              Load Sample Draft
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            {(
              [
                ['diplomatic', 'Diplomatic Pushback'],
                ['board', 'Board Summary'],
                ['escalation', 'SLA Escalation'],
                ['concise', 'Concise C-Suite'],
              ] as const
            ).map(([t, label]) => (
              <button
                key={t}
                type="button"
                onClick={() => setTone(t)}
                className={`rounded-lg border px-3 py-2 text-left font-semibold transition ${
                  tone === t
                    ? 'border-[#0d5c55] bg-[#e6f2f0] text-[#094540]'
                    : 'border-[#d6d2c7] bg-[#faf9f6] text-[#374151] hover:bg-[#eeece5]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <textarea
            id="email-clinic-draft"
            rows={7}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Paste your rough English draft here…"
            className="w-full rounded-xl border border-[#d6d2c7] bg-[#faf9f6] p-3.5 text-xs leading-relaxed text-[#14191f] focus:border-[#0d5c55] focus:outline-none"
          />

          {error && (
            <div className="rounded-lg border border-rose-300 bg-rose-50 p-3 text-xs text-rose-900">
              {error}
            </div>
          )}

          <button
            id="email-clinic-submit"
            type="button"
            disabled={loading || draft.trim().length < 10}
            onClick={handlePolish}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0d5c55] py-2.5 text-xs font-semibold text-white hover:bg-[#094540] disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" />
            {loading ? 'Polishing Register…' : 'Upgrade to C-Suite Register'}
          </button>
        </div>

        <div id="email-clinic-output" className="paper-card rounded-2xl p-6 space-y-4 lg:col-span-6">
          <div className="flex items-center justify-between border-b border-[#e6e3da] pb-3">
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#0d5c55]">
              Executive Rewrite
            </span>
            {result && (
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 rounded-lg bg-[#eeece5] px-2.5 py-1 text-xs font-semibold text-[#14191f] hover:bg-[#e3e0d6]"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy
              </button>
            )}
          </div>

          {!result ? (
            <div className="rounded-xl border border-dashed border-[#d6d2c7] bg-[#faf9f6] p-8 text-center text-xs text-[#6b7280]">
              Paste an email or load the sample draft to see an instant C-suite rewrite with Czenglish fixes highlighted.
            </div>
          ) : (
            <div className="space-y-4 text-xs">
              {channel === 'email' && (
                <div className="rounded-lg border border-[#e6e3da] bg-[#faf9f6] px-3.5 py-2">
                  <span className="font-mono text-[10px] font-bold uppercase text-[#6b7280]">Subject: </span>
                  <span className="font-bold text-[#14191f]">{result.subjectLine}</span>
                </div>
              )}

              <div className="whitespace-pre-wrap rounded-xl border border-[#0d5c55]/25 bg-[#e6f2f0]/50 p-4 leading-relaxed text-[#14191f]">
                {result.rewrittenEmail}
              </div>

              {result.czenglishFixes.length > 0 && (
                <div className="space-y-1.5">
                  <div className="font-mono text-[10px] font-bold uppercase text-[#0d5c55]">
                    What Was Fixed
                  </div>
                  {result.czenglishFixes.map((f) => (
                    <div key={f} className="flex items-start gap-1.5 text-[#374151]">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0d5c55]" />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              )}

              {result.keyUpgrades.length > 0 && (
                <div className="space-y-1.5 border-t border-[#e6e3da] pt-3">
                  <div className="font-mono text-[10px] font-bold uppercase text-[#6b7280]">
                    Save Reusable Phrases to SM-2 Deck
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {result.keyUpgrades.map((phrase) => (
                      <button
                        key={phrase}
                        type="button"
                        onClick={() => onSavePhrase(phrase, result.rewrittenEmail.slice(0, 140))}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#0d5c55]/25 bg-white px-2.5 py-1 font-semibold text-[#0d5c55] hover:bg-[#e6f2f0]"
                      >
                        <BookmarkPlus className="h-3 w-3" />
                        {phrase}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
