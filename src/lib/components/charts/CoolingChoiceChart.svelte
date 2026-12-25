<!--
  CoolingChoiceChart.svelte
  Cooling emissions in 2022 and three outcomes for 2050, against the 68% of the Global Cooling Pledge.
  Without props: the world, opening chart of the Strategic Summary (UNEP Global Cooling Watch 2025: 4.1 Gt in 2022,
  7.2 Gt in 2050 under business as usual, 64% and 97% below that). With props: one country (CountryPledgeChart).
  Only the two years are data, so the lines are straight and the note says so.
-->
<script lang="ts">
  import { mt } from '$lib/components/shared/config';
  import { SCENARIO } from '$lib/components/shared/colors';

  type End = { gt: number; name: string; text: string };
  export let caption = 'Yearly emissions from all cooling worldwide, in billion tonnes of CO₂e (Gt)';
  export let start = 4.1;
  /** business as usual, with cooling measures, plus clean electricity */
  export let ends: End[] = [
    { gt: 7.2, name: 'Business as usual (UNEP)', text: 'About three quarters more' },
    { gt: 7.2 * (1 - 0.64), name: 'With cooling measures', text: '64% below business as usual' },
    { gt: 7.2 * (1 - 0.97), name: 'Plus clean electricity', text: '97% below business as usual' },
  ];
  export let pledgeLabel = 'Global Cooling Pledge target';
  /** labels inside the two coloured areas; empty for countries, where the areas can be too thin */
  export let areas: string[] = ['Passive cooling, efficient equipment and climate-friendly refrigerants', 'Clean electricity'];
  export let point = 'Cooling measures alone would still leave emissions at about twice the pledge target. Clean electricity closes the gap.';

  type Figure = { value: string; text: string; source: string; split?: number };
  /** key figures under the chart; numbers 1 to 3 mark the 2022 start, the cooling-measures area and the pledge line */
  export let figures: Figure[] = [];

  const COLORS = [SCENARIO.BAU, '#0369a1', '#15803d'];
  const GAP = 27; // smallest distance between two end labels, % of the chart height

  $: yMax = Math.max(start, ...ends.map(e => e.gt)) * 1.11;
  $: pledge = start * (1 - 0.68);
  $: y = (gt: number) => 100 - (gt / yMax) * 100;
  $: mid = (a: number, b: number, at: number) => y(start + ((ends[a].gt + ends[b].gt) / 2 - start) * at);
  // End labels sit at their value; where two would overlap, the upper one moves up
  $: labelY = (() => {
    const pos = ends.map(e => y(e.gt));
    ends.map((_, i) => i).sort((a, b) => pos[b] - pos[a] || b - a).forEach((i, k, order) => {
      if (k) pos[i] = Math.min(pos[i], pos[order[k - 1]] - GAP);
    });
    return pos;
  })();
  // Where little room is left above the axis, the target label goes above its line; a steep first line pushes the start label up
  $: pledgeAbove = y(pledge) > 92;
  $: startLift = Math.max(16, ((ends[0].gt - start) / yMax) * 70);
  $: label = `${caption}: ${mt(start)} in 2022. In 2050: ${ends.map(e => `${e.name} ${mt(e.gt)}`).join(', ')}. ${pledgeLabel}: ${mt(pledge)}.`;
</script>

