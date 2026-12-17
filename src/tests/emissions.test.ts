/**
 * Tests for EmissionsPillar bug fixes:
 *
 *  1. Two extra charts (EmissionsWaterfallChart + EmissionsCumulativeChart) were
 *     added by the refactoring agent — they were never in the original. Verify they
 *     are no longer rendered in the template.
 *
 *  2. HEAT data map / country-click bug: initEmissions() only assigned localClaspEnergy
 *     from the claspEnergy prop, leaving subcoolData, regionsData, and countriesData
 *     as empty arrays even when the props were available.  Verify the fix is in place.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';

const PILLAR = resolve('./src/lib/components/pillars/EmissionsPillar.svelte');
const source = readFileSync(PILLAR, 'utf-8');

describe('EmissionsPillar — removed extra charts', () => {
  it('does NOT import EmissionsWaterfallChart', () => {
    expect(source).not.toContain("import EmissionsWaterfallChart");
  });

  it('does NOT import EmissionsCumulativeChart', () => {
    expect(source).not.toContain("import EmissionsCumulativeChart");
  });

  it('does NOT render <EmissionsWaterfallChart> in the template', () => {
    expect(source).not.toContain('<EmissionsWaterfallChart');
  });

  it('does NOT render <EmissionsCumulativeChart> in the template', () => {
    expect(source).not.toContain('<EmissionsCumulativeChart');
  });

  it('does NOT have the Savings Decomposition card panel in the template', () => {
    // Extract only the template part (after </script>)
    const templateStart = source.indexOf('</script>');
    const template = templateStart >= 0 ? source.slice(templateStart) : source;
    expect(template).not.toContain('Savings Decomposition');
    expect(template).not.toContain('savings-chart-col">');
  });
});

describe('EmissionsPillar — data loading fix (HEAT map + country click)', () => {
  it('assigns subcoolData from the subcool prop when claspEnergy is provided', () => {
    // The fix: subcoolData = subcool; must be inside the claspEnergy.length > 0 branch
    expect(source).toContain('subcoolData      = subcool');
  });

  it('assigns regionsData and countriesData from layout props before the map renders', () => {
    // Regions and countries are small tables and always come from the layout,
    // independent of whether the heavy CLASP data was passed in.
    const assignAt = source.indexOf('regionsData   = regions');
    expect(assignAt).toBeGreaterThan(-1);
    expect(source).toContain('countriesData = countries');
    expect(assignAt).toBeLessThan(source.indexOf('await initEmissionsMap('));
  });

  it('uses the claspEnergy and subcool props when claspEnergy is provided', () => {
    const branchStart = source.indexOf('if (claspEnergy.length > 0)');
    const branchEnd   = source.indexOf('} else {', branchStart);
    expect(branchStart).toBeGreaterThan(-1);
    expect(branchEnd).toBeGreaterThan(branchStart);
    const branch = source.slice(branchStart, branchEnd);
    expect(branch).toContain('localClaspEnergy = claspEnergy');
    expect(branch).toContain('subcoolData');
  });

  it('falls back to loadEmissionsHeavyData otherwise', () => {
    const elseStart = source.indexOf('} else {', source.indexOf('if (claspEnergy.length > 0)'));
    const elseBranch = source.slice(elseStart, elseStart + 600);
    expect(elseBranch).toContain('loadEmissionsHeavyData');
    expect(elseBranch).toContain('heavyData.claspEnergy');
    expect(elseBranch).toContain('heavyData.subcool');
  });
});

describe('EmissionsPillar — data props declared', () => {
  it('declares subcool as an export prop', () => {
    expect(source).toContain("export let subcool: any[] = []");
  });

  it('declares regions as an export prop', () => {
    expect(source).toContain("export let regions: any[] = []");
  });

  it('declares countries as an export prop', () => {
    expect(source).toContain("export let countries: any[] = []");
  });

  it('declares claspEnergy as an export prop', () => {
    expect(source).toContain("export let claspEnergy: any[] = []");
  });
});
