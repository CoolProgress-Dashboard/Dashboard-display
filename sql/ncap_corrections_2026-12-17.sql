-- NCAP corrections and verified document links, applied 17 Dec 2026 (PO-26).
-- Evidence: presentation/ncap-links-research.md (every URL checked with curl on 2026-12-17).
-- Backup of the table before any change: public.ncap_backup_20261217 (30 rows).
-- Run after sql/ncap_links_equivalents.sql (columns + backfill).
-- Rule: only facts backed by a verified source. Uncertain items stay "to be confirmed".

begin;

-- ── 1. Status / year corrections (research discrepancies) ─────────────────
-- Costa Rica, Cuba: UNDP Summary of NCAPs (2023) lists both as developed and published.
update public.ncap set plan_type = 'ncap', plan_status = 'adopted',
  source_name = 'UNDP, Summary of National Cooling Action Plans (2023)',
  source_url = 'https://www.undp.org/sites/g/files/zskgke326/files/2023-11/undp-summary-of-national-cooling-action-plans.pdf',
  remarks = concat_ws(' | ', remarks, 'Corrected 17 Dec 2026: UNDP (2023) lists an NCAP as developed and published; standalone document and year to verify.')
  where country_code in ('CRI', 'CUB');

-- Jordan: 2024 was the National Cooling Strategy; the NCAP was published Oct 2025, launched Apr 2026.
update public.ncap set year = 2025, plan_type = 'ncap', plan_status = 'adopted',
  plan_name = 'National Cooling Action Plan of Jordan: priority interventions to address Jordan''s growing cooling needs',
  document_url = 'https://iifiir.org/en/fridoc/national-cooling-action-plan-of-jordan-priority-interventions-to-151492',
  source_name = 'IIR FRIDOC', verified_on = '2026-12-17',
  remarks = concat_ws(' | ', remarks, 'Corrected 17 Dec 2026: NCAP published Oct 2025 and launched Apr 2026; the 2024 document is the National Cooling Strategy.')
  where country_code = 'JOR';

-- Morocco: 2025 is the start of development (kick-off 27 May 2025), not adoption.
update public.ncap set plan_type = 'ncap', plan_status = 'in_development',
  source_name = 'RCREEE', source_url = 'https://rcreee.org/kick-off-meeting-for-the-development-of-the-ncap-in-morocco/',
  remarks = concat_ws(' | ', remarks, 'Corrected 17 Dec 2026: development started 2025; adoption not yet confirmed.')
  where country_code = 'MAR';

-- Jamaica: development started 2018; final strategy 2021, awaiting Cabinet approval (2022).
update public.ncap set year = 2021, plan_type = 'ncap', plan_status = 'in_development',
  plan_name = 'Jamaica National Cooling Strategy',
  remarks = concat_ws(' | ', remarks, 'Corrected 17 Dec 2026: final draft 2021 awaiting Cabinet approval; adoption to verify.')
  where country_code = 'JAM';

-- Philippines: UNDP (2023) says the NCAP was not completed and published; DB year 2024 has no source.
update public.ncap set year = null, plan_type = 'ncap', plan_status = 'in_development',
  source_name = 'UNDP, Summary of National Cooling Action Plans (2023)',
  source_url = 'https://www.undp.org/sites/g/files/zskgke326/files/2023-11/undp-summary-of-national-cooling-action-plans.pdf',
  remarks = concat_ws(' | ', remarks, 'Corrected 17 Dec 2026: draft only per UNDP (2023); earlier year 2024 had no source.')
  where country_code = 'PHL';

-- Pakistan: DB year 2023 has no source; PCAP development since 2021, adoption unclear.
update public.ncap set year = null, plan_type = 'ncap', plan_status = null,
  source_name = 'CLASP', source_url = 'https://www.clasp.ngo/updates/paving-pakistans-pathway-to-efficient-cooling/',
  remarks = concat_ws(' | ', remarks, 'Corrected 17 Dec 2026: Pakistan Cooling Action Plan in preparation since 2021; adoption date and document to confirm with MoCC.')
  where country_code = 'PAK';

-- Lebanon: a full UNDP document (May 2021) exists, not only a presentation.
update public.ncap set policy_available_pdf = 'Yes',
  plan_name = 'Guidance for Integrating Efficient Cooling in National Policies in Lebanon',
  document_url = 'https://iifiir.org/en/fridoc/guidance-for-integrating-efficient-cooling-in-national-policies-in-146728',
  source_name = 'UNDP Lebanon (record: IIR FRIDOC)', verified_on = '2026-12-17',
  remarks = concat_ws(' | ', remarks, 'Corrected 17 Dec 2026: full plan document published May 2021.')
  where country_code = 'LBN';

