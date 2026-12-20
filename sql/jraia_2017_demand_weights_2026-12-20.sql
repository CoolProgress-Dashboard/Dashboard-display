-- Staged 2026-12-20 on branch feat/dec-2026-pre-noah-updates (NOT yet applied to live Supabase).
-- Adds verified 2017 regional residential AC demand weights (thousand units, actuals) from
-- JRAIA "Estimates of World Air Conditioner Demand" (June 2019 edition, S4-2019; World total 96,405k),
-- matching JRAIA_Progress_Data_for_Partners.xlsx (sheet Data_AC_Demand, rows 1920-2405).
-- Enables the Global Inverter Share chart on the Progress page to start in 2017 (~68%) across all 7
-- published JRAIA regions (87,989k units; 9 regions sum to 96,405k with AFR + LAC).

update public.jraia_inverter_refrigerant_regional
set region_ac_demand_thousand_units = case region_code
  when 'ASIA_EX_JPCN' then 15983
  when 'EUR' then 5943
  when 'MEA' then 4422
  when 'NAM' then 8133
  when 'OCE' then 1097
  when 'LAC' then 6089
  when 'AFR' then 2327
  else region_ac_demand_thousand_units
end,
units_value_kind = coalesce(units_value_kind, 'actual')
where equipment_group = 'RAC Split-Type'
  and year = 2017
  and region_code in ('ASIA_EX_JPCN', 'EUR', 'MEA', 'NAM', 'OCE', 'LAC', 'AFR')
  and region_ac_demand_thousand_units is null;

-- Verification query
select year, region_code, inverter_pct, region_ac_demand_thousand_units, units_value_kind, is_published
from public.jraia_inverter_refrigerant_regional
where equipment_group = 'RAC Split-Type' and year = 2017
order by region_code;
