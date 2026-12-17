-- Applied 2026-12-17 via Supabase migration kip_mdg_isr_kigali_parties_2026_12_17 (project hcpmdkkavtadgugrqohl).
-- Madagascar ratified the Kigali Amendment on 10 Aug 2026, Israel on 5 Oct 2026 (UNEP Ozone Secretariat,
-- https://ozone.unep.org/all-ratifications). Parties go from 173 to 175 (174 countries plus the EU).
-- Rollback: update kip set kigali_party = 0 where country_code in ('MDG','ISR');  (ids 103 and 83)
update kip set kigali_party = 1, updated_at = now() where country_code in ('MDG','ISR');
