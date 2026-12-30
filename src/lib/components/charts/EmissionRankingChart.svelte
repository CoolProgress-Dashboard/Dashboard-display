<!--
  EmissionRankingChart.svelte
  Emissions, "Where it happens": regions or countries ranked by household cooling emissions, 2025 to the last year in the data, by scenario.
  Misread to avoid: a higher place is not good or bad, so changes of place have no meaning colour.
  For places marked “uncertain”, one of the five checks on the method page found a problem; the reason is listed below the bars.
  Data: the same rows as the map (HEAT calculation). One scale for all scenarios and all years up to 2050, a longer one after 2050; the hint under the legend says so.
-->
<script lang="ts">
  import { OWN_CALCULATION } from '$lib/stores/design';
  import { flip } from 'svelte/animate';
  import { mt, BAU_MEANING, HEAT_SCENARIO_NAMES } from '$lib/components/shared/config';
  import { EMISSION } from '$lib/components/shared/colors';
  import RefrigerantShareTable from './RefrigerantShareTable.svelte';
  import { buildRankTable, rankAt, rankMax, lastYear, RANK_START, type RankRow, type RankScenario } from '$lib/services/emission-ranking';

  export let rows: RankRow[] = [];
  export let countries: { country_code: string; region?: string | null }[] = [];

  const SCENARIOS: { key: RankScenario; label: string; hint: string }[] = [
    { key: 'BAU', label: HEAT_SCENARIO_NAMES.BAU, hint: BAU_MEANING },
    { key: 'KIP', label: HEAT_SCENARIO_NAMES.KIP, hint: 'Refrigerants follow a simplified path for the steps agreed under the Kigali Amendment. Where a national or EU law is stricter, the law counts. Units and electricity are the same as with no new policies.' },
    { key: 'KIP_PLUS', label: HEAT_SCENARIO_NAMES.KIP_PLUS, hint: 'Refrigerants change faster than agreed. Units and electricity are the same as with no new policies.' },
    { key: 'IEA', label: HEAT_SCENARIO_NAMES.IEA, hint: 'Electricity gets cleaner as in the Current Policies Scenario of the IEA (2025), applied by region. In the European Union this is the same as with no new policies, because EU law already limits the emissions of power plants. Refrigerants are the same as with no new policies.' },
    { key: 'NATIONAL', label: HEAT_SCENARIO_NAMES.NATIONAL, hint: 'In addition to Kigali+, electricity becomes free of emissions by the year of each country’s own net zero target. These targets cover the whole economy; applying them to electricity is a HEAT assumption. Countries without a target year follow Current policies (IEA).' },
    { key: 'NET_ZERO', label: HEAT_SCENARIO_NAMES.NET_ZERO, hint: 'In addition to Kigali+, electricity becomes free of emissions by 2035 in advanced economies, by 2040 in China and by 2045 elsewhere. The IEA gives these years for groups of countries (IEA, 2023); HEAT applies them to each country in a straight line.' },
  ];
  // Names as set by coolingToSubcool in dashboard-data.ts
  const PRODUCTS = [
    { key: 'Split residential air conditioners', label: 'Air conditioners', text: 'Air conditioners in homes' },
    { key: 'Domestic refrigeration', label: 'Refrigerators', text: 'Refrigerators in homes' },
    { key: 'Ceiling and portable fans', label: 'Fans', text: 'Fans in homes' },
    { key: '', label: 'All three', text: 'Air conditioners, refrigerators and fans in homes' },
  ];
  const TOP = 10;
  const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  let by: 'region' | 'country' = 'region';
  let product = PRODUCTS[0].key;
  let scenario: RankScenario = 'BAU';
  let year = RANK_START;

  $: have = new Set(rows.map((r) => r.scenario_name));
  $: productText = PRODUCTS.find((p) => p.key === product)!.text;
  $: fans = product === 'Ceiling and portable fans';
  $: table = buildRankTable(product ? rows.filter((r) => r.subsector === product) : rows, countries, by);
  $: max = rankMax(table, year <= 2050 ? 2050 : end);
  $: end = lastYear(table);
  $: stops = [RANK_START, 2050, 2070].filter((y) => y <= end);
  $: ranked = rankAt(table, scenario, year);
  $: shown = by === 'country' ? ranked.filter((r) => r.rank <= TOP || r.code === 'EU') : ranked;
  $: acTable = buildRankTable(rows.filter((r) => r.subsector === PRODUCTS[0].key), countries, by);
  $: acOrder = rankAt(acTable, 'BAU', RANK_START).filter((r) => by === 'region' || r.rank <= TOP || r.code === 'EU').map((r) => r.code);
  $: unsure = shown.filter((r) => r.certainty.label === 'uncertain');
  $: total = ranked.reduce((s, r) => s + r.total, 0);
  $: startTotal = rankAt(table, scenario, RANK_START).reduce((s, r) => s + r.total, 0);
  $: change = startTotal ? Math.round((total / startTotal - 1) * 100) : 0;
  $: chosen = SCENARIOS.find((s) => s.key === scenario)!;
  $: width = (v: number) => (max ? (v / max) * 100 : 0);
  const pct = (v: number) => (v < 1 ? 'below 1%' : `${Math.round(v)}%`);
  const places = (n: number) => `${Math.abs(n)} ${Math.abs(n) === 1 ? 'place' : 'places'} ${n > 0 ? 'up' : 'down'} since ${RANK_START}`;
  const span = (y: number[]) => (y.length > 1 ? `${y[0]} to ${y[y.length - 1]}` : `${y[0]}`);
  const target = (r: { clean: number[]; targets: number[]; noTarget: number }) =>
    scenario === 'NET_ZERO' ? `Clean electricity by ${span(r.clean)}`
      : !r.targets.length ? 'No target year used'
        : `Clean electricity ${r.targets.length > 1 ? '' : 'by '}${span(r.targets)}${r.noTarget ? `, ${r.noTarget} without a year` : ''}`;
  const the = (n = '') => n === 'Rest of Asia' ? 'the rest of Asia' : /^(United|European|Middle|Netherlands|Philippines)/.test(n) ? `the ${n.replace('*', '')}` : n;
  const upper = (s: string) => s[0].toUpperCase() + s.slice(1);
  const versus = (c: number) => c === 0 ? `about the same as in ${RANK_START}` : `${c <= -100 ? 'more than 99' : Math.abs(c)}% ${c > 0 ? 'more' : 'less'} than in ${RANK_START}`;
