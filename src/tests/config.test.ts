/**
 * Tests for VIEW_META configuration completeness.
 * Ensures every dashboard view has the required metadata fields
 * so the Header component never renders empty/undefined content.
 */
import { describe, it, expect } from 'vitest';
// $env/static/public is aliased to src/tests/stubs/env-static-public.ts in vitest.config.ts

import { VIEW_META, PILLAR_INFO, CLASP_DATASET_VERSION, CLASP_LOADED_AT } from '$lib/components/shared/config';

// Views that keep a VIEW_META entry (legacy Header copy and page metadata)
const ALL_VIEWS = ['overview', 'emissions', 'meps', 'kigali', 'access', 'policy'];
const PILLAR_VIEWS = ['emissions', 'meps', 'kigali', 'access', 'policy'];
// Every page that can open the pillar info modal
const INFO_VIEWS = ['progress', 'overview', 'emissions', 'meps', 'kigali', 'access', 'policy'];
const SIDEBAR_NAMES: Record<string, string> = {
  progress: 'Progress',
  overview: 'Strategic Summary',
  emissions: 'Emissions',
  meps: 'Product Efficiency',
  kigali: 'Refrigerant Transition',
  access: 'Access & Vulnerability',
  policy: 'National Plans & Commitments'
};

describe('VIEW_META config', () => {
  it('has an entry for every dashboard view', () => {
    for (const view of ALL_VIEWS) {
      expect(VIEW_META, `VIEW_META is missing an entry for "${view}"`).toHaveProperty(view);
    }
  });

  it('every entry has a non-empty headline', () => {
    for (const view of ALL_VIEWS) {
      expect(VIEW_META[view].headline, `headline missing for "${view}"`).toBeTruthy();
    }
  });

  it('every entry has a non-empty subhead', () => {
    for (const view of ALL_VIEWS) {
      expect(VIEW_META[view].subhead, `subhead missing for "${view}"`).toBeTruthy();
    }
  });

  it('every entry has at least one source', () => {
    for (const view of ALL_VIEWS) {
      expect(
        VIEW_META[view].sources.length,
        `no sources defined for "${view}"`
      ).toBeGreaterThan(0);
    }
  });

  it('every source has a name and url', () => {
    for (const view of ALL_VIEWS) {
      for (const src of VIEW_META[view].sources) {
        expect(src.name, `source name missing in "${view}"`).toBeTruthy();
        expect(src.url, `source url missing in "${view}"`).toBeTruthy();
      }
    }
  });

  it('pillar views have methodology text (shown in Header story-box)', () => {
    for (const view of PILLAR_VIEWS) {
      expect(
        VIEW_META[view].methodology,
        `methodology missing for pillar view "${view}"`
      ).toBeTruthy();
    }
  });

  it('overview is NOT in pillar views', () => {
    expect(PILLAR_VIEWS).not.toContain('overview');
  });

  it('has no em dashes in user-facing copy', () => {
    for (const view of ALL_VIEWS) {
      const m = VIEW_META[view];
      expect(`${m.headline} ${m.subhead} ${m.methodology ?? ''}`).not.toContain('—');
    }
  });
});

describe('PILLAR_INFO config', () => {
  it('has a non-empty entry for every page with an info modal', () => {
    for (const view of INFO_VIEWS) {
      expect(PILLAR_INFO[view], `PILLAR_INFO missing "${view}"`).toBeTruthy();
      expect(PILLAR_INFO[view].body.length).toBeGreaterThan(0);
    }
  });

  it('titles match the sidebar names', () => {
    for (const view of INFO_VIEWS) {
      expect(PILLAR_INFO[view].title).toBe(SIDEBAR_NAMES[view]);
    }
  });
});

describe('CLASP dataset labels (EM-30)', () => {
  it('never use the placeholder "unknown"', () => {
    expect(CLASP_DATASET_VERSION).not.toBe('unknown');
    expect(CLASP_LOADED_AT).not.toBe('unknown');
  });
});
