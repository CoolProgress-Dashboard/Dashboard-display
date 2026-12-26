<!--
  PillarProgressStrip.svelte
  Landing of the Progress page (22 Dec 2026): the five pillars side by side, each with
  the newest figure as the big number, an arrow for its direction, a small trend line and a link to the pillar page.
  The arrow follows the number. Colours and the word next to the change follow one rule for all cards: $lib/data/progress-status.ts.
  The trend line starts at zero, so a small change looks small.

  Props:
    inverter - live JRAIA inverter share (first and latest year), from JraiaProgress
    gwp      - live JRAIA average refrigerant GWP (first and latest year), from JraiaProgress
    note     - optional small line under the strip (e.g. a draft notice)
  Static figures are the dashboard's canonical ones (numbers audit, partner-data.ts, cooling-steps.ts); keep them in step with the pillar pages.
  Emissions: UNEP Global Cooling Watch 2025, Figure 4-8, "BAU Cooling Pathway" (Kigali steps and usual efficiency progress counted, cleaner grids not).
  Refrigerators (23 Dec 2026), product row only, no like-for-like yearly series exists: average use of refrigerators sold in the EU,
  477 kWh in 1990 and 181 kWh in 2020 (European Commission, energy-efficient-products.ec.europa.eu, Fridges and freezers; model-based); R-600a share of new units 36% in 2008 (RTOC 2010, p. 6), about 75% in 2020 (RTOC 2022, p. 85).
  Fans: a brushless DC motor cuts a ceiling fan's power by 50% (LBNL for SEAD, Potential Global Benefits of Improved Ceiling Fan Energy Efficiency, 2013, Table 1; CEEW 2022 gives the same).
  Product focus: shares of 2025 emissions and the growth to 2050 are calculated from the emissions table ($lib/data/household-figures.ts);
  "most common" is appliances in use in CLASP Mepsy, 2025.
  Access: SEforALL Global Cooling Access Dashboard (2026), high-risk population in the same 77 countries, sum of
  the dashboard's high-risk series: 1,137 M in 2017, 1,085 M in 2025. 2017 matches the inverter card.
  Emissions is the only card with a projection (2050), because no measured value after 2022 is published.
