-- NCAP v4 (2026-12-22): EU-27 + UK equivalents, Germany heat plan, Saint Lucia, NGA/BRA document_url cleanup.
-- PROPOSED, NOT APPLIED. Review before running in the Supabase SQL editor.
-- Writing rule: no em dashes in plan_name or remarks (UI rule).
--
-- Verification method used on 2026-12-22 (curl with browser user agent, plus WebFetch and WebSearch):
--   "HTTP 200 + %PDF" = URL fetched, body starts with %PDF, first page text read with pdftotext and confirmed to be the plan.
--   "ELI/WAF" = EUR-Lex sits behind an AWS WAF challenge (HTTP 202, empty body) for scripted clients, so the page body could not be
--     read by script. The ELI is the canonical Official Journal identifier and was confirmed through search results
--     (eur-lex.europa.eu/eli/reg/2024/573/oj, data.europa.eu/eli/reg/2024/573/oj, climate.ec.europa.eu F-gas page) as Regulation (EU) 2024/573.
--     It should open in a normal browser. Re-check manually before relying on it.
-- Every insert uses WHERE NOT EXISTS, so no unique constraint on country_code is required and the script is idempotent.
-- Existing rows FRA, ITA are untouched. 'id' is assumed to have a default (as in ncap_corrections_2026-12-17.sql).

begin;

-- ===========================================================================================
-- 1. Germany (DEU): national heat protection plan of the Federal Ministry of Health (instead of the generic EU row)
-- ===========================================================================================
-- Verified: HTTP 200 + %PDF (338 KB). Page 1 reads "Hitzeschutzplan fuer Gesundheit des BMG, Stand: 27. Juli 2023".
-- The PDF is linked from https://www.bundesgesundheitsministerium.de/themen/praevention/hitze.html (HTTP 200).
-- Note: the official document title is "Hitzeschutzplan für Gesundheit des BMG"; the popular label is "Hitzeschutzplan für Deutschland".
insert into public.ncap (country_code, country_name, year, plan_type, plan_status, plan_name, document_url, source_name, source_url, verified_on, remarks)
select * from (values
  ('DEU', 'Germany', 2023, 'equivalent', 'adopted',
   'Hitzeschutzplan für Gesundheit des BMG',
   'https://www.bundesgesundheitsministerium.de/fileadmin/Dateien/3_Downloads/H/Hitzeschutzplan/BMG_Hitzeschutzplan.pdf',
   'Bundesministerium für Gesundheit (BMG)',
   'https://www.bundesgesundheitsministerium.de/themen/praevention/hitze.html',
   '2026-12-22'::date,
   'Equivalent plan: Federal Ministry of Health heat protection plan (English: Heat Protection Plan for Health), status 27 July 2023, five-pillar strategy built on the DWD heat warning system; health-sector focus with measures on cooling of care facilities and public spaces. Annual BMG roadmaps follow (2024, 2025). Germany is also covered by the EU cooling framework: F-gas Regulation (EU) 2024/573 (https://eur-lex.europa.eu/eli/reg/2024/573/oj/eng), Ecodesign and Energy Labelling, EPBD (EU) 2024/1275. [v4 2026-12-22]')
) as v(country_code, country_name, year, plan_type, plan_status, plan_name, document_url, source_name, source_url, verified_on, remarks)
where not exists (select 1 from public.ncap n where n.country_code = v.country_code);

-- ===========================================================================================
-- 2. United Kingdom (GBR): UKHSA Adverse Weather and Health Plan
-- ===========================================================================================
-- Verified: gov.uk publication page HTTP 200 (first published 27 Apr 2023). Attachment list read from the gov.uk content API.
-- Latest edition PDF "Adverse Weather and Health Plan 2026 to 2027" (82 pp.): HTTP 200 + %PDF (1.5 MB), page 1 title confirmed.
-- The PDF filename changes with each yearly edition; the gov.uk page (source_url) is the stable link.
insert into public.ncap (country_code, country_name, year, plan_type, plan_status, plan_name, document_url, source_name, source_url, verified_on, remarks)
select * from (values
  ('GBR', 'United Kingdom', 2023, 'equivalent', 'adopted',
   'Adverse Weather and Health Plan',
   'https://assets.publishing.service.gov.uk/media/69cbbd2b024cdf09254f3f57/Adverse_Weather_and_Health_Plan_2026_2027.pdf',
   'UK Health Security Agency (UKHSA), GOV.UK',
   'https://www.gov.uk/government/publications/adverse-weather-and-health-plan',
   '2026-12-22'::date,
   'Equivalent plan: England heat and cold health plan (first published April 2023, builds on the Heatwave Plan for England); document_url is the 2026 to 2027 edition (82 pp.), earlier editions are listed on the gov.uk page. Cooling is addressed through heat-health measures, not a dedicated cooling plan. Related UK policy: F-gas regulations (retained EU F-gas rules as amended for Great Britain, HFC phase-down) and the Third National Adaptation Programme (NAP3, 2023 to 2028). The health plan applies to England; devolved nations have their own arrangements. [v4 2026-12-22]')
) as v(country_code, country_name, year, plan_type, plan_status, plan_name, document_url, source_name, source_url, verified_on, remarks)
where not exists (select 1 from public.ncap n where n.country_code = v.country_code);

