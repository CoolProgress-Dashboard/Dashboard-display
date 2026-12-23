<script lang="ts">
  import PageLanding from '$lib/components/shared/PageLanding.svelte';
  import CoolingStepsChart from '$lib/components/charts/CoolingStepsChart.svelte';
  import ActionAreas from '$lib/components/overview/ActionAreas.svelte';
  import { mt } from '$lib/components/shared/config';
  import { COOLING_BAU, COOLING_STEPS, afterStep } from '$lib/data/cooling-steps';
  import { partners } from '$lib/data/partner-data';
  export let active: boolean = false;
  const GCW = 'https://www.unep.org/resources/global-cooling-watch-2025';
  const end = afterStep(COOLING_STEPS.length - 1);
</script>

<section id="view-overview" class="view-section" class:active>
  <PageLanding view="overview">
    <div class="open-steps">
      <div class="chart-title" role="heading" aria-level="2">Five steps could cut cooling emissions in 2050 from {mt(COOLING_BAU)} to {mt(end)} Gt</div>
      <p class="chart-subtitle">Yearly emissions from all cooling worldwide in billion tonnes of CO₂e (Gt), and change since 2022. Light blue: cuts by cooling steps. Green: cut by cleaner power supply. Dark blue: what remains. The values for 2050 are projections.</p>
      <CoolingStepsChart />
      <p class="sec-body open-point">Steps 1 to 4 still leave emissions at twice the pledge target. It takes clean electricity as well to bring them below it.</p>
      <p class="chart-source">Source: <a href={GCW} target="_blank" rel="noopener noreferrer">UNEP Global Cooling Watch 2025</a>, Figure 4-8. HEAT calculated the percentages, the pledge target in Gt and the sum of UNEP's three steps for clean electricity (0.9, 0.4 and 1.1 Gt). Business as usual means no extra effort on cooling, and cleaner power grids are not yet counted. Progress and National Plans show 6.1 Gt for 2050. That figure comes from a different study by the Cool Coalition. <a href="/dashboard/policy">National Plans</a> explains the difference.</p>
    </div>
  </PageLanding>

  <div class="chapter-card revealed">
    <h2 class="sec-title" data-topic="Actions and funding">It takes all five steps to come close to zero, and building rules cannot wait.</h2>
    <p class="sec-body">Passive cooling is the largest of the four cooling steps, and buildings stay in use for decades and are costly to change later. Clean electricity cuts even more, but about 0.9&nbsp;Gt of this is expected anyway, because power grids are already becoming cleaner (<a href={GCW} target="_blank" rel="noopener noreferrer">UNEP, 2025</a>).</p>
    <p class="sec-body">The four cooling steps also save money. Added up over the years to 2050, users could pay US$17 trillion less for electricity than under business as usual, and US$13 to 26 trillion less would be needed for power plants and grids (<a href={GCW} target="_blank" rel="noopener noreferrer">UNEP, 2025</a>, projections).</p>
    <ActionAreas />
    <p class="chart-source">What is most urgent, who must act and what funding can do: HEAT assessment. Some figures differ from other pages. Step 1: National Plans counts 30 pledge countries, because it includes all building rules that support passive cooling. Step 3: Product Efficiency shows three times, an older IEA comparison from 2018. Step 4: the plans approved in June 2026 are not yet included.</p>
    <details class="page-fold">
      <summary>What business as usual includes and what it leaves out</summary>
      <div>
        <p class="sec-body">The 7.2 Gt for 2050 already include two cuts: 1.1 Gt from the agreed steps of the Kigali Amendment and 2.2 Gt from the usual progress in efficiency. Steps 3 and 4 show only what comes on top, and this is why the refrigerant step looks small.</p>
        <p class="sec-body">Clean electricity is different. Power grids are already becoming cleaner. After steps 1 to 4, this alone cuts about 0.9 Gt. The 7.2 Gt do not include it. The other 1.5 Gt needs faster action.</p>
        <p class="chart-source">Source: UNEP Global Cooling Watch 2025, Figure 4-8, projections for 2050.</p>
      </div>
    </details>
  </div>

  <div class="chapter-card revealed">
    <h2 class="sec-title" data-topic="Who must benefit">Cooling must also reach the people who lack it.</h2>
    <p class="sec-body">The five steps keep emissions low while more people get cooling. Access is a goal and not an emission cut, so the chart does not show it.</p>
    <ul class="plain-cols">
      <li><h3>At high risk today</h3><p class="big">1.09 billion</p><p>These people are the poorest in the villages and cities of 77 countries. They cannot afford or reach the cooling they need. <a href="/dashboard/access">Access &amp; Vulnerability</a> shows where they live.</p><span class="col-source"><a href="https://www.seforall.org/global-cooling-access" target="_blank" rel="noopener noreferrer">SEforALL, 2026</a>, for 2025</span></li>
      <li><h3>Without enough cooling in 2050</h3><p class="big">About 3 billion</p><p>Under business as usual, this many people in hot climates could not afford enough cooling at home. This is a wider group than those at high risk today. Steps 1 to 4 would protect three billion more people from extreme heat than business as usual.</p><span class="col-source"><a href={GCW} target="_blank" rel="noopener noreferrer">UNEP, 2025</a>, projection</span></li>
      <li><h3>Cost of closing today's gap</h3><p class="big">US$400 to 800 billion</p><p>The estimate covers households and small businesses in developing countries. To close this gap, IFC and UNEP recommend that public and low-interest money goes first to solutions for people who cannot afford cooling.</p><span class="col-source"><a href="https://www.ifc.org/content/dam/ifc/doc/2024/cooler-finance-report.pdf" target="_blank" rel="noopener noreferrer">IFC and UNEP, 2024</a>, without future demand and cold storage in rural areas</span></li>
    </ul>
  </div>

  <div class="chapter-card revealed">
    <div class="chart-title" role="heading" aria-level="2">Data sources of the dashboard</div>
    <div class="logos">
      {#each partners as partner (partner.id)}
        <a href={partner.coolingUrl} target="_blank" rel="noopener noreferrer" title={partner.fullName}><img src={partner.logoPath} alt={partner.name} /></a>
      {/each}
    </div>
    <p class="chart-source">This page also uses data from Ember, the International Finance Corporation (IFC) and the Multilateral Fund. Two reports look at cooling in Asia: <a href="https://aseanenergy.org/publications/roadmap-for-extreme-heat-protection-through-passive-cooling-in-asean-region" target="_blank" rel="noopener noreferrer">Roadmap for Extreme Heat Protection Through Passive Cooling in ASEAN Region</a> (ASEAN Centre for Energy, 2026) and <a href="https://www.adb.org/publications/sustainable-cooling-without-warming" target="_blank" rel="noopener noreferrer">Sustainable Cooling: How to Cool the World Without Warming the Planet</a> (Asian Development Bank Institute, 2024).</p>
  </div>
</section>

<style>
  .open-steps { margin-top: 28px; }
  .open-point { margin: 0; }
  .big { font-size: 1.7rem; font-weight: 900; letter-spacing: -0.03em; line-height: 1.2; color: var(--ct); margin: 0 0 0.5rem; white-space: nowrap; }
  .chart-source a, .col-source a, .sec-body a, .plain-cols p a { padding: 4px 0; }
  .logos { display: flex; flex-wrap: wrap; gap: 12px; margin: 0.8rem 0 1rem; }
  .logos a { flex: 1 0 15%; display: grid; place-items: center; height: 64px; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; }
  .logos img { max-width: 90px; max-height: 36px; object-fit: contain; }
  @media (max-width: 768px) { .logos a { flex-basis: 30%; } }
</style>