-- Chile: the published document is a proposal; kept as a published plan with the title made explicit.
update public.ncap set plan_name = 'Propuesta de Plan Nacional de Frío de Chile (proposal)',
  document_url = 'https://ozono.mma.gob.cl/wp-content/uploads/2021/03/National-Cooling-Plan-Proposal-Chile.pdf',
  source_name = 'Ministerio del Medio Ambiente', verified_on = '2026-12-17',
  remarks = concat_ws(' | ', remarks, 'Note 17 Dec 2026: published as a proposal (2020); formal adoption to verify.')
  where country_code = 'CHL';

-- ── 2. Verified document links for rows that were already correct ────────
update public.ncap as n set plan_name = v.plan_name, document_url = v.url, source_name = v.src, verified_on = '2026-12-17'
from (values
  ('BGD', 'Bangladesh National Cooling Plan for the Implementation of the Montreal Protocol', 'https://global-prod.acquia.undp.org/sites/g/files/zskgke326/files/2022-06/Bangladesh%20National%20Cooling%20Plan%20for%20the%20Implementation%20of%20the%20Montreal%20Protocol.pdf', 'UNDP'),
  ('KHM', 'Cambodia''s National Cooling Action Plan 2022 to 2042', 'https://www.unescap.org/news/cambodia-announces-its-national-cooling-action-plan', 'UN ESCAP'),
  ('CHN', 'Green and High-Efficiency Cooling Action Plan', 'https://www.iea.org/policies/8512-green-and-high-efficiency-cooling-action-plan', 'IEA policy database'),
  ('GHA', 'Ghana National Cooling Plan (Framework for Green and Efficient Cooling)', 'https://iifiir.org/en/fridoc/ghana-national-cooling-plan-framework-for-green-and-efficient-cooling-146726', 'IIR FRIDOC'),
  ('GRD', 'National Cooling Action Plan for Grenada', 'https://newclimate.org/sites/default/files/2021/09/NewClimate_GIZ2021_National_Cooling_Action_Plan_Grenada.pdf', 'NewClimate Institute / GIZ'),
  ('IND', 'India Cooling Action Plan (ICAP)', 'https://www.iea.org/policies/7455-india-cooling-action-plan-icap', 'IEA policy database'),
  ('IDN', 'Indonesia''s National Cooling Action Plan (I-NCAP)', 'https://www.unescap.org/news/indonesia-sets-path-climate-friendly-cooling-national-cooling-action-plan', 'UN ESCAP'),
  ('KEN', 'National Cooling Action Plan for Kenya', 'https://iifiir.org/en/fridoc/national-cooling-action-plan-for-kenya-147208', 'IIR FRIDOC'),
  ('MEX', 'Plan de Acción en Enfriamiento México', 'https://www.gob.mx/cms/uploads/attachment/file/775010/PAE_FINAL__1_.pdf', 'SEMARNAT'),
  ('NGA', 'Nigeria Cooling Action Plan (N-CAP) 2022', 'https://iifiir.org/en/fridoc/nigeria-cooling-action-plan-n-cap-2022-148510', 'IIR FRIDOC'),
  ('PAN', 'Plan de Enfriamiento de Panamá', 'https://www.minsa.gob.pa/sites/default/files/publicacion-general/plan_de_enfriamiento_de_panama.pdf', 'MINSA'),
  ('RWA', 'National Cooling Strategy (Rwanda)', 'https://www.iea.org/policies/7997-national-cooling-strategy', 'IEA policy database'),
  ('ZAF', 'South Africa National Cooling Plan', 'https://eta-publications.lbl.gov/publications/south-africa-national-cooling-plan', 'LBNL'),
  ('LKA', 'The Kigali Cooling Plan Strategy for Sri Lanka', 'https://iifiir.org/en/fridoc/the-kigali-cooling-plan-strategy-for-sri-lanka-148357', 'IIR FRIDOC'),
  ('TTO', 'National Cooling Strategy of Trinidad and Tobago 2020 to 2030', 'https://leap.unep.org/en/countries/tt/national-legislation/national-cooling-strategy-trinidad-and-tobago-2020-2030', 'UNEP LEAP'),
  ('VNM', 'National Cooling Action Plan: Developing the National Cooling Programme in Viet Nam', 'https://www.energytransitionpartnership.org/wp-content/uploads/2025/08/20250729_Final_National-Cooling-Action-Plan_rev_clean_EN.pdf', 'Southeast Asia Energy Transition Partnership')
) as v(code, plan_name, url, src)
where n.country_code = v.code;

