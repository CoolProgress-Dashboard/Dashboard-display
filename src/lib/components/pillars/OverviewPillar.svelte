<script lang="ts">
  import PageLanding from '$lib/components/shared/PageLanding.svelte';
  import CoolingChoiceChart from '$lib/components/charts/CoolingChoiceChart.svelte';
  export let active: boolean = false;

  import FourPillarFramework from '$lib/components/overview/FourPillarFramework.svelte';
  import { partners } from '$lib/data/partner-data';
  // Cool News now lives as a fixed widget in the left sidebar (see Sidebar.svelte)

  // Numbered on the opening chart: where emissions come from today, what room ACs can add, what the pledge asks for
  const KEY_FIGURES = [
    { value: '64% / 36%', split: 64, text: 'In 2022, about two thirds of cooling emissions came from electricity and one third from refrigerant leaks. Some of these gases warm the climate thousands of times more than CO₂.', source: 'UNEP Global Cooling Watch 2025' },
    { value: 'Up to 100 Gt', text: 'CO₂e that super-efficient room air conditioners alone could avoid, added up over the years to 2050.', source: 'RMI, Solving the Global Cooling Challenge. A separate study, not part of the yearly values above' },
    { value: '68% less', text: 'The Global Cooling Pledge target for 2050, compared with 2022: from 4.1 to 1.3 Gt a year. That is 5.9 Gt a year less than business as usual.', source: 'Cool Coalition; HEAT calculation with UNEP values' },
  ];
</script>

