<!--
  RefrigerantShareTable.svelte
  Emissions, below the ranking: why the refrigerant share is small in one country and large in another. Home air conditioners, 2025, per unit.
  Misread to avoid: a high share does not mean that much refrigerant is lost. The bars show both amounts per unit on one scale.
  Data: the same table as the map and the ranking (HEAT calculation).
-->
<script lang="ts">
  import { OWN_CALCULATION } from '$lib/stores/design';
  import { onMount } from 'svelte';
  import { PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY } from '$env/static/public';
  import { EMISSION } from '$lib/components/shared/colors';
  import { loadShareRows } from '$lib/services/dashboard-data';
  import { shareFactors, type ShareRow } from '$lib/services/refrigerant-share';

  export let countries: { country_code: string; region?: string | null }[] = [];
  export let by: 'region' | 'country' = 'region';
  /** Codes in the order of the ranking for 2025 */
  export let order: string[] = [];

  let rows: ShareRow[] | null = null;
  onMount(async () => { rows = await loadShareRows(PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY); });

  $: result = rows?.length ? shareFactors(rows, countries, by) : null;
  $: list = result ? [result.world, ...order.flatMap((c) => result?.places.get(c) ?? [])] : [];
  $: places = list.slice(1);
  $: max = Math.max(1, ...list.map((p) => p.electricity + p.refrigerant));
  $: times = (key: 'electricity' | 'refrigerant') => Math.round(Math.max(...places.map((p) => p[key])) / Math.min(...places.map((p) => p[key])));
  const whole = (v: number) => Math.round(v).toLocaleString('en-US');
  const upper = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : '');
</script>

