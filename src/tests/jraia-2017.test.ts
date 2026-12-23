import { describe, it, expect } from 'vitest';
import { applyJraia2017DemandWeights, applyJraiaSplitWeights, JRAIA_2017_DEMAND_K, JRAIA_SPLIT_DEMAND_K } from '$lib/services/dashboard-data';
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

describe('applyJraiaSplitWeights', () => {
  it('weights 2024 by split units, so North America counts about 1% and the global values match the partner Excel', () => {
    const y2024: [string, number, number][] = [
      ['CHN', 88, 1124.44], ['JPN', 100, 771], ['ASIA_EX_JPCN', 65, 1023.45], ['EUR', 100, 800.7],
      ['MEA', 17, 1816.5612], ['NAM', 93, 2196.6], ['OCE', 100, 860.1],
    ];
    const rows = applyJraiaSplitWeights(y2024.map(([c, inv, gwp]) => ({ ...makeRow(c, 2024, inv, 1), avg_gwp_ar6: gwp })));
    const w = (r: JraiaRegionalRecord) => Number(r.split_demand_thousand_units);
    const total = rows.reduce((s, r) => s + w(r), 0);
    expect(total).toBe(88087);
    expect(w(rows[5]) / total).toBeCloseTo(0.012, 3);
    expect(rows.reduce((s, r) => s + Number(r.inverter_pct) * w(r), 0) / total).toBeCloseTo(81.78, 2);
    expect(rows.reduce((s, r) => s + Number(r.avg_gwp_ar6) * w(r), 0) / total).toBeCloseTo(1075.1, 1);
  });

  it('uses the household demand from the table for 2025, where no split figures are stored', () => {
    const [r2025, r2024] = applyJraiaSplitWeights([makeRow('CHN', 2025, 50, 1234), makeRow('CHN', 2024, 50, 1234)]);
    expect(r2025.split_demand_thousand_units).toBe(1234);
    expect(r2024.split_demand_thousand_units).toBe(JRAIA_SPLIT_DEMAND_K[2024].CHN);
  });

  it('2017 split units add up to the JRAIA world total', () => {
    expect(Object.values(JRAIA_SPLIT_DEMAND_K[2017]).reduce((a, b) => a + b, 0)).toBe(79480);
  });
});