-->
<script lang="ts">
  import PageLanding from './PageLanding.svelte';
  import { gwpBandAr6 } from './colors';
  import { progressStatus } from '$lib/data/progress-status';
  import { household } from '$lib/services/dashboard-data';
  import { gt, riseOrFall } from '$lib/data/household-figures';
  import { BAU_MEANING, HEAT_SCENARIO_NAMES as NAME } from './config';
  import { globalCoolingPledge as gcp } from '$lib/data/partner-data';
  import { COOLING_2022, COOLING_BAU } from '$lib/data/cooling-steps';

  type Move = { from: string; fromYear: number; to: string; toYear: number } | null;
  export let inverter: Move = null;
  export let gwp: Move = null;
  export let note = '';

  type Stat = { from: number; to: number; show: (v: number) => string; unit?: string; fromYear: string; toYear: string; mark?: string; change: string; label: string; source: string; color?: string; goalShare?: number };
  type Pillar = { view: string; num: string; title: string; icon: string; color: string; bg: string; phrase: string; upIsGood: boolean; stat: Stat | null };

  const num = (s: string) => Number(s.replace(/[^0-9.]/g, ''));
  const signed = (v: number) => `${v > 0 ? '+' : '−'}${Math.abs(Math.round(v))}`;
  const pct = (a: number, b: number) => `${signed((b / a - 1) * 100)}%`;
  const move = (m: NonNullable<Move>) => ({ from: num(m.from), to: num(m.to), fromYear: `${m.fromYear}`, toYear: `${m.toYear}` });
  // Height of a value in the 40-unit trend graphic, measured from zero
  const y = (v: number, s: Stat) => 38 - (v / Math.max(s.from, s.to)) * 32;

  $: inv = inverter && move(inverter);
  $: ref = gwp && move(gwp);
  $: pillars = [
    {
      view: 'emissions', num: '1', title: 'Emissions', icon: 'fa-smog', color: '#dc2626', bg: '#fff5f5', upIsGood: false,
      phrase: 'Without extra effort, emissions would keep rising.',
      stat: { from: COOLING_2022, to: COOLING_BAU, show: v => v.toFixed(1), unit: 'Gt', fromYear: '2022', toYear: '2050', mark: 'projection', change: pct(COOLING_2022, COOLING_BAU),
        label: 'CO₂e a year from all cooling, not only at home, under Business as usual (UNEP)', source: 'UNEP Global Cooling Watch 2025' },
    },
    {
      view: 'meps', num: '2', title: 'Product Efficiency', icon: 'fa-bolt', color: '#d97706', bg: '#fffbeb', upIsGood: true,
      phrase: 'New air conditioners are getting more efficient.',
      stat: inv && { ...inv, show: v => `${v}%`, change: `${signed(inv.to - inv.from)} points`, goalShare: inv.to / 100,
        label: 'of new household split ACs in six world regions have an inverter (variable speed)', source: 'JRAIA' },
    },
    {
      view: 'kigali', num: '3', title: 'Refrigerant Transition', icon: 'fa-flask', color: '#0891b2', bg: '#f0f9ff', upIsGood: false,
      phrase: 'Refrigerants in new ACs are warming the planet less.',
      stat: ref && { ...ref, show: v => v.toLocaleString('en-US'), change: pct(ref.from, ref.to), color: gwpBandAr6(ref.to).color, // a GWP value wears the colour of its band (23 Dec 2026)
        label: 'average refrigerant GWP in new household split ACs in six world regions', source: 'JRAIA' },
    },
    {
      view: 'access', num: '4', title: 'Access & Vulnerability', icon: 'fa-people-roof', color: '#2D7D5A', bg: '#f0fdf4', upIsGood: false,
      phrase: 'Slightly fewer people at high risk than in 2017, but the number is rising again.',
      stat: { from: 1137, to: 1085, show: v => (Math.round(v / 10) / 100).toFixed(2), unit: 'bn', fromYear: '2017', toYear: '2025', change: pct(1137, 1085),
        label: 'people at high risk from lack of cooling in 77 countries', source: 'SEforALL dashboard, 2026' },
    },
    {
      view: 'policy', num: '5', title: 'National Plans & Commitments', icon: 'fa-scale-balanced', color: '#7c3aed', bg: '#faf5ff', upIsGood: true,
      phrase: 'More countries are committing to sustainable cooling.',
      stat: { from: gcp.signatoryCountriesAtLaunch, to: gcp.signatoryCountries, show: v => `${v}`, fromYear: '2023', toYear: '2026',
        change: `${signed(gcp.signatoryCountries - gcp.signatoryCountriesAtLaunch)} countries`, goalShare: gcp.signatoryCountries / 195, label: 'countries in the Global Cooling Pledge (December 2023 to October 2026)', source: 'Cool Coalition' },
    },
  ] as Pillar[];

  $: h = $household;
  $: products = [
    { icon: 'fa-snowflake', name: 'Air conditioners', share: h?.share.AC, lines: [
      { text: h ? `${h.productGrowth.AC >= Math.max(h.productGrowth.REF, h.productGrowth.FAN) ? 'They grow fastest: in' : 'In'} “${NAME.BAU}” their emissions would ${riseOrFall(h.productGrowth.AC)} between 2025 and 2050.` : 'They cause the largest share of these emissions.' },
      { text: 'New models use less electricity and refrigerants that warm the planet less (cards 2 and 3).' },
    ] },
    { icon: 'fa-temperature-low', name: 'Refrigerators', share: h?.share.REF, lines: [
      { text: 'A new one sold in the EU used 62% less electricity in 2020 than in 1990.', source: 'European Commission' },
      { text: 'About 75% of new units worldwide used climate-friendly isobutane in 2020, up from 36% in 2008.', source: 'UNEP RTOC (2010, 2022), estimates' },
    ] },
    { icon: 'fa-fan', name: 'Fans', share: h?.share.FAN, lines: [
      { text: 'An efficient (brushless) motor halves the electricity a ceiling fan uses.', source: 'LBNL, 2013' },
      { text: 'They are the most common of the three and contain no refrigerant.', source: 'CLASP Mepsy' },
    ] },
  ] as { icon: string; name: string; share?: number; lines: { text: string; source?: string }[] }[];
</script>

