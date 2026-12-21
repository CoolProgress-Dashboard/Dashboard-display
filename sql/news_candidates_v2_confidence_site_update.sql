-- Cool News queue, second step (21 Dec 2026): a confidence level next to the relevance score,
-- and a note when an approved item also needs a change on the website itself
-- (for example a new Kigali party on the map). Run after create_news_candidates.sql.
alter table public.news_candidates
  add column if not exists confidence int check (confidence between 0 and 100),
  add column if not exists site_update text,
  add column if not exists site_update_done boolean not null default false;

-- First entries of 21 Dec 2026. Confidence is below 90 because the sources were read as search
-- results on that day, not opened page by page.
update public.news_candidates set confidence = 80,
  site_update = 'Mark Israel as a Kigali party on the Refrigerant Transition page.'
  where dedupe_key like 'kigali:%' and headline ilike 'Israel%' and confidence is null;
update public.news_candidates set confidence = 80,
  site_update = 'Add The Gambia to the Global Cooling Pledge signatories and check the count (76) on the National Plans and Commitments page.'
  where headline ilike 'The Gambia%' and confidence is null;
update public.news_candidates set confidence = 75,
  site_update = 'Add the plan of Türkiye to the cooling plan table and link its full text on the National Plans and Commitments page.'
  where headline ilike 'Türkiye%' and confidence is null;
update public.news_candidates set confidence = 85 where headline ilike 'At COP31%' and confidence is null;
update public.news_candidates set confidence = 75 where headline ilike 'Ten years after%' and confidence is null;
