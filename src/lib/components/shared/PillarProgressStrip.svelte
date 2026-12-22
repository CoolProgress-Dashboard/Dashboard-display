<!--
  PillarProgressStrip.svelte
  Landing of the Progress page (Manuel, 22 Dec 2026): the five pillars side by side, each with
  one phrase and one figure that shows the move from an earlier to a later year, and a link to the pillar page.

  Props:
    inverter - live JRAIA inverter share (first year and latest or estimate), from JraiaProgress
    gwp      - live JRAIA average refrigerant GWP (first and latest year), from JraiaProgress
    note     - optional small line under the strip (e.g. a draft notice)
  Static figures are the dashboard's canonical ones (numbers audit, partner-data.ts, kip and
  GCP waterfall); keep them in step with the pillar pages.
  Access: SEforALL Chilling Prospects 2025, high-risk population in the same 77 countries, sum of
  access_to_cooling_seeforall (impact_level High): 1,070 M in 2017, 1,005 M in 2024. 2017 matches the inverter card.
  Emissions is the only card with a projection (2050), because no measured value after 2022 is published.
-->
<script lang="ts">
  import { globalCoolingPledge as gcp } from '$lib/data/partner-data';

  type Move = { from: string; fromYear: number; to: string; toYear: number; est?: boolean } | null;
  export let inverter: Move = null;
  export let gwp: Move = null;
  export let note = '';

  type Stat = { value: string; label: string };
  type Pillar = { view: string; num: string; title: string; icon: string; color: string; bg: string; phrase: string; stat: Stat };

  $: pillars = [
    {
      view: 'emissions', num: '01', title: 'Emissions', icon: 'fa-smog', color: '#dc2626', bg: '#fff5f5',
      phrase: 'Cooling emissions are still rising. Today’s policies slow the growth but do not stop it.',
      stat: { value: '4.1 → 6.1 Gt', label: 'CO₂e a year from cooling, 2022 to 2050 (projection with policies already in place; 9.0 Gt without them)' },
    },
    {
      view: 'meps', num: '02', title: 'Product Efficiency', icon: 'fa-bolt', color: '#d97706', bg: '#fffbeb',
      phrase: 'New air conditioners are getting more efficient.',
      stat: inverter
        ? { value: `${inverter.from} → ${inverter.to}`, label: `penetration rate of split ACs with an inverter function (variable speed) from ${inverter.fromYear} to ${inverter.toYear}${inverter.est ? ' (HEAT estimate)' : ''}` }
        : { value: '…', label: 'penetration rate of split ACs with an inverter function (variable speed)' },
    },
    {
      view: 'kigali', num: '03', title: 'Refrigerant Transition', icon: 'fa-flask', color: '#0891b2', bg: '#f0f9ff',
      phrase: 'Refrigerants in new ACs are warming the planet less.',
      stat: gwp
        ? { value: `${gwp.from} → ${gwp.to}`, label: `average refrigerant GWP in new household split ACs, ${gwp.fromYear} to ${gwp.toYear}` }
        : { value: '…', label: 'average refrigerant GWP in new household split ACs' },
    },
    {
      view: 'access', num: '04', title: 'Access & Vulnerability', icon: 'fa-people-roof', color: '#2D7D5A', bg: '#f0fdf4',
      phrase: 'Slightly fewer people are at high risk than in 2017, but the number could rise again by 2030.',
      stat: { value: '1.07 → 1.01 bn', label: 'people at high risk from lack of cooling in 77 countries, 2017 to 2024' },
    },
    {
      view: 'policy', num: '05', title: 'National Plans & Commitments', icon: 'fa-scale-balanced', color: '#7c3aed', bg: '#faf5ff',
      phrase: 'More countries are committing to sustainable cooling.',
      stat: { value: `${gcp.signatoryCountriesAtLaunch} → ${gcp.signatoryCountries}`, label: 'countries in the Global Cooling Pledge, December 2023 to October 2026' },
    },
  ] as Pillar[];
</script>

