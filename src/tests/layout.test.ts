/**
 * Tests for the dashboard layout structure and header visibility logic.
 *
 * These tests verify:
 *  1. The +layout.svelte file contains the required structural elements
 *     (Header, tooltip div, VIEW_META wiring) that were added during refactoring.
 *  2. The header visibility logic correctly hides/shows the Header based on the
 *     active view — pillar views have their own story cards so the layout Header
 *     must be hidden for them.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';

const DASHBOARD = resolve('./src/routes/(protected)/dashboard');
const layoutPath = resolve(DASHBOARD, '+layout.svelte');
const layout = readFileSync(layoutPath, 'utf-8');

// ─── Read the visibility list straight from +layout.svelte ────────────────────
// Every current view renders its own heading, so the shared Header must stay
// hidden on all of them (otherwise a stale headline and a second h1 appear).
const CURRENT_VIEWS = ['progress', 'overview', 'emissions', 'meps', 'kigali', 'access', 'policy', 'news', 'feedback'];
const match = layout.match(/const PILLAR_VIEWS = \[([^\]]*)\]/);
const PILLAR_VIEWS: string[] = match ? (match[1].match(/'([^']+)'/g) ?? []).map((v) => v.slice(1, -1)) : [];
const headerVisible = (view: string) => !PILLAR_VIEWS.includes(view);

// ─── Layout file structure ─────────────────────────────────────────────────────
describe('Dashboard +layout.svelte structure', () => {
  it('imports the Header component', () => {
    expect(layout).toContain("import Header from '$lib/components/layout/Header.svelte'");
  });

  it('imports VIEW_META from config', () => {
    expect(layout).toContain('VIEW_META');
    expect(layout).toContain("'$lib/components/shared/config'");
  });

  it('renders <Header> only when headerVisible and a VIEW_META entry exist', () => {
    expect(layout).toContain('<Header');
    expect(layout).toContain('{#if headerVisible && viewMeta}');
  });

  it('does not fall back to the overview VIEW_META for unknown views', () => {
    expect(layout).not.toMatch(/VIEW_META\[currentView\]\s*\?\?/);
  });

  it('passes headline from viewMeta to Header', () => {
    expect(layout).toContain('headline={viewMeta.headline}');
  });

  it('passes subhead from viewMeta to Header', () => {
    expect(layout).toContain('subhead={viewMeta.subhead}');
  });

  it('includes the tooltip div required by D3 choropleth maps', () => {
    expect(layout).toContain('class="tooltip"');
    expect(layout).toContain('id="tooltip"');
  });

  it('starts every page at the top: resets .main-content after a page change', () => {
    expect(layout).toContain('<main class="main-content" bind:this={mainContent}>');
    expect(layout).toContain('mainContent.scrollTop = 0');
    // from.url is null on the first load; without the second "?." the dashboard stops with an error
    expect(layout).toContain('from?.url?.pathname');
  });

  it('includes the PillarModal component', () => {
    expect(layout).toContain('<PillarModal');
  });

  it('includes the Sidebar component', () => {
    expect(layout).toContain('<Sidebar');
  });

  it('does NOT use the undefined "overview-only" CSS class', () => {
    // This class has no CSS definition — it was removed during the refactoring
    expect(layout).not.toContain('overview-only');
  });
});

// ─── Header visibility logic ──────────────────────────────────────────────────
describe('Layout header visibility logic', () => {
  it('finds the PILLAR_VIEWS list in +layout.svelte', () => {
    expect(PILLAR_VIEWS.length).toBeGreaterThan(0);
  });

  it.each(CURRENT_VIEWS)(
    'Header is hidden on the %s view (the page has its own heading)',
    (view) => {
      expect(headerVisible(view)).toBe(false);
    }
  );
});
