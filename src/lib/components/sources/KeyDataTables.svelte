<!--
  KeyDataTables.svelte
  The main figures behind the pages as tables. The numbers come from the same data service as the charts.
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import PageLanding from '$lib/components/shared/PageLanding.svelte';
  import DataTable from './DataTable.svelte';
  import mepsTimelineJson from '$lib/data/meps_timeline_v2.json';
  import { HEAT_SCENARIO_NAMES, SUPABASE_KEY, SUPABASE_URL } from '$lib/components/shared/config';
  import { topicSlug } from '$lib/data/site-map';
  import { globalCoolingPledge } from '$lib/data/partner-data';
  import { buildApplianceTimeseries, loadEmissionsHeavyData, loadRefrigerantBankData } from '$lib/services/dashboard-data';
  import { buildRankTable, RANK_START, type RankRow, type RankScenario } from '$lib/services/emission-ranking';
  import { bankTable, efficiencyTable, missingNote, placesTable, plansTable, scenariosIn, scenarioTable, tableYears, treatiesTable, unitsTable } from '$lib/services/key-data';
  import type { ClaspEnergyRecord, Country, Kigali, MepsTimelineRecord, NcapRecord, Pledge, RefrigerantBankRecord, SubcoolRecord } from '$lib/services/dashboard-types';

  export let countries: Country[] = [];
  export let pledge: Pledge[] = [];
  export let kigali: Kigali[] = [];
  export let ncap: NcapRecord[] = [];
  export let mepsTimeline: MepsTimelineRecord[] = [];

  // Names as set by coolingToSubcool in dashboard-data.ts
  const PRODUCTS = [
    { key: '', label: 'All three', text: 'Air conditioners, refrigerators and fans in homes' },
    { key: 'Split residential air conditioners', label: 'Air conditioners', text: 'Air conditioners in homes' },
    { key: 'Domestic refrigeration', label: 'Refrigerators', text: 'Refrigerators in homes' },
    { key: 'Ceiling and portable fans', label: 'Fans', text: 'Fans in homes' },
  ];
  const HEAT = 'HEAT calculation';
  const METHOD = '/methodology/emissions-map';

  let claspEnergy: ClaspEnergyRecord[] = [];
  let subcool: SubcoolRecord[] = [];
  let bank: RefrigerantBankRecord[] = [];
  let loading = true;
  onMount(async () => {
    [{ claspEnergy, subcool }, bank] = await Promise.all([loadEmissionsHeavyData(SUPABASE_URL, SUPABASE_KEY), loadRefrigerantBankData(SUPABASE_URL, SUPABASE_KEY)]);
    loading = false;
  });

  let product = PRODUCTS[0];
  let scenario: RankScenario = 'BAU';
  let year = RANK_START;

  $: rows = subcool as unknown as RankRow[];
  $: chosen = product.key ? rows.filter((r) => r.subsector === product.key) : rows;
  $: regions = buildRankTable(chosen, countries, 'region');
  $: places = buildRankTable(chosen, countries, 'country');
  $: gaps = missingNote(rows, product.key ? product.label.toLowerCase() : '');
  $: hint = gaps && 'Some countries have no figures for one or two products. The table by country names them.';
  $: scenarios = scenariosIn(rows);
  $: years = tableYears(regions);
  $: choice = topicSlug(`${product.label}-${HEAT_SCENARIO_NAMES[scenario]}-${year}`);
  $: what = `${product.text}, ${year}, scenario “${HEAT_SCENARIO_NAMES[scenario]}”`;
  // Same fallback as MepsLevelChart
  $: timeline = mepsTimeline.length ? mepsTimeline : (mepsTimelineJson as unknown as MepsTimelineRecord[]);
  $: named = pledge.filter((p) => p.signatory === 1).length;
</script>

