'use client';

import { useState } from 'react';
import { Check, Copy, Mail, MessageSquareHeart, Star, X } from 'lucide-react';
import type { UserEntitlementContext } from '@/types/curriculum';

interface BetaFeedbackModalProps {
  open: boolean;
  onClose: () => void;
  defaultPathway?: 'executive' | 'cambridge' | 'both';
  entitlement?: UserEntitlementContext;
}

const FEATURES = [
  'AI Roleplay & Coaching Scorecard',
  'Executive Email & Slack Clinic',
  '1-Click AI Meeting Prep',
  'Cambridge AI Writing (0–5) Examiner',
  'Cambridge AI Speaking Examiner',
  'Cambridge Use of English Drills',
  'Spaced-Repetition Word Bank',
];

const FAIR_PRICE_OPTIONS = [
  '€15–€20 / month',
  '€25–€30 / month',
  '€35–€45 / month',
  '€39–€49 one-time Exam Pass',
  'My company would pay',
  'Would only use Free',
];

export function BetaFeedbackModal({
  open,
  onClose,
  defaultPathway = 'both',
  entitlement,
}: BetaFeedbackModalProps) {
  const [rating, setRating] = useState<number>(5);
  const [pathway, setPathway] = useState<'executive' | 'cambridge' | 'both'>(defaultPathway);
  const [favoriteFeature, setFavoriteFeature] = useState<string>(FEATURES[0]);
  const [fairPrice, setFairPrice] = useState<string>('€25–€30 / month');
  const [notes, setNotes] = useState<string>('');
  const [name, setName] = useState<string>(entitlement?.fullName || entitlement?.trial?.name || '');
  const [email, setEmail] = useState<string>(entitlement?.email || entitlement?.trial?.email || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<{ contactEmail: string; summaryText: string } | null>(
    null
  );
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  function buildSummaryText() {
    return [
      `ExecuSpeak Beta Feedback (${rating}/5 stars)`,
      `Pathway tested: ${pathway}`,
      `Most useful feature: ${favoriteFeature}`,
      `Fair price estimate: ${fairPrice}`,
      `Tester: ${name || 'Anonymous'}${email ? ` <${email}>` : ''}`,
      entitlement?.trial?.code ? `Invite code: ${entitlement.trial.code}` : '',
      notes.trim() ? `Notes:\n${notes.trim()}` : 'Notes: (none)',
    ]
      .filter(Boolean)
      .join('\n');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rating,
          pathway,
          favoriteFeature,
          fairPrice,
          notes,
          name,
          email,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not submit feedback.');
        return;
      }
      setSubmitted({
        contactEmail: data.contactEmail || 'jwhyler1988@gmail.com',
        summaryText: buildSummaryText(),
      });
    } catch {
      setError('Network error — please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function copySummary() {
    if (!submitted) return;
    try {
      await navigator.clipboard.writeText(submitted.summaryText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore clipboard errors in restricted contexts
    }
  }

  function resetAndClose() {
    setSubmitted(null);
    setError(null);
    setNotes('');
    onClose();
  }

  return (
    <div
      id="beta-feedback-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14191f]/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="beta-feedback-title"
    >
      <div className="paper-card relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-[#faf9f6] p-6 shadow-2xl">
        <button
          type="button"
          onClick={resetAndClose}
          aria-label="Close feedback dialog"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-[#6b7280] hover:bg-[#eeece5] hover:text-[#14191f]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#e6f2f0] text-[#0d5c55]">
            <MessageSquareHeart className="h-4 w-4" />
          </div>
          <div>
            <h2 id="beta-feedback-title" className="font-editorial text-xl font-semibold text-[#14191f]">
              Beta Tester Feedback
            </h2>
            <p className="text-xs text-[#4b5563]">
              Takes 30 seconds — helps shape ExecuSpeak before public launch.
            </p>
          </div>
        </div>

        {submitted ? (
          <div id="beta-feedback-success" className="mt-5 space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-950">
              <p className="font-semibold">Thank you! Your feedback has been recorded.</p>
              <p className="mt-1 text-emerald-800">
                Want to also send a quick copy directly to Josh by email or WhatsApp/Slack?
              </p>
            </div>

            <pre className="whitespace-pre-wrap rounded-xl border border-[#dddad0] bg-white p-3.5 font-mono text-[11px] leading-relaxed text-[#374151]">
              {submitted.summaryText}
            </pre>

            <div className="flex flex-wrap gap-2">
              <a
                href={`mailto:${submitted.contactEmail}?subject=${encodeURIComponent(
                  'ExecuSpeak Beta Feedback'
                )}&body=${encodeURIComponent(submitted.summaryText)}`}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0d5c55] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#094540]"
              >
                <Mail className="h-3.5 w-3.5" />
                Email to {submitted.contactEmail}
              </a>
              <button
                type="button"
                onClick={copySummary}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#d6d2c7] bg-white px-4 py-2.5 text-xs font-semibold text-[#14191f] hover:bg-[#eeece5]"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[#0d5c55]" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy Text'}
              </button>
            </div>

            <button
              type="button"
              onClick={resetAndClose}
              className="w-full rounded-xl border border-[#dddad0] py-2 text-xs font-semibold text-[#4b5563] hover:bg-[#eeece5]"
            >
              Back to Workspace
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {/* Rating */}
            <div>
              <label className="block text-xs font-semibold text-[#14191f]">
                1. Overall impression so far
              </label>
              <div className="mt-2 flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className={`flex h-9 w-9 items-center justify-center rounded-lg border transition ${
                      star <= rating
                        ? 'border-amber-300 bg-[#fef6e4] text-[#a16207]'
                        : 'border-[#dddad0] bg-white text-[#9ca3af] hover:bg-[#eeece5]'
                    }`}
                    aria-label={`Rate ${star} out of 5`}
                  >
                    <Star className={`h-4 w-4 ${star <= rating ? 'fill-current' : ''}`} />
                  </button>
                ))}
                <span className="ml-2 font-mono text-xs font-semibold text-[#4b5563]">
                  {rating} / 5
                </span>
              </div>
            </div>

            {/* Pathway */}
            <div>
              <label className="block text-xs font-semibold text-[#14191f]">
                2. Which side did you try?
              </label>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'executive', label: 'Executive Business' },
                    { id: 'cambridge', label: 'Cambridge A2–C1' },
                    { id: 'both', label: 'Both' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPathway(item.id)}
                    className={`rounded-lg border px-2.5 py-2 text-[11px] font-semibold transition ${
                      pathway === item.id
                        ? 'border-[#0d5c55] bg-[#0d5c55] text-white'
                        : 'border-[#d6d2c7] bg-white text-[#374151] hover:bg-[#eeece5]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Favorite feature */}
            <div>
              <label htmlFor="feedback-feature" className="block text-xs font-semibold text-[#14191f]">
                3. Most valuable feature
              </label>
              <select
                id="feedback-feature"
                value={favoriteFeature}
                onChange={(e) => setFavoriteFeature(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#d6d2c7] bg-white px-3 py-2 text-xs font-medium text-[#14191f] focus:border-[#0d5c55] focus:outline-none"
              >
                {FEATURES.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            {/* Fair price willingness */}
            <div>
              <label className="block text-xs font-semibold text-[#14191f]">
                4. What price feels fair if you used this regularly?
              </label>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {FAIR_PRICE_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setFairPrice(opt)}
                    className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                      fairPrice === opt
                        ? 'border-[#0d5c55] bg-[#e6f2f0] text-[#0d5c55]'
                        : 'border-[#d6d2c7] bg-white text-[#4b5563] hover:bg-[#eeece5]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {/* Notes */}
            <div>
              <label htmlFor="feedback-notes" className="block text-xs font-semibold text-[#14191f]">
                5. Anything confusing, broken, or missing?
              </label>
              <textarea
                id="feedback-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Be brutally honest — e.g., what made you smile, or where did you get stuck?"
                className="mt-1.5 w-full rounded-xl border border-[#d6d2c7] bg-white p-3 text-xs text-[#14191f] focus:border-[#0d5c55] focus:outline-none"
              />
            </div>

            {/* Optional tester details */}
            <div className="grid gap-2.5 sm:grid-cols-2">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name (optional)"
                className="rounded-xl border border-[#d6d2c7] bg-white px-3 py-2 text-xs text-[#14191f] focus:border-[#0d5c55] focus:outline-none"
              />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your email (optional)"
                className="rounded-xl border border-[#d6d2c7] bg-white px-3 py-2 text-xs text-[#14191f] focus:border-[#0d5c55] focus:outline-none"
              />
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                {error}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={resetAndClose}
                className="rounded-xl border border-[#d6d2c7] bg-white px-4 py-2 text-xs font-semibold text-[#4b5563] hover:bg-[#eeece5]"
              >
                Cancel
              </button>
              <button
                id="beta-feedback-submit"
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0d5c55] px-5 py-2 text-xs font-semibold text-white hover:bg-[#094540] disabled:opacity-50"
              >
                {submitting ? 'Sending…' : 'Submit Feedback'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
