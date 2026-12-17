-- NCAP links v2, generated 2026-12-17 from scratchpad/ncap/ncap_links.json.
-- Applied 2026-12-17 via Supabase migration ncap_links_v2_2026_12_17 after backup table ncap_backup_20261217b.
-- Key: public.ncap has surrogate id (default sequence, as used by sql/ncap_corrections_2026-12-17.sql);
-- no unique constraint on country_code is documented, so updates use WHERE country_code and inserts use WHERE NOT EXISTS.
-- Constraint ncap_plan_status_chk allows adopted | in_development | integrated | none, so 'draft' is stored as in_development
-- (draft detail kept in remarks). ncap_plan_type_chk allows ncap | equivalent.
-- Idempotent: re-running sets the same values; remarks are appended only once (guarded by the tag).
begin;

-- BRA Brazil: plan_name, year, document_url, source_name
update public.ncap set plan_name = 'Plano de Ação pelo Resfriamento e Combate ao Calor Extremo (PNAR Brasil)',
    year = 2026,
    document_url = 'https://brasilparticipativo.presidencia.gov.br/processes/pnar',
    source_name = 'Ministério do Meio Ambiente e Mudança do Clima / Brasil Participativo',
    verified_on = '2026-12-17'
  where country_code = 'BRA';
update public.ncap set remarks = concat_ws(' | ', remarks, '[links v2 2026-12-17] Draft. Process launched 9 Mar 2026 (MMA with UNEP). Draft (4 of 5 chapters) in public consultation until 23 Nov 2026; final text expected December 2026. Official title from consultation coverage.')
  where country_code = 'BRA' and coalesce(remarks,'') not like '%[links v2 2026-12-17]%';

-- CHN China: plan_name, document_url, source_name, source_url
update public.ncap set plan_name = 'Green and High-Efficiency Cooling Action Plan (绿色高效制冷行动方案)',
    document_url = 'https://www.gov.cn/zhengce/zhengceku/2019-09/27/5434112/files/3daad33b125443abbd88855b69c61d3c.pdf',
    source_name = 'Government of China (gov.cn policy library, NDRC and six ministries)',
    source_url = 'https://www.iea.org/policies/8512-green-and-high-efficiency-cooling-action-plan',
    verified_on = '2026-12-17'
  where country_code = 'CHN';
update public.ncap set remarks = concat_ws(' | ', remarks, '[links v2 2026-12-17] Upgraded from IEA record to official Chinese text. English translation: https://www.igsd.org/wp-content/uploads/2019/07/ENG-China-Cooling-Action-Plan.pdf (200 pdf, unofficial).')
  where country_code = 'CHN' and coalesce(remarks,'') not like '%[links v2 2026-12-17]%';

-- CRI Costa Rica: plan_name
update public.ncap set plan_name = 'National Cooling Action Plan of Costa Rica (UNDP / K-CEP)',
    verified_on = '2026-12-17'
  where country_code = 'CRI';
update public.ncap set remarks = concat_ws(' | ', remarks, '[links v2 2026-12-17] UNDP (2023) lists Costa Rica among 11 countries that developed and published NCAPs. No standalone document found (searched UNDP, info.undp.org, MINAE, FRIDOC). Related: K-CEF funded ''Estrategia Nacional de Distritos de Frío'' project. Year unknown. Status ''adopted'' rests only on UNDP 2023; consider downgrading if no document emerges.')
  where country_code = 'CRI' and coalesce(remarks,'') not like '%[links v2 2026-12-17]%';

-- CUB Cuba: plan_name
update public.ncap set plan_name = 'National Cooling Action Plan of Cuba (UNDP / K-CEP)',
    verified_on = '2026-12-17'
  where country_code = 'CUB';
update public.ncap set remarks = concat_ws(' | ', remarks, '[links v2 2026-12-17] Prepared with the Oficina Tecnica de Ozono (OTOZ) and UNDP Cuba. SEforALL NCAP page also lists Cuba among published NCAPs. No standalone document found online. Link points to the UNDP summary with the Cuba chapter.')
  where country_code = 'CUB' and coalesce(remarks,'') not like '%[links v2 2026-12-17]%';

-- EGY Egypt: plan_name, source_name, source_url
update public.ncap set plan_name = 'Egypt National Cooling Action Plan',
    source_name = 'Refindustry (Cool Up workshop report)',
    source_url = 'https://refindustry.com/news/cool-up-advances-egypt-cooling-action-plan-at-national-workshop/',
    verified_on = '2026-12-17'
  where country_code = 'EGY';
