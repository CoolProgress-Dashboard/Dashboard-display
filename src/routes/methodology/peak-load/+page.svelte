<script lang="ts">
  // Methodology: Cooling as a Share of Peak Electricity Load
  // Publicly accessible (outside auth-protected route group)
</script>

<svelte:head>
  <title>Cooling Share of Peak Load: Methodology | CoolProgress</title>
  <meta name="description" content="Methodology and data sources for the 'Cooling as a Share of Peak Electricity Load' chart in the CoolProgress Product Efficiency (MEPS) pillar." />
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" />
</svelte:head>

<div class="methodology-page">

  <header class="meth-header">
    <div class="nav-row">
      <a href="/dashboard/meps" class="back-link pillar-link"><i class="fa-solid fa-arrow-left"></i> Back to Product Efficiency</a>
    </div>
    <div class="meth-eyebrow">Product Efficiency Pillar · Grid Impact</div>
    <h1>Cooling as a Share of Peak Electricity Load</h1>
    <p class="meth-subtitle">
      Methodology and source documentation for the baseline vs. 2050 projection chart
      displayed in the MEPS pillar of the CoolProgress Dashboard.
    </p>
    <div class="meth-badge">
      <i class="fa-solid fa-circle-check"></i> Data vintage: IEA 2018 &middot; Last reviewed: December 2026
    </div>
  </header>

  <!-- TOC -->
  <nav class="toc-card">
    <h2><i class="fa-solid fa-list"></i> Contents</h2>
    <ol>
      <li><a href="#purpose">Chart Purpose</a></li>
      <li><a href="#appliances">Appliance Scope</a></li>
      <li><a href="#indicator">Indicator Definition</a></li>
      <li><a href="#calculation">How Values Were Calculated</a></li>
      <li><a href="#sources">Data Sources</a></li>
      <li><a href="#data-table">Country Data & Source Mapping</a></li>
      <li><a href="#selection">Country Selection Rationale</a></li>
      <li><a href="#limitations">Limitations & Known Issues</a></li>
    </ol>
  </nav>

  <!-- 1. Purpose -->
  <section class="meth-section" id="purpose">
    <h2><i class="fa-solid fa-bullseye"></i> Chart Purpose</h2>
    <p>
      The chart contextualises why energy efficiency in cooling appliances matters beyond
      individual electricity bills. As cooling demand grows, it imposes increasingly large
      <strong>peak electricity loads</strong> on national grids, triggering investment in
      expensive peaking plant capacity that may only run a few hundred hours per year, and
      increasing curtailment of renewable energy during off-peak periods.
    </p>
    <p>
      By improving the efficiency of air conditioners through Minimum Energy Performance
      Standards (MEPS), a country can contain its cooling-related peak load contribution even
      as cooling <em>access</em> expands. The chart shows how large this challenge already is
      (baseline) and how much larger it will become by 2050 under current and announced policies.
    </p>
    <div class="callout callout-green">
      <i class="fa-solid fa-bolt"></i>
      <div>
        <strong>Key message:</strong> In the fastest-growing markets (India, Indonesia), the
        share of cooling in peak electricity demand is projected to grow by more than
        25 percentage points, from 10 to 15% in 2016 to over 40% of peak load by 2050. Efficient appliances are one of the fastest levers to prevent grid stress.
      </div>
    </div>
  </section>

  <!-- 2. Appliance Scope -->
  <section class="meth-section" id="appliances">
    <h2><i class="fa-solid fa-snowflake"></i> Appliance Scope</h2>
    <p>
      This chart covers <strong>space cooling only</strong>, meaning air conditioners.
      It does not include domestic refrigeration (fridges/freezers) or fans, even though
      those appliances are tracked separately elsewhere in the CoolProgress Dashboard.
    </p>

    <div class="appliance-grid">
      <div class="appliance-card included">
        <div class="appliance-badge included-badge">Included</div>
        <div class="appliance-icon"><i class="fa-solid fa-wind"></i></div>
        <strong>Space cooling (AC)</strong>
        <p>Room air conditioners (RACs / split systems), window units, and central/ducted
        air conditioning systems. In most emerging markets, RACs dominate; in the USA,
        central ducted systems account for a larger share.</p>
      </div>
      <div class="appliance-card excluded">
        <div class="appliance-badge excluded-badge">Not included</div>
        <div class="appliance-icon"><i class="fa-solid fa-fan"></i></div>
        <strong>Fans</strong>
        <p>Ceiling fans, pedestal fans, and other air-movement devices. These consume
        far less electricity per unit and do not contribute meaningfully to peak cooling
        load in the IEA model.</p>
      </div>
      <div class="appliance-card excluded">
        <div class="appliance-badge excluded-badge">Not included</div>
        <div class="appliance-icon"><i class="fa-solid fa-temperature-low"></i></div>
        <strong>Domestic refrigeration</strong>
        <p>Household refrigerators and freezers. These run around the clock and do not
        peak coincidentally with the maximum electricity demand hour the way ACs do.</p>
      </div>
    </div>

    <div class="callout callout-info">
      <i class="fa-solid fa-circle-info"></i>
      <div>
        <strong>RAC vs. total space cooling:</strong> The IEA Future of Cooling report uses
        "space cooling" as its unit of analysis, which includes both room ACs (RACs) and
        central/ducted systems. The values in this chart therefore represent the combined
        peak load from all air conditioning technologies, not RAC alone. In practice, RACs
        dominate in all markets shown except the USA, where ducted central AC is the
        majority technology.
      </div>
    </div>
  </section>

  <!-- 3. Indicator Definition -->
  <section class="meth-section" id="indicator">
    <h2><i class="fa-solid fa-ruler"></i> Indicator Definition</h2>

    <div class="meth-subsection">
      <h3>What is "share of cooling in peak electricity load"?</h3>
      <p>
        This indicator measures, as a percentage, the fraction of a country's
        <strong>maximum electricity system demand</strong> (peak load) that is attributable
        to space cooling appliances (primarily air conditioners) at the moment of peak
        demand. Peak demand typically occurs on the hottest afternoon of the year, when
        cooling and other loads coincide.
      </p>
      <div class="formula-card">
        <div class="formula-label">Core formula</div>
        <div class="formula">
          Share (%) =
          <span class="f-num">Cooling load at system peak (GW)</span>
          <span class="f-op">&divide;</span>
          <span class="f-num">Total system peak demand (GW)</span>
          <span class="f-op">&times; 100</span>
        </div>
      </div>
      <p>
        This is a <em>coincidence</em> metric, not an annual energy share. It reflects
        the worst-case grid stress from cooling, which is the figure relevant to capacity
        planning and reliability, not the year-average electricity consumed by ACs.
      </p>
    </div>

    <div class="meth-subsection">
      <h3>Two time points shown in the chart</h3>
      <div class="two-col">
        <div class="def-card def-green">
          <div class="def-label">2016</div>
          <p>
            Values for 2016 from Figure 3.10 of the IEA Future of Cooling (2018) report.
          </p>
        </div>
        <div class="def-card def-orange">
          <div class="def-label">Projected (2050)</div>
          <p>
            IEA Baseline Scenario projections, which include policies in place or announced
            by 2018 and modest efficiency gains; the IEA Efficient Cooling Scenario shows much
            lower peaks.
          </p>
        </div>
      </div>
    </div>
  </section>

  <!-- 3. How Calculated -->
  <section class="meth-section" id="calculation">
    <h2><i class="fa-solid fa-calculator"></i> How Values Were Calculated</h2>

    <div class="meth-subsection">
      <h3>Step 1: Estimating peak cooling load (GW)</h3>
      <p>
        The IEA estimated each country's cooling load at system peak by combining three
        inputs from national energy statistics and appliance surveys:
      </p>
      <div class="step-grid">
        <div class="step-card">
          <div class="step-num">A</div>
          <div>
            <strong>AC stock</strong>
            <p>Total number of installed room air conditioners per country, drawn from
            IEA appliance stock databases and national survey data.</p>
          </div>
        </div>
        <div class="step-card">
          <div class="step-num">B</div>
          <div>
            <strong>Average electrical input power</strong>
            <p>Electricity drawn per unit in kW while running (cooling output divided by
            efficiency), derived from market sales data and installed stock surveys. Varies by
            country with dominant unit size and efficiency.</p>
          </div>
        </div>
        <div class="step-card">
          <div class="step-num">C</div>
          <div>
            <strong>Coincidence factor</strong>
            <p>The fraction of the installed stock that runs simultaneously at the moment
            of system peak demand. Estimated per country using climate data (cooling degree
            days), grid peak timing, and load profile analysis.</p>
          </div>
        </div>
      </div>
      <div class="formula-card">
        <div class="formula-label">Peak cooling load</div>
        <div class="formula">
          Cooling GW = <span class="f-num">Stock (units)</span>
          <span class="f-op">&times;</span>
          <span class="f-num">Avg electrical input (kW/unit)</span>
          <span class="f-op">&times;</span>
          <span class="f-num">Coincidence factor</span>
          <span class="f-op">&times; 10<sup>&minus;6</sup></span>
        </div>
      </div>
    </div>

    <div class="meth-subsection">
      <h3>Step 2: Total system peak demand (GW)</h3>
      <p>
        Total system peak was taken from national grid operator statistics and IEA
        electricity supply data. These are the reported maximum instantaneous demand
        figures for each country's power system, typically corresponding to the annual
        summer peak.
      </p>
    </div>

    <div class="meth-subsection">
      <h3>Step 3: Projecting to 2050</h3>
      <p>
        The IEA 2050 Baseline Scenario projects peak load share forward by modelling growth
        in all three components. The key drivers are:
      </p>
      <ul class="calc-list">
        <li>
          <strong>AC stock growth:</strong> Modelled using GDP per capita projections
          (World Bank/IMF), urbanisation rates, and income elasticity of AC ownership.
          Hot-climate countries with low current penetration (India, Indonesia)
          show the steepest stock growth curves.
        </li>
        <li>
          <strong>Modest efficiency gains:</strong> The Baseline Scenario includes policies in
          place or announced by 2018 and rising average AC efficiency. The IEA Efficient
          Cooling Scenario, which assumes much stronger MEPS and labelling, shows much lower
          peaks. Neither is a forecast of likely outcomes.
        </li>
        <li>
          <strong>Total system peak growth:</strong> Modelled from IEA's broader electricity
          demand projections. In most markets, total peak grows more slowly than cooling
          demand, causing the cooling share to rise.
        </li>
        <li>
          <strong>Climate adjustment:</strong> Cooling degree days (CDDs) are held approximately
          constant in the baseline scenario. The IEA report notes that climate change would
          further increase cooling shares beyond those shown.
        </li>
      </ul>
    </div>

    <div class="meth-subsection">
      <h3>Global average reference line</h3>
      <p>
        The 14% reference line shown in the chart is the IEA's published global
        average share of space cooling in peak electricity demand for 2016, calculated
        by aggregating country-level peak cooling loads and total peak demands across
        all IEA-tracked countries.
      </p>
    </div>
  </section>

  <!-- 4. Sources -->
  <section class="meth-section" id="sources">
    <h2><i class="fa-solid fa-book-open"></i> Data Sources</h2>
    <p>
      All country data points in the chart originate from the IEA Future of Cooling (2018).
      The other two IEA publications listed here give background only.
    </p>

    <div class="source-list">

      <a class="source-item" href="https://www.iea.org/reports/the-future-of-cooling" target="_blank" rel="noopener noreferrer">
        <div class="source-num src-iea">1</div>
        <div class="source-meta">
          <strong>IEA: The Future of Cooling (2018)</strong>
          <span class="source-org">International Energy Agency · May 2018</span>
          <p>
            The source for all values in the chart. Chapters 2 and 3 of the report
            model peak load shares for major cooling markets under a Baseline Scenario and an
            Efficient Cooling Scenario through 2050; the 2050 values shown are the Baseline.
            All values shown are IEA values.
          </p>
          <span class="source-url">https://www.iea.org/reports/the-future-of-cooling</span>
        </div>
        <span class="source-ext">↗</span>
      </a>

      <a class="source-item" href="https://www.iea.org/data-and-statistics/charts/share-of-cooling-in-electricity-system-peak-loads-in-selected-countries-region-baseline-and-cooling-scenario" target="_blank" rel="noopener noreferrer">
        <div class="source-num src-iea">2</div>
        <div class="source-meta">
          <strong>IEA: Share of Cooling in Peak Loads (interactive chart)</strong>
          <span class="source-org">International Energy Agency · Data & Statistics</span>
          <p>
            IEA's own interactive visualisation of the same indicator, published alongside
            the Future of Cooling report. Used to confirm the global average reference
            line value (14%, 2016) and the ordering of countries by projected share.
          </p>
          <span class="source-url">https://www.iea.org/data-and-statistics/charts/share-of-cooling-in-electricity-system-peak-loads-in-selected-countries-region-baseline-and-cooling-scenario</span>
        </div>
        <span class="source-ext">↗</span>
      </a>

      <a class="source-item" href="https://www.iea.org/news/electricity-demand-is-surging-across-the-middle-east-and-north-africa-driven-by-cooling-and-desalination-needs" target="_blank" rel="noopener noreferrer">
        <div class="source-num src-mena">3</div>
        <div class="source-meta">
          <strong>IEA: Electricity Demand Surging in MENA</strong>
          <span class="source-org">International Energy Agency · News article</span>
          <p>
            Background on cooling-driven electricity demand growth in the Middle East and
            North Africa. It describes growth in demand, not the share of today's peak load,
            so it is context only and not the source of any value in the chart.
          </p>
          <span class="source-url">https://www.iea.org/news/electricity-demand-is-surging-across-the-middle-east-and-north-africa-driven-by-cooling-and-desalination-needs</span>
        </div>
        <span class="source-ext">↗</span>
      </a>

    </div>
  </section>

  <!-- 6. Data table -->
  <section class="meth-section" id="data-table">
    <h2><i class="fa-solid fa-table"></i> Country Data & Source Mapping</h2>
    <p>
      All values are percentages of peak electricity load. The table marks how each value
      was obtained: quoted from the IEA text or read from the IEA chart.
    </p>

    <!-- Legend -->
    <div class="origin-legend">
      <span class="origin-chip chip-quote">
        <i class="fa-solid fa-quote-left"></i> Direct IEA quote
      </span>
      <span class="origin-chip chip-chart">
        <i class="fa-solid fa-chart-bar"></i> Read from the IEA chart
      </span>
    </div>

    <div class="data-table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>Country</th>
            <th class="num">Baseline year</th>
            <th class="num">Baseline %</th>
            <th class="num">Projected 2050 %</th>
            <th class="num">Growth (pp)</th>
            <th>Note</th>
          </tr>
        </thead>
        <tbody>

          <tr>
            <td class="bold">India</td>
            <td class="num">2016</td>
            <td class="num">10% <span class="origin-tag tag-quote">quote</span></td>
            <td class="num">45% <span class="origin-tag tag-quote">quote</span></td>
            <td class="num growth-high">+35</td>
            <td>Both values are quoted in the report text, p. 63</td>
          </tr>
          <tr>
            <td class="bold">Indonesia</td>
            <td class="num">2016</td>
            <td class="num">15% <span class="origin-tag tag-chart">chart</span></td>
            <td class="num">41% <span class="origin-tag tag-chart">chart</span></td>
            <td class="num growth-high">+26</td>
            <td>Read from Figure 3.10, p. 64, to about 1 point</td>
          </tr>
          <tr>
            <td class="bold">USA</td>
            <td class="num">2016</td>
            <td class="num">29% <span class="origin-tag tag-chart">chart</span></td>
            <td class="num">32% <span class="origin-tag tag-chart">chart</span></td>
            <td class="num growth-low">+3</td>
            <td>Read from Figure 3.10, p. 64, to about 1 point</td>
          </tr>
          <tr>
            <td class="bold">Middle East</td>
            <td class="num">2016</td>
            <td class="num">16% <span class="origin-tag tag-chart">chart</span></td>
            <td class="num">31% <span class="origin-tag tag-chart">chart</span></td>
            <td class="num growth-mid">+15</td>
            <td>Read from Figure 3.10, p. 64, to about 1 point</td>
          </tr>
          <tr>
            <td class="bold">Brazil</td>
            <td class="num">2016</td>
            <td class="num">8% <span class="origin-tag tag-chart">chart</span></td>
            <td class="num">31% <span class="origin-tag tag-chart">chart</span></td>
            <td class="num growth-high">+23</td>
            <td>Read from Figure 3.10, p. 64, to about 1 point</td>
          </tr>
          <tr>
            <td class="bold">Mexico</td>
            <td class="num">2016</td>
            <td class="num">10% <span class="origin-tag tag-chart">chart</span></td>
            <td class="num">24% <span class="origin-tag tag-chart">chart</span></td>
            <td class="num growth-mid">+14</td>
            <td>Read from Figure 3.10, p. 64, to about 1 point</td>
          </tr>
          <tr>
            <td class="bold">Korea</td>
            <td class="num">2016</td>
            <td class="num">16% <span class="origin-tag tag-chart">chart</span></td>
            <td class="num">19% <span class="origin-tag tag-chart">chart</span></td>
            <td class="num growth-low">+3</td>
            <td>Read from Figure 3.10, p. 64, to about 1 point</td>
          </tr>
          <tr>
            <td class="bold">China</td>
            <td class="num">2016</td>
            <td class="num">16% <span class="origin-tag tag-chart">chart</span></td>
            <td class="num">17% <span class="origin-tag tag-chart">chart</span></td>
            <td class="num growth-low">+1</td>
            <td>Read from Figure 3.10, p. 64, to about 1 point</td>
          </tr>
          <tr>
            <td class="bold">South Africa</td>
            <td class="num">2016</td>
            <td class="num">2% <span class="origin-tag tag-chart">chart</span></td>
            <td class="num">5% <span class="origin-tag tag-chart">chart</span></td>
            <td class="num growth-low">+3</td>
            <td>Read from Figure 3.10, p. 64, to about 1 point</td>
          </tr>

          <!-- Global average: directly quoted -->
          <tr class="global-avg-row">
            <td class="bold">Global average</td>
            <td class="num">2016</td>
            <td class="num">
              14%
              <span class="origin-tag tag-quote" title='IEA: "space cooling accounted for 14% of peak demand in 2016"'>quote</span>
            </td>
            <td class="num">n/a</td>
            <td class="num">n/a</td>
            <td>Reference line only, directly quoted from IEA Future of Cooling</td>
          </tr>

        </tbody>
      </table>
    </div>

  </section>

  <!-- 6. Country selection -->
  <section class="meth-section" id="selection">
    <h2><i class="fa-solid fa-earth-americas"></i> Country Selection Rationale</h2>
    <p>
      The chart shows all eight countries and the one region in Figure 3.10 of the IEA Future of Cooling (2018):
    </p>
    <ul class="selection-list">
      <li>
        <strong>Already-high baseline markets</strong> (USA, China, Korea, Middle East):
        illustrate the grid stress that persists even in markets with mature AC penetration,
        and where total system peak growth is the primary driver going forward.
      </li>
      <li>
        <strong>Fast-growing emerging markets</strong> (India, Indonesia, Brazil, Mexico):
        represent the bulk of future AC stock growth where rising incomes and urbanisation
        are rapidly expanding cooling demand, and where MEPS policy has the highest
        marginal impact on peak load.
      </li>
      <li>
        <strong>Low-penetration market</strong> (South Africa): the only African country in the figure; cooling still has a small share of the peak.
      </li>
    </ul>
  </section>

  <!-- 7. Limitations -->
  <section class="meth-section" id="limitations">
    <h2><i class="fa-solid fa-circle-info"></i> Limitations & Known Issues</h2>

    <div class="limitations-list">
      <div class="limitation">
        <strong>Data vintage (2018):</strong>
        All values come from the IEA Future of Cooling report published in May 2018 and reflect 2016 conditions.
        Significant AC market growth has occurred since, particularly in India, China,
        and Southeast Asia. Updated IEA projections should be incorporated if published.
      </div>
      <div class="limitation">
        <strong>Business-as-usual projection basis:</strong>
        The 2050 projected values are the IEA Baseline Scenario: policies in place or announced
        by 2018 and modest efficiency gains. They do not reflect MEPS improvements adopted
        since 2018. The chart therefore quantifies the <em>challenge</em>, not the
        current trajectory.
      </div>
      <div class="limitation">
        <strong>Regional aggregate (Middle East):</strong>
        The "Middle East" entry is a regional average, not a single country. Constituent
        country values vary significantly across the region. It is the regional value shown
        in the IEA 2018 peak-load figure.
      </div>
      <div class="limitation">
        <strong>Peak vs. average load:</strong>
        This indicator measures cooling's share at <em>peak</em> demand (the highest-demand
        hour of the year), not the annual average. Peak figures are systematically higher
        than annual-average electricity consumption shares and are the relevant metric for
        grid capacity planning and investment in peaking plant.
      </div>
      <div class="limitation">
        <strong>Coincidence factor uncertainty:</strong>
        The coincidence factor (what fraction of installed ACs run simultaneously at
        system peak) is the least certain input in the IEA model and varies with climate,
        building type, and consumer behaviour. Country-level estimates are not individually
        disclosed in the published report.
      </div>
    </div>
  </section>

  <footer class="meth-footer">
    <p>
      <strong>CoolProgress</strong> is developed by
      <a href="https://www.heat-international.de/" target="_blank" rel="noopener noreferrer">HEAT GmbH</a>
      using published data from the sources cited on this page.
    </p>
    <p class="meth-version">Chart methodology v1.3 &middot; December 2026</p>
  </footer>

