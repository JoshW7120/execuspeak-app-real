-- ============================================================================
-- ExecuSpeak SaaS — Supabase Postgres Schema & Row-Level Security (RLS)
-- Run this SQL in your Supabase SQL Editor to initialize the database.
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. User Profiles & Entitlements
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  company_name text,
  plan text not null default 'free' check (plan in ('free', 'pro', 'enterprise')),
  stripe_customer_id text unique,
  stripe_subscription_id text,
  subscription_status text default 'inactive',
  preferred_track text not null default 'ecommerce' check (preferred_track in ('ecommerce', 'finance', 'industry')),
  preferred_level text not null default 'C1' check (preferred_level in ('B1', 'C1')),
  preferred_accent text not null default 'en-GB' check (preferred_accent in ('en-GB', 'en-US')),
  ai_turns_used integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Automatically create a profile row on new auth.users signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. Cloud-Synced Word Bank with SM-2 Spaced Repetition Fields
create table if not exists public.user_words (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  track text not null default 'all' check (track in ('all', 'ecommerce', 'finance', 'industry')),
  phrase text not null,
  phonetic text not null default '',
  category text not null default 'My Custom Vocabulary',
  level text not null default 'B2–C1',
  czech text not null,
  czenglish_trap text not null default '',
  example text not null default '',
  -- SM-2 Spaced Repetition metadata
  ease_factor real not null default 2.5,
  interval_days integer not null default 0,
  repetitions integer not null default 0,
  lapses integer not null default 0,
  next_review_at timestamptz not null default now(),
  last_reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_user_words_user_due on public.user_words (user_id, next_review_at);

-- 3. Custom Executive Scenarios
create table if not exists public.custom_scenarios (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  counterpart_name text not null,
  counterpart_role text not null default 'Executive Counterpart',
  avatar text not null default 'CS',
  initial_message text not null,
  custom_followup text not null default '',
  coaching_tip text not null default '',
  pitch_script text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_custom_scenarios_user on public.custom_scenarios (user_id, created_at desc);

-- 4. Learning Progress & Quiz High Scores
create table if not exists public.learning_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  briefings_read text[] not null default '{}',
  quiz_best_by_track jsonb not null default '{}'::jsonb,
  total_speaking_minutes integer not null default 0,
  streak_days integer not null default 0,
  last_active_date date,
  updated_at timestamptz not null default now()
);

-- 5. AI Roleplay Sessions & Executive Coaching Scorecards
create table if not exists public.roleplay_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  track text not null,
  scenario_key text not null,
  cefr_level text not null,
  transcript jsonb not null default '[]'::jsonb,
  latest_scorecard jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_roleplay_sessions_user on public.roleplay_sessions (user_id, created_at desc);

-- 6. B2B Corporate Demo & Custom Edition Inquiries
create table if not exists public.corporate_inquiries (
  id uuid primary key default gen_random_uuid(),
  name_role text not null,
  work_email text not null,
  company_team text not null,
  preferred_track text not null default 'ecommerce',
  notes text default '',
  status text not null default 'new',
  created_at timestamptz not null default now()
);

-- ============================================================================
-- Row Level Security (RLS) Policies
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.user_words enable row level security;
alter table public.custom_scenarios enable row level security;
alter table public.learning_progress enable row level security;
alter table public.roleplay_sessions enable row level security;
alter table public.corporate_inquiries enable row level security;

-- Profiles: users can read/update their own profile (billing fields updated via service role webhook)
create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id);

-- User Words: full CRUD for owner
create policy "user_words_all_own" on public.user_words for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Custom Scenarios: full CRUD for owner
create policy "custom_scenarios_all_own" on public.custom_scenarios for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Learning Progress: full CRUD for owner
create policy "learning_progress_all_own" on public.learning_progress for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Roleplay Sessions: full CRUD for owner
create policy "roleplay_sessions_all_own" on public.roleplay_sessions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Corporate Inquiries: public insert via API (service role reads/manages)
create policy "corporate_inquiries_insert_any" on public.corporate_inquiries for insert with check (true);

-- ----------------------------------------------------------------------------
-- 7. Friends & Colleagues Beta Feedback
-- ----------------------------------------------------------------------------
create table if not exists public.beta_feedback (
  id uuid primary key default gen_random_uuid(),
  rating int not null check (rating between 1 and 5),
  pathway text not null default 'both',
  favorite_feature text,
  fair_price text,
  notes text,
  tester_name text,
  tester_email text,
  trial_code text,
  plan text not null default 'free',
  created_at timestamptz not null default now()
);

alter table public.beta_feedback enable row level security;
create policy "beta_feedback_insert_any" on public.beta_feedback for insert with check (true);