update public.ncap set remarks = concat_ws(' | ', remarks, '[links v2 2026-12-17] Finalisation workshop 23 to 24 Apr 2026 (Cool Up, IDG, EEAA NOU). RCREEE Tunis workshop (Oct 2026) presented Egypt NCAP scenarios and a 3 phase roadmap from 2026, governed by the National Committee for Sustainable Cooling (Ministerial Decree 50/2024). No adoption or public document found.')
  where country_code = 'EGY' and coalesce(remarks,'') not like '%[links v2 2026-12-17]%';

-- GHA Ghana: document_url, source_name, source_url
update public.ncap set document_url = 'https://files.acquia.undp.org/public/migration/gh/UNDP_GH_Draft_-Ghana-NCP-2021.pdf',
    source_name = 'UNDP Ghana',
    source_url = 'https://iifiir.org/en/fridoc/ghana-national-cooling-plan-framework-for-green-and-efficient-cooling-146726',
    verified_on = '2026-12-17'
  where country_code = 'GHA';
update public.ncap set remarks = concat_ws(' | ', remarks, '[links v2 2026-12-17] Upgraded from FRIDOC record to UNDP PDF. File is labelled Draft, Version 2.0.')
  where country_code = 'GHA' and coalesce(remarks,'') not like '%[links v2 2026-12-17]%';

-- GMB Gambia: plan_name, year
update public.ncap set plan_name = 'Draft National Cooling Action Plan (NCAP) 2025 to 2040',
    year = 2024,
    verified_on = '2026-12-17'
  where country_code = 'GMB';
update public.ncap set remarks = concat_ws(' | ', remarks, '[links v2 2026-12-17] Draft. Draft validated Nov 2024 (Ministry of Petroleum and Energy, UNEP U4E, GCF readiness), to be presented to government for endorsement. A gambiadaily.gov.gm article ''National Cooling Action Plan Report 2025 to 2040 Ready'' is indexed but returns 404. No endorsement or public PDF found.')
  where country_code = 'GMB' and coalesce(remarks,'') not like '%[links v2 2026-12-17]%';

-- ITA Italy: plan_name, year, document_url, source_name, source_url
update public.ncap set plan_name = 'Piano Nazionale di Prevenzione degli effetti del caldo sulla salute: Linee di indirizzo per la prevenzione, ondate di calore e inquinamento atmosferico (2026 edition)',
    year = 2026,
    document_url = 'https://www.certifico.com/component/attachments/download/62574',
    source_name = 'Ministero della Salute (copy hosted by Certifico)',
    source_url = 'https://certifico.com/news/linee-di-indirizzo-prevenzione-ondate-di-calore-e-inquinamento-atmosferico',
    verified_on = '2026-12-17'
  where country_code = 'ITA';
update public.ncap set remarks = concat_ws(' | ', remarks, '[links v2 2026-12-17] Ministry of Health published updated guidelines on 28 Jul 2026, replacing the 2019 version (still at https://heathealth.info/wp-content/uploads/C_17_pubblicazioni_2867_allegato.pdf). Official salute.gov.it URL not located; current link is a third party copy. Equivalent plan (weak).')
  where country_code = 'ITA' and coalesce(remarks,'') not like '%[links v2 2026-12-17]%';

-- JAM Jamaica: source_name, source_url
update public.ncap set source_name = 'UNEP United for Efficiency (U4E)',
    source_url = 'https://united4efficiency.org/jamaicas-national-cooling-strategy-prepared-for-cabinet-submission/',
    verified_on = '2026-12-17'
  where country_code = 'JAM';
update public.ncap set remarks = concat_ws(' | ', remarks, '[links v2 2026-12-17] Draft. Final strategy 2021 prepared for Cabinet submission (C-COOL); no Cabinet approval or published PDF found. NEPA NOU achievements list: https://www.nepa.gov.jm/ozone/sites/default/files/2023-09/NOU%20top%20ten%20achivements%20to%20date.pdf (not opened).')
  where country_code = 'JAM' and coalesce(remarks,'') not like '%[links v2 2026-12-17]%';

-- KEN Kenya: document_url, source_name, source_url
update public.ncap set document_url = 'https://refindustry.com/upload/NCAP-for-Kenya.pdf',
    source_name = 'Ministry of Environment, Climate Change and Forestry (copy hosted by Refindustry)',
    source_url = 'https://iifiir.org/en/fridoc/national-cooling-action-plan-for-kenya-147208',
    verified_on = '2026-12-17'
  where country_code = 'KEN';
