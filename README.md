# ExecuSpeak — Phase 2 Paid SaaS Application

Full-stack **Next.js (App Router + TypeScript + Tailwind CSS) + Supabase + Google Gemini AI + Stripe** executive English platform.

## Key Capabilities
- **Conversion Marketing Landing Page (`/`) & Pricing (`/pricing`)**: Live Czenglish → C-Suite register showcase, monthly/annual Stripe Checkout toggle, B2B Corporate Demo modal, and GDPR / Terms legal pages (`/legal/privacy`, `/legal/terms`).
- **Server-Side Freemium & Pro Gating (`/app`)**: Free users get Module 1 in all 3 tracks + 5 AI turns (locked modules never ship full curriculum in HTML/RSC); Executive Pro unlocks all 30 briefings, 30 roleplays, 30 pitches, 10 grammar drills, 30 recall quizzes, and unlimited custom scenarios.
- **Google Gemini AI Roleplay + Executive Coaching Scorecards (`/api/roleplay`)**: Live counterparty pushback + structured scoring (Overall, Diplomacy, Clarity, Executive Register), Czenglish trap detection, and a one-click C-Suite Rewrite saved straight to the Word Bank.
- **SM-2 Spaced Repetition Word Bank**: Real Again / Hard / Good / Easy scheduling with due-card queues, dynamic Word Bank recall quizzes, full CRUD, and JSON backup import/export.
- **Stripe Billing & EU VAT**: Checkout (`tax_id_collection` enabled for EU/Czech DIČ), Billing Portal (`/api/stripe/portal`), and signature-verified webhook (`/api/stripe/webhook`) syncing entitlements to Supabase.

## Quick Local Start (Works Immediately in Interactive Preview Mode)
```bash
npm install
npm run dev
```
Open `/app` for the Free tier experience or `/app?plan=pro` to preview Executive Pro locally without configuring external keys yet.

## Production Launch Checklist (Vercel + Supabase + Gemini + Stripe)
1. **Environment Variables**: Copy `.env.example` to `.env.local` (and add the same keys in Vercel Project Settings).
2. **Supabase**: Create a project at [supabase.com](https://supabase.com), run `supabase/schema.sql` in the SQL Editor, and enable Email Magic Link / Password auth with redirect URL `https://<your-domain>/auth/callback`.
3. **Google Gemini**: Create an API key at [aistudio.google.com/apikey](https://aistudio.google.com/apikey) and set `GEMINI_API_KEY`.
4. **Stripe**: Create an Executive Pro product with Monthly (€39) and Annual (€349) EUR prices, set `STRIPE_SECRET_KEY`, `STRIPE_PRICE_PRO_MONTHLY`, `STRIPE_PRICE_PRO_ANNUAL`, and configure a webhook pointing to `https://<your-domain>/api/stripe/webhook` for `checkout.session.completed`, `customer.subscription.updated`, and `customer.subscription.deleted`.
5. **Deploy**: Push this folder to a GitHub repository and import into Vercel.