-- Plans in development: source pages only (no document yet)
update public.ncap as n set source_name = v.src, source_url = v.url
from (values
  ('BRA', 'Agência Gov', 'https://agenciagov.ebc.com.br/noticias/202603/governo-do-brasil-inicia-elaboracao-do-pnar-plano-para-enfrentar-aumento-do-calor-extremo'),
  ('EGY', 'Refindustry', 'https://refindustry.com/news/egypt-hosts-key-meeting-to-launch-national-cooling-action-plan/'),
  ('GMB', 'The Standard (Gambia)', 'https://standard.gm/stakeholders-validate-draft-national-cooling-action-plan/')
) as v(code, src, url)
where n.country_code = v.code;

-- ── 3. Countries missing from the table ───────────────────────────────────
insert into public.ncap (country_code, country_name, year, plan_type, plan_status, plan_name, document_url, source_name, source_url, verified_on, remarks)
select * from (values
  ('TUR', 'Türkiye', 2026, 'ncap', 'adopted', 'National Cooling Action Plan', null::text, 'Cool Up programme',
     'https://www.coolupprogramme.org/knowledge-base/events/directorate-of-climate-change-officially-launched-turkiyes-first-national-cooling-action-plan/', '2026-12-17'::date,
     'Added 17 Dec 2026: first NCAP launched 23 July 2026 by the Directorate of Climate Change; plan document link to add.'),
  ('TUN', 'Tunisia', null::int, 'ncap', 'in_development', null, null, 'La Presse de Tunisie',
     'https://www.lapresse.tn/2026/09/14/transition-energetique-lancement-de-lelaboration-du-plan-daction-national-pour-le-refroidissement/', '2026-12-17',
     'Added 17 Dec 2026: NCAP development launched 11 September 2026.'),
  ('DJI', 'Djibouti', null, 'ncap', 'in_development', null, null, 'RCREEE',
     'https://rcreee.org/djibouti-kicks-off-national-cooling-action-plan-ncap-11-14-may-2026/', '2026-12-17',
     'Added 17 Dec 2026: NCAP kick-off 11 to 14 May 2026.'),
  ('SOM', 'Somalia', null, 'ncap', 'in_development', null, null, 'Refindustry',
     'https://refindustry.com/news/somalia-and-djibouti-launch-national-cooling-plans/', '2026-12-17',
     'Added 17 Dec 2026: NCAP process launched 11 May 2026.'),
  -- Equivalent plans (mainly Global North): national plans under another name that explicitly cover cooling
  ('JPN', 'Japan', 2023, 'equivalent', 'adopted', 'Heat Stroke Prevention Action Plan', 'https://www.env.go.jp/content/000136709.pdf', 'Ministry of the Environment', null, '2026-12-17',
     'Equivalent plan: Cabinet plan promoting appropriate air conditioner use, target to halve heat stroke deaths by 2030.'),
  ('FRA', 'France', 2023, 'equivalent', 'adopted', 'Plan de gestion des vagues de chaleur', 'https://infolettre.developpement-durable.gouv.fr/IMG/pdf/20230608_plan_vagues_de_chaleur.pdf', 'Ministère de la Transition écologique', null, '2026-12-17',
     'Equivalent plan: national heat wave plan with explicit measures on cooling of buildings and public spaces.'),
  ('USA', 'United States', 2024, 'equivalent', 'adopted', 'National Heat Strategy 2024 to 2030', 'https://heathealth.info/wp-content/uploads/National_Heat_Strategy-2024-2030.pdf', 'NIHHIS', null, '2026-12-17',
     'Equivalent plan (weak): federal heat strategy covering cooling and air conditioning access; current status under the present administration not checked.'),
  ('ITA', 'Italy', 2019, 'equivalent', 'adopted', 'Piano Nazionale di Prevenzione degli effetti del caldo sulla salute', 'https://heathealth.info/wp-content/uploads/C_17_pubblicazioni_2867_allegato.pdf', 'Ministero della Salute', null, '2026-12-17',
     'Equivalent plan (weak): national heat health plan with explicit air conditioning guidance; 2025 update to verify.')
) as v(country_code, country_name, year, plan_type, plan_status, plan_name, document_url, source_name, source_url, verified_on, remarks)
where not exists (select 1 from public.ncap n where n.country_code = v.country_code);

commit;