update public.ncap set remarks = concat_ws(' | ', remarks, '[links v2 2026-12-17] Official ministry URL https://www.environment.go.ke/wp-content/uploads/2023/06/230607_NCAP-for-Kenya22high.pdf returns 403 (live, bot-blocked). Kept a working PDF copy; switch to ministry URL if preferred.')
  where country_code = 'KEN' and coalesce(remarks,'') not like '%[links v2 2026-12-17]%';

-- KHM Cambodia: document_url, source_name, source_url
update public.ncap set document_url = 'https://faolex.fao.org/docs/pdf/cam219294.pdf',
    source_name = 'FAO FAOLEX (copy of Ministry of Environment document)',
    source_url = 'https://faolex.fao.org/en/documents/LEX-FAOC219294/cambodia-national-cooling-action-plan-khm-2022',
    verified_on = '2026-12-17'
  where country_code = 'KHM';
update public.ncap set remarks = concat_ws(' | ', remarks, '[links v2 2026-12-17] Upgraded from ESCAP news page to direct PDF. Official host epa.moe.gov.kh serves a JS viewer, not the PDF.')
  where country_code = 'KHM' and coalesce(remarks,'') not like '%[links v2 2026-12-17]%';

-- MAR Morocco: plan_name, source_url
update public.ncap set plan_name = 'Plan National de Refroidissement du Maroc (National Cooling Action Plan)',
    source_url = 'https://rcreee.org/wp-content/uploads/2026/11/NCAP-Morocco-Final-Workshop-Report_VF.pdf',
    verified_on = '2026-12-17'
  where country_code = 'MAR';
update public.ncap set remarks = concat_ws(' | ', remarks, '[links v2 2026-12-17] Kick-off 27 May 2025; final workshop of the NCAP study held 26 Oct 2026 with the Ministry of Energy Transition and Sustainable Development. No formal adoption or published document found. CCAC event page (403, bot-blocked): https://www.ccacoalition.org/events/culmination-workshop-moroccos-national-cooling-action-plan')
  where country_code = 'MAR' and coalesce(remarks,'') not like '%[links v2 2026-12-17]%';

-- PAK Pakistan: plan_name, plan_status, source_name, source_url
update public.ncap set plan_name = 'Pakistan Cooling Action Plan (PCAP)',
    plan_status = 'in_development',
    source_name = 'INP WealthPK (interview with the Federal Minister for Climate Change)',
    source_url = 'https://inp.net.pk/article-detail/inp-wealthpk/pakistan-rolls-out-national-cooling-action-plan-to-reduce-heat-stress',
    verified_on = '2026-12-17'
  where country_code = 'PAK';
update public.ncap set remarks = concat_ws(' | ', remarks, '[links v2 2026-12-17] Draft. Minister stated on 26 Nov 2025 that MoCC ''has developed'' the PCAP (MEPS and labels for ACs, refrigerators, fans; cooling access for 3 million people). Development launched Dec 2021 with CLASP and SAMA^Verte; NDC 2021 committed to adopt PCAP by 2026. No published document or formal approval found; mocc.gov.pk unreachable from here. Status set to draft (developed, not published).')
  where country_code = 'PAK' and coalesce(remarks,'') not like '%[links v2 2026-12-17]%';

-- RWA Rwanda: document_url, source_name, source_url
update public.ncap set document_url = 'https://ozone.unep.org/system/files/documents/National%20Cooling%20Strategy%20%28Rwanda%29.pdf',
    source_name = 'UNEP Ozone Secretariat',
    source_url = 'https://www.iea.org/policies/7997-national-cooling-strategy',
    verified_on = '2026-12-17'
  where country_code = 'RWA';
update public.ncap set remarks = concat_ws(' | ', remarks, '[links v2 2026-12-17] Upgraded from IEA record to direct PDF (host without www works; www host fails TLS).')
  where country_code = 'RWA' and coalesce(remarks,'') not like '%[links v2 2026-12-17]%';

-- TTO Trinidad & Tobago: document_url, source_name, source_url
update public.ncap set document_url = 'https://faolex.fao.org/docs/pdf/tri220330.pdf',
    source_name = 'FAO FAOLEX (copy of Government of Trinidad and Tobago document)',
    source_url = 'https://leap.unep.org/en/countries/tt/national-legislation/national-cooling-strategy-trinidad-and-tobago-2020-2030',
    verified_on = '2026-12-17'
  where country_code = 'TTO';
