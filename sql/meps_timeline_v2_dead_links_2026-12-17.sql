-- Applied 2026-12-17 via Supabase migration meps_timeline_v2_dead_source_urls_2026_12_17 (project hcpmdkkavtadgugrqohl). ME-44.
-- Rollback values: ids 65, 66 source_url = 'https://www.meti.go.jp/press/2022/05/20220531003/20220531003.html'
--                  id 74 source_url = 'https://www.saso.gov.sa/ar/Laws-And-Regulations/public_multimedia/Documents/SASO%20DRAFT%202663-0000.pdf' (and drop the appended note)
-- Still open: ids 102, 103 (EAC fridges) point to eacreee.org, which does not resolve; no official replacement found.
update meps_level_timeline_v2 set source_url = 'https://www.eccj.or.jp/top_runner/' where id in (65, 66);
update meps_level_timeline_v2 set source_url = 'https://www.iea.org/policies/8944-saso-26632018-meps-small-air-conditioners',
  notes = notes || ' Link: IEA page for the earlier SASO 2663:2018 standard; the SASO 2025 draft PDF is no longer online.'
  where id = 74;
