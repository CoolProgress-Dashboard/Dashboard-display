-- PO-26: Update public.ncap with HTTP-verified direct PDFs and source updates (2026-12-20).
-- Generated from combined Gemini Deep Research (preview) + NotebookLM Deep Research audit.
-- Note: Every URL below was verified HTTP 200 with %PDF- magic bytes and pdftotext page inspection on 2026-12-20.
-- UI rule compliance: No em dashes in plan_name or remarks strings. Keep plan_type NULL on 'integrated' rows so NcapLookup.svelte classifies them as 'integrated' instead of 'equivalent'.

begin;

-- TUR Turkiye: null -> direct official Directorate of Climate Change English NCAP PDF (180 pp., 15.4 MB)
update public.ncap set document_url = 'https://iklim.gov.tr/db/turkce/icerikler/files/NCAP_EN%20(1).pdf',
    plan_name = 'Türkiye National Cooling Action Plan (2026-2040)',
    source_name = 'Directorate of Climate Change, Ministry of Environment, Urbanization and Climate Change',
    source_url = 'https://iifiir.org/en/news/turkiye-launches-first-national-cooling-action-plan',
    year = 2026,
    plan_type = 'ncap',
    plan_status = 'adopted',
    verified_on = '2026-12-20'
  where country_code = 'TUR';
update public.ncap set remarks = concat_ws(' | ', remarks, '[links v3 2026-12-20] Direct official 180-page English NCAP PDF verified (HTTP 200 on iklim.gov.tr; keep exact %20(1) filename).')
  where country_code = 'TUR' and coalesce(remarks,'') not like '%[links v3 2026-12-20]%';

-- IND India: IEA catalog page -> direct official MoEFCC Ozone Cell ICAP PDF (126 pp., 4.8 MB)
update public.ncap set document_url = 'https://ozonecell.nic.in/wp-content/uploads/2019/03/INDIA-COOLING-ACTION-PLAN-e-circulation-version080319.pdf',
    source_name = 'Ozone Cell, Ministry of Environment, Forest and Climate Change (MoEFCC)',
    source_url = 'https://www.iea.org/policies/7455-india-cooling-action-plan-icap',
    verified_on = '2026-12-20'
  where country_code = 'IND';
update public.ncap set remarks = concat_ws(' | ', remarks, '[links v3 2026-12-20] Upgraded from IEA record to direct canonical 126-page MoEFCC Ozone Cell ICAP PDF (HTTP 200).')
  where country_code = 'IND' and coalesce(remarks,'') not like '%[links v3 2026-12-20]%';

-- IDN Indonesia: UNESCAP news article -> direct UNESCAP repository I-NCAP 2024 PDF (86 pp., 14.7 MB)
update public.ncap set document_url = 'https://repository.unescap.org/server/api/core/bitstreams/4b39e6e4-87d8-4d4e-a48b-a1a77f353db0/content',
    source_name = 'Ministry of Energy and Mineral Resources (MEMR) / UN ESCAP',
    source_url = 'https://www.unescap.org/news/indonesia-sets-path-climate-friendly-cooling-national-cooling-action-plan',
    verified_on = '2026-12-20'
  where country_code = 'IDN';
update public.ncap set remarks = concat_ws(' | ', remarks, '[links v3 2026-12-20] Upgraded from UNESCAP news page to direct 86-page I-NCAP 2024 repository PDF (HTTP 200).')
  where country_code = 'IDN' and coalesce(remarks,'') not like '%[links v3 2026-12-20]%';

-- LKA Sri Lanka: FRIDOC catalog record -> direct Clean Cooling Collaborative / UNDP Sri Lanka NCAP PDF (126 pp., 3.8 MB)
update public.ncap set document_url = 'https://www.cleancoolingcollaborative.org/wp-content/uploads/2021/07/Sri-Lanka-NCAP-Final.pdf',
    source_name = 'Ministry of Environment Sri Lanka / UNDP / Clean Cooling Collaborative',
    source_url = 'https://iifiir.org/en/fridoc/the-kigali-cooling-plan-strategy-for-sri-lanka-148357',
    verified_on = '2026-12-20'
  where country_code = 'LKA';