{#if places.length}
  <details class="page-fold rs">
    <summary id="rs-title">Why the refrigerant share differs so much</summary>
    <div>
    <p class="chart-subtitle">Emissions of one air conditioner in homes in 2025, kg CO₂e, average of all units in use</p>
    <p class="rs-text">The electricity emissions of one unit differ by a factor of {times('electricity')} between these {by === 'region' ? 'regions' : 'countries'}, the refrigerant emissions by a factor of {times('refrigerant')}. Where units run for many hours and electricity causes high emissions, refrigerant is a small share of the total. Where they run for few hours or electricity is clean, it is a large share. </p>
    <p class="rs-text">The rules are the same everywhere, but the size of the units, the refrigerants in use, the losses and the recovery differ by country. The refrigerant emissions of one unit are high in the United States and Canada, because many homes there have large ducted systems. They are low in Japan, where most units use R-32, losses are small and refrigerant is recovered.</p>
    <div class="rs-legend"><span><i style="background:{EMISSION.INDIRECT}"></i>Electricity emissions</span><span><i style="background:{EMISSION.DIRECT}"></i>Refrigerant emissions</span></div>
      <!-- The roles keep the table readable for screen readers on phones, where the rows are laid out as a grid -->
      <!-- svelte-ignore a11y-no-redundant-roles -->
      <table role="table" aria-labelledby="rs-title">
        <thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">{by === 'region' ? 'Region' : 'Country'}</th><th role="columnheader" scope="col">Emissions of one unit</th><th role="columnheader" scope="col">Refrigerant share (range)</th><th role="columnheader" scope="col">Compared with the world average</th></tr></thead>
        <tbody role="rowgroup">
          {#each list as p (p.code)}
            <tr role="row" class:world={p.code === 'ALL'}>
              <th role="rowheader" scope="row">{p.name}</th>
              <td role="cell" class="rs-bars">
                <span class="rs-bar"><i style="width:{(p.electricity / max) * 100}%;background:{EMISSION.INDIRECT}"></i><i style="width:{(p.refrigerant / max) * 100}%;background:{EMISSION.DIRECT}"></i></span>
                <small>Electricity {whole(p.electricity)} kg, refrigerant {whole(p.refrigerant)} kg</small>
              </td>
              <td role="cell" class="rs-share"><span class="rs-label" aria-hidden="true">Refrigerant share </span><strong>{Math.round(p.share)}%</strong> <small>{Math.round(p.low)} to {Math.round(p.high)}%</small></td>
              <td role="cell">{#if p.code !== 'ALL'}{upper(p.reasons.join(', ')) || 'Close to the average'}{/if}<small>{whole(p.kwh)} kWh a year, {p.grid.toFixed(2)} kg CO₂e per kWh used</small></td>
            </tr>
          {/each}
        </tbody>
      </table>
    <details class="page-fold">
    <summary>How to read the range, and a published example</summary>
    <p class="rs-note">The range combines the errors of the number of units, the electricity use and the refrigerant losses. The error of the number of units is counted twice, so the range is probably too wide. It leaves out the errors of the emissions per kWh and of the losses in the grid. The emissions per kWh used include these losses, so they are higher than the published values per kWh generated. For groups of countries it assumes that all are wrong in the same direction.</p>
    <p class="rs-note">A published example shows the same pattern. The US Department of Energy compares one home air conditioner in three cities, with a loss of 5% a year and 15% at the end of its life. Refrigerant is 6% of its emissions in Phoenix, 8% in Miami and 79% in Seattle (<a href="https://www.energy.gov/sites/prod/files/2016/07/f33/The%20Future%20of%20AC%20Report%20-%20Full%20Report_0.pdf" target="_blank" rel="noopener noreferrer">2016 report</a>, shares calculated by HEAT).</p>
    </details>
    <p class="rs-note"><strong>What is uncertain.</strong> Losses in use and at the end of life are rarely measured. We use a national value where one is published, otherwise a loss of 4% of the refrigerant a year in countries with a high income and 10% in all others. The IPCC gives a range of 1% to 10%. Where the law bans the release and collected amounts are published, as in the European Union, we count 40% of the remaining refrigerant as recovered. For most other countries we count 5%, because we found no working collection. For India, two published sources lead to 32% and 33%. They cover all room units, not only homes. China has no published figure for all homes, so its share is a rough estimate.</p>
    <p class="chart-source">Source: {OWN_CALCULATION}, the same data as the ranking (<a href="/methodology/emissions-map#refrigerant-share">method and sources</a>). HFCs and HCFC-22, global warming potential over 100 years (IPCC, 2021).</p>
    </div>
  </details>
{:else if rows}
  <p class="rs-note" role="status">The table on the refrigerant share cannot be shown at the moment, because its data could not be loaded.</p>
{/if}

<style>
  .rs { margin-top: 2.5rem; }
  .rs-text { margin: 0.75rem 0 0; font-size: 1rem; line-height: 1.6; color: #1e293b; }
  .rs-note { margin: 0.75rem 0 0; font-size: 0.85rem; line-height: 1.55; color: #475569; }
  .rs-note a { color: #0369a1; }
  .rs-legend { display: flex; flex-wrap: wrap; gap: 0.25rem 1rem; margin: 1rem 0 0.4rem; font-size: 0.8rem; color: #475569; }
  .rs-legend i { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 0.35rem; }
  table { width: 100%; border-collapse: collapse; font-size: 0.85rem; color: #0f172a; }
  th, td { padding: 0.55rem 0.75rem 0.55rem 0; text-align: left; vertical-align: top; border-bottom: 1px solid #e2e8f0; }
  thead th { font-size: 0.75rem; font-weight: 600; color: #475569; }
  tbody th { width: 150px; font-weight: 700; color: #1e293b; }
  .world { background: #f8fafc; }
  small { display: block; font-size: 0.75rem; color: #475569; font-weight: 400; }
  .rs-bars { width: 38%; }
  .rs-bar { display: flex; height: 14px; margin-bottom: 0.2rem; }
  .rs-bar i { display: block; height: 100%; }
  .rs-share { width: 110px; }
  .rs-label { display: none; }
  @media (max-width: 768px) {
    thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    tr { display: grid; grid-template-columns: 1fr auto; gap: 0.25rem 1rem; padding: 0.7rem 0; border-bottom: 1px solid #e2e8f0; }
    tbody th, td, .rs-bars, .rs-share { width: auto; padding: 0; border: 0; }
    .rs-label { display: inline; font-size: 0.75rem; color: #475569; }
    .rs-share { grid-row: 1; grid-column: 2; text-align: right; }
    .rs-bars, td:last-child { grid-column: 1 / -1; }
  }
</style>
