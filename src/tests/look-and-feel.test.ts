// Guards the rules in LOOK_AND_FEEL.md that a script can check.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { SITE_PAGES } from '$lib/data/site-map';
import known from './look-and-feel.colors.json';

const root = process.cwd();
const files = (readdirSync(join(root, 'src'), { recursive: true }) as string[])
  .filter(f => /\.(svelte|ts|css)$/.test(f) && !f.startsWith('tests'))
  .map(f => ({ f, text: readFileSync(join(root, 'src', f), 'utf8') }));
const find = (re: RegExp, ok: (m: string) => boolean = () => false) =>
  files.flatMap(({ f, text }) => [...text.matchAll(re)].map(m => m[1].trim()).filter(m => !ok(m)).map(m => `${f}: ${m}`));

describe('look and feel (see LOOK_AND_FEEL.md)', () => {
  it('has solid lines only', () => {
    expect(find(/\b(dashed|dotted|stroke-dasharray)\b/g)).toEqual([]);
  });

  it('uses only known colours', () => {
    const list = new Set(known);
    expect(find(/(?<![\w&])(#(?:[0-9a-f]{6}|[0-9a-f]{3}))\b/gi, c => list.has(c.toLowerCase()))).toEqual([]);
  });

  it('uses IBM Plex Sans, and a fixed-width font for code only', () => {
    const wrong = find(/font-family:\s*([^;}]+)/g, v => /^(inherit|var\(--font-family\)|["']IBM Plex|["']Fira Code)/.test(v));
    // The new design has its own font, and only in its own folder (see "New design" in the guide)
    expect(wrong.filter(w => !/^lib\/components\/cooldown\/[^:]+: ["']Hanken Grotesk/.test(w))).toEqual([]);
  });

  it('has the same page colours in site-map.ts, dashboard.css and the guide', () => {
    const css = readFileSync(join(root, 'src/lib/styles/dashboard.css'), 'utf8').toLowerCase();
    const guide = readFileSync(join(root, 'LOOK_AND_FEEL.md'), 'utf8').toLowerCase();
    for (const p of SITE_PAGES) {
      const c = css.match(new RegExp(`#view-${p.view} \\{ --c: (#\\w+)`))?.[1] ?? css.match(/\.main-content \{ --c: (#\w+)/)?.[1];
      expect(p.color.toLowerCase(), p.view).toBe(c);
      expect(guide.split('\n').some(l => l.includes(p.label.toLowerCase()) && l.includes(c!)), `${p.label} in the guide`).toBe(true);
    }
  });
});
