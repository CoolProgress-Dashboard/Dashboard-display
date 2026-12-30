<!--
  MindMap.svelte
  The emission results as a mind map: one topic, seven branches, each opens to its figures.
  On a phone the same list runs from top to bottom. Data: the same rows as the Emissions page.
-->
<script lang="ts">
  import { OWN_CALCULATION } from '$lib/stores/design';
  import { onMount } from 'svelte';
  import PageLanding from '$lib/components/shared/PageLanding.svelte';
  import { SUPABASE_KEY, SUPABASE_URL } from '$lib/components/shared/config';
  import { buildApplianceTimeseries, household, loadEmissionsHeavyData } from '$lib/services/dashboard-data';
  import { mindMap, type Branch } from '$lib/services/mind-map';
  import type { ClaspEnergyRecord, Country, SubcoolRecord } from '$lib/services/dashboard-types';
  import type { RankRow } from '$lib/services/emission-ranking';

  export let countries: Country[] = [];

  let claspEnergy: ClaspEnergyRecord[] = [];
  let subcool: SubcoolRecord[] = [];
  let loading = true;
  onMount(async () => {
    try { ({ claspEnergy, subcool } = await loadEmissionsHeavyData(SUPABASE_URL, SUPABASE_KEY)); }
    finally { loading = false; }
  });

  let open = new Set(['results']);
  let branches: Branch[] = [];
  $: branches = $household && subcool.length ? mindMap(subcool as unknown as RankRow[], countries, $household, buildApplianceTimeseries(claspEnergy, subcool)) : [];
  $: allOpen = branches.length > 0 && open.size === branches.length;
  function toggle(id: string) {
    if (!open.delete(id)) open.add(id);
    open = open;
  }
</script>

<section id="view-mindmap" class="view-section active">
  <PageLanding view="mindmap" />

  <div class="chapter-card revealed">
    <h2 data-topic="Mind map" class="sec-title">From the topic to the figure</h2>
    <p class="sec-body">Select a branch to open or close it.</p>
    {#if branches.length}
      <h3 class="chart-title">Emissions from cooling in homes</h3>
      <p class="chart-subtitle">Air conditioners, refrigerators and fans, Mt CO₂e a year</p>
      <button type="button" class="chart-pill mm-all" on:click={() => (open = new Set(allOpen ? [] : branches.map((b) => b.id)))}>{allOpen ? 'Close' : 'Open'} all branches</button>
      <div class="mm">
        <p class="mm-root">Cooling in homes</p>
        <ul class="mm-branches">
          {#each branches as b (b.id)}
            <li>
              <button type="button" class="mm-branch" aria-expanded={open.has(b.id)} aria-controls="mm-{b.id}" on:click={() => toggle(b.id)}>
                <span>{b.label}</span><i class="fa-solid {open.has(b.id) ? 'fa-minus' : 'fa-plus'}" aria-hidden="true"></i>
              </button>
              <div id="mm-{b.id}" class="mm-open" hidden={!open.has(b.id)}>
                <ul class="mm-leaves">
                  {#each b.leaves as l}<li><strong>{l.label}{#if l.why}{' '}<em>uncertain</em>{/if}</strong><span>{l.value.replace(/(20\d\d): /g, '$1:\u00a0')}{#if l.why}{'. '}{l.why[0].toUpperCase() + l.why.slice(1)}.{/if}</span></li>{/each}
                </ul>
                <p class="mm-note">{#if b.note}{b.note}{' '}{/if}<a href={b.href}>{b.link}</a></p>
              </div>
            </li>
          {/each}
        </ul>
      </div>
      <p class="chart-source">Source: {OWN_CALCULATION}, the same data as on Emissions (<a href="/methodology/emissions-map">method</a>). All values are rough, and values after 2025 are scenarios. “Uncertain” means that one of <a href="/methodology/emissions-map#certainty">five checks</a> found a problem. IEA figures: <a href="https://www.iea.org/reports/the-future-of-cooling" target="_blank" rel="noopener noreferrer">The Future of Cooling, 2018</a>.</p>
    {:else}
      <p class="sec-body" role="status">{loading || $household === undefined ? 'The figures are loading.' : 'The mind map cannot be shown at the moment, because the emissions data could not be loaded.'}</p>
    {/if}
  </div>
</section>

<style>
  .mm-all { margin: 0.9rem 0 1.25rem; }
  .mm { --line: #cbd5e1; --gap: 28px; --mid: calc(0.35rem + 22px); display: flex; align-items: flex-start; }
  .mm ul { list-style: none; margin: 0; padding: 0; }
  .mm-root { flex: none; width: 120px; margin: 0; padding: 0.8rem; border-radius: 12px; background: #0f172a; color: #fff; font-weight: 800; text-align: center; }
  .mm-branches { position: relative; flex: 1; min-width: 0; margin-left: var(--gap) !important; }
  .mm-branches::before { content: ''; position: absolute; left: calc(var(--gap) * -1); top: var(--mid); width: calc(var(--gap) / 2); border-top: 2px solid var(--line); }
  .mm-branches > li { position: relative; display: flex; align-items: flex-start; padding: 0.35rem 0; }
  /* the line from the trunk to a branch, and the piece of trunk beside it */
  .mm-branches > li::before { content: ''; position: absolute; left: calc(var(--gap) / -2); top: var(--mid); width: calc(var(--gap) / 2); border-top: 2px solid var(--line); }
  .mm-branches > li::after { content: ''; position: absolute; left: calc(var(--gap) / -2); top: 0; bottom: 0; border-left: 2px solid var(--line); }
  .mm-branches > li:first-child::after { top: var(--mid); }
  .mm-branches > li:last-child::after { bottom: auto; height: calc(var(--mid) + 2px); }
  .mm-branch { flex: none; width: 190px; min-height: 44px; display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; padding: 0.5rem 0.8rem; border: 1px solid #cbd5e1; border-radius: 12px; background: #fff; color: #0f172a; font: inherit; font-size: 1rem; font-weight: 700; text-align: left; cursor: pointer; }
  .mm-branch i { color: var(--ct); font-size: 0.75rem; }
  .mm-branch[aria-expanded='true'] { border-color: var(--ct); }
  .mm-branch:focus-visible { outline: 2px solid var(--ct); outline-offset: 2px; }
  .mm-open { flex: 1; min-width: 0; margin-left: 14px; padding: 0.2rem 0 0.2rem 14px; border-left: 2px solid var(--ct); }
  .mm-open[hidden] { display: none; }
  .mm-leaves li { padding: 0.35rem 0; font-size: 1rem; line-height: 1.5; color: #1e293b; }
  .mm-leaves strong { display: block; font-weight: 700; color: #0f172a; }
  .mm-leaves em { font-style: normal; font-weight: 500; color: #475569; }
  .mm-note { margin: 0.3rem 0; font-size: 0.85rem; line-height: 1.5; color: #475569; }
  .mm-note a { color: #0369a1; text-decoration: underline; text-underline-offset: 2px; }
  @media (max-width: 1024px) {
    .mm, .mm-branches > li { display: block; }
    .mm-root { width: auto; margin-bottom: 0.5rem; }
    .mm-branches { margin-left: 14px !important; }
    .mm-branches::before { display: none; }
    .mm-branches > li:first-child::after { top: -0.5rem; }
    .mm-note a { display: inline-block; padding: 0.4rem 0; }
    .mm-branch { width: 100%; }
    .mm-open { margin: 0.4rem 0 0.4rem 10px; }
  }
</style>