-- ===========================================================================================
-- 3. Saint Lucia (LCA): National Cooling Strategy (2020), no public document found
-- ===========================================================================================
-- Evidence: (a) Government of Saint Lucia Terms of Reference "Market study and policy" (March 2026), HTTP 200 PDF, cites
-- "the National Cooling Strategy" as an existing national strategy; (b) The Star (St Lucia), Sept 2020, "Towards Sustainable Cooling in
-- Saint Lucia": strategy developed by the Department of Sustainable Development with K-CEP funding and U4E support (C-COOL);
-- (c) Government Sustainable Energy Plan document (govt.lc, May 2024) states Saint Lucia "developed its National Green Cooling Strategy in 2020".
-- No public PDF located (ministry site, U4E, UNEP LEAP, climate-laws searched), so document_url is NULL.
insert into public.ncap (country_code, country_name, year, plan_type, plan_status, plan_name, document_url, source_name, source_url, verified_on, remarks)
select * from (values
  ('LCA', 'Saint Lucia', 2020, 'ncap', 'adopted',
   'Saint Lucia National Cooling Strategy',
   null::text,
   'Government of Saint Lucia (Department of Sustainable Development)',
   'https://www.govt.lc/media.govt.lc/www/Vacancies/Consultancies/terms-of-reference---market-study-and-policy-final-march-2026.pdf',
   '2026-12-22'::date,
   'National cooling strategy (also called National Green Cooling Strategy) developed in 2020 under the Caribbean Cooling Initiative (C-COOL) with K-CEP funding and UNEP U4E support. Existence confirmed by a March 2026 Government of Saint Lucia terms of reference and a Sept 2020 article (https://stluciastar.com/towards-sustainable-cooling-in-saint-lucia). No public copy of the strategy found; contact the National Ozone Unit. [v4 2026-12-22]')
) as v(country_code, country_name, year, plan_type, plan_status, plan_name, document_url, source_name, source_url, verified_on, remarks)
where not exists (select 1 from public.ncap n where n.country_code = v.country_code);