<section id="view-overview" class="view-section" class:active>
  <div class="overview-single-col">
    <!-- ═══ UNIFIED FLOWING NARRATIVE: landing and story share one panel ═══ -->
    <div class="overview-flow">
      <!-- 1 · the chart first, then the text that explains it -->
      <PageLanding view="overview">
        <CoolingChoiceChart figures={KEY_FIGURES} />
        <div class="flow-lead">
          <h2 class="sec-title" data-topic="Why it matters">Cooling is one of the most significant yet overlooked drivers of climate change.</h2>
          <p class="sec-body">As the world warms and heatwaves become more frequent and intense, more people turn to air conditioners and fans to stay safe and comfortable. India, China and Indonesia account for half of the expected growth in cooling energy demand to 2050 (IEA, 2018).</p>
          <p class="sec-body">Rising demand stresses power grids, raises the risk of outages and feeds a warming loop that drives yet more cooling demand.</p>
          <div class="flow-stats">
            <div class="flow-stat">
              <span class="flow-stat-num">~7%</span>
              <span class="flow-stat-label">of global greenhouse gas emissions came from cooling in 2022, rising to more than 10% by 2050 under business as usual</span>
              <span class="flow-stat-source">2022: HEAT calculation, 4.1 Gt (<a href="https://www.unep.org/resources/global-cooling-watch-2025" target="_blank" rel="noopener noreferrer">UNEP, 2025</a>) of 57.4 Gt (<a href="https://www.unep.org/resources/emissions-gap-report-2023" target="_blank" rel="noopener noreferrer">UNEP, 2023</a>). 2050: <a href="https://www.unep.org/en/news-and-stories/press-release/key-measures-could-slash-predicted-2050-emissions-cooling-sector" target="_blank" rel="noopener noreferrer">UNEP, 2023</a></span>
            </div>
            <div class="flow-stat-rule"></div>
            <div class="flow-stat">
              <span class="flow-stat-num">5.6 billion</span>
              <span class="flow-stat-label">air conditioners of all types expected in use by 2050, up from about 1.6 billion in 2016</span>
              <span class="flow-stat-source"><a href="https://www.iea.org/reports/the-future-of-cooling" target="_blank" rel="noopener noreferrer">IEA Future of Cooling, 2018</a></span>
            </div>
            <div class="flow-stat-rule"></div>
            <div class="flow-stat">
              <span class="flow-stat-num">1 billion+</span>
              <span class="flow-stat-label">people vulnerable to life-threatening heat without adequate cooling</span>
              <span class="flow-stat-source"><a href="https://www.seforall.org/global-cooling-access" target="_blank" rel="noopener noreferrer">SEforALL Global Cooling Access Dashboard, 2026</a></span>
            </div>
          </div>
        </div>
      </PageLanding>


      <!-- 4 · FOUR PRIORITY AREAS — light grey, borderless wrapper -->
      <div class="flow-four">
        <FourPillarFramework />
      </div>

      <!-- 5 · HOW THE PILLARS WORK TOGETHER (the five pillar cards are on the Progress page) -->
      <div class="flow-pillars">
        <!-- OV-05: Cross-pillar synergies bar -->
        <details class="page-fold">
          <summary>How progress on one pillar helps the others</summary>
          <div>
        <div class="flow-synergies">
          <div class="flow-syn-items">
            <div class="flow-syn-item">
              <div class="flow-syn-pills">
                <span class="flow-syn-pill" style="--sc:#dc2626">01</span>
                <span class="flow-syn-plus">+</span>
                <span class="flow-syn-pill" style="--sc:#d97706">02</span>
              </div>
              <p class="flow-syn-text">Higher efficiency standards cut electricity demand, directly reducing indirect emissions from the grid</p>
            </div>
            <div class="flow-syn-divider"></div>
            <div class="flow-syn-item">
              <div class="flow-syn-pills">
                <span class="flow-syn-pill" style="--sc:#dc2626">01</span>
                <span class="flow-syn-plus">+</span>
                <span class="flow-syn-pill" style="--sc:#0891b2">03</span>
              </div>
              <p class="flow-syn-text">Kigali HFC phase-down tackles direct refrigerant emissions, about a third of today's cooling emissions, which efficiency standards alone cannot address</p>
            </div>
            <div class="flow-syn-divider"></div>
            <div class="flow-syn-item">
              <div class="flow-syn-pills">
                <span class="flow-syn-pill" style="--sc:#d97706">02</span>
                <span class="flow-syn-plus">+</span>
                <span class="flow-syn-pill" style="--sc:#0891b2">03</span>
              </div>
              <p class="flow-syn-text">Combining high-efficiency appliances with low-GWP refrigerants is the fastest route to cutting 2050 cooling emissions by about two thirds (64% below business as usual, UNEP Global Cooling Watch 2025)</p>
            </div>
            <div class="flow-syn-divider"></div>
            <div class="flow-syn-item">
              <div class="flow-syn-pills">
                <span class="flow-syn-pill" style="--sc:#2D7D5A">04</span>
                <span class="flow-syn-plus">+</span>
                <span class="flow-syn-pill" style="--sc:#7c3aed">05</span>
              </div>
              <p class="flow-syn-text">Putting cooling into NDCs and national plans gives governments a framework to direct policy and finance towards access for the most heat-vulnerable populations</p>
            </div>
          </div>
        </div>
          </div>
        </details>

      </div>

    </div><!-- /overview-flow -->

    <!-- Compact Data Sources Bar -->
    <div class="partner-bar card-panel">
      <div class="partner-bar-header">
        <i class="fa-solid fa-database"></i>
        <span class="partner-bar-title">Our Data Sources</span>
      </div>
      <div class="partner-bar-logos">
        {#each partners as partner (partner.id)}
          <a
            href={partner.coolingUrl}
            target="_blank"
            rel="noopener noreferrer"
            class="partner-bar-logo"
            title={partner.fullName}
          >
            <img src={partner.logoPath} alt={partner.name} />
          </a>
        {/each}
      </div>
      <!-- Asian perspectives -->
      <p style="margin: 0.6rem 0 0; font-size: 0.75rem; color: #64748b; text-align: center;">
        Asian perspectives:
        <a href="https://aseanenergy.org/publications/roadmap-for-extreme-heat-protection-through-passive-cooling-in-asean-region" target="_blank" rel="noopener noreferrer">ASEAN Centre for Energy, Roadmap for Extreme Heat Protection Through Passive Cooling in ASEAN Region (2026)</a>
        and
        <a href="https://www.adb.org/publications/sustainable-cooling-without-warming" target="_blank" rel="noopener noreferrer">Asian Development Bank, Sustainable Cooling: How to Cool the World Without Warming the Planet</a>.
      </p>
    </div>

  </div>
</section>

<style>
  /* ─── outer layout ─────────────────────── */
  .overview-single-col {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  /* ─── unified flow container ────────────── */
  .overview-flow {
    border-radius: 12px;
    overflow: hidden;
  }

  /* ─── 1 · HERO ──────────────────────────── */
  .flow-lead { margin-top: 48px; padding-top: 40px; border-top: 1px solid rgba(0,0,0,0.12); }

  /* stats bar inside hero */
  .flow-stats {
    display: flex;
    align-items: flex-start;
    margin-top: 44px;
    padding-top: 36px;
    border-top: 1px solid rgba(0,0,0,0.12);
  }
  .flow-stat { flex: 1; padding: 0 32px; }
  .flow-stat:first-child { padding-left: 0; }
  .flow-stat:last-child  { padding-right: 0; }
  .flow-stat-rule {
    width: 1px;
    align-self: stretch;
    background: rgba(0,0,0,0.12);
    flex-shrink: 0;
  }
  .flow-stat-num {
    display: block;
    font-size: 2.6rem;
    font-weight: 900;
    color: var(--ct);
    line-height: 1;
    margin-bottom: 10px;
    letter-spacing: -0.03em;
  }
  .flow-stat-label {
    display: block;
    font-size: 0.92rem;
    color: #1e293b;
    line-height: 1.5;
  }
  .flow-stat-source {
    display: block;
    font-size: 0.75rem;
    font-weight: 500;
    color: #64748b;
    margin-top: 6px;
    line-height: 1.4;
  }
  .flow-stat-source a {
    color: #0369a1;
    text-decoration: none;
    border-bottom: 1px solid rgba(3,105,161,0.25);
    transition: border-color 0.15s;
  }
  .flow-stat-source a:hover {
    border-color: #0369a1;
  }

  /* ─── OV-05: synergies bar ───────────────── */
  .flow-synergies {
    margin-top: 20px;
    padding: 20px 24px;
    background: rgba(255,255,255,0.4);
    border: 1px solid rgba(0,0,0,0.07);
    border-radius: 12px;
  }
  .flow-syn-items {
    display: flex;
    align-items: flex-start;
    gap: 0;
  }
  .flow-syn-item {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 0 20px;
  }
  .flow-syn-item:first-child { padding-left: 0; }
  .flow-syn-item:last-child  { padding-right: 0; }
  .flow-syn-divider {
    width: 1px;
    align-self: stretch;
    background: rgba(0,0,0,0.08);
    flex-shrink: 0;
  }
  .flow-syn-pills {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .flow-syn-pill {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border-radius: 6px;
    background: color-mix(in srgb, var(--sc) 12%, #fff);
    color: var(--sc);
    font-size: 0.75rem;
    font-weight: 900;
    letter-spacing: -0.02em;
  }
  .flow-syn-plus {
    font-size: 0.9rem;
    font-weight: 700;
    color: #64748b;
  }
  .flow-syn-text {
    font-size: 0.82rem;
    font-weight: 500;
    color: #334155;
    line-height: 1.55;
    margin: 0;
  }

  /* ─── 4 · FOUR PRIORITY AREAS ───────────── */
  .flow-four {
    border-top: 1px solid rgba(0,0,0,0.06);
    background: transparent;
  }


  /* ─── 5 · HOW THE PILLARS WORK TOGETHER ──────────────────── */
  .flow-pillars {
    padding: 48px 64px;
    background: transparent;
    border-top: 1px solid rgba(0,0,0,0.06);
  }


  .partner-bar {
    width: auto;
    margin: 0 64px;
    padding: 1.5rem 2rem;
    background: rgba(255,255,255,0.5);
    border-radius: 12px;
    border: 1px solid rgba(0,0,0,0.06);
  }

  .partner-bar-header {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-bottom: 0.75rem;
  }

  .partner-bar-header > i {
    color: #3D6B6B;
    font-size: 0.9rem;
  }

  .partner-bar-title {
    font-size: 0.85rem;
    font-weight: 700;
    color: #333;
    flex: 1;
  }

  .partner-bar-logos {
    display: flex;
    align-items: center;
    gap: 1.5rem;
    flex-wrap: wrap;
    justify-content: center;
  }

  .partner-bar-logo {
    display: flex;
    align-items: center;
    justify-content: center;
    opacity: 0.6;
    transition: opacity 0.25s ease, transform 0.25s ease;
    flex-shrink: 0;
  }

  .partner-bar-logo:hover {
    opacity: 1;
    transform: translateY(-2px);
  }

  .partner-bar-logo img {
    max-width: 90px;
    max-height: 36px;
    object-fit: contain;
  }
  @media (max-width: 768px) {
    .partner-bar { margin: 0 20px; }
    .flow-stats, .flow-syn-items { display: flex; flex-direction: column; gap: 24px; }
    .flow-stat { padding: 0; }
    .flow-stat-rule { display: none; }
  }
</style>