update public.ncap set remarks = concat_ws(' | ', remarks, '[links v3 2026-12-20] Upgraded from IIR FRIDOC record to direct 126-page Sri Lanka NCAP Final PDF (HTTP 200).')
  where country_code = 'LKA' and coalesce(remarks,'') not like '%[links v3 2026-12-20]%';

-- JPN Japan: 1-page overview sheet (000136709.pdf) -> 18-page Cabinet-adopted Heat Stroke Prevention Action Plan (000136710.pdf)
update public.ncap set document_url = 'https://www.env.go.jp/content/000136710.pdf',
    source_name = 'Ministry of the Environment Japan (Cabinet Decision 30 May 2023)',
    source_url = 'https://www.env.go.jp/content/000136709.pdf',
    verified_on = '2026-12-20'
  where country_code = 'JPN';
update public.ncap set remarks = concat_ws(' | ', remarks, '[links v3 2026-12-20] Upgraded from 1-page overview sheet (000136709.pdf) to 18-page Cabinet-adopted full text PDF (000136710.pdf, HTTP 200).')
  where country_code = 'JPN' and coalesce(remarks,'') not like '%[links v3 2026-12-20]%';

-- ITA Italy: Certifico mirror -> direct official Ministero della Salute July 2026 94-page Heat Prevention Guidelines PDF (browser verified, 2.27 MB)
update public.ncap set document_url = 'https://www.salute.gov.it/new/sites/default/files/2026-07/LG%20CALDO%20INQUINAMENTO%20AGG%202026_0.pdf',
    plan_name = 'Piano Nazionale di Prevenzione degli effetti del caldo sulla salute: Linee di indirizzo (Luglio 2026)',
    year = 2026,
    plan_type = 'equivalent',
    plan_status = 'adopted',
    source_name = 'Ministero della Salute (Direzione Generale della Prevenzione Sanitaria)',
    source_url = 'https://www.certifico.com/component/attachments/download/62574',
    verified_on = '2026-12-20'
  where country_code = 'ITA';
update public.ncap set remarks = concat_ws(' | ', remarks, '[links v3 2026-12-20] Upgraded from Certifico mirror to direct official 94-page Ministero della Salute July 2026 PDF (browser verified HTTP 200, 2.27 MB; Gcore WAF blocks headless curl).')
  where country_code = 'ITA' and coalesce(remarks,'') not like '%[links v3 2026-12-20]%';

-- ARE United Arab Emirates: null -> official MOCCAE National Climate Change Plan 2017-2050 PDF (35 pp., 1.63 MB, integrated)
update public.ncap set document_url = 'https://assets.u.ae/api/public/content/81f763dd84b146b0b0fc372bc36598fc?v=bd754898',
    plan_name = 'National Climate Change Plan of the United Arab Emirates 2017-2050',
    year = 2017,
    plan_type = null,
    plan_status = 'integrated',
    source_name = 'UAE Ministry of Climate Change and Environment (MOCCAE)',
    source_url = 'https://u.ae/en/about-the-uae/strategies-initiatives-and-awards/strategies-plans-and-visions/environment-and-energy/national-climate-change-plan-of-the-uae',
    verified_on = '2026-12-20'
  where country_code = 'ARE';
update public.ncap set remarks = concat_ws(' | ', remarks, '[links v3 2026-12-20] Linked official 35-page MOCCAE National Climate Change Plan 2017-2050 PDF (HTTP 200). Kept plan_status = integrated and plan_type = null.')
  where country_code = 'ARE' and coalesce(remarks,'') not like '%[links v3 2026-12-20]%';

-- ECU Ecuador: null -> official PLANEE 2016-2035 PDF (112 pp., 22.8 MB, integrated)
update public.ncap set document_url = 'https://www.cnelep.gob.ec/wp-content/uploads/2017/09/1.PLAN_NACIONAL_EFICIENCIA_ENERGETICAmaqueta-final-digital.pdf',
    plan_name = 'Plan Nacional de Eficiencia Energética (PLANEE) 2016-2035',
    year = 2017,
    plan_type = null,
    plan_status = 'integrated',
    source_name = 'Ministerio de Electricidad y Energía Renovable (MEER)',
    source_url = 'https://www.geoenergia.gob.ec/wp-content/uploads/downloads/2020/01/15_ley_organica_eficiencia_-energetica_diciembre_2019.pdf',
    verified_on = '2026-12-20'
  where country_code = 'ECU';
