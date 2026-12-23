// peak-load-data.ts - Share of space cooling in peak electricity load
// Source: IEA, The Future of Cooling (2018), Figure 3.10, p. 64, Baseline Scenario.
// Values are read off the printed chart (about ±1 point); India (10% and 45%) is quoted in the text on p. 63.
// Only countries and regions shown in that figure are listed: no estimates (Dietram, 23 Dec 2026).
// The database table peak_load_data still holds older, partly wrong values and is not used by the chart.

export interface PeakLoadEntry {
  country: string;
  countryCode: string;
  baselinePercent: number; // 2016
  projectedPercent: number; // 2050
}

export const peakLoadData: PeakLoadEntry[] = [
  { country: 'USA', countryCode: 'US', baselinePercent: 29, projectedPercent: 32 },
  { country: 'China', countryCode: 'CN', baselinePercent: 16, projectedPercent: 17 },
  { country: 'Korea', countryCode: 'KR', baselinePercent: 16, projectedPercent: 19 },
  { country: 'Middle East', countryCode: 'ME', baselinePercent: 16, projectedPercent: 31 },
  { country: 'Indonesia', countryCode: 'ID', baselinePercent: 15, projectedPercent: 41 },
  { country: 'India', countryCode: 'IN', baselinePercent: 10, projectedPercent: 45 },
  { country: 'Mexico', countryCode: 'MX', baselinePercent: 10, projectedPercent: 24 },
  { country: 'Brazil', countryCode: 'BR', baselinePercent: 8, projectedPercent: 31 },
  { country: 'South Africa', countryCode: 'ZA', baselinePercent: 2, projectedPercent: 5 },
];

// IEA: averaged across all countries, space cooling accounted for 14% of peak demand in 2016
export const globalBaselineAvg = { year: 2016, percent: 14 };

export const peakLoadByProjected = [...peakLoadData].sort((a, b) => b.projectedPercent - a.projectedPercent);
