<script lang="ts">
  // Emissions map methodology, publicly accessible
</script>

<svelte:head>
  <title>Emissions Map and Charts: Methodology | CoolProgress</title>
  <meta name="description" content="How the CoolProgress emissions map estimates direct (refrigerant) and indirect (electricity) cooling emissions per country, the data sources used, and how reliable the figures are." />
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" />
</svelte:head>

<div class="methodology-page">
  <header class="meth-header">
    <div class="nav-row">
      <a href="/dashboard/emissions" class="back-link"><i class="fa-solid fa-arrow-left"></i> Back to Emissions Pillar</a>
    </div>
    <h1>Emissions Map and Charts: Methodology</h1>
    <p class="meth-subtitle">
      How the Emissions page calculates cooling emissions for each country up to 2050, and how far the figures can be relied on.
    </p>
    <div class="meth-badge">
      <i class="fa-solid fa-circle-check"></i> Last updated: December 2026
    </div>
  </header>

  <!-- Overview -->
  <section class="meth-section" id="overview">
    <h2><i class="fa-solid fa-earth-americas"></i> What the Map Shows</h2>
    <p>
      Each country is shaded by its estimated <strong>annual</strong> cooling emissions in the selected year,
      in megatonnes of CO₂-equivalent per year (Mt CO₂e/yr). The map can show direct emissions, indirect
      emissions, or their total.
    </p>
    <div class="metric-grid">
      <div class="metric-card">
        <div class="metric-icon"><i class="fa-solid fa-wind"></i></div>
        <h3>Direct emissions</h3>
        <p>Refrigerant that leaks from cooling equipment during operation and servicing, or escapes at end of life. Mostly HFCs, converted to CO₂-equivalent using their global warming potential (GWP).</p>
      </div>
      <div class="metric-card">
        <div class="metric-icon"><i class="fa-solid fa-bolt"></i></div>
        <h3>Indirect emissions</h3>
        <p>The emissions from generating the electricity that runs the equipment, including fuel supply.</p>
      </div>
      <div class="metric-card">
        <div class="metric-icon"><i class="fa-solid fa-plus"></i></div>
        <h3>Total</h3>
        <p>Direct plus indirect, summed per country.</p>
      </div>
    </div>
  </section>

  <!-- Calculation -->
  <section class="meth-section" id="calculation">
    <h2><i class="fa-solid fa-calculator"></i> How the Figures Are Calculated</h2>
    <p>
      The map and the charts on the Emissions page use one set of figures: 181 countries, every year from 2020 to 2050,
      for household air conditioners, refrigerators and fans. HEAT combines two models and corrects them with measured data.
    </p>
    <ol class="limit-list">
      <li><strong>Units in use.</strong> Up to 2025 from the <a href="https://www.clasp.ngo/tools/mepsy/" target="_blank" rel="noopener noreferrer">CLASP Mepsy</a> model. The 19 countries it does not cover come from the <a href="https://www.green-cooling-initiative.org/country-data" target="_blank" rel="noopener noreferrer">Green Cooling Initiative</a> model (GIZ and HEAT). After 2025, air conditioners outside the advanced economies grow faster than in CLASP, so that the world reaches the 4.1 billion units in homes that the IEA expects for 2050. For air conditioners in South Africa, Albania and Saudi Arabia and for fans in India the unit count was raised, because the published electricity use would otherwise mean an impossible use per unit.</li>
      <li><strong>Electricity use of air conditioners.</strong> Set to published statistics where they exist: United States (EIA household survey, 2020), India (Bureau of Energy Efficiency household survey, 2024), Brazil (EPE energy efficiency atlas, 2026), 28 European countries (Eurostat, 2024), Saudi Arabia (household electricity in 2021, 70% of it for <a href="https://iifiir.org/en/news/measures-for-more-energy-efficient-air-conditioning-in-saudi-arabia" target="_blank" rel="noopener noreferrer">air conditioning</a>, scaled to 2024 with national demand), and Mexico, Korea and South Africa (IEA, 2016, with 45% assumed for homes). In other countries we use the lower of the two model values per unit, because the higher one often exceeds what a country's power plants can deliver. The Gulf states keep the higher value, because cooling runs almost all year there.</li>
      <li><strong>Electricity use of refrigerators and fans.</strong> From CLASP Mepsy. Refrigerators in the United States, India and Brazil and fans in India are set to the national surveys.</li>
      <li><strong>Limit by national supply.</strong> In 37 countries, mostly in Africa, the models gave more electricity for the three products than is plausible, in eight of them more than the whole country uses. There we lower the number of units, so that the three products together use 30% of national electricity demand in 2024 (Ember). The 30% is an assumption; the typical country is at about 14%.</li>
      <li><strong>China.</strong> No official figure for the electricity use of household air conditioners was found. The value is an estimate: the IEA figure for all buildings, with 55% assumed for households.</li>
      <li><strong>Emissions per kilowatt-hour.</strong> Measured values from <a href="https://ember-energy.org/data/yearly-electricity-data/" target="_blank" rel="noopener noreferrer">Ember</a> up to 2024 or 2025. They include emissions from building the plants and supplying the fuel. Later years follow the current-policy path in CLASP Mepsy.</li>
      <li><strong>Refrigerant emissions.</strong> Leakage per unit from the Green Cooling Initiative model, lowered where new units already use refrigerants with a lower global warming potential, such as R-32. Five small places without a value for air conditioners use the typical value of their region. The United States is set to the national inventory of the EPA for 2022.</li>
      <li><strong>Growth to 2050.</strong> Follows the <a href="https://www.iea.org/reports/the-future-of-cooling" target="_blank" rel="noopener noreferrer">IEA Future of Cooling</a> baseline (2018): 6,200 TWh for cooling in all buildings in 2050, of which nearly 65% in homes. India, China and Indonesia follow their own IEA figures, with the same 65% for homes. The United States grows by 40% to 2050, as in the IEA study.</li>
    </ol>
    <div class="formula-card">
      <div class="formula">
        Country total = electricity use × emissions per kilowatt-hour + units × refrigerant emissions per unit
      </div>
    </div>
  </section>

  <!-- Scenarios -->
  <section class="meth-section" id="scenarios">
    <h2><i class="fa-solid fa-route"></i> The Scenarios</h2>
    <ul class="limit-list">
      <li><strong>Business as Usual:</strong> no new policies.</li>
      <li><strong>Kigali Implementation:</strong> all scenarios are the same up to 2025. After that, each country follows its refrigerant phase-down under the Kigali Amendment.</li>
      <li><strong>Kigali+:</strong> a faster change of refrigerants than the Kigali Amendment asks for.</li>
      <li><strong>Net zero:</strong> refrigerants as in Kigali+, and electricity becomes free of emissions by 2035 in advanced economies, by 2040 in China and by 2045 in all other countries. These years come from the <a href="https://www.iea.org/reports/net-zero-roadmap-a-global-pathway-to-keep-the-15-0c-goal-in-reach" target="_blank" rel="noopener noreferrer">IEA net zero scenario</a> (2023 update). Between today and that year the path is a straight line. The number of units and their electricity use stay as in Business as Usual. Zero is a simplification: building power plants would still cause small emissions.</li>
      <li><strong>National targets:</strong> the map shows each country's own net zero year next to the scenario, from the Net Zero Tracker through <a href="https://ourworldindata.org/grapher/net-zero-targets" target="_blank" rel="noopener noreferrer">Our World in Data</a>. Thailand and Germany are updated, and targets that are only proposed are left out. The targets cover the whole economy and almost all are later than the IEA years for electricity, so they do not change the calculation.</li>
      <li><strong>Global Benchmark and Best Available Technology:</strong> the savings from better appliances in CLASP Mepsy, applied to the corrected electricity use.</li>
    </ul>
  </section>

  <!-- Reliability -->
  <section class="meth-section" id="limitations">
    <h2><i class="fa-solid fa-triangle-exclamation"></i> Reliability and Known Limitations</h2>
    <ul class="limit-list">
      <li><strong>Calculated, not reported:</strong> the figures are estimates, not official national inventories, and can differ from a country's own reporting.</li>
      <li><strong>Quality varies:</strong> the figures are firmest for the United States, India, Brazil and Europe. For most other countries they rest on models. India's survey covers more city homes than average, so its share for air conditioners is probably somewhat high. China's refrigerant emissions fit within the national totals measured in the air, but those measurements do not separate household air conditioners.</li>
      <li><strong>Gaps:</strong> there are no data for some places, such as Qatar and Taiwan. 19 countries have no data on fans, and Iraq has none on refrigerators.</li>
      <li><strong>Homes only:</strong> commercial cooling, the cold chain and vehicles are not included, so national cooling emissions are higher than shown.</li>
      <li><strong>Absolute values:</strong> shading is not adjusted for population or climate, so the map is not a ranking of country performance.</li>
      <li><strong>Annual, not cumulative:</strong> every value is the emissions of a single year.</li>
    </ul>
  </section>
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
</style>
