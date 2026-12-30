<!--
  YearChart.svelte - small chart of one topic on the alternative landing page, 2020 to today.
  Objective: see at a glance whether the topic is better (green side) or worse (coral side) than in 2020.
  Misread: every chart has its own scale, so slopes cannot be compared between topics; the first and last value are written out.
-->
<script lang="ts">
  export let points: { at: number; value: number }[];
  export let first: string;
  export let last: string;
  export let upIsGood: boolean;
  export let worse = false;
  /** the first value is an estimate: open circle */
  export let estimated = false;
  export let label: string;
  export let endLabel: string | undefined = undefined;
  /** note at the second point */
  export let note: string | undefined = undefined;

  const GOOD = '#e3f3e6', BAD = '#fde4db';
  $: color = worse ? '#c93a1d' : '#1d7a5f';
  $: lo = Math.min(...points.map(p => p.value));
  $: hi = Math.max(...points.map(p => p.value));
  $: end = points[points.length - 1].at;
  $: xy = points.map(p => [12 + (p.at / end) * 356, 142 - ((p.value - lo) / (hi - lo || 1)) * 92]);
  $: start = xy[0][1];
  $: finish = xy[xy.length - 1][1];
</script>

<svg class="c" viewBox="0 0 380 212" role="img" aria-label={label}>
  <path d="M0 10H380V{start}H0Z" fill={upIsGood ? GOOD : BAD} />
  <path d="M0 {start}H380V182H0Z" fill={upIsGood ? BAD : GOOD} />
  <path d="M0 182H380" stroke="#22303a" stroke-width="1.5" />
  <path d="M{xy.map(p => p.join(' ')).join('L')}" fill="none" stroke={color} stroke-width="3" stroke-linejoin="round" stroke-linecap="round" />
  {#each xy as [x, y], i}
    <circle cx={x} cy={y} r="4.5" fill={i === 0 && estimated ? '#fff' : color} stroke={color} stroke-width="2.5" />
  {/each}
  <g class="val">
    <text x="8" y={start > 100 ? start + 26 : start - 14}>{first}</text>
    <text x="372" y={finish - 14} text-anchor="end" style="fill:{color}">{last}</text>
  </g>
  <g class="yr">
    {#if note}<text x={xy[1][0] + 4} y={xy[1][1] - 13} text-anchor="end">{note}</text>{/if}
    <text x="0" y="203">2020</text><text x="380" y="203" text-anchor="end">{endLabel ?? '2025'}</text>
  </g>
</svg>
