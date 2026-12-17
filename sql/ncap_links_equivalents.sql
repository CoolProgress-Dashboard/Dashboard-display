-- PROPOSED MIGRATION, NOT APPLIED. Review before running in the Supabase SQL editor.
-- PO-26 / PO-27 / PO-28 (Noah, 9 Nov 2026): NCAP document links and equivalent
-- cooling plans for the National Plans page (map colours and NCAP lookup).
--
-- Today the `ncap` table has no column for a document URL or for the plan type.
-- `policy_available_pdf` holds free text ("Yes", "No", "Under development",
-- "No, integrates cooling into ...") and is used by the UI as a fallback only.
--
-- The UI (src/lib/components/charts/NcapLookup.svelte, ncapCategoryOf) already
-- reads these columns when present, and the loader selects `*`, so no front end
-- change is needed once this runs. All columns are nullable and additive.

begin;

alter table public.ncap
  add column if not exists plan_type    text,  -- 'ncap' (formal National Cooling Action Plan) or 'equivalent' (plan under another name that explicitly covers cooling)
  add column if not exists plan_name    text,  -- official title of the plan as published
  add column if not exists plan_status  text,  -- 'adopted' | 'in_development' | 'integrated' | 'none'
  add column if not exists document_url text,  -- official document (PDF or government landing page), verified
  add column if not exists source_name  text,  -- who publishes or indexes it, e.g. 'Government of Kenya', 'UNEP Cool Coalition'
  add column if not exists source_url   text,  -- page where the document was found, if different from document_url
  add column if not exists verified_on  date;  -- date the document_url was last checked (HTTP 200)

alter table public.ncap
  drop constraint if exists ncap_plan_type_chk,
  add constraint ncap_plan_type_chk
    check (plan_type is null or plan_type in ('ncap', 'equivalent'));

alter table public.ncap
  drop constraint if exists ncap_plan_status_chk,
  add constraint ncap_plan_status_chk
    check (plan_status is null or plan_status in ('adopted', 'in_development', 'integrated', 'none'));

alter table public.ncap
  drop constraint if exists ncap_document_url_chk,
  add constraint ncap_document_url_chk
    check (document_url is null or document_url ~* '^https?://');

comment on column public.ncap.plan_type    is 'ncap = formal National Cooling Action Plan; equivalent = national plan under another name that explicitly covers cooling (PO-27)';
comment on column public.ncap.plan_name    is 'Official plan title (PO-26)';
comment on column public.ncap.plan_status  is 'adopted | in_development | integrated (no dedicated plan, cooling in broader strategies) | none';
comment on column public.ncap.document_url is 'Verified link to the official plan document (PO-26, PO-28)';
comment on column public.ncap.verified_on  is 'Date document_url last returned HTTP 200';

-- Backfill plan_type / plan_status from what the table already says.
-- Mirrors the UI fallback in ncapCategoryOf; it does not add any new facts.
update public.ncap set plan_status = 'in_development'
  where plan_status is null and policy_available_pdf ilike 'under development%';
update public.ncap set plan_status = 'integrated'
  where plan_status is null and year is null and policy_available_pdf ilike 'no,%';
update public.ncap set plan_type = 'ncap', plan_status = 'adopted'
  where plan_status is null and year is not null;
update public.ncap set plan_type = 'ncap'
  where plan_type is null and plan_status = 'in_development';
-- Rows still null afterwards (today: CUB) stay "to be confirmed" in the UI.

commit;

-- Data load (after review of presentation/ncap-links-research.md), one statement
-- per verified row. Template only; do not run with placeholder values:
--
-- update public.ncap
--    set plan_name = '<official title>', document_url = '<verified url>',
--        source_name = '<publisher>', verified_on = '<yyyy-mm-dd>'
--  where country_code = '<ISO3>';
--
-- Equivalent plans (mainly Global North) are new rows:
--
-- insert into public.ncap (country_code, country_name, year, plan_type, plan_name, plan_status, document_url, source_name, verified_on)
-- values ('<ISO3>', '<Country>', <year>, 'equivalent', '<official title>', 'adopted', '<verified url>', '<publisher>', '<yyyy-mm-dd>');
--
-- Note: if `id` has no default sequence, supply it explicitly (current max id is 30).
