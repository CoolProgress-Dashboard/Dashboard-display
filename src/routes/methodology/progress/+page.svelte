<script lang="ts">
  // Progress page methodology, publicly accessible
</script>

<svelte:head>
  <title>Progress: Methodology | CoolProgress</title>
  <meta name="description" content="How the CoolProgress Progress page tracks the inverter share and average refrigerant GWP of new household split air conditioners from JRAIA data, and what the global figures cover." />
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" />
</svelte:head>

<div class="methodology-page">
  <header class="meth-header">
    <div class="nav-row">
      <a href="/dashboard/progress" class="back-link"><i class="fa-solid fa-arrow-left"></i> Back to Progress</a>
    </div>
    <h1>Progress: Data Methodology</h1>
    <p class="meth-subtitle">
      How CoolProgress measures observed change in the household split air conditioner market:
      the share of inverter units and the average climate impact of the refrigerants used. The charts are on the
      <a href="/dashboard/meps#topic=inverter-share">Product Efficiency</a> and <a href="/dashboard/kigali#topic=refrigerant-gwp">Refrigerant Transition</a> pages.
    </p>
    <div class="meth-badge">
      <i class="fa-solid fa-circle-check"></i> Last updated: December 2026
    </div>
  </header>

  <section class="meth-section" id="overview">
    <h2><i class="fa-solid fa-gauge-high"></i> What the Charts Show</h2>
    <ul class="limit-list">
      <li><strong>Inverter share:</strong> the percentage of new household split ACs sold in a year that are inverter (variable-speed) units.</li>
      <li><strong>Average refrigerant GWP:</strong> the average 100-year global warming potential (GWP100) of the refrigerants used in those new units, using IPCC AR6 values.</li>
    </ul>
  </section>

  <section class="meth-section" id="sources">
    <h2><i class="fa-solid fa-database"></i> Data Source</h2>
    <div class="source-block">
      <div class="source-header">
        <div>
          <h3>JRAIA, Estimates of World Air Conditioner Demand</h3>
          <a href="https://www.jraia.or.jp/english/" target="_blank" rel="noopener noreferrer">
            jraia.or.jp <i class="fa-solid fa-arrow-up-right-from-square"></i>
          </a>
        </div>
      </div>
      <p>
        The Japan Refrigeration and Air Conditioning Industry Association publishes yearly estimates of room
        air conditioner (RAC split-type) demand by region, with the inverter rate and the refrigerant used by type.
        These are industry estimates, not government statistics. The latest year shown is 2025.
      </p>
    </div>
  </section>

  <section class="meth-section" id="calculation">
    <h2><i class="fa-solid fa-calculator"></i> How Values Are Calculated</h2>
    <ol class="limit-list">
      <li><strong>Regions:</strong> each JRAIA region is shown on its own. Where the page lists them, they follow the emissions of home air conditioners in use in 2025, largest first. This order does not rank their progress. The emissions are a HEAT calculation of electricity and refrigerants together (<a href="/methodology/emissions-map">method</a>). Countries belong to the regions named in JRAIA's demand report of August 2026; HEAT assigned those it does not name. The value for the Middle East is too low, because central cooling of whole buildings is missing in the Gulf states.</li>
      <li><strong>Global view:</strong> the same 6 regions are used every year so years are compared like for like. Regional values are weighted by JRAIA's demand for single split units, the same product the shares describe (editions 2019, 2024 and 2026; Japan: total, because JRAIA gives no breakdown). The regions cover about 90% of JRAIA's world demand for split units in 2024. For 2025, the weight is the demand for all household units, which gives almost the same result. North America is left out, because JRAIA has not published its 2025 shares.</li>
      <li><strong>Refrigerant GWP:</strong> JRAIA reports refrigerant classes, not individual gases. Each class is mapped to a representative GWP100 using IPCC AR6 values (A2L as R-32 = 771, other HFCs as R-410A = 2,256, HCFCs as R-22 = 1,960) and the shares are averaged. Note: Kigali Amendment legal baselines and schedules use IPCC AR4 GWP100 (R-32 = 675, R-410A = 2,088, R-454B = 466 AR4 / 531 AR6).</li>
      <li><strong>Years shown:</strong> 2017, 2021 and 2025. For North America the latest year is 2024. JRAIA published nothing for 2018 to 2020. Arrows run from the first to the last bar.</li>
      <li><strong>Inverter share in China:</strong> the charts show JRAIA's published values, which fall after 2023. Chinese sources reported 95% or more in 2023 and 2024; we found no newer figure from them. With 95% for China, the world average for 2025 would be about 5 points higher.</li>
      <li><strong>USA:</strong> the share of units sold comes from the distributors' association HARDI (central ducted systems). The split between R-454B and R-32 comes from the ENERGY STAR product list and counts models, not sales.</li>
      <li><strong>Average GWP in 2017:</strong> JRAIA does not separate R-32 from R-410A in that year, so the 2017 bars are a HEAT estimate, marked with an asterisk. All units in Japan count as R-32, and we assume 2.5 million R-32 units elsewhere, of which 2 million in Asia. JARN put all R-32 units ever sold outside Japan at 4 to 5 million in March 2017. With 0 to 5 million units a year, the global average would lie between about 1,920 and 2,025.</li>
    </ol>
  </section>

  <section class="meth-section" id="limitations">
    <h2><i class="fa-solid fa-triangle-exclamation"></i> Coverage & Known Limitations</h2>
    <ul class="limit-list">
      <li><strong>Not world coverage:</strong> JRAIA does not publish every region (for example Africa and much of Latin America). The page states the share of JRAIA's world demand for split units that the regions cover.</li>
      <li><strong>Household split ACs only:</strong> window, portable, ducted and commercial units are not included.</li>
      <li><strong>Approximate GWP mapping:</strong> mapping refrigerant classes to one GWP each is approximate.</li>
      <li><strong>Other market universes:</strong> national sources (for example ChinaIOL for China) count different units and can give different shares. They are not corrections of JRAIA.</li>
      <li><strong>Gaps are not zeros:</strong> a missing value means JRAIA did not publish it.</li>
      <li><strong>Validation roadmap:</strong> the target gold standard matches official national product registries (such as India BEE-CEAMA, Brazil Inmetro PBE, EU EPREL, US ENERGY STAR/AHRI, and China CEL) with calendar-year sell-out data using IPCC AR6 GWPs.</li>
    </ul>
  </section>

  <footer class="meth-footer">
    <p>
      <strong>CoolProgress</strong> is developed by
      <a href="https://www.heat-international.de/" target="_blank" rel="noopener noreferrer">HEAT GmbH</a>
      using published data from the sources cited on this page.
    </p>
  </footer>