<section id="view-data" class="view-section active">
  <PageLanding view="data" />

  <div class="chapter-card revealed">
    <h2 data-topic="Emissions" class="sec-title">Emissions, units and electricity</h2>
    <p class="sec-body">The figures cover cooling at home only. They are calculated, not measured, and they are rough. Values after 2025 are scenarios, and values after 2050 are HEAT’s own extension. The charts are on <a href="/dashboard/emissions">Emissions</a>.</p>

    <DataTable title="Units in use, electricity and emissions by product" subtitle="World, homes, every fifth year, scenario “{HEAT_SCENARIO_NAMES.BAU}”" file="units-electricity-emissions" table={unitsTable(buildApplianceTimeseries(claspEnergy, subcool))} source={HEAT} sourceUrl={METHOD} {loading}>. Fans contain no refrigerant.</DataTable>

    <div class="kd-choice">
      <p class="kd-lead">Choose what the next three tables show</p>
      <div class="kd-pills" role="group" aria-label="Product">
        {#each PRODUCTS as p}<button type="button" class="chart-pill" class:active={product === p} aria-pressed={product === p} on:click={() => (product = p)}>{p.label}</button>{/each}
      </div>
      <div class="kd-pills" role="group" aria-label="Scenario">
        {#each scenarios as s}<button type="button" class="chart-pill" class:active={scenario === s} aria-pressed={scenario === s} on:click={() => (scenario = s)}>{HEAT_SCENARIO_NAMES[s]}</button>{/each}
      </div>
      <div class="kd-pills" role="group" aria-label="Year">
        {#each years as y}<button type="button" class="chart-pill" class:active={year === y} aria-pressed={year === y} on:click={() => (year = y)}>{y}</button>{/each}
      </div>
    </div>

    <DataTable title="World emissions by scenario" subtitle="{product.text}, all scenarios" file="scenarios-{topicSlug(product.label)}" table={scenarioTable(regions, scenarios)} source={HEAT} sourceUrl={METHOD} {loading} note="{['Refrigerators', 'Fans'].includes(product.label) ? '' : 'From 2055 the two Kigali scenarios differ by less than 1%. From 2060 the gap that remains comes almost only from air conditioners in the United States, Canada and Puerto Rico, where new units stay with R-454B and R-32 in “Agreed Kigali steps” and change to propane only in “Kigali+”. '}{hint}">. What each scenario means is explained on <a href="/dashboard/emissions">Emissions</a>.</DataTable>
    <DataTable title="Emissions by region" subtitle={what} file="regions-{choice}" table={placesTable(regions, scenario, year, 'Region')} source={HEAT} sourceUrl={METHOD} {loading} note="Turkey counts as Europe, Mexico as Latin America and Egypt as Africa, as in the chart. {hint}" />
    <DataTable title="Emissions by country" subtitle={what} file="countries-{choice}" table={placesTable(places, scenario, year, 'Country', true)} source={HEAT} sourceUrl={METHOD} {loading} note="“Uncertain” means that one of five checks found a problem; the reason stands below the word. “Published figure” means that the electricity use of the product rests on a published national figure. For all three products together, this refers to air conditioners. “Rough estimate” means that we use our formula or common values, because we found no suitable published figure. The 27 members of the European Union are counted together, as in the chart. {gaps}" />
  </div>

  <div class="chapter-card revealed">
    <h2 data-topic="Efficiency levels" class="sec-title">Efficiency levels by country</h2>
    <p class="sec-body">The national levels are converted to one scale so that they can be compared. The chart is on <a href="/dashboard/meps">Product Efficiency</a>.</p>
    <DataTable title="Minimum efficiency of air conditioners" subtitle="Seasonal efficiency (CSPF), a higher value is stricter" file="efficiency-air-conditioners" table={efficiencyTable(timeline, 'AC')} source="National standards, linked in each row. Conversion to one scale by HEAT">. China sets a second limit for units that only cool, which is shown on the chart. The value for Saudi Arabia in 2026 is from the draft of the standard.</DataTable>
    <DataTable title="Maximum electricity use of refrigerators" subtitle="Index, 100 is the reference level and a lower value is stricter" file="efficiency-refrigerators" table={efficiencyTable(timeline, 'Refrigerator')} source="National standards, linked in each row. Conversion to one scale by HEAT" />
  </div>

  <div class="chapter-card revealed">
    <h2 data-topic="Refrigerants" class="sec-title">Refrigerants in equipment</h2>
    <p class="sec-body">This table shows the refrigerant in all equipment in use, not only at home. The shares of inverter units and refrigerants in new air conditioners are shown as charts on <a href="/dashboard/meps">Product Efficiency</a> and <a href="/dashboard/kigali">Refrigerant Transition</a>.</p>
    <DataTable title="Refrigerant in equipment worldwide" subtitle="Tonnes of the six refrigerants on the chart, 2030 is a projection" file="refrigerant-bank" table={bankTable(bank)} source="COPA and GIZ, 2025" sourceUrl="https://www.copalliance.org/imglib/publications/2025-04_COPA_Global%20Banks%20ODS%20HFC_update.pdf" {loading} />
  </div>

  <div class="chapter-card revealed">
    <h2 data-topic="National plans" class="sec-title">National plans, pledge and treaty</h2>
    <p class="sec-body">The maps and the country search are on <a href="/dashboard/policy">National Plans & Commitments</a>.</p>
    <DataTable title="National cooling plans" subtitle="Countries with a plan, a draft or a strategy that covers cooling" file="national-cooling-plans" table={plansTable(ncap)} source="Climate Policy Radar and the documents linked in each row" sourceUrl="https://app.climatepolicyradar.org/search?q=national%20cooling%20action%20plan" />
    <DataTable title="Global Cooling Pledge and Kigali Amendment" subtitle="Countries and economies that have joined at least one of them, 2026" file="pledge-and-kigali" table={treatiesTable(countries, pledge, kigali)} source="Cool Coalition and UNEP Ozone Secretariat, 2026" sourceUrl="https://ozone.unep.org/all-ratifications">{#if named && named < globalCoolingPledge.signatoryCountries}. The Cool Coalition counts {globalCoolingPledge.signatoryCountries} countries in the pledge but does not name all of them. The table shows the {named} we could identify.{/if}</DataTable>
  </div>
  <p class="page-sources kd-end">All sources with their ratings are in the <a href="/dashboard/sources">Source Book</a>.</p>
</section>

<style>
  .kd-choice { margin-top: 2.25rem; padding: 1rem 1.25rem; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; }
  .kd-lead { margin: 0 0 0.75rem; font-size: 0.95rem; font-weight: 700; color: #0f172a; }
  .kd-pills { display: flex; flex-wrap: wrap; gap: 0.4rem; }
  .kd-pills + .kd-pills { margin-top: 0.6rem; }
  .kd-end { margin: 0 64px 48px !important; }
  .kd-end a { color: #0369a1; }
  @media (max-width: 768px) { .kd-end { margin: 0 20px 32px !important; } }
</style>
