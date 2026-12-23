<!--
  CountryPledgeChart.svelte
  National Plans, after a country is selected: what the pledge's 68% would mean for that country's household cooling.
  Misread to avoid: the pledge is a shared global goal, it sets no country targets; the text says so.
  Data: HEAT calculation (cooling_emissions_v2), same sum as on the Emissions page.
  Best equipment = best available technology and Kigali+; clean electricity = the same with a net-zero grid.
-->
<script lang="ts">
  import { SUPABASE_URL, SUPABASE_KEY } from '$lib/components/shared/config';
  import CoolingChoiceChart from './CoolingChoiceChart.svelte';
  import { loadCountryPledgeData, type CountryPledgeData } from '$lib/services/dashboard-data';

  export let code: string;
  export let name: string;
  export let signed: boolean;

  let data: CountryPledgeData | null = null;
  let loading = false;

  async function load(c: string) {
    loading = true;
    data = null;
    const d = await loadCountryPledgeData(SUPABASE_URL, SUPABASE_KEY, c);
    if (c !== code) return; // another country was picked meanwhile
    data = d;
    loading = false;
  }
  $: load(code);

  $: target = data ? data.start * 0.32 : 0;
  $: change = data ? Math.round((data.bau / data.start - 1) * 100) : 0;
  $: point = !data ? '' : data.best <= target
    ? `${name}: the best equipment and a faster refrigerant switch would be enough to cut household cooling emissions by 68%.`
    : data.clean <= target
      ? `${name}: the best equipment and a faster refrigerant switch would not be enough to cut household cooling emissions by 68%. Clean electricity would close the gap.`
      : `${name}: even the best equipment, a faster refrigerant switch and clean electricity would not cut household cooling emissions by 68%.`;
</script>

<section class="cp" aria-live="polite">
  <h3>What the pledge's 68% would mean for {name}</h3>
  <p class="cp-lead">This country has {signed ? '' : 'not '}signed the Global Cooling Pledge. The pledge is a shared global goal and sets no target for single countries, so this is an illustration.</p>
  {#if data}
    <CoolingChoiceChart
      caption="Yearly emissions from household air conditioners, fridges and fans, in million tonnes of CO₂e (Mt)"
      start={data.start}
      ends={[
        { gt: data.bau, name: 'Business as usual', text: Math.abs(change) < 5 ? 'About the same as 2022' : `${Math.abs(change)}% ${change > 0 ? 'above' : 'below'} 2022` },
        { gt: data.best, name: 'Best equipment', text: 'and a faster refrigerant switch' },
        { gt: data.clean, name: 'Plus clean electricity', text: 'only refrigerant leaks remain' },
      ]}
      pledgeLabel="68% below 2022"
      areas={[]}
      {point}
    >Source: HEAT calculation with data from CLASP, the Green Cooling Initiative, the IEA and national statistics. Household equipment only.</CoolingChoiceChart>
  {:else}
    <p class="cp-lead">{loading ? 'Loading data…' : `We have no complete household data for ${name}.`}</p>
  {/if}
</section>

<style>
  .cp { padding: 28px 64px 8px; }
  @media (max-width: 768px) { .cp { padding: 28px 24px 8px; } }
  h3 { font-size: 1.35rem; font-weight: 900; color: #0f172a; margin: 0 0 6px; }
  .cp-lead { font-size: 1rem; color: #334155; line-height: 1.6; margin: 0; }
</style>
