import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { feature } from 'topojson-client';
import { MAP_CODES, TREATY_PARENT, crimeaInUkraine, mapCode } from '$lib/components/shared/map-codes';
import { EMISSION_CLASSES, NO_DATA, emissionsColor } from '$lib/components/shared/colors';

describe('one list of map codes for all maps', () => {
  it('gives places with their own data their own code', () => {
    expect(['630', '344', '446', '258', '158', '634', '304'].map(mapCode)).toEqual(['PRI', 'HKG', 'MAC', 'PYF', 'TWN', 'QAT', 'GRL']);
  });
  it('never uses one code for two places', () => {
    const codes = Object.values(MAP_CODES);
    expect(new Set(codes).size).toBe(codes.length);
  });
  it('reads the numbers as the map file writes them, and knows nothing about places without one', () => {
    expect([mapCode('004'), mapCode(840), mapCode('010'), mapCode(undefined), mapCode('')]).toEqual(['AFG', 'USA', undefined, undefined, undefined]);
  });
  it('has the code of every shape it names in the map file', () => {
    const world = JSON.parse(readFileSync('static/countries-50m.json', 'utf8'));
    const ids = new Set(world.objects.countries.geometries.map((g: any) => Number(g.id)));
    // Tuvalu is too small for the map file
    expect(Object.keys(MAP_CODES).filter((id) => !ids.has(Number(id)) && MAP_CODES[Number(id)] !== 'TUV')).toEqual([]);
  });
  it('is the only list, and only the Kigali map lets a place follow another one, never Greenland', () => {
    const dir = 'src/lib/components/pillars/';
    for (const f of readdirSync(dir)) expect(readFileSync(dir + f, 'utf8'), f).not.toMatch(/['"]?840['"]?\s*:\s*['"]USA/);
    for (const f of readdirSync(dir).filter((f) => f !== 'KigaliPillar.svelte')) expect(readFileSync(dir + f, 'utf8'), f).not.toContain('TREATY_PARENT');
    expect(TREATY_PARENT).toEqual({ PRI: 'USA' });
  });
});

describe('Crimea on the standards map', () => {
  it('moves exactly one shape from Russia to Ukraine', () => {
    const world = JSON.parse(readFileSync('static/countries-50m.json', 'utf8'));
    const features = (feature(world, world.objects.countries) as any).features;
    const shapes = (code: string) => { const g = features.find((f: any) => mapCode(f.id) === code).geometry; return g.type === 'MultiPolygon' ? g.coordinates.length : 1; };
    const before = [shapes('RUS'), shapes('UKR')];
    crimeaInUkraine(features);
    expect([shapes('RUS'), shapes('UKR')]).toEqual([before[0] - 1, before[1] + 1]);
    crimeaInUkraine(features);
    expect([shapes('RUS'), shapes('UKR')]).toEqual([before[0] - 1, before[1] + 1]);
  });
});

describe('zero is not the same as no data', () => {
  it('colours zero as the lowest class and only a missing value as no data', () => {
    expect(emissionsColor(0)).toBe(EMISSION_CLASSES[0].color);
    expect(emissionsColor(undefined)).toBe(NO_DATA);
  });
  it('changes the class at its lower limit', () => {
    expect([0.99, 1, 99.9, 100].map(emissionsColor)).toEqual([0, 1, 4, 5].map((i) => EMISSION_CLASSES[i].color));
  });
});