<section class="pps" aria-labelledby="pps-title">
  <div class="pps-header">
    <div class="pps-header-left">
      <span class="pps-eyebrow">The CoolProgress Dashboard</span>
      <h2 id="pps-title" class="pps-title">Track Progress Across Five Pillars</h2>
    </div>
    <p class="pps-sub">Cooling protects health and food, but it also causes about 7% of global greenhouse gas emissions. CoolProgress shows how fast the world is moving to cooling that is efficient, climate-friendly and within reach of everyone.</p>
  </div>

  <div class="pps-strip">
    {#each pillars as p (p.view)}
      <a class="pps-item" href="/dashboard/{p.view}" style="--dp-color:{p.color};--dp-bg:{p.bg}">
        <div class="pps-top">
          <div class="pps-icon"><i class="fa-solid {p.icon}"></i></div>
          <div class="pps-num">{p.num}</div>
        </div>
        <h3 class="pps-label">{p.title}</h3>
        <p class="pps-phrase">{p.phrase}</p>
        <div class="pps-stat">
          <span class="pps-stat-value">{p.stat.value}</span>
          <span class="pps-stat-label">{p.stat.label}</span>
        </div>
        <span class="pps-cta">Explore <i class="fa-solid fa-arrow-right"></i></span>
      </a>
    {/each}
  </div>
  {#if note}<p class="pps-note">{note}</p>{/if}
</section>

<style>
  .pps { padding: 56px 64px 24px; }
  .pps-header { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; align-items: center; margin-bottom: 32px; }
  .pps-header-left { display: flex; flex-direction: column; }
  .pps-eyebrow { font-size: 0.85rem; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase; color: #0369a1; }
  .pps-title { font-size: 1.9rem; font-weight: 900; color: #0f172a; margin: 6px 0 0; line-height: 1.2; letter-spacing: -0.02em; }
  .pps-sub { font-size: 1rem; font-weight: 500; color: #1e293b; line-height: 1.7; margin: 0; }

  .pps-strip {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    /* Each card spans the same five rows (icon, title, phrase, figure, link), so the
       figures and links line up across the cards whatever the text length */
    grid-auto-rows: auto;
    row-gap: 0;
    border: 1px solid rgba(0,0,0,0.08);
    border-radius: 12px;
    overflow: hidden;
    background: rgba(255,255,255,0.55);
  }
  .pps-item {
    display: grid;
    grid-row: span 5;
    grid-template-rows: subgrid;
    row-gap: 10px;
    align-content: start;
    padding: 28px 22px 24px;
    text-decoration: none;
    color: inherit;
    position: relative;
    border-left: 1px solid rgba(0,0,0,0.07);
    transition: background 0.2s ease;
    min-width: 0;
  }
  .pps-item:first-child { border-left: none; }
  .pps-item::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 3px; background: var(--dp-color); opacity: 0; transition: opacity 0.2s ease; }
  .pps-item:hover, .pps-item:focus-visible { background: var(--dp-bg); outline: none; }
  .pps-item:hover::before, .pps-item:focus-visible::before { opacity: 1; }
  .pps-top { display: flex; align-items: center; gap: 12px; margin-bottom: 4px; }
  .pps-icon {
    width: 52px; height: 52px; border-radius: 50%;
    background: color-mix(in srgb, var(--dp-color) 10%, #fff);
    display: flex; align-items: center; justify-content: center;
    font-size: 1.3rem; color: var(--dp-color); flex-shrink: 0;
  }
  .pps-num { font-size: 2.6rem; font-weight: 900; letter-spacing: -0.03em; color: var(--dp-color); opacity: 0.55; line-height: 1; }
  .pps-label { font-size: 1.1rem; font-weight: 800; color: #0f172a; margin: 0; line-height: 1.3; }
  .pps-phrase { font-size: 0.92rem; font-weight: 600; color: #1e293b; line-height: 1.5; margin: 0; }
  .pps-stat { display: flex; flex-direction: column; gap: 2px; margin-top: 6px; align-self: start; }
  .pps-stat-value { font-size: 1.25rem; white-space: nowrap; font-weight: 900; color: color-mix(in srgb, var(--dp-color) 85%, #000); letter-spacing: -0.02em; line-height: 1.15; font-variant-numeric: tabular-nums; }
  .pps-stat-label { font-size: 0.8rem; color: #475569; line-height: 1.45; }
  .pps-cta { display: inline-flex; align-items: center; gap: 5px; font-size: 0.78rem; font-weight: 700; color: var(--dp-color); margin-top: 6px; align-self: end; justify-self: start; transition: gap 0.15s ease; }
  .pps-item:hover .pps-cta { gap: 8px; }
  .pps-cta i { font-size: 0.75rem; }
  .pps-note { font-size: 0.8rem; color: #64748b; margin: 14px 0 0; }

  @media (max-width: 1200px) {
    .pps-strip { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .pps-item { border-left: none; border-top: 1px solid rgba(0,0,0,0.07); }
  }
  @media (max-width: 900px) {
    .pps { padding: 32px 16px; }
    .pps-header { grid-template-columns: 1fr; gap: 12px; }
    .pps-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  @media (max-width: 560px) {
    .pps-strip { grid-template-columns: 1fr; }
  }
</style>