<PageLanding view="progress">
  <div class="pps-strip">
    {#each pillars as p (p.view)}
      <a class="pps-item" href="/dashboard/{p.view}" style="--dp-color:{p.color};--dp-bg:{p.bg}">
        <div class="pps-top">
          <div class="pps-icon"><i class="fa-solid {p.icon}"></i></div>
          <h3 class="pps-label">{p.num}. {p.title}</h3>
        </div>
        {#if p.stat}
          {@const s = p.stat}
          {@const up = s.to > s.from}
          {@const st = progressStatus({ ...s, years: Number(s.toYear) - Number(s.fromYear), upIsGood: p.upIsGood })}
          <div class="pps-now" style="--tone:{st.tone}">
            <span class="pps-year">{s.toYear}{#if s.mark}<em>{s.mark}</em>{/if}</span>
            <span class="pps-big" style:color={s.color ?? st.number}>{s.show(s.to)}{#if s.unit}<small>{s.unit}</small>{/if}
              <i class="pps-arrow fa-solid {up ? 'fa-arrow-up' : 'fa-arrow-down'}" role="img" aria-label={up ? 'rising' : 'falling'}></i></span>
            <span class="pps-change">{s.change} <span>{st.word}</span></span>
            <p class="pps-stat-label">{s.label}<em>{s.source}</em></p>
          </div>
          <div class="pps-trend">
            <div class="pps-plot">
              <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
                <path class="pps-area" d="M0 {y(s.from, s)} L100 {y(s.to, s)} V40 H0 Z" />
                <path class="pps-line" d="M0 {y(s.from, s)} L100 {y(s.to, s)}" />
              </svg>
              <b style="left:0;top:{y(s.from, s) * 2.5}%"></b><b class="end" style="left:100%;top:{y(s.to, s) * 2.5}%"></b>
            </div>
            <div class="pps-ends"><span><strong>{s.show(s.from)}{s.unit ? ` ${s.unit}` : ''}</strong> {s.fromYear}</span><span>{s.toYear}</span></div>
          </div>
        {:else}
          <div class="pps-now"><span class="pps-big">…</span></div><div></div>
        {/if}
        <p class="pps-phrase">{p.phrase}</p>
        <span class="pps-cta">Explore <i class="fa-solid fa-arrow-right"></i></span>
      </a>
    {/each}
  </div>
  <p class="pps-note"><strong>What the colours mean.</strong> A green number is close to its goal, an orange one is improving but still far away. Red means it goes the wrong way or improves by less than 1% a year. The goals are inverters in all new split ACs, refrigerants with a low GWP, nobody at high risk and all countries in the pledge.</p>
  <p class="pps-note">The 7.2 Gt cover all cooling, with commercial cooling and the cold chain. Business as usual (UNEP) counts the agreed Kigali steps and the usual progress in efficiency, but not cleaner power grids. The <a href="/dashboard/emissions">Emissions page</a> looks at cooling in homes only{h ? `: ${gt(h.today)} in 2025 and ${gt(h.in2050)} in 2050 in “${NAME.BAU}”, or ${gt(h.in2050Kigali)} in “${NAME.KIP}”. In both, electricity gets cleaner only where a law in force requires it, as in the European Union. Scope and method differ, so these values cannot be compared directly with the 7.2 Gt` : ''}. The chart on <a href="/dashboard/policy">National Plans</a> shows 6.1 Gt for 2050, because it uses the 2023 edition of the same UNEP report.</p>
  <section class="pps-focus" aria-labelledby="pps-focus-title">
    <h2 id="pps-focus-title">Three key products</h2>
    <p class="pps-focus-intro">CoolProgress focuses on the cooling products people use at home. {#if h}Together they emit about {gt(h.today)} CO₂e a year (2025). {/if}The cards on emissions, access and national plans cover cooling as a whole.</p>
    <div class="pps-products">
      {#each products as p}
        <div class="pps-product">
          <h3><i class="fa-solid {p.icon}" aria-hidden="true"></i>{p.name}</h3>
          <p class="pps-share"><strong>{p.share ? `${p.share}%` : h === null ? 'No data' : '…'}</strong> of these emissions</p>
          {#each p.lines as l}<p>{l.text}{#if l.source} <em>{l.source}</em>{/if}</p>{/each}
        </div>
      {/each}
    </div>
    <p class="pps-note">Shares: 2025, HEAT calculation. Growth to 2050: HEAT scenario “{NAME.BAU}”. {BAU_MEANING}</p>
  </section>
  {#if note}<p class="pps-note">{note}</p>{/if}
</PageLanding>

<style>
  .pps-focus { margin-top: 36px; }
  .pps-focus h2 { margin: 0 0 6px; font-size: 1.35rem; font-weight: 800; color: #0f172a; }
  .pps-focus-intro { margin: 0; font-size: 0.95rem; color: #334155; line-height: 1.55; }
  .pps-products { margin-top: 18px; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px 32px; }
  .pps-product { border-top: 3px solid #15803d; padding-top: 14px; }
  .pps-product h3 { margin: 0; font-size: 0.98rem; font-weight: 800; color: #0f172a; }
  .pps-product h3 i { color: #15803d; width: 1.3em; margin-right: 6px; }
  .pps-product p { margin: 8px 0 0; font-size: 0.85rem; color: #475569; line-height: 1.45; }
  .pps-product .pps-share { margin-top: 4px; }
  .pps-share strong { font-size: 1.7rem; font-weight: 900; letter-spacing: -0.03em; color: #166534; margin-right: 4px; }
  .pps-product em { margin-left: 5px; font-style: normal; font-size: 0.75rem; color: #64748b; white-space: nowrap; }
  @media (max-width: 800px) {
    .pps-products { grid-template-columns: 1fr; }
  }

  .pps-strip {
    margin-top: 20px;
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    /* Each card spans the same five rows (title, figure with label, trend, phrase, link), so the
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
    row-gap: 12px;
    align-content: start;
    padding: 18px 20px 16px;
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
  .pps-top { display: flex; align-items: center; gap: 10px; }
  .pps-icon {
    width: 40px; height: 40px; border-radius: 50%;
    background: color-mix(in srgb, var(--dp-color) 10%, #fff);
    display: flex; align-items: center; justify-content: center;
    font-size: 1.05rem; color: var(--dp-color); flex-shrink: 0;
  }
  .pps-label { font-size: 0.98rem; font-weight: 800; color: #0f172a; margin: 0; line-height: 1.25; }
  .pps-now { display: flex; flex-direction: column; gap: 4px; }
  .pps-year { font-size: 0.95rem; font-weight: 800; color: #334155; }
  .pps-year em { font-style: normal; font-weight: 600; font-size: 0.78rem; color: #64748b; margin-left: 6px; }
  .pps-big { display: flex; align-items: baseline; gap: 5px; white-space: nowrap; font-size: clamp(2.4rem, 3.2vw, 2.9rem); font-weight: 900; line-height: 1; letter-spacing: -0.045em; color: #334155; font-variant-numeric: tabular-nums; }
  .pps-big small { font-size: 1.1rem; font-weight: 800; letter-spacing: 0; }
  .pps-arrow { align-self: center; margin-left: auto; width: 34px; height: 34px; border-radius: 50%; background: var(--tone); color: #fff; font-size: 1.05rem; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .pps-change { font-size: 0.9rem; font-weight: 800; color: var(--tone); }
  .pps-change span { font-weight: 600; font-size: 0.8rem; }
  .pps-plot { position: relative; height: 44px; margin-right: 5px; }
  .pps-plot svg { display: block; width: 100%; height: 100%; overflow: visible; }
  .pps-area { fill: var(--dp-color); opacity: 0.13; }
  .pps-line { fill: none; stroke: var(--dp-color); stroke-width: 3; stroke-linecap: round; vector-effect: non-scaling-stroke; }
  .pps-plot b { position: absolute; width: 8px; height: 8px; margin: -4px; border-radius: 50%; background: #fff; border: 2px solid var(--dp-color); }
  .pps-plot b.end { width: 14px; height: 14px; margin: -7px; background: var(--dp-color); border-color: #fff; }
  .pps-ends { display: flex; justify-content: space-between; margin-top: 6px; font-size: 0.78rem; color: #475569; }
  .pps-stat-label { font-size: 0.82rem; color: #475569; line-height: 1.45; margin: 0; }
  .pps-phrase { font-size: 0.92rem; font-weight: 600; color: #1e293b; line-height: 1.5; margin: 0; }
  .pps-stat-label em { display: block; font-style: normal; font-size: 0.75rem; color: #64748b; margin-top: 4px; }
  @media (prefers-reduced-motion: no-preference) {
    .pps-plot svg { animation: pps-draw 0.9s ease-out both; }
    .pps-arrow { animation: pps-pop 0.4s 0.6s ease-out both; }
    @keyframes pps-draw { from { clip-path: inset(-10px 100% -10px -10px); } to { clip-path: inset(-10px -10px -10px -10px); } }
    @keyframes pps-pop { from { transform: scale(0); } }
  }
  .pps-cta { display: inline-flex; align-items: center; gap: 5px; font-size: 0.78rem; font-weight: 700; color: var(--dp-color); align-self: end; justify-self: start; transition: gap 0.15s ease; }
  .pps-item:hover .pps-cta { gap: 8px; }
  .pps-cta i { font-size: 0.75rem; }
  .pps-note { font-size: 0.8rem; color: #64748b; margin: 14px 0 0; }
  .pps-note a { color: #0369a1; font-weight: 600; }

  @media (max-width: 1400px) {
    .pps-item { padding-left: 14px; padding-right: 14px; }
    .pps-top { gap: 8px; }
    .pps-icon { width: 34px; height: 34px; font-size: 0.95rem; }
    .pps-label { font-size: 0.92rem; }
    .pps-arrow { width: 30px; height: 30px; }
  }
  @media (max-width: 1279px) {
    .pps-strip { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .pps-item { border-left: none; border-top: 1px solid rgba(0,0,0,0.07); }
  }
  @media (max-width: 900px) {
    .pps-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  @media (max-width: 560px) {
    .pps-strip { grid-template-columns: 1fr; }
  }
</style>
