import { describe, it, expect } from 'vitest';
import { applyJraia2017DemandWeights, JRAIA_2017_DEMAND_K } from '$lib/services/dashboard-data';
import type { JraiaRegionalRecord } from '$lib/services/dashboard-types';

const makeRow = (
  region_code: string,
  year: number,
  inverter_pct: number | null,
  demand: number | null,
  is_published = true
): JraiaRegionalRecord => ({
  id: 1,
  year,
  region_code,
  region_name: region_code,
  equipment_group: 'RAC Split-Type',
  inverter_pct,
  a2l_pct: null,
  hfc_pct: null,
  hcfc_pct: null,
  others_pct: null,
  avg_gwp_ar6: null,
  region_ac_demand_thousand_units: demand,
  units_value_kind: demand == null ? null : 'actual',
  is_published,
  source_edition: '2017',
  source_url: null,
  notes: null,
});

describe('applyJraia2017DemandWeights', () => {
  it('fills missing 2017 regional demand weights and matches the 96,405k world total and ~68% 7-region inverter share', () => {
    const raw: JraiaRegionalRecord[] = [
      makeRow('CHN', 2017, 67, 43487),
      makeRow('JPN', 2017, 100, 8924),
      makeRow('ASIA_EX_JPCN', 2017, 41, null),
      makeRow('EUR', 2017, 94, null),
      makeRow('MEA', 2017, 6, null),
      makeRow('NAM', 2017, 100, null),
      makeRow('OCE', 2017, 100, null),
      makeRow('LAC', 2017, null, null, false),
      makeRow('AFR', 2017, null, null, false),
    ];

    const enriched = applyJraia2017DemandWeights(raw);
    expect(enriched.every((r) => r.region_ac_demand_thousand_units != null)).toBe(true);

    const worldTotal = enriched.reduce(
      (sum, r) => sum + Number(r.region_ac_demand_thousand_units),
      0
    );
    expect(worldTotal).toBe(96405);

    const published = enriched.filter((r) => r.is_published);
    const pubDemand = published.reduce(
      (sum, r) => sum + Number(r.region_ac_demand_thousand_units),
      0
    );
    expect(pubDemand).toBe(87989);

    const weightedInv =
      published.reduce(
        (sum, r) => sum + Number(r.inverter_pct) * Number(r.region_ac_demand_thousand_units),
        0
      ) / pubDemand;
    expect(weightedInv).toBeCloseTo(67.84, 1);
    expect(Math.round(weightedInv)).toBe(68);
  });

  it('does not overwrite existing non-null demand weights or non-2017 rows', () => {
    const raw: JraiaRegionalRecord[] = [
      makeRow('EUR', 2017, 94, 5900),
      makeRow('EUR', 2021, 91, null),
    ];
    const enriched = applyJraia2017DemandWeights(raw);
    expect(enriched[0].region_ac_demand_thousand_units).toBe(5900);
    expect(enriched[1].region_ac_demand_thousand_units).toBeNull();
    expect(JRAIA_2017_DEMAND_K.EUR).toBe(5943);
  });
});