-- ===========================================================================================
-- 4. EU-27 members without a national row (all except FRA, ITA, DEU): EU-wide regulatory framework, 'equivalent'
-- ===========================================================================================
-- document_url: Regulation (EU) 2024/573 (F-gas), ELI link; see header note on the EUR-Lex WAF (HTTP 202 to scripts).
-- source_url: European Commission Ecodesign and Energy Label page, HTTP 200 text/html (76 KB), verified.
-- These are not national NCAPs: they inherit the EU framework. Identical plan text for each country by design.
-- 24 rows: AUT BEL BGR HRV CYP CZE DNK EST FIN GRC HUN IRL LVA LTU LUX MLT NLD POL PRT ROU SVK SVN ESP SWE.
insert into public.ncap (country_code, country_name, year, plan_type, plan_status, plan_name, document_url, source_name, source_url, verified_on, remarks)
select * from (values
  ('AUT', 'Austria', 2024, 'equivalent', 'adopted', 'EU cooling framework: F-gas Regulation (EU) 2024/573, Ecodesign and Energy Labelling, EPBD (EU) 2024/1275', 'https://eur-lex.europa.eu/eli/reg/2024/573/oj/eng', 'European Union (EUR-Lex)', 'https://energy-efficient-products.ec.europa.eu/ecodesign-and-energy-label_en', '2026-12-22'::date, 'EU-wide regulatory framework applying in this Member State, not a national cooling action plan (NCAP). No dedicated national NCAP identified. [v4 2026-12-22]'),
  ('BEL', 'Belgium', 2024, 'equivalent', 'adopted', 'EU cooling framework: F-gas Regulation (EU) 2024/573, Ecodesign and Energy Labelling, EPBD (EU) 2024/1275', 'https://eur-lex.europa.eu/eli/reg/2024/573/oj/eng', 'European Union (EUR-Lex)', 'https://energy-efficient-products.ec.europa.eu/ecodesign-and-energy-label_en', '2026-12-22', 'EU-wide regulatory framework applying in this Member State, not a national cooling action plan (NCAP). No dedicated national NCAP identified. [v4 2026-12-22]'),
  ('BGR', 'Bulgaria', 2024, 'equivalent', 'adopted', 'EU cooling framework: F-gas Regulation (EU) 2024/573, Ecodesign and Energy Labelling, EPBD (EU) 2024/1275', 'https://eur-lex.europa.eu/eli/reg/2024/573/oj/eng', 'European Union (EUR-Lex)', 'https://energy-efficient-products.ec.europa.eu/ecodesign-and-energy-label_en', '2026-12-22', 'EU-wide regulatory framework applying in this Member State, not a national cooling action plan (NCAP). No dedicated national NCAP identified. [v4 2026-12-22]'),
  ('HRV', 'Croatia', 2024, 'equivalent', 'adopted', 'EU cooling framework: F-gas Regulation (EU) 2024/573, Ecodesign and Energy Labelling, EPBD (EU) 2024/1275', 'https://eur-lex.europa.eu/eli/reg/2024/573/oj/eng', 'European Union (EUR-Lex)', 'https://energy-efficient-products.ec.europa.eu/ecodesign-and-energy-label_en', '2026-12-22', 'EU-wide regulatory framework applying in this Member State, not a national cooling action plan (NCAP). No dedicated national NCAP identified. [v4 2026-12-22]'),
  ('CYP', 'Cyprus', 2024, 'equivalent', 'adopted', 'EU cooling framework: F-gas Regulation (EU) 2024/573, Ecodesign and Energy Labelling, EPBD (EU) 2024/1275', 'https://eur-lex.europa.eu/eli/reg/2024/573/oj/eng', 'European Union (EUR-Lex)', 'https://energy-efficient-products.ec.europa.eu/ecodesign-and-energy-label_en', '2026-12-22', 'EU-wide regulatory framework applying in this Member State, not a national cooling action plan (NCAP). No dedicated national NCAP identified. [v4 2026-12-22]'),
  ('CZE', 'Czechia', 2024, 'equivalent', 'adopted', 'EU cooling framework: F-gas Regulation (EU) 2024/573, Ecodesign and Energy Labelling, EPBD (EU) 2024/1275', 'https://eur-lex.europa.eu/eli/reg/2024/573/oj/eng', 'European Union (EUR-Lex)', 'https://energy-efficient-products.ec.europa.eu/ecodesign-and-energy-label_en', '2026-12-22', 'EU-wide regulatory framework applying in this Member State, not a national cooling action plan (NCAP). No dedicated national NCAP identified. [v4 2026-12-22]'),
  ('DNK', 'Denmark', 2024, 'equivalent', 'adopted', 'EU cooling framework: F-gas Regulation (EU) 2024/573, Ecodesign and Energy Labelling, EPBD (EU) 2024/1275', 'https://eur-lex.europa.eu/eli/reg/2024/573/oj/eng', 'European Union (EUR-Lex)', 'https://energy-efficient-products.ec.europa.eu/ecodesign-and-energy-label_en', '2026-12-22', 'EU-wide regulatory framework applying in this Member State, not a national cooling action plan (NCAP). No dedicated national NCAP identified. [v4 2026-12-22]'),
  ('EST', 'Estonia', 2024, 'equivalent', 'adopted', 'EU cooling framework: F-gas Regulation (EU) 2024/573, Ecodesign and Energy Labelling, EPBD (EU) 2024/1275', 'https://eur-lex.europa.eu/eli/reg/2024/573/oj/eng', 'European Union (EUR-Lex)', 'https://energy-efficient-products.ec.europa.eu/ecodesign-and-energy-label_en', '2026-12-22', 'EU-wide regulatory framework applying in this Member State, not a national cooling action plan (NCAP). No dedicated national NCAP identified. [v4 2026-12-22]'),
  ('FIN', 'Finland', 2024, 'equivalent', 'adopted', 'EU cooling framework: F-gas Regulation (EU) 2024/573, Ecodesign and Energy Labelling, EPBD (EU) 2024/1275', 'https://eur-lex.europa.eu/eli/reg/2024/573/oj/eng', 'European Union (EUR-Lex)', 'https://energy-efficient-products.ec.europa.eu/ecodesign-and-energy-label_en', '2026-12-22', 'EU-wide regulatory framework applying in this Member State, not a national cooling action plan (NCAP). No dedicated national NCAP identified. [v4 2026-12-22]'),
  ('GRC', 'Greece', 2024, 'equivalent', 'adopted', 'EU cooling framework: F-gas Regulation (EU) 2024/573, Ecodesign and Energy Labelling, EPBD (EU) 2024/1275', 'https://eur-lex.europa.eu/eli/reg/2024/573/oj/eng', 'European Union (EUR-Lex)', 'https://energy-efficient-products.ec.europa.eu/ecodesign-and-energy-label_en', '2026-12-22', 'EU-wide regulatory framework applying in this Member State, not a national cooling action plan (NCAP). No dedicated national NCAP identified. [v4 2026-12-22]'),
  ('HUN', 'Hungary', 2024, 'equivalent', 'adopted', 'EU cooling framework: F-gas Regulation (EU) 2024/573, Ecodesign and Energy Labelling, EPBD (EU) 2024/1275', 'https://eur-lex.europa.eu/eli/reg/2024/573/oj/eng', 'European Union (EUR-Lex)', 'https://energy-efficient-products.ec.europa.eu/ecodesign-and-energy-label_en', '2026-12-22', 'EU-wide regulatory framework applying in this Member State, not a national cooling action plan (NCAP). No dedicated national NCAP identified. [v4 2026-12-22]'),
  ('IRL', 'Ireland', 2024, 'equivalent', 'adopted', 'EU cooling framework: F-gas Regulation (EU) 2024/573, Ecodesign and Energy Labelling, EPBD (EU) 2024/1275', 'https://eur-lex.europa.eu/eli/reg/2024/573/oj/eng', 'European Union (EUR-Lex)', 'https://energy-efficient-products.ec.europa.eu/ecodesign-and-energy-label_en', '2026-12-22', 'EU-wide regulatory framework applying in this Member State, not a national cooling action plan (NCAP). No dedicated national NCAP identified. [v4 2026-12-22]'),
  ('LVA', 'Latvia', 2024, 'equivalent', 'adopted', 'EU cooling framework: F-gas Regulation (EU) 2024/573, Ecodesign and Energy Labelling, EPBD (EU) 2024/1275', 'https://eur-lex.europa.eu/eli/reg/2024/573/oj/eng', 'European Union (EUR-Lex)', 'https://energy-efficient-products.ec.europa.eu/ecodesign-and-energy-label_en', '2026-12-22', 'EU-wide regulatory framework applying in this Member State, not a national cooling action plan (NCAP). No dedicated national NCAP identified. [v4 2026-12-22]'),
  ('LTU', 'Lithuania', 2024, 'equivalent', 'adopted', 'EU cooling framework: F-gas Regulation (EU) 2024/573, Ecodesign and Energy Labelling, EPBD (EU) 2024/1275', 'https://eur-lex.europa.eu/eli/reg/2024/573/oj/eng', 'European Union (EUR-Lex)', 'https://energy-efficient-products.ec.europa.eu/ecodesign-and-energy-label_en', '2026-12-22', 'EU-wide regulatory framework applying in this Member State, not a national cooling action plan (NCAP). No dedicated national NCAP identified. [v4 2026-12-22]'),
  ('LUX', 'Luxembourg', 2024, 'equivalent', 'adopted', 'EU cooling framework: F-gas Regulation (EU) 2024/573, Ecodesign and Energy Labelling, EPBD (EU) 2024/1275', 'https://eur-lex.europa.eu/eli/reg/2024/573/oj/eng', 'European Union (EUR-Lex)', 'https://energy-efficient-products.ec.europa.eu/ecodesign-and-energy-label_en', '2026-12-22', 'EU-wide regulatory framework applying in this Member State, not a national cooling action plan (NCAP). No dedicated national NCAP identified. [v4 2026-12-22]'),
  ('MLT', 'Malta', 2024, 'equivalent', 'adopted', 'EU cooling framework: F-gas Regulation (EU) 2024/573, Ecodesign and Energy Labelling, EPBD (EU) 2024/1275', 'https://eur-lex.europa.eu/eli/reg/2024/573/oj/eng', 'European Union (EUR-Lex)', 'https://energy-efficient-products.ec.europa.eu/ecodesign-and-energy-label_en', '2026-12-22', 'EU-wide regulatory framework applying in this Member State, not a national cooling action plan (NCAP). No dedicated national NCAP identified. [v4 2026-12-22]'),
  ('NLD', 'Netherlands', 2024, 'equivalent', 'adopted', 'EU cooling framework: F-gas Regulation (EU) 2024/573, Ecodesign and Energy Labelling, EPBD (EU) 2024/1275', 'https://eur-lex.europa.eu/eli/reg/2024/573/oj/eng', 'European Union (EUR-Lex)', 'https://energy-efficient-products.ec.europa.eu/ecodesign-and-energy-label_en', '2026-12-22', 'EU-wide regulatory framework applying in this Member State, not a national cooling action plan (NCAP). No dedicated national NCAP identified. The Cool Coalition 2025 Global Cooling Pledge report notes the Netherlands has no NCAP but a National Heat Plan (RIVM 2025), not checked here. [v4 2026-12-22]'),
  ('POL', 'Poland', 2024, 'equivalent', 'adopted', 'EU cooling framework: F-gas Regulation (EU) 2024/573, Ecodesign and Energy Labelling, EPBD (EU) 2024/1275', 'https://eur-lex.europa.eu/eli/reg/2024/573/oj/eng', 'European Union (EUR-Lex)', 'https://energy-efficient-products.ec.europa.eu/ecodesign-and-energy-label_en', '2026-12-22', 'EU-wide regulatory framework applying in this Member State, not a national cooling action plan (NCAP). No dedicated national NCAP identified. [v4 2026-12-22]'),
  ('PRT', 'Portugal', 2024, 'equivalent', 'adopted', 'EU cooling framework: F-gas Regulation (EU) 2024/573, Ecodesign and Energy Labelling, EPBD (EU) 2024/1275', 'https://eur-lex.europa.eu/eli/reg/2024/573/oj/eng', 'European Union (EUR-Lex)', 'https://energy-efficient-products.ec.europa.eu/ecodesign-and-energy-label_en', '2026-12-22', 'EU-wide regulatory framework applying in this Member State, not a national cooling action plan (NCAP). No dedicated national NCAP identified. [v4 2026-12-22]'),
  ('ROU', 'Romania', 2024, 'equivalent', 'adopted', 'EU cooling framework: F-gas Regulation (EU) 2024/573, Ecodesign and Energy Labelling, EPBD (EU) 2024/1275', 'https://eur-lex.europa.eu/eli/reg/2024/573/oj/eng', 'European Union (EUR-Lex)', 'https://energy-efficient-products.ec.europa.eu/ecodesign-and-energy-label_en', '2026-12-22', 'EU-wide regulatory framework applying in this Member State, not a national cooling action plan (NCAP). No dedicated national NCAP identified. [v4 2026-12-22]'),
  ('SVK', 'Slovakia', 2024, 'equivalent', 'adopted', 'EU cooling framework: F-gas Regulation (EU) 2024/573, Ecodesign and Energy Labelling, EPBD (EU) 2024/1275', 'https://eur-lex.europa.eu/eli/reg/2024/573/oj/eng', 'European Union (EUR-Lex)', 'https://energy-efficient-products.ec.europa.eu/ecodesign-and-energy-label_en', '2026-12-22', 'EU-wide regulatory framework applying in this Member State, not a national cooling action plan (NCAP). No dedicated national NCAP identified. [v4 2026-12-22]'),
  ('SVN', 'Slovenia', 2024, 'equivalent', 'adopted', 'EU cooling framework: F-gas Regulation (EU) 2024/573, Ecodesign and Energy Labelling, EPBD (EU) 2024/1275', 'https://eur-lex.europa.eu/eli/reg/2024/573/oj/eng', 'European Union (EUR-Lex)', 'https://energy-efficient-products.ec.europa.eu/ecodesign-and-energy-label_en', '2026-12-22', 'EU-wide regulatory framework applying in this Member State, not a national cooling action plan (NCAP). No dedicated national NCAP identified. [v4 2026-12-22]'),
  ('ESP', 'Spain', 2024, 'equivalent', 'adopted', 'EU cooling framework: F-gas Regulation (EU) 2024/573, Ecodesign and Energy Labelling, EPBD (EU) 2024/1275', 'https://eur-lex.europa.eu/eli/reg/2024/573/oj/eng', 'European Union (EUR-Lex)', 'https://energy-efficient-products.ec.europa.eu/ecodesign-and-energy-label_en', '2026-12-22', 'EU-wide regulatory framework applying in this Member State, not a national cooling action plan (NCAP). No dedicated national NCAP identified. [v4 2026-12-22]'),
  ('SWE', 'Sweden', 2024, 'equivalent', 'adopted', 'EU cooling framework: F-gas Regulation (EU) 2024/573, Ecodesign and Energy Labelling, EPBD (EU) 2024/1275', 'https://eur-lex.europa.eu/eli/reg/2024/573/oj/eng', 'European Union (EUR-Lex)', 'https://energy-efficient-products.ec.europa.eu/ecodesign-and-energy-label_en', '2026-12-22', 'EU-wide regulatory framework applying in this Member State, not a national cooling action plan (NCAP). No dedicated national NCAP identified. [v4 2026-12-22]')
) as v(country_code, country_name, year, plan_type, plan_status, plan_name, document_url, source_name, source_url, verified_on, remarks)
where not exists (select 1 from public.ncap n where n.country_code = v.country_code);