</div>

<style>
  .methodology-page {
    max-width: 860px;
    margin: 0 auto;
    padding: 2rem 1.5rem 4rem;
    font-family: inherit;
    color: #1e293b;
  }

  .meth-header {
    margin-bottom: 2.5rem;
  }

  .nav-row {
    margin-bottom: 1.2rem;
  }

  .back-link {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    font-size: 0.82rem;
    font-weight: 600;
    color: #3D6B6B;
    text-decoration: none;
    padding: 0.4rem 0.9rem;
    border: 1.5px solid #3D6B6B;
    border-radius: 999px;
    transition: background 0.2s, color 0.2s;
  }

  .back-link:hover {
    background: #3D6B6B;
    color: #fff;
  }

  .meth-header h1 {
    font-size: 1.6rem;
    font-weight: 700;
    margin: 0 0 0.5rem;
    color: #0f172a;
  }

  .meth-subtitle {
    font-size: 0.95rem;
    color: #475569;
    margin: 0 0 0.75rem;
    line-height: 1.6;
  }

  .meth-badge {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    font-size: 0.75rem;
    color: #64748b;
    background: #f1f5f9;
    padding: 0.25rem 0.6rem;
    border-radius: 99px;
  }

  .meth-section {
    margin-bottom: 2.5rem;
    padding-bottom: 2rem;
    border-bottom: 1px solid #e2e8f0;
  }

  .meth-section:last-child {
    border-bottom: none;
  }

  .meth-section h2 {
    font-size: 1.1rem;
    font-weight: 700;
    color: #0f172a;
    margin: 0 0 0.75rem;
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .meth-section h2 i {
    color: #2D7D5A;
    font-size: 0.95rem;
  }

  .meth-section p {
    font-size: 0.9rem;
    line-height: 1.7;
    color: #334155;
    margin: 0 0 0.75rem;
  }

  /* Metric cards */
  .metric-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 1rem;
    margin-top: 1rem;
  }

  .metric-card {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    padding: 1rem;
  }

  .metric-icon {
    font-size: 1.2rem;
    color: #2D7D5A;
    margin-bottom: 0.4rem;
  }

  .metric-card h3 {
    font-size: 0.88rem;
    font-weight: 700;
    margin: 0 0 0.3rem;
    color: #0f172a;
  }

  .metric-card p {
    font-size: 0.8rem;
    color: #64748b;
    margin: 0;
    line-height: 1.5;
  }

  /* Source blocks */
  .source-block {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    padding: 1.25rem;
    margin-bottom: 1.25rem;
  }

  .source-header {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    margin-bottom: 0.75rem;
    padding-bottom: 0.75rem;
    border-bottom: 1px solid #e2e8f0;
  }

  .source-logo {
    height: 22px;
    width: auto;
    object-fit: contain;
    opacity: 0.9;
  }

  .source-header h3 {
    font-size: 0.92rem;
    font-weight: 700;
    margin: 0 0 0.15rem;
    color: #0f172a;
  }

  .source-header a {
    font-size: 0.75rem;
    color: #0369a1;
    text-decoration: none;
  }

  .source-block p {
    font-size: 0.85rem;
    margin: 0 0 0.5rem;
    color: #334155;
    line-height: 1.6;
  }

  code {
    font-family: 'Fira Code', monospace;
    font-size: 0.78rem;
    background: #e2e8f0;
    padding: 0.1rem 0.35rem;
    border-radius: 4px;
    color: #0f172a;
  }

  .note {
    font-size: 0.78rem !important;
    color: #64748b !important;
    background: #fff;
    border-left: 3px solid #2D7D5A;
    padding: 0.5rem 0.75rem;
    border-radius: 0 6px 6px 0;
    margin-top: 0.75rem !important;
  }

  .note i {
    color: #2D7D5A;
    margin-right: 0.3rem;
  }

  /* Tables */
  .col-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.82rem;
    margin: 0.75rem 0;
  }

  .col-table.full {
    margin-top: 1rem;
  }

  .col-table th {
    background: #e2e8f0;
    padding: 0.45rem 0.65rem;
    text-align: left;
    font-weight: 600;
    color: #334155;
  }

  .col-table td {
    padding: 0.45rem 0.65rem;
    border-bottom: 1px solid #f1f5f9;
    color: #334155;
    vertical-align: top;
  }

  .col-table tr.total-row td {
    background: #f0fdf4;
    font-weight: 600;
  }

  /* Formula */
  .formula-card {
    background: #f0fdf4;
    border: 1px solid #bbf7d0;
    border-radius: 8px;
    padding: 1rem 1.25rem;
    margin: 1rem 0;
    text-align: center;
  }

  .formula {
    font-size: 1rem;
    font-weight: 700;
    color: #166534;
    letter-spacing: 0.01em;
  }

  /* Limitations */
  .limit-list {
    padding-left: 1.25rem;
    margin: 0;
  }

  .limit-list li {
    font-size: 0.87rem;
    color: #334155;
    line-height: 1.7;
    margin-bottom: 0.6rem;
  }

  @media (max-width: 640px) {
    .metric-grid {
      grid-template-columns: 1fr;
    }
  }

  .meth-footer {
    margin-top: 2.5rem;
    padding-top: 1.25rem;
    border-top: 1px solid #e2e8f0;
    font-size: 0.82rem;
    color: #64748b;
  }
</style>