update public.ncap set remarks = concat_ws(' | ', remarks, '[links v2 2026-12-17] Upgraded from UNEP LEAP record to direct PDF. planning.gov.tt closes TLS connection.')
  where country_code = 'TTO' and coalesce(remarks,'') not like '%[links v2 2026-12-17]%';

-- TUN Tunisia: plan_name
update public.ncap set plan_name = 'Plan d''action national pour le refroidissement (National Cooling Action Plan)',
    verified_on = '2026-12-17'
  where country_code = 'TUN';
update public.ncap set remarks = concat_ws(' | ', remarks, '[links v2 2026-12-17] Kick-off and first steering committee 11 Sept 2026 (ANME, with AfDB and UNEP). Presented at RCREEE Tunis workshop Oct 2026. In development.')
  where country_code = 'TUN' and coalesce(remarks,'') not like '%[links v2 2026-12-17]%';

-- TUR Türkiye: plan_name
update public.ncap set plan_name = 'National Cooling Action Plan of Türkiye',
    verified_on = '2026-12-17'
  where country_code = 'TUR';
update public.ncap set remarks = concat_ws(' | ', remarks, '[links v2 2026-12-17] Launched 23 Jul 2026 by the Directorate of Climate Change with UNDP and Cool Up. No public PDF found on iklim.gov.tr or undp.org; official news page https://iklim.gov.tr/en/national-cooling-action-plan-unveiled-in-ankara-news-4991 timed out (unreachable from here, likely geo or bot blocked). IIR news confirms launch.')
  where country_code = 'TUR' and coalesce(remarks,'') not like '%[links v2 2026-12-17]%';

-- ZAF South Africa: document_url, source_name, source_url
update public.ncap set document_url = 'https://escholarship.org/content/qt41r8r3dg/qt41r8r3dg.pdf',
    source_name = 'LBNL / eScholarship (DFFE and DMRE plan)',
    source_url = 'https://eta-publications.lbl.gov/publications/south-africa-national-cooling-plan',
    verified_on = '2026-12-17'
  where country_code = 'ZAF';
update public.ncap set remarks = concat_ws(' | ', remarks, '[links v2 2026-12-17] Upgraded from LBNL landing page to direct PDF.')
  where country_code = 'ZAF' and coalesce(remarks,'') not like '%[links v2 2026-12-17]%';

-- New countries
insert into public.ncap (country_code, country_name, year, plan_type, plan_status, plan_name, document_url, source_name, source_url, verified_on, remarks)
select 'BRB', 'Barbados', 2022, 'ncap', 'adopted', 'Barbados National Cooling Strategy for the Refrigeration and Air Conditioning (RAC) Sector', 'https://united4efficiency.org/wp-content/uploads/2022/09/Barbados-National-Cooling-Strategy-Approved-for-Circulation.pdf', 'UNEP United for Efficiency (U4E), C-COOL', 'https://iifiir.org/en/news/barbados-releases-a-national-strategy-for-sustainable-cooling', '2026-12-17'::date, '[links v2 2026-12-17] Added. New country. Nationally approved May 2022, released 16 Sep 2022 (World Ozone Day). Prepared by the Ministry of Environment and National Beautification NOU with UNEP U4E under C-COOL.'
where not exists (select 1 from public.ncap n where n.country_code = 'BRB');

insert into public.ncap (country_code, country_name, year, plan_type, plan_status, plan_name, document_url, source_name, source_url, verified_on, remarks)
select 'CMR', 'Cameroon', 2025, 'equivalent', 'in_development', 'Stratégie nationale d''efficacité énergétique pour la climatisation et la réfrigération domestiques et industrielles au Cameroun', 'https://www.green-cooling-initiative.org/fileadmin/user_upload/2025_Proklima-ROCA_Strategie-EE_Cameroon.pdf', 'GIZ Proklima, ROCA project', 'https://www.green-cooling-initiative.org/about-us/our-projects/roca/2025/05/15/national-energy-efficiency-strategy-for-domestic-and-industrial-air-conditioning-and-refrigeration-in-cameroon', '2026-12-17'::date, '[links v2 2026-12-17] Added. Draft. National EE strategy for AC and refrigeration prepared by GIZ ROCA (Aug 2025). Government adoption not confirmed, hence draft.'
where not exists (select 1 from public.ncap n where n.country_code = 'CMR');

