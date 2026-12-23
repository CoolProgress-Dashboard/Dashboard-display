// The five steps of the Strategic Summary: chart (CoolingStepsChart) and table (ActionAreas) use the same list.
// UNEP Global Cooling Watch 2025, Figure 4-8, in Gt CO2e, all cooling worldwide, 2050 is a projection.
// Clean electricity is the sum of UNEP's three grid steps (0.9 as usual, 0.4 medium, 1.1 rapid).
export const COOLING_2022 = 4.1;
export const COOLING_BAU = 7.2;
export const PLEDGE_TARGET = COOLING_2022 * (1 - 0.68); // Global Cooling Pledge: at least 68% below 2022

export interface CoolingStep { name: string; cut: number; clean?: boolean; note?: string }
export const COOLING_STEPS: CoolingStep[] = [
  { name: 'Passive cooling', cut: 1.8 },
  { name: 'Fans and low-energy cooling', cut: 1.2 },
  { name: 'More efficient equipment', cut: 1.4 },
  { name: 'Faster refrigerant phase-down', cut: 0.2 },
  { name: 'Clean electricity', cut: 2.4, clean: true, note: '0.9 of it expected anyway' },
];

/** Emissions left after step i (0 = first step); -1 gives business as usual */
export const afterStep = (i: number) =>
  Math.round((COOLING_BAU - COOLING_STEPS.slice(0, i + 1).reduce((sum, s) => sum + s.cut, 0)) * 10) / 10;
