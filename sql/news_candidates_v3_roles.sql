-- Cool News queue, third step (21 Dec 2026): two roles on the reviewer list.
--   approver   : approves, rejects and edits news (ClimateWorks)
--   maintainer : backup approver, and works the website update log (HEAT)
-- Run after news_candidates_v2_confidence_site_update.sql. Set roles in the Supabase SQL editor:
--   update public.news_reviewers set role = 'maintainer' where email = 'name@example.org';
alter table public.news_reviewers
  add column if not exists role text not null default 'approver' check (role in ('approver', 'maintainer'));
alter table public.news_candidates
  add column if not exists site_update_done_by text,
  add column if not exists site_update_done_at timestamptz;