insert into public.ncap (country_code, country_name, year, plan_type, plan_status, plan_name, document_url, source_name, source_url, verified_on, remarks)
select 'COL', 'Colombia', 2025, 'equivalent', 'in_development', 'Plan Nacional de Innovación y Tecnología (PNIT) en eficiencia energética para la climatización y refrigeración en Colombia', 'https://docs.upme.gov.co/Documents/Coop_internacional/Climatizacion_refrigeracion_Colombia_2025/3/Entregable_P3.PDF', 'UPME (Unidad de Planeación Minero-Energética), IDB contract CO-T1663-P009', 'https://docs.upme.gov.co/Documents/Coop_internacional/Climatizacion_refrigeracion_Colombia_2025/2/Volumen_5.pdf', '2026-12-17'::date, '[links v2 2026-12-17] Added. Draft. New country. National cooling innovation and efficiency plan delivered to UPME and IDB under PAI-PROURE 2022 to 2030; consultant deliverable, adoption not confirmed, hence draft.'
where not exists (select 1 from public.ncap n where n.country_code = 'COL');

insert into public.ncap (country_code, country_name, year, plan_type, plan_status, plan_name, document_url, source_name, source_url, verified_on, remarks)
select 'DOM', 'Dominican Republic', 2019, 'ncap', 'in_development', 'Estrategia Nacional de Refrigeración y Acondicionamiento de Aire de la República Dominicana (ENRAA-RD)', 'https://ahorraenergia.mem.gob.do/wp-content/uploads/2020/08/ANEXO-2-Estrategia-Nacional-de-Refrigeracion-y-AA_RD_v1.0.pdf', 'Ministerio de Energía y Minas (MEM), Ministerio de Medio Ambiente, UNEP U4E C-COOL', 'https://united4efficiency.org/the-dominican-republic-defines-new-actions-in-the-field-of-refrigeration-and-air-conditioning/', '2026-12-17'::date, '[links v2 2026-12-17] Added. Draft. New country. Document is a working draft v1.0 (July 2019) hosted as annex on the MEM site. Formal adoption not found.'
where not exists (select 1 from public.ncap n where n.country_code = 'DOM');

insert into public.ncap (country_code, country_name, year, plan_type, plan_status, plan_name, document_url, source_name, source_url, verified_on, remarks)
select 'MLI', 'Mali', 2023, 'equivalent', 'in_development', 'Stratégie nationale d''efficacité énergétique pour les climatiseurs et réfrigérateurs au Mali', 'https://www.green-cooling-initiative.org/fileadmin/Publications/ROCA_Mali_Strategie_Efficacite_Energetique_final_version-web.pdf', 'GIZ Proklima, ROCA project', 'https://www.green-cooling-initiative.org/about-us/our-projects/roca/2023/09/14/national-energy-efficiency-strategy-for-acs-and-refrigerators-in-mali', '2026-12-17'::date, '[links v2 2026-12-17] Added. Draft. National EE strategy for ACs and refrigerators prepared by GIZ ROCA (Sep 2023). Government adoption not confirmed, hence draft.'
where not exists (select 1 from public.ncap n where n.country_code = 'MLI');

insert into public.ncap (country_code, country_name, year, plan_type, plan_status, plan_name, document_url, source_name, source_url, verified_on, remarks)
select 'SEN', 'Senegal', 2024, 'equivalent', 'in_development', 'Stratégie nationale en matière d''efficacité énergétique pour la climatisation et la réfrigération domestique et industrielle au Sénégal', 'https://www.green-cooling-initiative.org/fileadmin/Strategie_EE_Senegal_Ref_et_Clim_Dom_et_Ind_20231214_FINAL_CLEAN_Layout.pdf', 'GIZ Proklima, ROCA project', 'https://www.green-cooling-initiative.org/about-us/our-projects/roca/2024/11/22/national-energy-efficiency-strategy-for-domestic-and-industrial-air-conditioning-and-refrigeration-in-senegal', '2026-12-17'::date, '[links v2 2026-12-17] Added. Draft. National EE strategy for AC and refrigeration (MEPS, labels, refrigerants) prepared by GIZ ROCA with national partners, published Aug 2024. Government adoption not confirmed, hence draft.'
where not exists (select 1 from public.ncap n where n.country_code = 'SEN');

commit;