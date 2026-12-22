<script lang="ts">
  import PageLanding from '$lib/components/shared/PageLanding.svelte';
  import CoolingChoiceChart from '$lib/components/charts/CoolingChoiceChart.svelte';
  import { goto } from '$app/navigation';
  export let active: boolean = false;
  export let onNavigate: (pillar: string) => void = (pillar) => goto(`/dashboard/${pillar}`);

  import FourPillarFramework from '$lib/components/overview/FourPillarFramework.svelte';
  import { partners } from '$lib/data/partner-data';
  // Cool News now lives as a fixed widget in the left sidebar (see Sidebar.svelte)

  // Numbered on the opening chart: where emissions come from today, what room ACs can add, what the pledge asks for
  const KEY_FIGURES = [
    { value: '~70% / 30%', split: 70, text: 'Today, about 70% of cooling emissions come from electricity and about 30% from refrigerant leaks.', source: 'UNEP Ozone Secretariat, GCI' },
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
          <span class="flow-eyebrow">The Cooling Crisis</span>
          <h2 class="flow-hero-headline">Cooling is one of the most significant yet overlooked drivers of climate change.</h2>
          <p class="flow-hero-body">Cool Progress is a website designed to track how the world is addressing the climate impact of cooling, and where it still falls short.</p>
          <p class="flow-hero-body">As the world warms and heatwaves become more frequent and intense, more people turn to air conditioners and fans to stay safe and comfortable. The IEA expects about 3 billion more air conditioners of all types by 2050, from about 2.4 billion in use today to 5.6 billion in total, with India and Indonesia seeing the largest growth.</p>
          <p class="flow-hero-body">Most of this equipment runs on electricity from fossil-fuel power plants and leaks refrigerants with a high global warming potential (GWP). Rising demand therefore stresses power grids, raises the risk of outages, and feeds a warming loop that drives yet more cooling demand. At the same time, more than 1 billion people still lack the cooling they need to stay safe.</p>
          <div class="flow-stats">
            <div class="flow-stat">
              <span class="flow-stat-num">~7%</span>
              <span class="flow-stat-label">of global greenhouse gas emissions from cooling today, rising to ~10% by 2050 under business as usual</span>
              <span class="flow-stat-source"><a href="https://www.unep.org/resources/global-cooling-watch-2025" target="_blank" rel="noopener noreferrer">UNEP Global Cooling Watch 2025</a></span>
            </div>
            <div class="flow-stat-rule"></div>
            <div class="flow-stat">
              <span class="flow-stat-num">3 billion</span>
              <span class="flow-stat-label">more air conditioners of all types by 2050, from about 2.4 billion in use today to 5.6 billion in total</span>
              <span class="flow-stat-source"><a href="https://www.iea.org/reports/the-future-of-cooling" target="_blank" rel="noopener noreferrer">IEA Future of Cooling</a></span>
            </div>
            <div class="flow-stat-rule"></div>
            <div class="flow-stat">
              <span class="flow-stat-num">1 billion+</span>
              <span class="flow-stat-label">people vulnerable to life-threatening heat without adequate cooling</span>
              <span class="flow-stat-source"><a href="https://www.seforall.org/data-stories/chilling-prospects-2025" target="_blank" rel="noopener noreferrer">SEforALL Chilling Prospects 2025</a></span>
            </div>
          </div>
        </div>
      </PageLanding>


      <!-- 2 · EMISSION SOURCES — white, borderless -->
      <div class="flow-section">
        <span class="flow-eyebrow">Understanding the Problem</span>
        <h2 data-topic="Emission sources" class="flow-title">Where Do Cooling Emissions Come From?</h2>
        <p class="flow-sub">Addressing this crisis requires a two-pronged approach to eliminate cooling-related emissions.</p>
        <div class="flow-emission-cols">
          <div class="flow-emission-col" style="--ec:#d97706; --ecbg:rgba(217,119,6,0.08)">
            <div class="flow-ec-icon"><i class="fa-solid fa-plug-circle-bolt"></i></div>
            <div>
              <h3 class="flow-ec-name">Indirect Emissions</h3>
              <p class="flow-ec-desc">Power plants generating electricity to run air conditioners and refrigeration equipment worldwide.</p>
            </div>
          </div>
          <div class="flow-emission-plus">+</div>
          <div class="flow-emission-col" style="--ec:#0d9488; --ecbg:rgba(13,148,136,0.08)">
            <div class="flow-ec-icon"><i class="fa-solid fa-wind"></i></div>
            <div>
              <h3 class="flow-ec-name">Direct Emissions</h3>
              <p class="flow-ec-desc">Leakage of F-gas refrigerants such as HFCs from cooling appliances. These gases can be up to thousands of times more warming than CO₂ (R-410A, the most common AC refrigerant, about 2,100 times over 100 years).</p>
            </div>
          </div>
        </div>
      </div>

      <!-- 3 · OPPORTUNITY — dark green, full bleed -->
      <div class="flow-opportunity">
        <div class="flow-opp-top">
          <div class="flow-opp-left">
            <span class="flow-eyebrow">The Opportunity</span>
            <h2 data-topic="The opportunity" class="flow-opp-title">Super-efficient, climate-friendly room air conditioners alone could prevent up to <em>100 gigatons</em> of CO₂e by 2050.</h2>
          </div>
          <div class="flow-opp-right">
            <div class="flow-opp-stat">
              <span class="flow-opp-num">Up to 100 Gt</span>
              <span class="flow-opp-numlab">CO₂e avoided cumulatively to 2050 from super-efficient room ACs (RMI)</span>
              <a class="flow-opp-source" href="https://rmi.org/wp-content/uploads/2018/11/Global_Cooling_Challenge_Report_2018.pdf" target="_blank" rel="noopener noreferrer">Rocky Mountain Institute, Solving the Global Cooling Challenge (2018)</a>
            </div>
          </div>
        </div>
        <p class="flow-opp-body">By moving to energy-efficient technology and climate-friendly refrigerants, we can:</p>
        <div class="flow-opp-benefits">
          <div class="flow-opp-benefit"><i class="fa-solid fa-chart-line"></i><span>Cut 2050 cooling emissions by <strong>64%</strong> below business as usual through passive cooling, efficiency and refrigerant transition, or by <strong>97%</strong> with rapid power-sector decarbonisation<a class="flow-benefit-src" href="https://www.unep.org/resources/global-cooling-watch-2025" target="_blank" rel="noopener noreferrer">UNEP Global Cooling Watch 2025</a></span></div>

          <div class="flow-opp-benefit"><i class="fa-solid fa-bolt-lightning"></i><span>Relieve grid stress and reduce the frequency of power outages</span></div>
          <div class="flow-opp-benefit"><i class="fa-solid fa-leaf"></i><span>Avoid the need for costly new power generation infrastructure</span></div>
          <div class="flow-opp-benefit"><i class="fa-solid fa-snowflake"></i><span>Avoid <strong>up to 0.5°C</strong> of warming by 2100 by phasing down HFCs under the Kigali Amendment<a class="flow-benefit-src" href="https://ozone.unep.org/kigali-amendment-overview" target="_blank" rel="noopener noreferrer">UNEP, Kigali Amendment Overview</a></span></div>
          <div class="flow-opp-benefit"><i class="fa-solid fa-heart-pulse"></i><span>Protect public health by drastically reducing heat-related illnesses and deaths</span></div>
          <div class="flow-opp-benefit"><i class="fa-solid fa-wheat-awn"></i><span>Secure food and medicine cold chains for the world's most vulnerable communities<a class="flow-benefit-src" href="https://www.seforall.org/data-stories/chilling-prospects-2025" target="_blank" rel="noopener noreferrer">SEforALL, Chilling Prospects 2025</a></span></div>
        </div>
      </div>

      <!-- 4 · FOUR PRIORITY AREAS — light grey, borderless wrapper -->
      <div class="flow-four">
        <FourPillarFramework />
      </div>

      <!-- 5 · BRIDGE — full-width two-col -->
      <div class="flow-bridge">
        <div class="flow-bridge-left">
          <i class="fa-solid fa-chart-line flow-bridge-icon"></i>
          <strong class="flow-bridge-heading">Explore the data behind each priority area</strong>
        </div>
        <p class="flow-bridge-body">The CoolProgress Dashboard tracks real-world progress across five dedicated pillars. Select any pillar below to dive in.</p>
      </div>

      <!-- 6 · FIVE PILLARS — white, borderless, interactive strip -->
      <div class="flow-pillars">
        <div class="flow-pillars-header">
          <div class="flow-pillars-header-left">
            <span class="flow-eyebrow">The CoolProgress Dashboard</span>
            <h2 data-topic="Five pillars" class="flow-pillars-title">Track Progress Across Five Pillars</h2>
          </div>
          <p class="flow-pillars-sub">Explore real-world data on where the world stands on emissions, efficiency, refrigerant transitions, access to cooling, and plans and commitments, and what needs to happen next.</p>
        </div>
        <div class="dp-strip">
          <button class="dp-item" type="button" on:click={() => onNavigate('emissions')} style="--dp-color:#dc2626;--dp-bg:#fff5f5">
            <div class="dp-item-top">
              <div class="dp-item-icon"><i class="fa-solid fa-smog"></i></div>
              <div class="dp-item-num">01</div>
            </div>
            <h3 class="dp-item-label">Emissions</h3>
            <p class="dp-item-desc">Track indirect and direct GHG emissions from cooling appliances across scenarios, regions, and appliance types through 2050.</p>
            <span class="dp-item-cta">Explore <i class="fa-solid fa-arrow-right"></i></span>
          </button>
          <div class="dp-divider"></div>
          <button class="dp-item" type="button" on:click={() => onNavigate('meps')} style="--dp-color:#d97706;--dp-bg:#fffbeb">
            <div class="dp-item-top">
              <div class="dp-item-icon"><i class="fa-solid fa-bolt"></i></div>
              <div class="dp-item-num">02</div>
            </div>
            <h3 class="dp-item-label">Product Efficiency</h3>
            <p class="dp-item-desc">Monitor minimum energy performance standards (MEPS) adoption globally for household room ACs, refrigerators and fans: who has standards, how stringent they are, and where the biggest gaps remain.</p>
            <span class="dp-item-cta">Explore <i class="fa-solid fa-arrow-right"></i></span>
          </button>
          <div class="dp-divider"></div>
          <button class="dp-item" type="button" on:click={() => onNavigate('kigali')} style="--dp-color:#0891b2;--dp-bg:#f0f9ff">
            <div class="dp-item-top">
              <div class="dp-item-icon"><i class="fa-solid fa-flask"></i></div>
              <div class="dp-item-num">03</div>
            </div>
            <h3 class="dp-item-label">Refrigerant Transition</h3>
            <p class="dp-item-desc">Follow the Kigali Amendment phase-down schedule, ratification status, and the global shift to lower-GWP refrigerants.</p>
            <span class="dp-item-cta">Explore <i class="fa-solid fa-arrow-right"></i></span>
          </button>
          <div class="dp-divider"></div>
          <button class="dp-item" type="button" on:click={() => onNavigate('access')} style="--dp-color:#2D7D5A;--dp-bg:#f0fdf4">
            <div class="dp-item-top">
              <div class="dp-item-icon"><i class="fa-solid fa-people-roof"></i></div>
              <div class="dp-item-num">04</div>
            </div>
            <h3 class="dp-item-label">Access &amp; Vulnerability</h3>
            <p class="dp-item-desc">Map the more than 1 billion people at risk from life-threatening heat, broken down by region, income group, and risk level.</p>
            <span class="dp-item-cta">Explore <i class="fa-solid fa-arrow-right"></i></span>
          </button>
          <div class="dp-divider"></div>
          <button class="dp-item" type="button" on:click={() => onNavigate('policy')} style="--dp-color:#7c3aed;--dp-bg:#faf5ff">
            <div class="dp-item-top">
              <div class="dp-item-icon"><i class="fa-solid fa-scale-balanced"></i></div>
              <div class="dp-item-num">05</div>
            </div>
            <h3 class="dp-item-label">National Plans & Commitments</h3>
            <p class="dp-item-desc">Track the Global Cooling Pledge, cooling in Nationally Determined Contributions (NDCs), Kigali Implementation Plans, and National Cooling Action Plans.</p>
            <span class="dp-item-cta">Explore <i class="fa-solid fa-arrow-right"></i></span>
          </button>
        </div>

        <!-- OV-05: Cross-pillar synergies bar -->
        <div class="flow-synergies">
          <div class="flow-syn-header">
            <i class="fa-solid fa-arrows-turn-to-dots"></i>
            <span>Pillars work together: progress on one accelerates the others</span>
          </div>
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
      <p style="margin: 0.6rem 0 0; font-size: 0.72rem; color: #64748b; text-align: center;">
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
    border-radius: 16px;
    overflow: hidden;
  }

  /* ─── shared typography ─────────────────── */
  .flow-eyebrow {
    display: inline-block;
    font-size: 0.85rem;
    font-weight: 800;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #0369a1;
    margin-bottom: 12px;
  }
  .flow-title {
    font-size: 2.2rem;
    font-weight: 900;
    color: #0f172a;
    margin: 0 0 16px;
    line-height: 1.15;
    letter-spacing: -0.025em;
  }
  .flow-sub {
    font-size: 0.92rem;
    font-weight: 500;
    color: #334155;
    margin: 0;
    line-height: 1.65;
  }

  /* ─── 1 · HERO ──────────────────────────── */
  .flow-lead { margin-top: 48px; padding-top: 40px; border-top: 1px solid rgba(0,0,0,0.12); }
  .flow-hero-headline {
    font-size: 1.9rem;
    font-weight: 900;
    color: #0f172a;
    line-height: 1.2;
    margin: 0 0 20px;
    letter-spacing: -0.02em;
  }
  .flow-hero-body {
    font-size: 1rem;
    font-weight: 500;
    color: #1e293b;
    line-height: 1.8;
    margin: 0 0 14px;
  }
  .flow-hero-body:last-of-type { margin-bottom: 0; }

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
    font-size: 2.8rem;
    font-weight: 900;
    color: #0c2d5e;
    line-height: 1;
    margin-bottom: 10px;
    letter-spacing: -0.02em;
  }
  .flow-stat-label {
    display: block;
    font-size: 0.82rem;
    font-weight: 600;
    color: #334155;
    line-height: 1.55;
  }
  .flow-stat-source {
    display: block;
    font-size: 0.68rem;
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
    border-radius: 10px;
  }
  .flow-syn-header {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 16px;
    font-size: 0.78rem;
    font-weight: 700;
    color: #475569;
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }
  .flow-syn-header i { color: #0369a1; font-size: 0.8rem; }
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
    font-size: 0.72rem;
    font-weight: 900;
    letter-spacing: -0.02em;
  }
  .flow-syn-plus {
    font-size: 0.9rem;
    font-weight: 700;
    color: #94a3b8;
  }
  .flow-syn-text {
    font-size: 0.82rem;
    font-weight: 500;
    color: #334155;
    line-height: 1.55;
    margin: 0;
  }

  /* ─── 2 · EMISSION SOURCES ──────────────── */
  .flow-section {
    padding: 56px 64px;
    border-top: 1px solid rgba(0,0,0,0.06);
    background: transparent;
  }
  .flow-emission-cols {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    gap: 48px;
    align-items: start;
    margin-top: 40px;
  }
  .flow-emission-col {
    display: flex;
    flex-direction: row;
    gap: 20px;
    align-items: flex-start;
  }
  .flow-ec-icon {
    width: 68px; height: 68px;
    border-radius: 16px;
    background: var(--ecbg);
    color: var(--ec);
    display: flex; align-items: center; justify-content: center;
    font-size: 1.7rem;
    flex-shrink: 0;
  }
  .flow-ec-name {
    font-size: 1.15rem;
    font-weight: 800;
    color: #0f172a;
    margin: 0 0 10px;
  }
  .flow-ec-desc {
    font-size: 0.92rem;
    font-weight: 500;
    color: #1e293b;
    line-height: 1.7;
    margin: 0;
  }
  .flow-emission-plus {
    font-size: 2.2rem;
    font-weight: 900;
    color: #94a3b8;
    align-self: center;
    padding-top: 0;
    line-height: 1;
  }

  /* ─── 3 · OPPORTUNITY ───────────────────── */
  .flow-opportunity {
    background: transparent;
    padding: 60px 64px;
    border-top: 1px solid rgba(0,0,0,0.06);
  }
  .flow-opp-top {
    display: grid;
    grid-template-columns: 2fr 1fr;
    gap: 48px;
    align-items: start;
    margin-bottom: 32px;
  }
  .flow-opp-title {
    font-size: 1.6rem;
    font-weight: 900;
    color: #0c2d5e;
    line-height: 1.3;
    margin: 0 0 20px;
    letter-spacing: -0.02em;
  }
  .flow-opp-title em { font-style: normal; color: #1d4ed8; }
  .flow-opp-body {
    font-size: 0.95rem;
    font-weight: 500;
    color: #1e293b;
    line-height: 1.78;
    margin: 0;
  }
  .flow-opp-stat {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .flow-opp-num {
    font-size: 3.6rem;
    font-weight: 900;
    color: #1d4ed8;
    line-height: 1;
    letter-spacing: -0.03em;
  }
  .flow-opp-numlab {
    font-size: 0.82rem;
    font-weight: 600;
    color: #334155;
    margin-top: 4px;
  }
  .flow-opp-source {
    display: block;
    font-size: 0.65rem;
    font-weight: 500;
    color: #64748b;
    margin-top: 8px;
    text-decoration: none;
    line-height: 1.4;
    transition: color 0.15s;
  }
  .flow-opp-source:hover {
    color: #0369a1;
  }


  .flow-opp-benefits { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px 32px; margin-top: 24px; }
  .flow-benefit-src {
    display: block;
    font-size: 0.67rem;
    font-weight: 500;
    color: #94a3b8;
    text-decoration: none;
    margin-top: 3px;
    transition: color 0.15s;
  }
  .flow-benefit-src::before { content: '↳ '; }
  .flow-benefit-src:hover { color: #0369a1; }
  .flow-opp-benefit {
    display: flex; align-items: flex-start; gap: 12px;
    font-size: 0.92rem; font-weight: 500; color: #1e293b; line-height: 1.6;
  }
  .flow-opp-benefit i { color: #1d4ed8; font-size: 0.95rem; margin-top: 3px; flex-shrink: 0; }

  /* ─── 4 · FOUR PRIORITY AREAS ───────────── */
  .flow-four {
    border-top: 1px solid rgba(0,0,0,0.06);
    background: transparent;
  }

  /* ─── 5 · BRIDGE ────────────────────────── */
  .flow-bridge {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 40px;
    align-items: center;
    padding: 40px 64px;
    background: transparent;
    border-top: 1px solid rgba(0,0,0,0.06);
  }
  .flow-bridge-left {
    display: flex;
    align-items: center;
    gap: 16px;
  }
  .flow-bridge-icon {
    font-size: 1.6rem;
    color: #0369a1;
    flex-shrink: 0;
  }
  .flow-bridge-heading {
    font-size: 1.25rem;
    font-weight: 900;
    color: #0c2d5e;
    line-height: 1.3;
    letter-spacing: -0.01em;
  }
  .flow-bridge-body {
    font-size: 0.98rem;
    font-weight: 500;
    color: #1e293b;
    line-height: 1.7;
    margin: 0;
  }

  /* ─── 6 · FIVE PILLARS ──────────────────── */
  .flow-pillars {
    padding: 44px 64px 52px;
    background: transparent;
    border-top: 1px solid rgba(0,0,0,0.06);
  }
  .flow-pillars-header {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 40px;
    align-items: center;
    margin-bottom: 32px;
  }
  .flow-pillars-header-left { display: flex; flex-direction: column; }
  .flow-pillars-title {
    font-size: 1.75rem;
    font-weight: 900;
    color: #0f172a;
    margin: 6px 0 0;
    line-height: 1.2;
    letter-spacing: -0.02em;
  }
  .flow-pillars-sub {
    font-size: 1rem;
    font-weight: 500;
    color: #1e293b;
    line-height: 1.7;
    margin: 0;
  }

  .dp-strip {
    display: flex;
    align-items: stretch;
    border: 1px solid rgba(0,0,0,0.08);
    border-radius: 12px;
    overflow: hidden;
    background: rgba(255,255,255,0.55);
  }
  .dp-item {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 28px 22px 24px;
    background: transparent;
    border: none;
    cursor: pointer;
    text-align: left;
    font-family: inherit;
    transition: background 0.2s ease;
    position: relative;
    outline: none;
  }
  .dp-item::before {
    content: '';
    position: absolute;
    top: 0; left: 0; right: 0;
    height: 3px;
    background: var(--dp-color);
    opacity: 0;
    transition: opacity 0.2s ease;
  }
  .dp-item:hover { background: var(--dp-bg); }
  .dp-item:hover::before { opacity: 1; }
  .dp-divider {
    width: 1px;
    background: rgba(0,0,0,0.07);
    flex-shrink: 0;
    align-self: stretch;
  }
  .dp-item-icon {
    width: 52px; height: 52px;
    border-radius: 50%;
    background: color-mix(in srgb, var(--dp-color) 10%, #fff);
    display: flex; align-items: center; justify-content: center;
    font-size: 1.3rem;
    color: var(--dp-color);
    flex-shrink: 0;
    transition: background 0.2s ease;
  }
  .dp-item:hover .dp-item-icon {
    background: color-mix(in srgb, var(--dp-color) 18%, #fff);
  }
  .dp-item-top {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 4px;
  }
  .dp-item-num {
    font-size: 2.6rem;
    font-weight: 900;
    letter-spacing: -0.03em;
    color: var(--dp-color);
    opacity: 0.55;
    line-height: 1;
  }
  .dp-item-label {
    font-size: 1.1rem;
    font-weight: 800;
    color: #0f172a;
    margin: 0;
    line-height: 1.3;
  }
  .dp-item-desc {
    font-size: 0.9rem;
    font-weight: 500;
    color: #1e293b;
    line-height: 1.65;
    margin: 0;
    flex: 1;
  }
  .dp-item-cta {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 0.78rem;
    font-weight: 700;
    color: var(--dp-color);
    margin-top: 6px;
    transition: gap 0.15s ease;
  }
  .dp-item:hover .dp-item-cta { gap: 8px; }
  .dp-item-cta i { font-size: 0.65rem; }

  .partner-bar {
    width: auto;
    margin: 0 64px;
    padding: 1.5rem 2rem;
    background: rgba(255,255,255,0.5);
    border-radius: 16px;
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

  .partner-bar-cta {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    font-size: 0.72rem;
    font-weight: 700;
    color: #3D6B6B;
    background: rgba(61, 107, 107, 0.06);
    border: 1px solid rgba(61, 107, 107, 0.15);
    border-radius: 999px;
    padding: 0.35rem 0.75rem;
    cursor: pointer;
    transition: all 0.2s ease;
    font-family: inherit;
  }

  .partner-bar-cta:hover {
    background: #3D6B6B;
    color: #fff;
    border-color: #3D6B6B;
  }

  .partner-bar-cta i {
    font-size: 0.6rem;
    transition: transform 0.2s ease;
  }

  .partner-bar-cta:hover i {
    transform: translateX(2px);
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
  @media (max-width: 768px) { .partner-bar { margin: 0 20px; } }
</style>
