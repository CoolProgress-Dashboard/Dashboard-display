<!--
  CoolingStepsChart.svelte
  How cooling emissions in 2050 fall from business as usual to almost zero, one row per step.
  Figures and source: $lib/data/cooling-steps.ts. All bars share one scale from zero.
  The pledge target is a line through the bars.
-->
<script lang="ts">
  import { mt } from '$lib/components/shared/config';
  import { SCENARIO } from '$lib/components/shared/colors';
  import { COOLING_2022, COOLING_BAU, COOLING_STEPS, PLEDGE_TARGET, afterStep } from '$lib/data/cooling-steps';

  const BLUE = '#0369a1', GREEN = '#15803d'; // cooling measures and results, clean electricity
  type Row = { label: string; from: number; to: number; cut?: boolean; color: string; note?: string };
  const rows: Row[] = [
    { label: '2022', from: 0, to: COOLING_2022, color: '#475569' },
    { label: '2050, Business as usual (UNEP)', from: 0, to: COOLING_BAU, color: SCENARIO.BAU },
    ...COOLING_STEPS.flatMap((s, i): Row[] => [
      { label: `${i + 1}. ${s.name}`, from: afterStep(i), to: afterStep(i - 1), cut: true, color: s.clean ? GREEN : BLUE, note: s.note },
      ...(COOLING_STEPS[i + 1]?.clean ? [{ label: `2050, after steps 1 to ${i + 1}`, from: 0, to: afterStep(i), color: BLUE }] : []),
    ]),
    { label: '2050, after all five steps', from: 0, to: afterStep(COOLING_STEPS.length - 1), color: BLUE },
  ];
  const vs2022 = (gt: number) => { const p = Math.round((gt / COOLING_2022 - 1) * 100); return `${p > 0 ? '+' : '−'}${Math.abs(p)}%`; };
  const x = (gt: number) => (gt / COOLING_BAU) * 100;
</script>

<div class="steps" style="--goal:{x(PLEDGE_TARGET)}%">
  <ol class="steps-rows">
    {#each rows as r}
      <li class:total={!r.cut}>
        <span class="steps-label">{r.label}</span>
        <span class="steps-track">
          <span class="steps-bar" class:cut={r.cut} style="left:{x(r.from)}%; width:{x(r.to - r.from)}%; --b:{r.color}"></span>
          <i class="steps-line" style="left:{x(PLEDGE_TARGET)}%"></i>
          <span class="steps-value" style="left:{x(r.to)}%">{r.cut ? '−' : ''}{mt(r.to - r.from)}{#if !r.cut && r.to !== COOLING_2022}<small>{vs2022(r.to)}</small>{:else if r.note}<small>{r.note}</small>{/if}</span>
        </span>
      </li>
    {/each}
  </ol>
  <p class="steps-goal"><span style="left:{x(PLEDGE_TARGET)}%">Global Cooling Pledge target for 2050: at most {mt(PLEDGE_TARGET)} ({vs2022(PLEDGE_TARGET)})</span></p>
</div>

<style>
  .steps { --label: 250px; --room: 92px; margin: 18px 0 12px; }
  .steps-rows { list-style: none; margin: 0; padding: 0; }
  .steps-rows li { display: grid; grid-template-columns: var(--label) minmax(0, 1fr); align-items: center; }
  .steps-label { font-size: 0.92rem; color: #1e293b; line-height: 1.3; padding-right: 16px; }
  .total .steps-label, .total .steps-value { font-weight: 800; color: #0f172a; }
  .steps-track { position: relative; height: 34px; margin-right: var(--room); }
  .steps-bar { position: absolute; top: 5px; bottom: 5px; border-radius: 3px; background: var(--b); }
  .steps-bar.cut { background: color-mix(in srgb, var(--b) 75%, #fff); }
  .steps-value { position: absolute; top: 50%; transform: translateY(-50%); padding-left: 8px; font-size: 0.92rem; font-weight: 700; color: #1e293b; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .steps-value small { font-size: 0.82rem; font-weight: 600; color: #475569; margin-left: 5px; }
  /* thin line from the end of one bar to the start of the next */
  .steps-bar::after { content: ''; position: absolute; top: 100%; height: 10px; border-left: 1px solid #94a3b8; }
  .steps-bar.cut::after { left: 0; }
  .steps-bar:not(.cut)::after { right: 0; }
  .steps-rows li:is(:first-child, :last-child) .steps-bar::after { display: none; }
  .steps-line { position: absolute; top: 0; bottom: 0; width: 2px; margin-left: -1px; background: #334155; box-shadow: 1.5px 0 #fff, -1.5px 0 #fff; }
  .steps-rows li:first-child .steps-line { display: none; } /* the target is for 2050, not for 2022 */
  .steps-goal { position: relative; height: 1.3rem; margin: 2px var(--room) 0 var(--label); }
  .steps-goal span { position: absolute; margin-left: -1px; font-size: 0.82rem; font-weight: 700; color: #334155; white-space: nowrap; line-height: 1.3; }

  @media (max-width: 1400px) { .steps { --label: 236px; --room: 84px; } .steps-value small { font-size: 0.78rem; margin-left: 4px; } }
  @media (max-width: 768px) {
    .steps { --label: 134px; --room: 48px; }
    .steps-label { font-size: 0.82rem; padding-right: 8px; }
    .steps-track { height: 42px; }
    .steps-bar { top: 10px; bottom: 10px; }
    .steps-bar::after { height: 20px; }
    .steps-value { font-size: 0.85rem; line-height: 1.2; padding-left: 6px; }
    .steps-value small { display: block; margin: 0; width: max-content; max-width: 125px; white-space: normal; }
    .steps-rows li:last-child .steps-value { left: var(--goal) !important; } /* right of the target line, not on it */
    .steps-goal { height: 3.9rem; margin-right: 0; }
    .steps-goal span { white-space: normal; }
  }
</style>