-- ===========================================================================================
-- 5. Existing rows whose document_url is not the plan itself
-- ===========================================================================================

-- NGA Nigeria: document_url was the IIR FRIDOC catalogue page. The FRIDOC record is only a catalogue entry (its "Download" link
-- /en/documents/49256/download returns 404). The official host noo.gov.ng (National Ozone Office) is parked or hijacked (serves an ad
-- iframe), do NOT link it. UNDP Nigeria page returns 403; sustainablecoolingng.org does not host the N-CAP. No public PDF verified.
-- Action: null document_url, keep the old URL in source_url only if source_url is empty.
update public.ncap set source_url = coalesce(source_url, document_url),
    document_url = null,
    verified_on = '2026-12-22'
  where country_code = 'NGA' and document_url like 'https://iifiir.org/en/fridoc/%';
update public.ncap set remarks = concat_ws(' | ', remarks, '[v4 2026-12-22] document_url cleared: it was an IIR FRIDOC catalogue page, not the plan. N-CAP 2022 (Federal Ministry of Environment with UNDP, unveiled 16 Sep 2022) has no verified public PDF; the official host noo.gov.ng is not serving the site.')
  where country_code = 'NGA' and coalesce(remarks,'') not like '%[v4 2026-12-22]%';

-- BRA Brazil: https://brasilparticipativo.presidencia.gov.br/processes/pnar now answers 301 to a generic gov.br Brasil Participativo
-- landing page (no PNAR text). Consultation closed 23 Nov 2026; final text not published as of 22 Dec 2026 (searched).
-- source_url already holds the verified MMA news page (HTTP 200), so nothing needs to move.
update public.ncap set document_url = null,
    verified_on = '2026-12-22'
  where country_code = 'BRA' and document_url like 'https://brasilparticipativo.presidencia.gov.br/%';
update public.ncap set remarks = concat_ws(' | ', remarks, '[v4 2026-12-22] document_url cleared: the Brasil Participativo PNAR page now redirects (301) to a generic gov.br landing page and does not host the plan text. Final PNAR text still unpublished as of 22 Dec 2026.')
  where country_code = 'BRA' and coalesce(remarks,'') not like '%[v4 2026-12-22]%';

-- KEN Kenya: NO CHANGE. Searched for an official or UNEP host of the NCAP PDF. The ministry URL
-- https://www.environment.go.ke/wp-content/uploads/2023/06/230607_NCAP-for-Kenya22high.pdf returns 404 on 22 Dec 2026
-- (403 earlier; SEforALL, CLASP and IIR still link to it). No GIZ, UNEP or SEforALL hosted copy found.
-- Keep the Refindustry copy https://refindustry.com/upload/NCAP-for-Kenya.pdf (HTTP 200 application/pdf, 15.7 MB, %PDF).
-- A second Refindustry copy with the original filename also returns 200 PDF: https://refindustry.com/upload/230607_NCAP-for-Kenya22high.pdf

commit;