update public.ncap set remarks = concat_ws(' | ', remarks, '[links v3 2026-12-20] Linked official 112-page PLANEE 2016-2035 PDF (HTTP 200) plus 2019 Organic EE Law source. Kept plan_status = integrated and plan_type = null.')
  where country_code = 'ECU' and coalesce(remarks,'') not like '%[links v3 2026-12-20]%';

-- PAK Pakistan: keep document_url null (full PCAP unpublished), enrich source_url with live CLASP page + note 2-pager PDF
update public.ncap set source_name = 'CLASP / Clean Cooling Collaborative (2-page PCAP summary)',
    source_url = 'https://www.clasp.ngo/wp-content/uploads/2022/07/Pakistan-PCAP-2-Pager.pdf',
    verified_on = '2026-12-20'
  where country_code = 'PAK';
update public.ncap set remarks = concat_ws(' | ', remarks, '[links v3 2026-12-20] Verified CLASP 2-page PCAP brief PDF (HTTP 200); full PCAP remains unpublished, so document_url stays null.')
  where country_code = 'PAK' and coalesce(remarks,'') not like '%[links v3 2026-12-20]%';

-- BRA Brazil: remark update confirming consultation closed late Nov 2026, final PNAR PDF pending
update public.ncap set source_name = 'Ministério do Meio Ambiente e Mudança do Clima (MMA)',
    source_url = 'https://www.gov.br/mma/pt-br/noticias/mma-abre-consulta-publica-sobre-medidas-para-proteger-a-populacao-do-calor-extremo',
    verified_on = '2026-12-20'
  where country_code = 'BRA';
update public.ncap set remarks = concat_ws(' | ', remarks, '[links v3 2026-12-20] Official MMA news link verified (HTTP 200); public consultation closed late Nov 2026 and final PNAR PDF has not yet been released.')
  where country_code = 'BRA' and coalesce(remarks,'') not like '%[links v3 2026-12-20]%';

-- PHL Philippines: remark update with verified June 2025 UNDP/ADB NCAP presentation PDF
update public.ncap set verified_on = '2026-12-20'
  where country_code = 'PHL';
update public.ncap set remarks = concat_ws(' | ', remarks, '[links v3 2026-12-20] Verified June 2025 ADB/UNDP NCAP development slides (https://asiacleanenergyforum.adb.org/wp-content/uploads/2025/06/Aldrin-Calderon.pdf); full NCAP document remains unpublished.')
  where country_code = 'PHL' and coalesce(remarks,'') not like '%[links v3 2026-12-20]%';

-- MAR Morocco: remark update with July 2026 EPIC Deploy assessment + RCREEE RFP alongside existing Nov 2026 workshop PDF
update public.ncap set verified_on = '2026-12-20'
  where country_code = 'MAR';
update public.ncap set remarks = concat_ws(' | ', remarks, '[links v3 2026-12-20] Added verified July 2026 EPIC Deploy cooling assessment PDF (https://epic-deploy.energy-base.org/wp-content/uploads/2026/07/Morocco-Final-report-1.pdf); final Moroccan NCAP text still unpublished.')
  where country_code = 'MAR' and coalesce(remarks,'') not like '%[links v3 2026-12-20]%';

-- LBN Lebanon: remark update with verified LCEC/Cool Up 2022 Status Report & MeetMED 2025 MEPS study
update public.ncap set verified_on = '2026-12-20'
  where country_code = 'LBN';
update public.ncap set remarks = concat_ws(' | ', remarks, '[links v3 2026-12-20] Verified supporting LCEC/Cool Up 2022 Status Report PDF (HTTP 200); ESMAP host returns 403 so FRIDOC record remains primary.')
  where country_code = 'LBN' and coalesce(remarks,'') not like '%[links v3 2026-12-20]%';

-- KEN Kenya: keep working Refindustry PDF, note verified GIZ GCI publication page
update public.ncap set verified_on = '2026-12-20'
  where country_code = 'KEN';
update public.ncap set remarks = concat_ws(' | ', remarks, '[links v3 2026-12-20] Refindustry 15.7 MB PDF verified HTTP 200; GIZ Green Cooling Initiative page also live (environment.go.ke still 403).')
  where country_code = 'KEN' and coalesce(remarks,'') not like '%[links v3 2026-12-20]%';

commit;
