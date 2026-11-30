'use client';

import { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Copy, Mail, Send, X } from 'lucide-react';
import type { TrackId } from '@/types/curriculum';

interface DemoInquiryModalProps {
  open: boolean;
  onClose: () => void;
  defaultTrack?: TrackId;
}

const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || 'jwhyler1988@gmail.com';
const BOOKING_URL = process.env.NEXT_PUBLIC_BOOKING_URL || '';

export function DemoInquiryModal({ open, onClose, defaultTrack = 'ecommerce' }: DemoInquiryModalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const formattedBody = [
    'Hello,',
    '',
    'I would like to schedule a 20-minute demo of ExecuSpeak Corporate Edition for our team.',
    '',
    `Name & Role: ${name || 'Not provided'}`,
    `Work Email: ${email || 'Not provided'}`,
    `Company & Team Size: ${company || 'Not provided'}`,
    `Preferred Sector Track: ${defaultTrack}`,
    notes ? `Key Focus Areas: ${notes}` : null,
    '',
    `Best regards,`,
    name || 'Corporate Leader',
  ]
    .filter((l) => l !== null)
    .join('\n');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/demo-inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          company,
          preferredTrack: defaultTrack,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus({ type: 'error', text: data.error || 'Please check your details and try again.' });
        return;
      }

      if (data.persisted) {
        setStatus({ type: 'success', text: data.message });
        setName('');
        setEmail('');
        setCompany('');
        setNotes('');
      } else {
        const subject = `ExecuSpeak Corporate Demo Request — ${company}`;
        const mailto = `mailto:${encodeURIComponent(CONTACT_EMAIL)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(formattedBody)}`;
        window.location.href = mailto;
        setStatus({
          type: 'success',
          text: `Prepared an email draft addressed to ${CONTACT_EMAIL}. If your mail client did not open, click "Copy Text" below.`,
        });
      }
    } catch {
      setStatus({ type: 'error', text: 'Network error. Use "Copy Text" or email us directly.' });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(
        `To: ${CONTACT_EMAIL}\nSubject: ExecuSpeak Corporate Demo Request — ${company || 'Enterprise Team'}\n\n${formattedBody}`
      );
      setStatus({ type: 'info', text: 'Formatted inquiry copied to clipboard.' });
    } catch {
      setStatus({ type: 'error', text: 'Clipboard unavailable in this browser.' });
    }
  }

  const hasBookingUrl = Boolean(BOOKING_URL && /^https?:\/\//i.test(BOOKING_URL));

  return (
    <div
      id="corporate-demo-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14191f]/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-modal-title"
    >
      <div className="paper-card w-full max-w-lg rounded-2xl p-6 sm:p-7 space-y-5">
        <div className="flex items-start justify-between gap-4 border-b border-[#e6e3da] pb-4">
          <div>
            <h3 id="demo-modal-title" className="font-editorial text-2xl font-semibold tracking-tight text-[#14191f]">
              Request Corporate Custom Edition
            </h3>
            <p className="mt-1 text-xs text-[#4b5563]">
              Branded training portals with your exact KPIs, vendor scenarios, EU VAT invoicing, and live workshops.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#6b7280] hover:bg-[#eeece5] hover:text-[#14191f] transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {hasBookingUrl && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[#0d5c55]/25 bg-[#e6f2f0] p-3.5">
            <div className="text-xs">
              <div className="font-semibold text-[#0d5c55]">Pick a 20-minute slot directly</div>
              <div className="text-[#2f4f4b]">Walk through team seats and custom company tracks live.</div>
            </div>
            <a
              href={BOOKING_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#0d5c55] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#094540] transition"
            >
              <Calendar className="h-3.5 w-3.5" />
              Book Call
            </a>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="b2b-name" className="mb-1 block font-semibold text-[#1f2937]">
                Your Name &amp; Role *
              </label>
              <input
                id="b2b-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jana Nováková, HR Director"
                className="w-full rounded-lg border border-[#d6d2c7] bg-[#faf9f6] px-3 py-2 text-[#14191f] focus:border-[#0d5c55] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="b2b-email" className="mb-1 block font-semibold text-[#1f2937]">
                Work Email *
              </label>
              <input
                id="b2b-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="jana@company.cz"
                className="w-full rounded-lg border border-[#d6d2c7] bg-[#faf9f6] px-3 py-2 text-[#14191f] focus:border-[#0d5c55] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="b2b-company" className="mb-1 block font-semibold text-[#1f2937]">
              Company &amp; Team Size *
            </label>
            <input
              id="b2b-company"
              type="text"
              required
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="e.g., 15 managers across Retail / Finance / Plant Ops"
              className="w-full rounded-lg border border-[#d6d2c7] bg-[#faf9f6] px-3 py-2 text-[#14191f] focus:border-[#0d5c55] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="b2b-notes" className="mb-1 block font-semibold text-[#1f2937]">
              Priority Scenarios or Goals (Optional)
            </label>
            <textarea
              id="b2b-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Board reporting, German OEM audits, supplier rebate renewals..."
              className="w-full rounded-lg border border-[#d6d2c7] bg-[#faf9f6] px-3 py-2 text-[#14191f] focus:border-[#0d5c55] focus:outline-none"
            />
          </div>

          {status && (
            <div
              className={`flex items-start gap-2 rounded-lg border p-3 text-xs ${
                status.type === 'success'
                  ? 'border-[#0d5c55]/30 bg-[#e6f2f0] text-[#094540]'
                  : status.type === 'error'
                    ? 'border-rose-300 bg-rose-50 text-rose-900'
                    : 'border-amber-300 bg-amber-50 text-amber-950'
              }`}
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{status.text}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#d6d2c7] bg-[#f6f5f1] px-3 py-2 font-medium text-[#374151] hover:bg-[#eeece5] transition"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy Text
              </button>
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="inline-flex items-center gap-1 text-[11px] text-[#0d5c55] hover:underline"
              >
                <Mail className="h-3 w-3" />
                {CONTACT_EMAIL}
              </a>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg px-3.5 py-2 font-medium text-[#4b5563] hover:bg-[#eeece5] transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0d5c55] px-4 py-2 font-semibold text-white hover:bg-[#094540] disabled:opacity-60 transition"
              >
                <Send className="h-3.5 w-3.5" />
                {submitting ? 'Sending…' : 'Send Inquiry'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