<figure class="choice">
  <figcaption class="choice-cap">{caption}</figcaption>

  <div class="choice-row" role="img" aria-label={label}>
    <div class="choice-plot">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <polygon points="0,{y(start)} 100,{y(ends[0].gt)} 100,{y(ends[1].gt)}" fill={COLORS[1]} opacity="0.13" />
        <polygon points="0,{y(start)} 100,{y(ends[1].gt)} 100,{y(ends[2].gt)}" fill={COLORS[2]} opacity="0.16" />
        <line x1="0" x2="100" y1="100" y2="100" stroke="#94a3b8" stroke-width="1" />
        <line x1="0" x2="100" y1={y(pledge)} y2={y(pledge)} stroke="#334155" stroke-width="1.5" />
        {#each ends as e, i}
          <line x1="0" x2="100" y1={y(start)} y2={y(e.gt)} stroke={COLORS[i]} stroke-width="3" stroke-linecap="round" />
        {/each}
      </svg>
      <span class="choice-dot" style="left:0; top:{y(start)}%; background:#0f172a"></span>
      {#each ends as e, i}<span class="choice-dot" style="left:100%; top:{y(e.gt)}%; background:{COLORS[i]}"></span>{/each}

      <span class="choice-start" style="bottom:{100 - y(start)}%; margin-bottom:{startLift}px">{#if figures.length}<i class="choice-no">1</i>{/if}<strong>{mt(start)}</strong> <span>in 2022</span></span>
      {#if areas.length}
        <span class="choice-wedge" style="top:{mid(0, 1, 0.75)}%">{areas[0]}</span>
        <span class="choice-wedge" style="top:{mid(1, 2, 0.8)}%">{areas[1]}</span>
      {/if}
      {#if figures.length}<i class="choice-no choice-no-area" style="top:{mid(0, 1, 0.52)}%">2</i>{/if}
      <span class="choice-pledge" class:above={pledgeAbove} style="top:{y(pledge)}%">{#if figures.length}<i class="choice-no">3</i> {/if}{pledgeLabel}: {mt(pledge)}</span>
      <span class="choice-year" style="left:0">2022<b class="choice-small">{#if figures.length}<i class="choice-no">1</i>{/if}{mt(start)}</b></span>
      <span class="choice-year choice-year-end">2050</span>
    </div>

    <div class="choice-ends">
      {#each ends as e, i}
        <div class="choice-end" class:last={i === 2} style="top:{labelY[i]}%; --e:{COLORS[i]}">
          <strong class:words={e.gt < 0.05}>{mt(e.gt)}</strong>
          <span><b>{e.name}</b><small>{e.text}</small></span>
        </div>
      {/each}
    </div>
  </div>

  <!-- On a phone the target stands outside the plot, where no line can cross it -->
  <p class="choice-key choice-small">{#if figures.length}<i class="choice-no">3</i>{:else}<span class="choice-key-line"></span>{/if}{pledgeLabel}: {mt(pledge)}</p>
  <p class="choice-point">{point}</p>
  {#if figures.length}
    <ol class="choice-figs">
      {#each figures as g, i}
        <li>
          <span class="choice-fig-num"><i class="choice-no">{i + 1}</i>{g.value}</span>
          {#if g.split}<span class="choice-split" aria-hidden="true"><span style="width:{g.split}%">Electricity</span><span>Refrigerants</span></span>{/if}
          <span class="choice-fig-text">{g.text}</span>
          <span class="choice-src">{g.source}</span>
        </li>
      {/each}
    </ol>
  {/if}
  <p class="choice-src">
    <slot>Source: <a href="https://www.unep.org/resources/global-cooling-watch-2025" target="_blank" rel="noopener noreferrer">UNEP Global Cooling Watch 2025</a>. The chart on <a href="/dashboard/policy">National Plans</a> shows 6.1 Gt for 2050, the figure from the 2023 edition of the same UNEP report.</slot>
    The lines join the 2022 and 2050 values and do not show the years between. Pledge target: 68% below 2022.
  </p>
</figure>

<style>
  .choice { margin: 28px 0 0; }
  .choice-cap { font-size: 0.88rem; font-weight: 700; color: #334155; margin-bottom: 34px; }
  .choice-row { display: grid; grid-template-columns: minmax(0, 1fr) 310px; height: 300px; margin-bottom: 38px; padding-left: 8px; }
  .choice-plot, .choice-ends { position: relative; }
  svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; animation: choice-open 1.4s cubic-bezier(0.2, 0.7, 0.2, 1) both; }
  svg line { vector-effect: non-scaling-stroke; }
  @keyframes choice-open { from { clip-path: inset(-5% 100% -5% -2%); } to { clip-path: inset(-5% -2% -5% -2%); } }
  @media (prefers-reduced-motion: reduce) { svg { animation: none; } }

  .choice-dot { position: absolute; width: 12px; height: 12px; margin: -6px 0 0 -6px; border-radius: 50%; border: 2px solid #fff; box-sizing: border-box; }
  .choice-start { position: absolute; left: 0; margin-bottom: 16px; font-size: 0.88rem; font-weight: 700; color: #334155; white-space: nowrap; }
  .choice-start strong { font-size: 1.5rem; font-weight: 900; color: #0f172a; letter-spacing: -0.03em; }
  .choice-wedge { position: absolute; right: 5%; width: 36%; transform: translateY(-50%); text-align: right; font-size: 0.85rem; font-weight: 700; color: #0f172a; line-height: 1.35; }
  .choice-pledge { position: absolute; left: 0; margin-top: 4px; font-size: 0.82rem; font-weight: 700; color: #334155; }
  .choice-start, .choice-pledge { text-shadow: 0 0 3px #fff, 0 0 3px #fff, 0 0 5px #fff, 0 0 5px #fff; } /* readable where a line crosses */
  .choice-pledge.above { left: auto; right: 10px; text-align: right; transform: translateY(calc(-100% - 10px)); } /* the falling lines are below the target there */
  .choice-year { position: absolute; top: 100%; margin-top: 6px; font-size: 0.85rem; font-weight: 700; color: #334155; }
  .choice-year-end { right: 0; transform: translateX(50%); }

  .choice-small { display: none; }
  .choice-key { align-items: center; gap: 8px; margin: 0 0 12px; font-size: 0.85rem; font-weight: 700; color: #334155; }
  .choice-key-line { width: 18px; border-top: 2px solid #334155; }

  .choice-end { position: absolute; left: 20px; right: 0; transform: translateY(-50%); display: flex; align-items: center; gap: 12px; }
  .choice-end.last { transform: translateY(-70%); }
  .choice-end strong { font-size: 2rem; font-weight: 900; line-height: 1; letter-spacing: -0.04em; color: #0f172a; border-bottom: 3px solid var(--e); font-variant-numeric: tabular-nums; }
  .choice-end strong.words { font-size: 1.3rem; white-space: nowrap; } /* "below 0.1" */
  .choice-end b { display: block; font-size: 0.9rem; font-weight: 800; color: #0f172a; line-height: 1.25; }
  .choice-start { display: flex; align-items: baseline; gap: 6px; }
  .choice-end small { display: block; font-size: 0.8rem; color: #334155; line-height: 1.35; margin-top: 2px; }

  .choice-no { display: inline-grid; place-items: center; flex: none; width: 18px; height: 18px; border-radius: 50%; background: #0f172a; color: #fff; font-size: 0.75rem; font-weight: 800; font-style: normal; text-shadow: none; }
  .choice-no-area { position: absolute; left: 52%; transform: translate(-50%, -50%); }
  .choice-start .choice-no { align-self: center; }
  .choice-figs { list-style: none; margin: 16px 0 14px; padding: 16px 0 0; border-top: 1px solid rgba(0, 0, 0, 0.14); display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 28px; }
  .choice-figs li { display: flex; flex-direction: column; gap: 6px; }
  .choice-fig-num { display: flex; align-items: center; gap: 8px; font-size: 2.2rem; font-weight: 900; line-height: 1; letter-spacing: -0.03em; color: var(--ct, #0f172a); white-space: nowrap; }
  .choice-fig-num .choice-no { letter-spacing: 0; }
  .choice-fig-text { font-size: 0.92rem; line-height: 1.5; color: #1e293b; }
  .choice-split { display: flex; gap: 2px; font-size: 0.75rem; font-weight: 700; color: #fff; }
  .choice-split span { padding: 3px 8px; background: #0369a1; border-radius: 4px 0 0 4px; }
  .choice-split span + span { flex: 1; background: #475569; border-radius: 0 4px 4px 0; padding: 3px 6px; }

  .choice-point { font-size: 1rem; font-weight: 700; color: #0f172a; line-height: 1.5; margin: 0 0 8px; }
  .choice-src { font-size: 0.75rem; color: #64748b; line-height: 1.5; margin: 0; }
  .choice-src a { color: #0369a1; }

  @media (max-width: 1200px) {
    /* a rising line would cross the start value, so it stands under 2022 */
    .choice-row { margin-bottom: 64px; }
    .choice-start { display: none; }
    .choice-year .choice-small { display: flex; align-items: center; gap: 6px; font-size: 1.4rem; font-weight: 900; line-height: 1.2; letter-spacing: -0.03em; color: #0f172a; }
  }
  @media (max-width: 768px) {
    .choice-figs { grid-template-columns: 1fr; gap: 20px; }
    .choice-row { grid-template-columns: minmax(0, 1fr) 128px; height: 360px; }
    .choice-end { left: 14px; flex-direction: column; align-items: flex-start; gap: 5px; }
    .choice-end.last { transform: translateY(-62%); }
    .choice-end strong { font-size: 1.6rem; }
    .choice-end b { font-size: 0.85rem; }
    .choice-end small { display: none; }
    .choice-cap { margin-bottom: 24px; }
    .choice-year-end { transform: none; }
    /* too narrow for labels inside the chart: the end labels, the start value under 2022 and the line below the chart carry the same words */
    .choice-pledge, .choice-wedge { display: none; }
    .choice-key { display: flex; }
  }
</style>
