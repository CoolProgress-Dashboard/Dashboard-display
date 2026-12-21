-- Cool News approval queue (Dietram Oppelt, 21 Dec 2026)
-- Run once in the Supabase SQL editor:
-- https://supabase.com/dashboard/project/hcpmdkkavtadgugrqohl/sql
--
-- Flow: the weekly scan (scripts/check_*.mjs --queue) and the research run insert
-- rows as 'pending'. A reviewer approves or rejects on /dashboard/news/review.
-- The Cool News page shows rows with status 'approved'.

create table if not exists public.news_candidates (
  id           uuid        default gen_random_uuid() primary key,
  created_at   timestamptz default now() not null,
  dedupe_key   text        not null unique,   -- e.g. 'kigali:ISR', 'pledge:GMB', or the source URL
  category     text        not null check (category in ('kigali', 'pledge', 'ncap', 'news')),
  headline     text        not null,
  summary      text,
  source_label text        not null,
  source_url   text        not null,
  event_date   date,
  score        int         check (score between 1 and 10),  -- relevance for Cool Progress, 10 = highest
  score_reason text,
  status       text        not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewed_by  text,
  reviewed_at  timestamptz
);

-- People who may approve or reject. Add rows by hand in the SQL editor, e.g.
--   insert into public.news_reviewers (email) values ('name@example.org');
-- Addresses are kept out of this public repository on purpose.
create table if not exists public.news_reviewers (
  email text primary key
);

alter table public.news_candidates enable row level security;
alter table public.news_reviewers  enable row level security;

create policy "Signed-in users can read the news queue"
  on public.news_candidates for select
  using (auth.role() = 'authenticated');

create policy "Reviewers can decide"
  on public.news_candidates for update
  using      (exists (select 1 from public.news_reviewers r where lower(r.email) = lower(auth.email())))
  with check (exists (select 1 from public.news_reviewers r where lower(r.email) = lower(auth.email())));

-- A user can see only their own reviewer row (the page uses it to show the buttons)
create policy "Users can see their own reviewer row"
  on public.news_reviewers for select
  using (lower(email) = lower(auth.email()));

-- Inserts come from the scan with the service key, which bypasses row level security.