</script>

{#if table.size}
  <div class="er">
    <h3 class="chart-title">Which {by === 'region' ? 'regions' : 'countries'} cause the most emissions from home cooling</h3>
    <p class="chart-subtitle">{productText}, {fans ? 'electricity emissions' : 'electricity and refrigerant emissions'}, Mt CO₂e in {year} and share of the world total</p>

    <div class="er-controls">
      <div class="er-pills" role="group" aria-label="Regions or countries">
        <button type="button" class="chart-pill" class:active={by === 'region'} aria-pressed={by === 'region'} on:click={() => (by = 'region')}>Regions</button>
        <button type="button" class="chart-pill" class:active={by === 'country'} aria-pressed={by === 'country'} on:click={() => (by = 'country')}>Top {TOP} countries</button>
      </div>
      <div class="er-pills" role="group" aria-label="Product">
        {#each PRODUCTS as p}
          <button type="button" class="chart-pill" class:active={product === p.key} aria-pressed={product === p.key} on:click={() => (product = p.key)}>{p.label}</button>
        {/each}
      </div>
      <div class="er-pills" role="group" aria-label="Scenario">
        {#each SCENARIOS.filter((s) => have.has(s.key)) as s}
          <button type="button" class="chart-pill" class:active={scenario === s.key} aria-pressed={scenario === s.key} on:click={() => (scenario = s.key)}>{s.label}</button>
        {/each}
      </div>
      <label class="er-year">
        <span>Year <strong>{year}</strong></span>
        <span class="er-slider"><span>{RANK_START}</span><input type="range" min={RANK_START} max={end} step="1" bind:value={year} /><span>{end}</span></span>
      </label>
      <div class="er-pills" role="group" aria-label="Go to year">
        {#each stops as y}
          <button type="button" class="chart-pill" class:active={year === y} aria-pressed={year === y} on:click={() => (year = y)}>{y}</button>
        {/each}
      </div>
    </div>
    <p class="er-hint">{chosen.hint}{#if fans}{' '}Fans contain no refrigerant, so the Kigali steps do not change their emissions.{/if}</p>

    {#if shown[0].total >= 0.05}
    <div class="er-legend">
      <span><i style="background:{EMISSION.INDIRECT}"></i>Electricity emissions</span>
      {#if !fans}<span><i style="background:{EMISSION.DIRECT}"></i>Refrigerant emissions</span>{/if}
      {#if scenario !== 'BAU'}<span><i class="er-base"></i>No new policies, same year</span>{/if}
    </div>
    <p class="er-hint er-scale">{year <= 2050 ? 'All scenarios and all years up to 2050 use the same scale, so the bars can be compared. Bars for early years can be short, because the scale fits the highest value.' : 'After 2050 the scale is longer, so these bars cannot be compared with those up to 2050.'}</p>
    <ol class="er-list">
      {#each shown as r (r.code)}
        <li animate:flip={{ duration: calm ? 0 : 350 }}>
          <span class="er-name">
            <span>{r.total >= 0.05 ? `${r.rank}. ` : ''}{r.name}{#if r.certainty.label === 'uncertain'}{' '}<em>uncertain</em>{/if}</span>
            {#if r.moved}<small>{r.moved > 0 ? '▲' : '▼'} {places(r.moved)}</small>{/if}
          </span>
          <span class="er-track" title="{r.name}: electricity {mt(r.electricity)} Mt, refrigerants {mt(r.refrigerant)} Mt">
            {#if scenario !== 'BAU'}<span class="er-base" style="width:{width(r.baseline)}%"></span>{/if}
            <span class="er-bar" style="width:{width(r.electricity)}%;background:{EMISSION.INDIRECT}"></span>
            <span class="er-bar" style="width:{width(r.refrigerant)}%;background:{EMISSION.DIRECT}"></span>
          </span>
          <span class="er-value"><strong>{mt(r.total)} Mt</strong>, {pct(r.pct)}
            {#if !fans && r.total}<small>Refrigerant {pct((r.refrigerant / r.total) * 100)} of it</small>{/if}
            {#if scenario === 'NET_ZERO' || scenario === 'NATIONAL'}<small>{target(r)}</small>{/if}</span>
        </li>
      {/each}
    </ol>
    <p class="er-text" aria-live="polite">In {year}, {productText.charAt(0).toLowerCase() + productText.slice(1)} {year > RANK_START ? 'would cause' : 'cause'} {mt(total)} Mt worldwide{#if year > RANK_START}{' '}in “{chosen.label}”, {versus(change)}{/if}. {upper(the(shown[0].name))} {year > RANK_START ? 'would be' : 'is'} first with {pct(shown[0].pct)}, followed by {the(shown[1]?.name)} with {pct(shown[1]?.pct ?? 0)}.</p>
    {:else}
    <p class="er-text" aria-live="polite">In {year}, {productText.charAt(0).toLowerCase() + productText.slice(1)} would cause almost no emissions in “{chosen.label}”, so there is no order to show.</p>
    {/if}
    {#if by === 'country' && shown[0].total >= 0.05}<p class="er-hint"><strong>Uncertain</strong> marks a country for which one of our five checks found a problem. {#if unsure.length}{unsure.map((r) => `${r.name}: ${r.certainty.why}.`).join(' ')}{:else}None of the countries shown is marked.{/if} Countries without this mark are not confirmed either: most are rough estimates (<a href="/methodology/emissions-map#certainty">the five checks</a>).</p>
    {:else if by === 'region'}<p class="er-hint">Regions have no mark, because they add up many countries. The value for the Middle East is too low, because central cooling of whole buildings is missing in the Gulf states.</p>{/if}
    {#if by === 'country'}<p class="er-hint">* The European Union is not a country. Its 27 member states are counted together here and are not listed one by one. It is always shown, also when it is not among the first {TOP}. It has no mark of its own, although some of its members are uncertain. Territories with their own data are listed separately.</p>{/if}
    <p class="chart-source">Source: {OWN_CALCULATION}, the same data as the map (<a href="/methodology/emissions-map">method</a>). All values are rough. Values after {RANK_START} are scenarios{#if end > 2050}, and those after 2050 are HEAT’s own extension, because no published figure exists to compare them with{/if}. More efficient appliances are not included in these scenarios. The heading above the map counts all three products together.{#if scenario === 'NATIONAL'}{' '}Target years: mostly the countries’ <a href="https://unfccc.int/process/the-paris-agreement/long-term-strategies" target="_blank" rel="noopener noreferrer">long-term strategies</a> and climate plans at the UN and EU law, compared with the <a href="https://zerotracker.net/" target="_blank" rel="noopener noreferrer">Net Zero Tracker</a>.{/if}{#if scenario === 'NET_ZERO'}{' '}Years for clean electricity: <a href="https://www.iea.org/reports/net-zero-roadmap-a-global-pathway-to-keep-the-15-0c-goal-in-reach" target="_blank" rel="noopener noreferrer">IEA, 2023</a>.{/if} Regions follow the <a href="https://www.jraia.or.jp/english/" target="_blank" rel="noopener noreferrer">JRAIA</a> demand report of August 2026, which counts Turkey in Europe. HEAT assigned the countries it does not name, such as Mexico to Latin America and Egypt to Africa.</p>
    <RefrigerantShareTable {countries} {by} order={acOrder} />
  </div>
{:else}
  <p class="er-hint" role="status">The ranking cannot be shown at the moment. Either the emissions data could not be loaded, or a country in the data has not been assigned to a region yet. We show no ranking rather than an incomplete one.</p>
{/if}

<style>
  .er-controls { display: flex; flex-wrap: wrap; gap: 0.75rem 1.5rem; align-items: center; margin-top: 0.9rem; }
  .er-pills { display: flex; flex-wrap: wrap; gap: 0.4rem; }
  .er-year { flex: 1 1 60%; font-size: 0.85rem; color: #475569; }
  .er-year strong { font-size: 1.05rem; font-weight: 800; color: #0f172a; }
  .er-slider { display: flex; align-items: center; gap: 0.5rem; font-size: 0.75rem; }
  .er-slider input { flex: 1; min-width: 0; accent-color: var(--ct); }
  .er-hint { margin: 0.6rem 0 0; font-size: 0.85rem; color: #475569; }
  .er-legend { display: flex; flex-wrap: wrap; gap: 0.25rem 1rem; margin: 1rem 0 0.6rem; font-size: 0.8rem; color: #475569; }
  .er-legend i { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 0.35rem; }
  .er-scale { margin: 0 0 0.6rem; }
  .er-list { list-style: none; margin: 0; padding: 0; }
  .er-list li { display: grid; grid-template-columns: 170px minmax(0, 1fr) 215px; gap: 0.75rem; align-items: center; min-height: 46px; }
  .er-name { font-size: 0.85rem; font-weight: 700; color: #1e293b; }
  .er-name em { font-style: normal; font-weight: 500; color: #475569; }
  .er-hint a { color: #0369a1; }
  .er-name small, .er-value small { display: block; font-size: 0.75rem; font-weight: 400; color: #64748b; }
  .er-track { position: relative; display: flex; height: 18px; }
  .er-bar { position: relative; height: 100%; }
  .er-base { background: #e2e8f0; }
  .er-track .er-base { position: absolute; inset: 0 auto 0 0; }
  .er-value { font-size: 0.85rem; color: #0f172a; }
  .er-text { margin: 1rem 0 0; font-size: 1rem; line-height: 1.6; color: #1e293b; }
  @media (max-width: 768px) {
    .er-list li { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 0.2rem 0.75rem; padding: 0.4rem 0; }
    .er-track { grid-row: 2; grid-column: 1 / -1; }
    .er-value { text-align: right; }
  }
  @media (prefers-reduced-motion: no-preference) { .er-bar, .er-track .er-base { transition: width 0.25s ease; } }
</style>