</div>

<style>
  .methodology-page {
    max-width: 860px;
    margin: 0 auto;
    padding: 2rem 1.5rem 3rem;
    font-family: 'IBM Plex Sans', -apple-system, BlinkMacSystemFont, sans-serif;
    color: #333;
    line-height: 1.6;
  }

  /* ── Header ── */
  .nav-row {
    display: flex;
    align-items: center;
    gap: 1rem;
    margin-bottom: 1rem;
  }

  .meth-header {
    margin-bottom: 2rem;
    padding-bottom: 1.5rem;
    border-bottom: 2px solid #e2e8f0;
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

  .meth-eyebrow {
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: #2D7D5A;
    margin-bottom: 0.5rem;
  }

  .meth-header h1 {
    font-size: 1.9rem;
    font-weight: 800;
    letter-spacing: -0.03em;
    margin: 0 0 0.5rem;
    color: #1a1a1a;
  }

  .meth-subtitle {
    font-size: 1rem;
    color: #555;
    margin-bottom: 1rem;
    max-width: 640px;
  }

  .meth-badge {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    font-size: 0.75rem;
    font-weight: 600;
    color: #2D7D5A;
    background: #D8F3DC;
    border-radius: 999px;
    padding: 0.25rem 0.75rem;
  }

  /* ── TOC ── */
  .toc-card {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    padding: 1.25rem 1.5rem;
    margin-bottom: 2.5rem;
  }
  .toc-card h2 {
    font-size: 0.85rem;
    font-weight: 700;
    color: #555;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    margin-bottom: 0.75rem;
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
  .toc-card ol {
    padding-left: 1.2rem;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.3rem 2rem;
  }
  .toc-card a {
    font-size: 0.875rem;
    color: #3D6B6B;
    text-decoration: none;
  }
  .toc-card a:hover { text-decoration: underline; }

  /* ── Sections ── */
  .meth-section {
    margin-bottom: 3rem;
    scroll-margin-top: 1.5rem;
  }
  .meth-section > h2 {
    font-size: 1.15rem;
    font-weight: 700;
    color: #1a1a1a;
    margin-bottom: 1rem;
    padding-bottom: 0.5rem;
    border-bottom: 2px solid #e2e8f0;
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
  .meth-section > h2 i { color: #2D7D5A; }
  .meth-section p { margin-bottom: 0.75rem; font-size: 0.9rem; }

  .meth-subsection { margin-top: 1.75rem; }
  .meth-subsection h3 {
    font-size: 0.95rem;
    font-weight: 700;
    color: #333;
    margin-bottom: 0.6rem;
  }

  /* ── Formula card ── */
  .formula-card {
    background: #f0fdf4;
    border: 1px solid #86efac;
    border-radius: 8px;
    padding: 1rem 1.25rem;
    margin: 1rem 0;
  }
  .formula-label {
    font-size: 0.75rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #166534;
    margin-bottom: 0.4rem;
  }
  .formula {
    font-family: 'IBM Plex Mono', 'Courier New', monospace;
    font-size: 0.88rem;
    color: #166534;
    font-weight: 600;
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.35rem;
  }
  .f-num { color: #1A5E56; }
  .f-op  { color: #52B788; }

  /* ── Two-col definitions ── */
  .two-col {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1rem;
    margin-top: 0.75rem;
  }
  .def-card {
    border-radius: 8px;
    padding: 1rem;
  }
  .def-card p { margin: 0; font-size: 0.85rem; color: #444; line-height: 1.55; }
  .def-label {
    font-size: 0.75rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    margin-bottom: 0.5rem;
  }
  .def-green { background: #f0fdf4; border: 1px solid #86efac; }
  .def-green .def-label { color: #166534; }
  .def-orange { background: #fff7ed; border: 1px solid #fdba74; }
  .def-orange .def-label { color: #9a3412; }

  /* ── Step grid ── */
  .step-grid {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 0.75rem;
    margin: 1rem 0;
  }
  .step-card {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    padding: 0.9rem 1rem;
    display: flex;
    gap: 0.75rem;
    align-items: flex-start;
  }
  .step-num {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: #1A5E56;
    color: #fff;
    font-size: 0.75rem;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    margin-top: 0.1rem;
  }
  .step-card strong { font-size: 0.83rem; color: #1a1a1a; display: block; margin-bottom: 0.3rem; }
  .step-card p { font-size: 0.79rem; color: #555; margin: 0; line-height: 1.5; }

  /* ── Calculation list ── */
  .calc-list {
    margin: 0.5rem 0 0.5rem 1.2rem;
    font-size: 0.875rem;
  }
  .calc-list li { margin-bottom: 0.6rem; line-height: 1.6; }

  /* ── Appliance cards ── */
  .appliance-grid {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 0.75rem;
    margin: 1rem 0;
  }
  .appliance-card {
    border-radius: 8px;
    padding: 1rem;
    position: relative;
  }
  .appliance-card.included  { background: #f0fdf4; border: 1px solid #86efac; }
  .appliance-card.excluded  { background: #fafafa; border: 1px solid #e2e8f0; }
  .appliance-badge {
    font-size: 0.75rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    border-radius: 999px;
    padding: 0.15rem 0.5rem;
    display: inline-block;
    margin-bottom: 0.6rem;
  }
  .included-badge { background: #bbf7d0; color: #166534; }
  .excluded-badge { background: #f1f5f9; color: #64748b; }
  .appliance-icon { font-size: 1.3rem; margin-bottom: 0.5rem; }
  .appliance-card.included .appliance-icon { color: #2D7D5A; }
  .appliance-card.excluded .appliance-icon { color: #94a3b8; }
  .appliance-card strong { font-size: 0.85rem; color: #1a1a1a; display: block; margin-bottom: 0.35rem; }
  .appliance-card p { font-size: 0.79rem; color: #555; margin: 0; line-height: 1.5; }

  /* ── Origin legend ── */
  .origin-legend {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin: 0.75rem 0 1rem;
  }
  .origin-chip {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    font-size: 0.75rem;
    font-weight: 600;
    padding: 0.2rem 0.6rem;
    border-radius: 999px;
    border: 1px solid transparent;
  }
  .chip-quote   { background: #EFF6FF; color: #1D4ED8; border-color: #BFDBFE; }
  .chip-chart   { background: #F0FDF4; color: #166534; border-color: #86EFAC; }

  /* ── Origin tags (inline in table) ── */
  .origin-tag {
    display: inline-block;
    font-size: 0.75rem;
    font-weight: 700;
    padding: 0.1rem 0.3rem;
    border-radius: 3px;
    margin-left: 3px;
    vertical-align: middle;
    cursor: help;
    white-space: nowrap;
  }
  .tag-quote   { background: #DBEAFE; color: #1D4ED8; }
  .tag-chart   { background: #DCFCE7; color: #166534; }


  /* ── Callouts ── */
  .callout {
    border-radius: 8px;
    padding: 1rem 1.25rem;
    display: flex;
    gap: 0.75rem;
    align-items: flex-start;
    font-size: 0.875rem;
    margin: 1.25rem 0;
  }
  .callout i { margin-top: 0.1rem; flex-shrink: 0; }
  .callout-green { background: #f0fdf4; border: 1px solid #86efac; color: #166534; }
  .callout-green i { color: #16a34a; }
  .callout-info { background: #EFF6FF; border: 1px solid #BFDBFE; color: #1e3a5f; }
  .callout-info i { color: #2563EB; }

  /* ── Source list ── */
  .source-list { display: grid; gap: 0.75rem; margin-top: 1rem; }
  .source-item {
    background: #fafafa;
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    padding: 1rem 1.25rem;
    display: flex;
    align-items: flex-start;
    gap: 1rem;
    text-decoration: none;
    color: inherit;
    transition: box-shadow 0.15s, border-color 0.15s;
  }
  .source-item:hover { box-shadow: 0 3px 10px rgba(0,0,0,0.08); border-color: #c4d4d4; }

  .source-num {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 0.75rem;
    font-weight: 700;
    flex-shrink: 0;
  }
  .src-iea  { background: #E0F2FE; color: #0369A1; }
  .src-mena { background: #FEF3C7; color: #92400E; }

  .source-meta { flex: 1; }
  .source-meta strong { font-size: 0.875rem; color: #1a1a1a; display: block; margin-bottom: 0.15rem; }
  .source-org  { font-size: 0.75rem; font-weight: 600; color: #888; text-transform: uppercase; letter-spacing: 0.05em; display: block; margin-bottom: 0.5rem; }
  .source-meta p { font-size: 0.82rem; color: #555; margin: 0 0 0.5rem; line-height: 1.5; }
  .source-url { font-size: 0.75rem; color: #2D7D5A; word-break: break-all; display: block; }
  .source-ext { font-size: 0.85rem; color: #aaa; flex-shrink: 0; margin-top: 0.1rem; }

  /* ── Data table ── */
  .data-table-wrap {
    overflow-x: auto;
    margin: 1rem 0;
    border-radius: 8px;
    border: 1px solid #e2e8f0;
  }
  .data-table { width: 100%; border-collapse: collapse; font-size: 0.83rem; }
  .data-table thead { background: #f8fafc; }
  .data-table thead th {
    padding: 0.6rem 0.9rem;
    text-align: left;
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: #888;
    white-space: nowrap;
  }
  .data-table th.num,
  .data-table td.num { text-align: right; font-variant-numeric: tabular-nums; }
  .data-table tbody tr { border-top: 1px solid #f1f5f9; }
  .data-table tbody tr:hover { background: #fafafa; }
  .data-table td { padding: 0.7rem 0.9rem; vertical-align: middle; color: #333; }
  .data-table td.bold { font-weight: 600; color: #1a1a1a; }

  .growth-high { color: #b45309; font-weight: 700; }
  .growth-mid  { color: #374151; font-weight: 600; }
  .growth-low  { color: #166534; font-weight: 600; }

  .global-avg-row td {
    background: #f0fdf4;
    font-style: italic;
    color: #166534;
    border-top: 2px solid #86efac;
  }
  .global-avg-row td.bold { font-weight: 700; }

  /* ── Selection list ── */
  .selection-list {
    margin: 0.75rem 0 0.75rem 1.2rem;
    font-size: 0.875rem;
  }
  .selection-list li { margin-bottom: 0.5rem; line-height: 1.6; }

  /* ── Limitations ── */
  .limitations-list { display: grid; gap: 0.75rem; }
  .limitation {
    background: #fafafa;
    border-left: 3px solid #cbd5e1;
    border-radius: 0 6px 6px 0;
    padding: 0.85rem 1rem;
    font-size: 0.875rem;
    color: #444;
    line-height: 1.6;
  }
  .limitation strong { color: #1a1a1a; }

  /* ── Footer ── */
  .meth-footer {
    margin-top: 3rem;
    padding-top: 1.5rem;
    border-top: 1px solid #e2e8f0;
    font-size: 0.82rem;
    color: #777;
  }
  .meth-footer a { color: #3D6B6B; text-decoration: none; }
  .meth-footer a:hover { text-decoration: underline; }
  .meth-version { margin-top: 0.4rem; font-size: 0.75rem; color: #aaa; }

  @media (max-width: 640px) {
    .two-col        { grid-template-columns: 1fr; }
    .step-grid      { grid-template-columns: 1fr; }
    .appliance-grid { grid-template-columns: 1fr; }
    .toc-card ol    { grid-template-columns: 1fr; }
    .meth-header h1 { font-size: 1.4rem; }
  }
</style>
