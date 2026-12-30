<!--
  CountryPledgeChart.svelte
  National Plans, after a country is selected: what the pledge's 68% would mean for that country's cooling in homes.
  When the data mark the country total as uncertain, the word stands next to the title of the chart, with the reason below.
  Misread to avoid: the pledge is a shared global goal, it sets no country targets; the text says so.
  Data: HEAT calculation (COOLING_TABLE), same sum as on the Emissions page.
  Efficient appliances = best available technology and Kigali+; clean electricity = the same with a net-zero grid.
-->
<script lang="ts">
  import { OWN_CALCULATION } from '$lib/stores/design';
  import { SUPABASE_URL, SUPABASE_KEY, HEAT_SCENARIO_NAMES } from '$lib/components/shared/config';
  import CoolingChoiceChart from './CoolingChoiceChart.svelte';
  import { COOLING_TABLE, loadCountryPledgeData, type CountryPledgeData } from '$lib/services/dashboard-data';
  import { certaintyOf, type Certainty } from '$lib/services/emission-ranking';

  export let code: string;
  export let name: string;
  export let signed: boolean | null; // null: not in the pledge list

  let data: CountryPledgeData | null = null;
  let certainty: Certainty | null = null; // null: could not be loaded
  let loading = false;

  // ponytail: own small query, because loadCountryPledgeData does not pass the certainty on; drop it once it does
  const loadCertainty = async (c: string): Promise<Certainty | null> => {
    try {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/${COOLING_TABLE}?select=certainty_country_total,uncertain_reason_country_total&country_code=eq.${encodeURIComponent(c)}&year=eq.2050&limit=1`,
        { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } });
      const [row] = r.ok ? await r.json() : [];
      return row ? certaintyOf(row, false) : null;
    } catch { return null; }
  };

  async function load(c: string) {
    loading = true;
    data = null;
    const [d, k] = await Promise.all([loadCountryPledgeData(SUPABASE_URL, SUPABASE_KEY, c), loadCertainty(c)]);
    if (c !== code) return; // another country was picked meanwhile
    data = d;
    certainty = k;
    loading = false;
  }
  $: load(code);

  $: target = data ? data.start * 0.32 : 0;
  $: change = data ? Math.round((data.bau / data.start - 1) * 100) : 0;
  $: point = !data ? '' : data.bau <= target
    ? `${name}: emissions from cooling in homes would already fall by ${Math.abs(change)}% in “${HEAT_SCENARIO_NAMES.BAU}”, which is more than the 68% of the pledge. The most efficient appliances and Kigali+ would lower them further.`
    : data.best <= target
    ? `${name}: the most efficient appliances and Kigali+ would be enough to cut emissions from cooling in homes by 68%.`
    : data.clean <= target
      ? `${name}: the most efficient appliances and Kigali+ would not be enough to cut emissions from cooling in homes by 68%. Clean electricity would close the gap.`
      : `${name}: even the most efficient appliances, Kigali+ and clean electricity would not cut emissions from cooling in homes by 68%.`;
</script>

<section class="cp" aria-live="polite">
  <h3>What the pledge's 68% would mean for {name}</h3>
  <p class="cp-lead">{signed === null ? 'We have no data on whether this place has signed the Global Cooling Pledge.' : `This country has ${signed ? '' : 'not '}signed the Global Cooling Pledge.`} The pledge is a shared global goal and sets no target for single countries, so this is an illustration.</p>
  {#if data}
    <CoolingChoiceChart
      caption="Yearly emissions from air conditioners, refrigerators and fans in homes, in million tonnes of CO₂e (Mt){certainty?.label === 'uncertain' ? ', uncertain' : ''}"
      start={data.start}
      ends={[
        { gt: data.bau, name: HEAT_SCENARIO_NAMES.BAU, text: Math.abs(change) < 5 ? 'About the same as 2022' : `${Math.abs(change)}% ${change > 0 ? 'above' : 'below'} 2022` },
        { gt: data.best, name: 'Efficient appliances and Kigali+', text: 'a faster change of refrigerants than agreed' },
        { gt: data.clean, name: 'Plus clean electricity', text: 'only refrigerant emissions remain' },
      ]}
      pledgeLabel="68% below 2022"
      areas={[]}
      {point}
    >Source: {OWN_CALCULATION} with data from CLASP, Ember and national statistics. Equipment in homes only.</CoolingChoiceChart>
    {#if certainty?.label === 'uncertain'}<p class="cp-note"><strong>Uncertain:</strong> {certainty.why}.</p>{:else if !certainty}<p class="cp-note">How certain these values are could not be loaded.</p>{/if}
    {#if data.missing}<p class="cp-note">We have no data on {data.missing} for {name}, so the real values are higher.</p>{/if}
    <p class="cp-note">The pledge counts from 2022, so the change differs from the Emissions page, which starts in 2025. In “{HEAT_SCENARIO_NAMES.BAU}”, electricity gets cleaner only where a law in force requires it, as in the European Union, and the agreed Kigali steps are left out. Business as usual (UNEP) on the Strategic Summary is a different scenario: it leaves out cleaner electricity, includes the agreed Kigali steps and covers all cooling worldwide.</p>
  {:else}
    <p class="cp-lead">{loading ? 'Loading data…' : `We have no complete data on cooling in homes for ${name}.`}</p>
  {/if}
</section>

<style>
  .cp { padding: 28px 64px 8px; }
  @media (max-width: 768px) { .cp { padding: 28px 24px 8px; } }
  h3 { font-size: 1.35rem; font-weight: 900; color: #0f172a; margin: 0 0 6px; }
  .cp-note { font-size: 0.78rem; color: #64748b; line-height: 1.55; margin: 8px 0 0; }
  .cp-lead { font-size: 1rem; color: #334155; line-height: 1.6; margin: 0; }
</style>
