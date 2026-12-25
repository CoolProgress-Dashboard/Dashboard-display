<script lang="ts">
  // Emissions map methodology, publicly accessible
</script>

<svelte:head>
  <title>Emissions Map and Charts: Methodology | CoolProgress</title>
  <meta name="description" content="How CoolProgress calculates the electricity and refrigerant emissions of cooling in homes for each country, with one method for all, and how certain the values are." />
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" />
</svelte:head>

<div class="methodology-page">
  <header class="meth-header">
    <div class="nav-row">
      <a href="/dashboard/emissions" class="back-link"><i class="fa-solid fa-arrow-left"></i> Back to Emissions Pillar</a>
    </div>
    <h1>Emissions Map and Charts: Methodology</h1>
    <p class="meth-subtitle">
      How the Emissions page calculates the emissions of cooling in homes for each country, and how certain the values are.
    </p>
    <div class="meth-badge">
      <i class="fa-solid fa-circle-check"></i> Last updated: December 2026
    </div>
  </header>

  <!-- Overview -->
  <section class="meth-section" id="overview">
    <h2><i class="fa-solid fa-earth-americas"></i> What the Figures Show</h2>
    <p>
      The figures cover air conditioners, refrigerators and fans <strong>in homes</strong>: 183 countries, every year from 2020 to 2070.
      The map shows the emissions of one year in million tonnes of CO₂e (Mt). The charts and the map use the same data.
    </p>
    <div class="metric-grid">
      <div class="metric-card">
        <div class="metric-icon"><i class="fa-solid fa-wind"></i></div>
        <h3>Refrigerant emissions</h3>
        <p>Refrigerant that leaks while the equipment runs or escapes when it is thrown away, converted to CO₂e with its global warming potential (GWP).</p>
      </div>
      <div class="metric-card">
        <div class="metric-icon"><i class="fa-solid fa-bolt"></i></div>
        <h3>Electricity emissions</h3>
        <p>Emissions from producing the electricity that runs the equipment, including the supply of fuel and the building of power plants.</p>
      </div>
      <div class="metric-card">
        <div class="metric-icon"><i class="fa-solid fa-plus"></i></div>
        <h3>Total</h3>
        <p>Electricity and refrigerant emissions added up for each country.</p>
      </div>
    </div>
  </section>

  <!-- Calculation -->
  <section class="meth-section" id="calculation">
    <h2><i class="fa-solid fa-calculator"></i> One Method for All Countries</h2>
    <p>
      Every country is calculated with the same formulas and the same rules. A national value is used wherever a source passes the same test for all countries, for example for the number of units, their size, the hours of use, the refrigerant losses and the laws in force. All other countries get one common value or formula.
    </p>
    <div class="formula-card">
      <div class="formula">
        Emissions = units × electricity use per unit ÷ (1 − share lost in the grid) × emissions per kWh + refrigerant losses
      </div>
    </div>
    <ol class="limit-list">
      <li><strong>Units in homes.</strong> Official counts and household surveys come first. Where there are none, we use a model count, such as <a href="https://www.clasp.ngo/tools/mepsy/" target="_blank" rel="noopener noreferrer">CLASP Mepsy</a>, and yearly sales. For 13 countries, among them Libya and Myanmar, the count of air conditioners comes from the <a href="https://www.green-cooling-initiative.org/country-data" target="_blank" rel="noopener noreferrer">Green Cooling Initiative</a>. How long a unit lasts depends on the climate and the type of unit: a room unit stays in use for 9.8 years in Indonesia, 12.5 years in China and 13.4 years in Japan. The world grows from 1.6 billion air conditioners in 2025 to 4.0 billion units in homes in 2050. This is close to what the <a href="https://www.iea.org/reports/the-future-of-cooling" target="_blank" rel="noopener noreferrer">IEA</a> expects. The number is slightly lower because one outdoor unit can cool several rooms. In all buildings, with offices and shops, the IEA expects 5.4 billion (projection of 2018).</li>
      <li><strong>Electricity use per air conditioner.</strong> A published national figure is used where it passes one test, which is the same for every country. The figure comes from an official statistic, a survey, a peer-reviewed study or a national estimate. It covers homes only and the whole country. The number of units behind it was counted or surveyed. 26 countries pass, among them the United States, India, Japan and Saudi Arabia. They have about 60% of the electricity use.</li>
      <li><strong>The formula for all other countries.</strong> For 157 countries, use per unit is cooling capacity × hours at full load ÷ efficiency. The capacity is the published average of the country or its region, and 4.1 kW where there is none. The hours depend on the climate (cooling degree days), on income and on the number of units per home. The formula was set with the 26 countries that have a published figure. Units with an inverter, which adjusts the speed of the compressor, use 30% less electricity. For China, Germany, the Netherlands and Morocco, published data give only an upper limit. The formula was above this limit, so we lowered the result to it.</li>
      <li><strong>Refrigerators and fans.</strong> Published national figures are used where they exist, otherwise common values for cool and for warm countries, and for fans a curve that depends on the climate. The European Union uses its official data series for refrigerators.</li>
      <li><strong>Emissions per kWh.</strong> The last measured value of each country from <a href="https://ourworldindata.org/grapher/carbon-intensity-electricity" target="_blank" rel="noopener noreferrer">Ember</a>, which is from 2025 or 2024 in almost all countries. The Marshall Islands and Palau have no measured value, so we use our own estimate. It covers the whole life cycle of all power plants and counts the electricity that they generate.</li>
      <li><strong>Losses in the grid.</strong> Part of the electricity is lost between the power plant and the home, so the plants generate more than homes use. We use the latest value of each country from the <a href="https://data.worldbank.org/indicator/EG.ELC.LOSS.ZS" target="_blank" rel="noopener noreferrer">World Bank</a>, for example 3.1% in China, 5.3% in the United States and 14.5% in India. The 39 countries without a value get the middle value of their region. We count at most 15%, because the published values include stolen electricity, which homes still use. This limit is our own choice. The share stays the same in all years. The losses add about 9% to electricity emissions in 2025 and 11% in 2050.</li>
      <li><strong>Refrigerant losses.</strong> The yearly loss is a national value where one is published, for example 3% in China and 5% in the United States and Germany. All other countries get 4% if they have a high income and 10% if not. The loss at installation is 0.5%. When a unit is thrown away, at least 80% of the filling is still inside. How much of it is recovered depends on the law and on what is collected (see <a href="#refrigerant-share">refrigerant share</a>).</li>
      <li><strong>Future climate and use.</strong> Cooling degree days rise by 25% until 2050 (IEA). When a home has more units, each unit runs for fewer hours. New units become more efficient at the slow end of the known range.</li>
    </ol>
  </section>

  <!-- Scenarios -->
  <section class="meth-section" id="scenarios">
    <h2><i class="fa-solid fa-route"></i> The Six Scenarios</h2>
    <p>All scenarios are the same up to 2025. They have the same number of units and the same electricity use. Only the emissions per kWh and the refrigerants differ.</p>
    <ul class="limit-list">
      <li><strong>No new policies:</strong> the number of units rises, and emissions per kWh stay at the last measured value. Laws in force are counted, plans and targets are not. The steps of the Kigali Amendment are not included.
        <ul>
          <li><strong>Refrigerant laws counted:</strong> the laws of the European Union, Norway, Iceland, the United Kingdom, Switzerland, Turkey, the United States, Vietnam, Singapore and Australia, and the bans on HCFC-22 in Nigeria and Rwanda. The limit that two ministries in South Korea announced for 2028 is not counted, because it is not binding yet. New air conditioners with a global warming potential above 150 are no longer allowed in the European Union and Switzerland from 2029 and in Vietnam from 2045. We assume that new units there then use propane or a similar gas.</li>
          <li><strong>Refrigerator laws counted:</strong> bans on R-134a in new home refrigerators in Colombia, Singapore, Puerto Rico, Vietnam from 2029 and Brazil from 2030. The Brazilian law names only refrigerators made in the country. We assume that imported ones follow. In the United States and the European Union, we already estimate no R-134a in new refrigerators in 2025, so their laws change nothing in this calculation. For many countries our search was only broad, so a law may be missing.</li>
          <li><strong>Power plant laws counted:</strong> the limits on power plant emissions in the European Union, Norway and Iceland, in the United Kingdom, Switzerland and South Korea until 2030, and in Canada from 2035. The Canadian rule is on hold in Alberta, so we do not count it for this province, which causes 35% of the emissions from electricity in Canada. These laws limit the emissions of power plants, but they do not set an average per kWh for the whole country. We therefore use the path of “Current policies (IEA)” for these years.</li>
          <li><strong>End of HCFC-22:</strong> new units with this refrigerant end in all countries by 2030 at the latest, under the Montreal Protocol.</li>
          <li><strong>Trends that sales already show:</strong> more new units have an inverter, and R-410A is replaced by 2040 at the latest. The replacement is R-32 in most countries. In the United States, Canada and Puerto Rico we assume that it is mainly R-454B. If new units in countries without a refrigerant law kept the refrigerants last reported (except HCFC-22, which still ends by 2030), refrigerant emissions of air conditioners in 2050 would be about 491.8 Mt and not 285.9 Mt.</li>
        </ul>
      </li>
      <li><strong>Agreed Kigali steps:</strong> as “No new policies”, with the refrigerant steps agreed under the Kigali Amendment. We use one simplified path: R-410A ends in new air conditioners by 2035, and new units change to propane between 2030 and 2042. Where a law sets an earlier date, that date counts. In China, Thailand, Indonesia, Brazil and Egypt, R-410A ends earlier, as in their national Kigali plans. For air conditioners this scenario changes nothing in the European Union and Switzerland, where the law is stricter. It also changes nothing in the United States, Canada and Puerto Rico, where we assume that new units stay with R-454B and R-32. In all other countries the path goes further at the end than the steps require.</li>
      <li><strong>Kigali+:</strong> as “Agreed Kigali steps”, with an earlier change of refrigerants: R-410A ends by 2030, and new air conditioners change to propane between 2027 and 2039. This includes the United States, Canada and Puerto Rico.</li>
      <li><strong>Current policies (IEA):</strong> as “No new policies”, but electricity becomes cleaner as in the Current Policies Scenario of the <a href="https://www.iea.org/reports/world-energy-outlook-2025" target="_blank" rel="noopener noreferrer">IEA World Energy Outlook 2025</a>. The edition of November 2026 is not used yet.</li>
      <li><strong>Net zero (national targets):</strong> refrigerants as in Kigali+. The emissions per kWh fall in a straight line to zero in the country’s own target year. Where “Current policies (IEA)” gives a lower value before that year, we use the lower value. No country reaches zero before its year in the IEA pathway. The years come mostly from the <a href="https://unfccc.int/process/the-paris-agreement/long-term-strategies" target="_blank" rel="noopener noreferrer">long-term strategies</a> at the UN and from EU law, compared with the <a href="https://zerotracker.net/" target="_blank" rel="noopener noreferrer">Net Zero Tracker</a>. These targets cover the whole economy, and using them for electricity is a HEAT assumption. 73 countries have no target year that we use, because they have no target or because the announced year does not cover electricity. Their electricity follows “Current policies (IEA)”.</li>
      <li><strong>Net zero (IEA pathway):</strong> refrigerants as in Kigali+. The emissions per kWh fall in a straight line to zero by 2035 in advanced economies, by 2040 in China and by 2045 in all other countries, as in the <a href="https://www.iea.org/reports/net-zero-roadmap-a-global-pathway-to-keep-the-15-0c-goal-in-reach" target="_blank" rel="noopener noreferrer">IEA net zero roadmap</a> (2023). Zero is a simplification, because building power plants would still cause small emissions.</li>
      <li><strong>Better appliances</strong> are a separate step: the savings from the Global Benchmark and the Best Available Technology in CLASP Mepsy. Gains that are already part of the scenarios are not counted twice.</li>
      <li><strong>Business as usual (UNEP)</strong> on other pages is a scenario of UNEP for all cooling. It includes the agreed Kigali steps, so it cannot be compared with “No new policies”.</li>
    </ul>
  </section>

  <!-- Upper range -->
  <section class="meth-section" id="upper-range">
    <h2><i class="fa-solid fa-arrow-up-right-dots"></i> Why “No New Policies” Gives High Values</h2>
    <p>
      This scenario shows what would happen if nothing else is done. Electricity therefore becomes cleaner only where a law in force requires it, although many countries plan cleaner electricity. In “Current policies (IEA)”, emissions in 2050 would be about 45% lower.
    </p>
    <p>
      The electricity use itself is not high. Air conditioners and fans in homes would use about 3,750 TWh in 2050. That is 7% below the IEA figure of about 4,030 TWh, which is nearly 65% of the 6,200 TWh for all buildings (IEA, 2018).
      We assume that each unit runs for fewer hours when homes have more units. Without this effect, emissions in 2050 would be about a quarter higher.
    </p>
  </section>

  <!-- Refrigerant share -->
  <section class="meth-section" id="refrigerant-share">
    <h2><i class="fa-solid fa-scale-unbalanced"></i> Why the Refrigerant Share Differs</h2>
    <p>
      For home air conditioners in 2025, refrigerant is about 11% of the emissions in Saudi Arabia, 36% in the world, 48% in China and 56% in the European Union. The rule is the same everywhere. The difference comes mainly from the electricity: how many hours a unit runs, how much CO₂ each kWh causes, and how much electricity is lost in the grid. The refrigerants in use, the losses and the size of the units also differ by country.
    </p>
    <ul class="limit-list">
      <li><strong>Filling:</strong> it depends on the refrigerant and on the size. A room unit of 3.5 kW holds 0.98 kg of HCFC-22, 0.95 kg of R-410A or 0.67 kg of R-32. A unit of twice the size holds about 1.8 times as much. The values come from the product data of 89 models and from the <a href="https://ozone.unep.org/science/assessment/teap" target="_blank" rel="noopener noreferrer">technical panel of the Montreal Protocol</a>. A ducted system for a whole house holds about 4 kg of R-410A (<a href="https://www.epa.gov/system/files/documents/2025-04/us-ghg-inventory-2025-annex-3-additional-source-or-sink-categories-part-b.pdf" target="_blank" rel="noopener noreferrer">US inventory, 2025, Annex 3</a>). This is why the United States and Canada lose more refrigerant per unit.</li>
      <li><strong>Loss in use:</strong> 1% to 10% a year, depending on the country. The <a href="https://www.ipcc-nggip.iges.or.jp/wp-content/uploads/2026/03/19R_V3_Ch07_ODS_Substitutes.pdf" target="_blank" rel="noopener noreferrer">IPCC</a> gives a range of 1% to 10%, so no country gets more than 10%. The 10% for countries without a high income is the middle of ten national values, each limited to 10%. Published values above the limit, such as 19% in Thailand, are used for the high result.</li>
      <li><strong>Recovery at the end of life:</strong> 40% of the refrigerant left in a unit where the law covers homes and collected amounts are published, for example in the European Union, where release is banned and old units go back for recycling. The value follows from 46% of old cooling equipment that is collected and 90% of the gas that is removed there. It is 10% where a law exists but homes or amounts are not shown, and 5% everywhere else. Japan has 43% and China 9% from recovered amounts. Many national inventories assume 40% to 85%, which nobody has measured.</li>
      <li><strong>Published shares for India:</strong> two sources lead to <a href="https://energyforum.in/fileadmin/india/media_elements/publications/10_Cooling_Demand_AEEE.pdf" target="_blank" rel="noopener noreferrer">32% (2017)</a> and <a href="https://iforest.global/indias-acs-cool-homes-and-are-a-hot-problem/" target="_blank" rel="noopener noreferrer">33% (2024)</a>, calculated by HEAT from their figures. Our value is 19%. They count all room air conditioners, not only those in homes. The second relies on a survey in which about 40% of the units are refilled every year.</li>
      <li><strong>Where the share may be too low or too high:</strong> it may be too low in countries where units are refilled more often than we assume, and too high where more refrigerant is recovered than published amounts show.</li>
    </ul>
  </section>

  <!-- Certainty -->
  <section class="meth-section" id="certainty">
    <h2><i class="fa-solid fa-scale-balanced"></i> How Certain the Values Are</h2>
    <p>
      The values are rough. For a country that uses the formula, the typical error is a factor of 2.3, so the real value can be less than half or more than double. The world total is more reliable than the value of a single country, because errors partly cancel out.
      We score our confidence in the values from 1 to 10.
    </p>
    <table class="col-table full">
      <thead><tr><th>Value</th><th>Score</th><th>Range, million tonnes of CO₂e</th></tr></thead>
      <tbody>
        <tr><td>World, 2025</td><td>6/10 (confidence 60%)</td><td>1,310.5 (828.7 to 2,419.3)</td></tr>
        <tr><td>World, 2050, No new policies</td><td>5/10 (confidence 50%)</td><td>2,970.5 (1,250.6 to 6,364.0)</td></tr>
        <tr><td>World, 2070, No new policies</td><td>3/10 (confidence 50%)</td><td>4,495.0 (1,641.4 to 10,609.1)</td></tr>
        <tr><td>Country with a published figure</td><td>6/10 (confidence 70%)</td><td>Differs by country</td></tr>
        <tr><td>Country with the formula</td><td>4/10 (confidence 60%)</td><td>Differs by country</td></tr>
        <tr><td>Country marked “uncertain”</td><td>3/10 (confidence 75%)</td><td>Differs by country</td></tr>
      </tbody>
    </table>
    <p>The range applies if all countries were wrong in the same direction. It does not include the errors of the emissions per kWh and of the losses in the grid. Values after 2050 are HEAT’s own extension, because no published figure exists to compare them with.</p>
    <p><strong>Three labels.</strong> For air conditioners, 23 countries rest on a published figure, 126 are a rough estimate and 34 are uncertain. Three of the 26 countries with a published figure for electricity count as uncertain: Indonesia because of its electricity use, and France and Serbia because of their refrigerant emissions. For all three products together, 35 countries are uncertain. The label never changes a result. If a published figure for homes lies outside the range of our method, we widen the range so that it includes this figure. A result is marked “uncertain” if at least one of these five checks finds a problem:</p>
    <ol class="limit-list">
      <li>The latest published figure for homes is outside the range of our method.</li>
      <li>Our value is above a published total that covers more than homes.</li>
      <li>Air conditioners, refrigerators and fans together would use more electricity than all homes are reported to use.</li>
      <li>Central cooling of whole buildings is known to be missing from the number of units, and no published figure covers it.</li>
      <li>The published figure is used, but it is more than a factor of 2.3 away from the formula.</li>
    </ol>
    <p>A gap counts only if it concerns at least a tenth of the emissions. This limit is our own choice. A country without the label is not automatically confirmed: many countries, for example in Africa, have no published figure to compare.</p>
  </section>

  <!-- Weak points -->
  <section class="meth-section" id="limitations">
    <h2><i class="fa-solid fa-triangle-exclamation"></i> Known Weak Points</h2>
    <ul class="limit-list">
      <li><strong>Use per unit in the future:</strong> this is the largest open question. How much less each unit runs when homes have more units is our own estimate from data of 19 European countries. Four of them have counted units, and these four alone show the opposite.</li>
      <li><strong>China:</strong> no published figure covers all homes, so China uses the formula. We lowered the result by about 30%, because two published figures, one for homes in towns and one for homes in the countryside, set an upper limit. Published sales differ widely, from 50 to 87 million units a year. Our refrigerant emissions are far below a figure in a national report that covers more than homes. China is labelled a rough estimate.</li>
      <li><strong>India:</strong> the number of units follows the official household survey of 2020-21 and published sales. We assume that homes buy 60% of all units sold, which nobody has measured for the years since 2020. The real number in 2025 is probably between 33 and 46 million. We use 38.3 million.</li>
      <li><strong>Brazil:</strong> the number of units starts from the official household budget survey of 2017-18, and later years follow sales. Our refrigerant emissions are more than twice as high as a published study for 2024, so Brazil is marked as uncertain.</li>
      <li><strong>Gulf states:</strong> the values for Kuwait, the United Arab Emirates, Qatar, Oman and Bahrain are too low, because central cooling is missing. The Middle East as a region is therefore too low as well. The same gap makes the value for Brunei too low.</li>
      <li><strong>Mexico and Indonesia:</strong> the published figure for Mexico is about 1.7 times the result of the formula. For Indonesia we count about twice as many units as the published study, so Indonesia is marked as uncertain.</li>
      <li><strong>Ten countries with a low supply of electricity:</strong> the three products together would use more than all homes are reported to use. Eight of them are in Africa. The other two are Papua New Guinea and the Solomon Islands.</li>
      <li><strong>Canada:</strong> our refrigerant value is above the national inventory. The rule for power plants from 2035 has exemptions, a planned change and an open court case. We do not count it for Alberta, where it is on hold, so its effect is uncertain.</li>
      <li><strong>European Union:</strong> the split of the units between the member states in 2050 is our own.</li>
      <li><strong>Not included:</strong> cooling in offices and shops, the cold chain, vehicles, central cooling of whole buildings and district cooling. National cooling emissions are therefore higher than shown.</li>
      <li><strong>Calculated, not reported:</strong> the values are not official national inventories. The map is not adjusted for population or climate, so it does not rank the performance of countries.</li>
    </ul>
  </section>

  <!-- Sources -->
  <section class="meth-section" id="sources">
    <h2><i class="fa-solid fa-book"></i> Main Sources</h2>
    <ul class="limit-list">
      <li><strong>Electricity use:</strong> <a href="https://www.eia.gov/consumption/residential/data/2020/" target="_blank" rel="noopener noreferrer">US home energy survey (EIA, 2020)</a>, <a href="https://ec.europa.eu/eurostat/databrowser/view/nrg_d_hhq/" target="_blank" rel="noopener noreferrer">Eurostat</a>, <a href="https://oee.nrcan.gc.ca/corporate/statistics/neud/dpa/showTable.cfm?type=CP&sector=res&juris=ca&year=2023&rn=33&page=0" target="_blank" rel="noopener noreferrer">Natural Resources Canada</a>, the <a href="https://www.clasp.ngo/wp-content/uploads/2026/05/Report_Residential_Energy_Consumption_Survey_India.pdf" target="_blank" rel="noopener noreferrer">household survey of the Bureau of Energy Efficiency and CLASP in India (2024)</a>, and national surveys, energy balances and studies in the other countries.</li>
      <li><strong>Emissions per kWh:</strong> <a href="https://ourworldindata.org/grapher/carbon-intensity-electricity" target="_blank" rel="noopener noreferrer">Ember, through Our World in Data</a>. Losses in the grid: <a href="https://data.worldbank.org/indicator/EG.ELC.LOSS.ZS" target="_blank" rel="noopener noreferrer">World Bank, 2026</a>.</li>
      <li><strong>Growth and climate:</strong> <a href="https://www.iea.org/reports/the-future-of-cooling" target="_blank" rel="noopener noreferrer">IEA, The Future of Cooling (2018)</a> and the middle path of the <a href="https://data.ece.iiasa.ac.at/ssp/" target="_blank" rel="noopener noreferrer">database of the Shared Socioeconomic Pathways</a> for income and population.</li>
      <li><strong>Refrigerants:</strong> the <a href="https://www.epa.gov/ghgemissions/inventory-us-greenhouse-gas-emissions-and-sinks-1990-2022" target="_blank" rel="noopener noreferrer">US greenhouse gas inventory for 1990 to 2022</a> (published in 2024) and <a href="https://www.epa.gov/system/files/documents/2025-04/us-ghg-inventory-2025-annex-3-additional-source-or-sink-categories-part-b.pdf" target="_blank" rel="noopener noreferrer">Annex 3 of the 2025 edition</a>, the <a href="https://ozone.unep.org/science/assessment/teap" target="_blank" rel="noopener noreferrer">technical panel of the Montreal Protocol</a> and the <a href="https://eur-lex.europa.eu/eli/reg/2024/573/oj/eng" target="_blank" rel="noopener noreferrer">EU rules on fluorinated gases</a>.</li>
      <li><strong>Better appliances:</strong> <a href="https://www.clasp.ngo/tools/mepsy/" target="_blank" rel="noopener noreferrer">CLASP Mepsy</a>.</li>
    </ul>
    <p>The data can be downloaded on the <a href="/dashboard/data">data page</a>.</p>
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

  .meth-section a { color: #0369a1; }

  /* Limitations */
  .limit-list {
    padding-left: 1.25rem;
    margin: 0;
    list-style: disc;
  }

  ol.limit-list { list-style: decimal; }

  .limit-list ul { list-style: circle; padding-left: 1.25rem; margin: 0.4rem 0 0; }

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
