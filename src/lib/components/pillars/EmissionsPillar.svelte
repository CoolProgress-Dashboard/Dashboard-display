<script lang="ts">
  import { OWN_CALCULATION } from '$lib/stores/design';
  import { CHART_FONT } from '$lib/components/charts/scenario-lines';
  import PageLanding from '$lib/components/shared/PageLanding.svelte';
  import { scenarioLinesOption, type ScenarioLine } from '$lib/components/charts/scenario-lines';
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/stores';
  import {
    CLASP_SCENARIO_NAMES, CLASP_APPLIANCES, CLASP_APPLIANCE_SHORT,
    BAU_MEANING, HEAT_SCENARIOS, HEAT_SCENARIO_NAMES, HEAT_SUBSECTOR_SHORT,
    SUPABASE_URL, SUPABASE_KEY
  } from '$lib/components/shared/config';
  import { mt, tooltipLeft } from '$lib/components/shared/config';
  import { EMISSION_APPLIANCE, SCENARIO, EMISSION, EMISSION_CLASSES, NO_DATA, emissionsColor } from '$lib/components/shared/colors';
  import { mapCode } from '$lib/components/shared/map-codes';
  import EmissionRankingChart from '$lib/components/charts/EmissionRankingChart.svelte';
  import { loadEmissionsHeavyData, buildApplianceTimeseries, household, missingProducts } from '$lib/services/dashboard-data';
  import { certaintyOf } from '$lib/services/emission-ranking';
  import { gt, pct, riseOrFall, listed } from '$lib/data/household-figures';
  import type { ApplianceTimeseriesRecord } from '$lib/services/dashboard-types';
  import ApplianceGrowthChart from '$lib/components/charts/ApplianceGrowthChart.svelte';

  export let active: boolean = false;

  $: h = $household;
  const billion = (units: number) => (units / 1e9).toFixed(1);
  // While the data load (or if they fail to), the opening shows no figures rather than old ones
  $: landingFacts = [
    { value: h ? gt(h.today) : h === null ? 'No data' : '…', source: 'HEAT calculation',
      label: `CO₂e a year from cooling in homes today (2025)${h ? `, ${100 - Math.round(h.leakShare)}% from electricity and ${pct(h.leakShare)} from refrigerants` : ''}` },
    { value: h ? gt(h.in2050) : h === null ? 'No data' : '…', source: 'HEAT calculation, rough estimate', trend: h ? { up: h.growth > 0, good: h.growth <= 0 } : undefined,
      label: `a year from cooling in homes by 2050 without new policies${h ? `, ${pct(h.growth)} ${h.growth > 0 ? 'more' : 'less'} than today` : ''}` },
    { value: !h ? (h === null ? 'No data' : '…') : h.allSteps < h.today * 0.05 ? 'Near zero' : gt(h.allSteps), source: 'HEAT calculation, years for clean electricity from IEA (2023)', trend: h ? { up: false, good: true } : undefined, color: h ? '#15803d' : undefined,
      label: `by 2050${h ? ` (${mt(h.allSteps)} Mt)` : ''} with emission-free electricity in all countries, better refrigerants and efficient appliances` },
  ];
  export let onPillarInfoClick: (() => void) | null = null;
  // Data props — passed from dashboard sub-route pages
  export let claspEnergy: any[] = [];
  export let subcool: any[] = [];
  export let countries: any[] = [];
  export let regions: any[] = [];
  // Populated inside onMount after heavy data loads; declared here so Svelte
  // reactivity propagates it as a prop to ApplianceGrowthChart.
  let computedApplianceTimeseries: ApplianceTimeseriesRecord[] = [];
  // Tracks whether Phase 2 heavy data (map + trajectory chart) has loaded
  let mapDataLoaded = false;
  let rankRows: any[] = [];
  export let emissionsYear: number = 2025;
  export let emissionsAppliances: string[] = ['Air Conditioning', 'Ceiling and Portable Fans', 'Refrigerator-Freezers'];

  // Exposed apply function — assigned after D3 init so reactive block can call it
  let _applyEmissionsCountry: ((code: string | null) => void) | null = null;

  // React to URL country changes (sidebar selection)
  // IMPORTANT: applyEmissionsCountry must NOT call goto() to avoid reactive loop
  $: {
    const _code = $page?.url?.searchParams?.get('country') ?? null;
    if (_applyEmissionsCountry) _applyEmissionsCountry(_code);
  }

  let revealed = false;

  onMount(() => {
    const revealTimer = setTimeout(() => { revealed = true; }, 150);

    // =========================================================
    // EMISSIONS PILLAR — SELF-CONTAINED INITIALIZATION
    // All map, chart, and event-handler setup lives here so the
    // component is fully independent of the legacy page.
    // =========================================================

    const loadScript = (src: string): Promise<void> =>
      new Promise((resolve, reject) => {
        const existing = document.querySelector(`script[src="${src}"]`) as HTMLScriptElement | null;
        if (existing && existing.dataset.loaded) { resolve(); return; }
        const script = existing || document.createElement('script');
        script.src = src;
        script.async = true;
        script.onload = () => { script.dataset.loaded = 'true'; resolve(); };
        script.onerror = () => reject(new Error(`Failed to load ${src}`));
        if (!existing) document.head.appendChild(script);
      });

    // ---- local state ----
    let emissionsMapSvg: any = null;
    let emissionsScenario = 'BAU';
    let localEmissionsYear = emissionsYear;
    let localEmissionsAppliances: string[] = [...emissionsAppliances];
    let emissionsDataSource: 'clasp' | 'subcool' = 'subcool';
    let emissionsType: 'total' | 'direct' | 'indirect' = 'total';
    let selectedCountry: string | null = null;
    let localClaspEnergy: any[] = claspEnergy;
    let subcoolData: any[] = [];
    let regionsData: any[] = [];
    let countriesData: any[] = [];
    let emissionsCountryLineChart: any = null;
    let emissionsCountryPieChart: any = null;
    const charts: Record<string, any> = {};
    const chartObservers: Map<string, ResizeObserver> = new Map();

    // ---- cleanup tracking ----
    let d3: any = null;



    // ---- data helpers ----

    function getClaspCO2(record: any, scenario: string): number {
      switch (scenario) {
        case 'BAU': return record.bau_co2_mt || 0;
        case 'GB':  return record.gb_co2_mt  || 0;
        case 'NZH': return record.nzh_co2_mt || 0;
        case 'BAT': return record.bat_co2_mt  || 0;
        case 'NET_ZERO': return record.nz_co2_mt || 0;
        default:    return record.bau_co2_mt  || 0;
      }
    }

    // CO₂e throughout: the electricity factors (Ember) also include other gases from fuel supply
    const share = (percent: number) => (percent > 0 && percent < 1 ? 'below 1%' : percent > 99 && percent < 100 ? 'above 99%' : pct(percent));
    const unitLabel = () => 'Mt CO₂e/yr';

    // First year with emission-free electricity in the two net zero scenarios
    function netZeroNote(r: any): string {
      if (!r) return '';
      if (emissionsScenario === 'NET_ZERO') return `Emission-free electricity from ${r.grid_zero_year} (IEA).`;
      if (emissionsScenario !== 'NATIONAL') return '';
      return r.national_target_year ? `Emission-free electricity from ${r.national_target_year} (national target).`
        : `No national target year is used for this country, so its electricity follows “${HEAT_SCENARIO_NAMES.IEA}”.`;
    }

    // Label for one product, or for all three when more than one is shown
    const certaintyFor = (rows: any[]) => certaintyOf(rows[0], new Set(rows.map((r: any) => r.subsector ?? r.appliance)).size === 1);
    const placeTitle = (name: string, c: { label: string }) => `<strong>${name}</strong>${c.label === 'uncertain' ? ' (uncertain)' : ''}`;
    const whyUncertain = (c: { why: string }) => (c.why ? `<br><strong>Why uncertain:</strong> ${c.why}.` : '');

    function fillScenarioSelect() {
      const select = document.getElementById('emissions-scenario-select') as HTMLSelectElement | null;
      if (!select) return;
      const names: Record<string, string> = emissionsDataSource === 'clasp' ? CLASP_SCENARIO_NAMES : HEAT_SCENARIO_NAMES;
      const scenarios = emissionsDataSource === 'clasp' ? ['BAU', 'GB', 'BAT']
        : HEAT_SCENARIOS;
      if (!scenarios.includes(emissionsScenario)) emissionsScenario = 'BAU';
      select.replaceChildren(...scenarios.map(s => new Option(names[s] ?? s, s, false, s === emissionsScenario)));
    }

    function noClaspAppliancesSelected(): boolean {
      return emissionsDataSource === 'clasp' && localEmissionsAppliances.length === 0;
    }

    function getFilteredClaspData() {
      return localClaspEnergy.filter((r: any) => {
        if (r.year !== localEmissionsYear) return false;
        if (!localEmissionsAppliances.includes(r.appliance)) return false;
        return true;
      });
    }

    function getFilteredSubcoolData() {
      return subcoolData.filter((r: any) => {
        if (r.year !== localEmissionsYear) return false;
        if (r.scenario_name !== emissionsScenario) return false;
        return true;
      });
    }

    function getClaspEmissionsByCountry(): Record<string, { name: string; total: number; byAppliance: Record<string, number> }> {
      const filtered = getFilteredClaspData();
      const result: Record<string, { name: string; total: number; byAppliance: Record<string, number> }> = {};
      filtered.forEach((r: any) => {
        const co2 = getClaspCO2(r, emissionsScenario);
        if (!result[r.country_code]) result[r.country_code] = { name: r.country_name, total: 0, byAppliance: {} };
        result[r.country_code].total += co2;
        result[r.country_code].byAppliance[r.appliance] = (result[r.country_code].byAppliance[r.appliance] || 0) + co2;
      });
      return result;
    }

    function getSubcoolEmissionsByCountry(): Record<string, { name: string; total: number; direct: number; indirect: number; bySubsector: Record<string, { direct: number; indirect: number }> }> {
      const filtered = getFilteredSubcoolData();
      const result: Record<string, { name: string; total: number; direct: number; indirect: number; bySubsector: Record<string, { direct: number; indirect: number }> }> = {};
      filtered.forEach((r: any) => {
        const direct = r.direct_emission_mt || 0;
        const indirect = r.indirect_emission_mt || 0;
        if (!result[r.country_code]) result[r.country_code] = { name: r.country_name, total: 0, direct: 0, indirect: 0, bySubsector: {} };
        result[r.country_code].total += direct + indirect;
        result[r.country_code].direct += direct;
        result[r.country_code].indirect += indirect;
        if (!result[r.country_code].bySubsector[r.subsector]) result[r.country_code].bySubsector[r.subsector] = { direct: 0, indirect: 0 };
        result[r.country_code].bySubsector[r.subsector].direct += direct;
        result[r.country_code].bySubsector[r.subsector].indirect += indirect;
      });
      return result;
    }

    function getEmissionsTotals() {
      if (emissionsDataSource === 'clasp') {
        const byCountry = getClaspEmissionsByCountry();
        let total = 0;
        const byAppliance: Record<string, number> = {};
        CLASP_APPLIANCES.forEach((a: string) => (byAppliance[a] = 0));
        Object.values(byCountry).forEach((c) => {
          total += c.total;
          Object.entries(c.byAppliance).forEach(([app, val]) => {
            byAppliance[app] = (byAppliance[app] || 0) + (val as number);
          });
        });
        return { total, byAppliance, countriesCount: Object.keys(byCountry).length };
      } else {
        const byCountry = getSubcoolEmissionsByCountry();
        let total = 0, direct = 0, indirect = 0;
        const bySubsector: Record<string, { direct: number; indirect: number }> = {};
        Object.values(byCountry).forEach((c) => {
          total += c.total; direct += c.direct; indirect += c.indirect;
          Object.entries(c.bySubsector).forEach(([sub, val]) => {
            if (!bySubsector[sub]) bySubsector[sub] = { direct: 0, indirect: 0 };
            bySubsector[sub].direct += (val as any).direct;
            bySubsector[sub].indirect += (val as any).indirect;
          });
        });
        return { total, direct, indirect, bySubsector, countriesCount: Object.keys(byCountry).length };
      }
    }

    // ---- ECharts helpers ----

    const getChartEl = (id: string) => document.getElementById(id) as HTMLDivElement | null;

    function setChart(id: string, option: any, echartsLib: any) {
      const el = getChartEl(id);
      if (!el) return;
      let needsInit = !charts[id];
      if (!needsInit && charts[id].getDom && charts[id].getDom() !== el) {
        if (chartObservers.has(id)) { chartObservers.get(id)!.disconnect(); chartObservers.delete(id); }
        charts[id].dispose(); needsInit = true;
      }
      if (needsInit) {
        el.style.width = '';
        if (!el.style.height) el.style.height = el.style.minHeight || '280px';
        void el.offsetWidth;
        charts[id] = echartsLib.init(el, { textStyle: { fontFamily: CHART_FONT } });
        const obs = new ResizeObserver(() => {
          if (!charts[id]) return;
          const w = el.clientWidth;
          const h = el.clientHeight || parseInt(el.style.minHeight) || 280;
          if (w > 10 && h > 10) charts[id].resize({ width: w, height: h });
        });
        obs.observe(el);
        chartObservers.set(id, obs);
      }
      charts[id].setOption(option, true);
    }

    // ---- map coloring helpers ----

    function getCountryValuesForMap(): Record<string, number> {
      const countryValues: Record<string, number> = {};
      if (emissionsDataSource === 'clasp') {
        const data = localClaspEnergy.filter((r: any) => {
          if (r.year !== localEmissionsYear) return false;
          if (!localEmissionsAppliances.includes(r.appliance)) return false;
          return true;
        });
        data.forEach((r: any) => {
          const co2 = getClaspCO2(r, emissionsScenario);
          countryValues[r.country_code] = (countryValues[r.country_code] || 0) + co2;
        });
      } else {
        const data = subcoolData.filter((r: any) => {
          if (r.year !== localEmissionsYear) return false;
          if (r.scenario_name !== emissionsScenario) return false;
          return true;
        });
        data.forEach((r: any) => {
          const direct = r.direct_emission_mt || 0;
          const indirect = r.indirect_emission_mt || 0;
          if (!countryValues[r.country_code]) countryValues[r.country_code] = 0;
          if (emissionsType === 'direct') countryValues[r.country_code] += direct;
          else if (emissionsType === 'indirect') countryValues[r.country_code] += indirect;
          else countryValues[r.country_code] += direct + indirect;
        });
      }
      return countryValues;
    }

    // ---- map UI updates ----

    function updateNewEmissionsLegend() {
      const container = document.getElementById('emissions-legend');
      if (!container) return;
      if (noClaspAppliancesSelected()) {
        container.innerHTML = `<div class="legend-item legend-empty">
          <div class="legend-color" style="background:${NO_DATA}"></div>
          No appliances selected
        </div>`;
        const labelEl = document.getElementById('emissions-legend-label');
        if (labelEl) labelEl.textContent = 'Electricity emissions (Mt CO₂e/yr):';
        return;
      }
      container.innerHTML = [...EMISSION_CLASSES, { color: NO_DATA, range: 'No data' }].map(c =>
        `<div class="legend-item"><div class="legend-color" style="background:${c.color}"></div>${c.range}</div>`
      ).join('');
      // Update legend label to reflect current emission type
      const labelEl = document.getElementById('emissions-legend-label');
      if (labelEl) {
        const typeText = emissionsDataSource === 'subcool'
          ? (emissionsType === 'direct' ? 'Refrigerant emissions (Mt CO₂e/yr):' : emissionsType === 'indirect' ? 'Electricity emissions (Mt CO₂e/yr):' : 'Total emissions (Mt CO₂e/yr):')
          : 'Electricity emissions (Mt CO₂e/yr):';
        labelEl.textContent = typeText;
      }
    }

    // Bar under the map: share of countries in each colour class
    function updateEmissionsProgress() {
      const bar = document.getElementById('emissions-progress');
      if (!bar) return;
      const colors = Object.values(getCountryValuesForMap()).map(emissionsColor);
      bar.innerHTML = EMISSION_CLASSES.map(c => {
        const n = colors.filter(x => x === c.color).length;
        return `<span class="progress-segment" style="width:${colors.length ? (n / colors.length) * 100 : 0}%;background:${c.color}" title="${n} countries: ${c.range}"></span>`;
      }).join('');
    }

    function updateNewEmissionsMap() {
      if (!emissionsMapSvg || !d3) return;
      const countryValues = getCountryValuesForMap();
      emissionsMapSvg.selectAll('.emissions-path')
        .transition()
        .duration(300)
        .attr('fill', function(this: Element) {
          const code = d3.select(this).attr('data-code');
          if (!code) return NO_DATA;
          return emissionsColor(countryValues[code]);
        });
      updateNewEmissionsLegend();
    }

    // ---- tooltip ----

    function handleOut() {
      const tt = document.getElementById('tooltip');
      if (tt) tt.style.opacity = '0';
    }

    function handleEmissionsHover(event: MouseEvent, d: any) {
      const tt = document.getElementById('tooltip');
      if (!tt) return;
      const code = mapCode(d.id);
      if (!code) {
        tt.innerHTML = `<strong>${d.properties?.name ?? 'Unnamed place'}</strong><br><em>No data available</em>`;
        tt.style.opacity = '1';
        tt.style.left = tooltipLeft(event.pageX);
        tt.style.top  = (event.pageY + 10) + 'px';
        return;
      }
      const country = countriesData.find((c: any) => c.country_code === code);
      const countryName = country?.country_name || code;
      let tooltipContent = '';
      if (emissionsDataSource === 'clasp') {
        const countryRecords = localClaspEnergy.filter((r: any) =>
          r.country_code === code && r.year === localEmissionsYear &&
          localEmissionsAppliances.includes(r.appliance)
        );
        if (countryRecords.length === 0) {
          tooltipContent = noClaspAppliancesSelected()
            ? `<strong>${countryName}</strong><br><em>No appliances selected</em>`
            : `<strong>${countryName}</strong><br><em>No data available</em>`;
        } else {
          const scenarioName = CLASP_SCENARIO_NAMES[emissionsScenario] || emissionsScenario;
          let total = 0; let breakdown = '';
          const byAppliance: Record<string, number> = {};
          countryRecords.forEach((r: any) => {
            const co2 = getClaspCO2(r, emissionsScenario);
            total += co2;
            byAppliance[r.appliance] = (byAppliance[r.appliance] || 0) + co2;
          });
          Object.entries(byAppliance).forEach(([app, val]) => {
            if ((val as number) > 0)
              breakdown += `${(CLASP_APPLIANCE_SHORT as any)[app] || app}: ${mt(val as number)} Mt/yr<br>`;
          });
          const sure = certaintyFor(countryRecords);
          tooltipContent = `${placeTitle(countryName, sure)}<br>
            <span style="color:#64748b;font-size:0.85em">Electricity only | ${scenarioName} | ${localEmissionsYear}</span><br>
            <strong>Electricity: ${mt(total)} Mt CO₂e/yr</strong><br>${breakdown}${whyUncertain(sure)}`;
        }
      } else {
        const countryRecords = subcoolData.filter((r: any) =>
          r.country_code === code && r.year === localEmissionsYear && r.scenario_name === emissionsScenario
        );
        if (countryRecords.length === 0) {
          tooltipContent = `<strong>${countryName}</strong><br><em>No data available</em>`;
        } else {
          const scenarioName = HEAT_SCENARIO_NAMES[emissionsScenario] || emissionsScenario;
          let direct = 0, indirect = 0;
          const bySubsector: Record<string, { direct: number; indirect: number }> = {};
          countryRecords.forEach((r: any) => {
            direct += r.direct_emission_mt || 0;
            indirect += r.indirect_emission_mt || 0;
            if (!bySubsector[r.subsector]) bySubsector[r.subsector] = { direct: 0, indirect: 0 };
            bySubsector[r.subsector].direct += r.direct_emission_mt || 0;
            bySubsector[r.subsector].indirect += r.indirect_emission_mt || 0;
          });
          const total = direct + indirect;
          const typeLabel = emissionsType === 'direct' ? 'Refrigerants' : emissionsType === 'indirect' ? 'Electricity' : 'Total';
          const sure = certaintyFor(countryRecords);
          const displayValue = emissionsType === 'direct' ? direct : emissionsType === 'indirect' ? indirect : total;
          let breakdown = '';
          Object.entries(bySubsector).forEach(([sub, vals]) => {
            const subVal = emissionsType === 'direct' ? (vals as any).direct : emissionsType === 'indirect' ? (vals as any).indirect : ((vals as any).direct + (vals as any).indirect);
            if (subVal > 0) breakdown += `${(HEAT_SUBSECTOR_SHORT as any)[sub] || sub}: ${mt(subVal)} Mt/yr<br>`;
          });
          tooltipContent = `${placeTitle(countryName, sure)}<br>
            <span style="color:#64748b;font-size:0.85em">${OWN_CALCULATION} | ${scenarioName} | ${localEmissionsYear}</span><br>
            <strong>${typeLabel}: ${mt(displayValue)} ${unitLabel()}</strong><br>${breakdown}${netZeroNote(countryRecords[0])}${whyUncertain(sure)}`;
        }
      }
      tt.innerHTML = tooltipContent;
      tt.style.opacity = '1';
      tt.style.left = tooltipLeft(event.pageX);
      tt.style.top  = (event.pageY + 10) + 'px';
    }

    // ---- country click ----

    function clearCountryHighlights() {
      document.querySelectorAll('.country-selected').forEach(p => p.classList.remove('country-selected'));
    }

    function highlightCountryOnMap(code: string) {
      document.querySelectorAll('.emissions-path').forEach(path => {
        const pathCode = path.getAttribute('data-code');
        path.classList.toggle('country-selected', pathCode === code);
      });
    }

    function handleClick(_event: MouseEvent, d: any) {
      const code = mapCode(d.id);
      if (!code) return;
      handleOut();
      selectedCountry = code;
      highlightCountryOnMap(code);
      const country = countriesData.find((c: any) => c.country_code === code);
      if (country) updateEmissionsCountryDetail(code, country);
      syncPanelVisibility();
      // Update the URL query param without navigation (mirrors legacy __dashboardSwitchView)
      const url = new URL(window.location.href);
      url.searchParams.set('country', code);
      goto(url.pathname + url.search, { replaceState: true, noScroll: true });
    }

    // ---- country detail panel ----

    function updateEmissionsCountryDetail(code: string, country: any) {
      const emissionsDetail = document.querySelector('#emissions-country-detail .country-detail') as HTMLElement;
      if (!emissionsDetail) return;
      const note = (text: string) => `<div style="display:flex;align-items:center;justify-content:center;height:100%;color: #64748b;font-size:0.75rem;">${text}</div>`;
      const inData = subcoolData.some((r: any) => r.country_code === code);
      // A country can miss single appliances, for example fans, so the electricity view checks the selected ones
      const hasRows = emissionsDataSource === 'clasp'
        ? localClaspEnergy.some((r: any) => r.country_code === code && localEmissionsAppliances.includes(r.appliance))
        : inData;
      if (!hasRows) {
        if (emissionsCountryPieChart)  { emissionsCountryPieChart.dispose();  emissionsCountryPieChart = null; }
        if (emissionsCountryLineChart) { emissionsCountryLineChart.dispose(); emissionsCountryLineChart = null; }
        const text = noClaspAppliancesSelected() ? 'No appliances are selected.'
          : inData ? 'We have no data on the selected appliances for this country.'
          : subcoolData.length ? 'We have no data for this country.'
          : mapDataLoaded ? 'The emissions data could not be loaded. Please reload the page to try again.' : 'Loading data…';
        emissionsDetail.innerHTML = `
          <div style="padding:1rem 1.25rem;">
            <div style="font-size:1.15rem;font-weight:800;color:#0f172a;letter-spacing:-0.01em;">${country.country_name}</div>
            <p style="font-size:0.85rem;color:#1e293b;line-height:1.6;margin:0.5rem 0 0;">${text}</p>
          </div>`;
        return;
      }
      const missing = missingProducts(subcoolData.filter((r: any) => r.country_code === code).map((r: any) => r.subsector));
      const sure = certaintyFor((emissionsDataSource === 'clasp' ? localClaspEnergy : subcoolData).filter((r: any) =>
        r.country_code === code && (emissionsDataSource !== 'clasp' || localEmissionsAppliances.includes(r.appliance))));
      const products = [...new Set(emissionsDataSource === 'clasp' ? localEmissionsAppliances : [])];
      const product = (products.length === 1 ? CLASP_APPLIANCE_SHORT[products[0]] : 'Air conditioners').toLowerCase();
      // For several products the label rests on air conditioners, so without them only "uncertain" is explained
      const named = products.length < 2 || products.includes('Air Conditioning');
      const sureText = sure.label === 'uncertain' ? `This result is uncertain: ${sure.why}.`
        : sure.label === 'published figure' && named ? `The electricity use of ${product} in homes rests on a published national figure.`
        : sure.label && named ? `This result is a rough estimate, because we found no suitable published figure for the electricity use of ${product} in homes.` : '';
      const regionRec = regionsData.find((r: any) => r.country_code === code);
      const region = regionRec?.region || country.region || 'N/A';
      const applianceColors: Record<string, string> = {
        'Air Conditioning': EMISSION_APPLIANCE.AC,
        'Ceiling and Portable Fans': EMISSION_APPLIANCE.FANS,
        'Refrigerator-Freezers': EMISSION_APPLIANCE.FRIDGES,
        'Split residential air conditioners': EMISSION_APPLIANCE.AC,
        'Domestic refrigeration': EMISSION_APPLIANCE.FRIDGES,
        'Ceiling and portable fans': EMISSION_APPLIANCE.FANS
      };
      const emissionTypeColors: Record<string, string> = { 'Direct': EMISSION.DIRECT, 'Indirect': EMISSION.INDIRECT };
      let years: number[] = [];
      let stackedSeriesData: { name: string; data: number[]; color: string }[] = [];
      let currentYearBreakdown: { name: string; value: number; color: string }[] = [];
      let currentYearTotal = 0;
      let currentYearBreakdownTotal = 0;
      let dataSourceLabel = '';
      let scenarioLabel = '';

      if (emissionsDataSource === 'clasp') {
        dataSourceLabel = `${OWN_CALCULATION}, electricity only`;
        scenarioLabel = CLASP_SCENARIO_NAMES[emissionsScenario] || emissionsScenario;
        const countryClaspData = localClaspEnergy.filter((r: any) =>
          r.country_code === code &&
          localEmissionsAppliances.includes(r.appliance)
        );
        const yearSet = new Set<number>();
        countryClaspData.forEach((r: any) => { if (r.year >= 2020 && r.year <= 2050) yearSet.add(r.year); });
        years = Array.from(yearSet).sort((a, b) => a - b);
        const appliancesToShow = localEmissionsAppliances;
        (appliancesToShow as string[]).forEach(appliance => {
          const appData = years.map(year => {
            const records = countryClaspData.filter((r: any) => r.year === year && r.appliance === appliance);
            return records.reduce((sum: number, r: any) => sum + getClaspCO2(r, emissionsScenario), 0);
          });
          if (appData.some(v => v > 0)) {
            stackedSeriesData.push({
              name: (CLASP_APPLIANCE_SHORT as any)[appliance] || appliance,
              data: appData,
              color: applianceColors[appliance] || '#64748b'
            });
          }
        });
        const currentYearClaspData = countryClaspData.filter((r: any) => r.year === localEmissionsYear);
        const applianceMap = new Map<string, number>();
        // Pie and "largest share" use the same appliance filter as the header total (EM-37)
        currentYearClaspData.forEach((r: any) => {
          const co2 = getClaspCO2(r, emissionsScenario);
          applianceMap.set(r.appliance, (applianceMap.get(r.appliance) || 0) + co2);
        });
        currentYearBreakdown = Array.from(applianceMap.entries())
          .filter(([, val]) => val > 0)
          .map(([name, value]) => ({
            name: (CLASP_APPLIANCE_SHORT as any)[name] || name,
            value,
            color: applianceColors[name] || '#64748b'
          }));
        currentYearTotal = currentYearClaspData.reduce((sum: number, r: any) => sum + getClaspCO2(r, emissionsScenario), 0);
        currentYearBreakdownTotal = currentYearTotal;
      } else {
        dataSourceLabel = OWN_CALCULATION;
        scenarioLabel = HEAT_SCENARIO_NAMES[emissionsScenario] || emissionsScenario;
        const countrySubcoolData = subcoolData.filter((r: any) =>
          r.country_code === code && r.scenario_name === emissionsScenario
        );
        const yearSet = new Set<number>();
        countrySubcoolData.forEach((r: any) => { if (r.year >= 2020 && r.year <= 2050) yearSet.add(r.year); });
        years = Array.from(yearSet).sort((a, b) => a - b);
        const directData = years.map(year => {
          const records = countrySubcoolData.filter((r: any) => r.year === year);
          return records.reduce((sum: number, r: any) => sum + (r.direct_emission_mt || 0), 0);
        });
        const indirectData = years.map(year => {
          const records = countrySubcoolData.filter((r: any) => r.year === year);
          return records.reduce((sum: number, r: any) => sum + (r.indirect_emission_mt || 0), 0);
        });
        if (emissionsType !== 'indirect' && directData.some(v => v > 0)) {
          stackedSeriesData.push({ name: 'Refrigerant emissions', data: directData, color: emissionTypeColors['Direct'] });
        }
        if (emissionsType !== 'direct' && indirectData.some(v => v > 0)) {
          stackedSeriesData.push({ name: 'Electricity emissions', data: indirectData, color: emissionTypeColors['Indirect'] });
        }
        const currentYearSubcoolData = countrySubcoolData.filter((r: any) => r.year === localEmissionsYear);
        const directTotal   = currentYearSubcoolData.reduce((sum: number, r: any) => sum + (r.direct_emission_mt   || 0), 0);
        const indirectTotal = currentYearSubcoolData.reduce((sum: number, r: any) => sum + (r.indirect_emission_mt || 0), 0);
        // Pie follows the Direct/Indirect selector so it matches the header total (EM-37)
        if (emissionsType !== 'indirect' && directTotal > 0) currentYearBreakdown.push({ name: 'Refrigerants', value: directTotal, color: emissionTypeColors['Direct'] });
        if (emissionsType !== 'direct' && indirectTotal > 0) currentYearBreakdown.push({ name: 'Electricity', value: indirectTotal, color: emissionTypeColors['Indirect'] });
        currentYearTotal = emissionsType === 'direct'
          ? directTotal
          : emissionsType === 'indirect'
            ? indirectTotal
            : directTotal + indirectTotal;
        currentYearBreakdownTotal = currentYearTotal;
      }

      // Trend calculation
      const baselineYear = 2025;
      const baselineYearIndex = years.indexOf(baselineYear);
      let changePercent = '0'; let changeColor = '#64748b'; let changeIcon = 'fa-minus'; let comparisonText = '';
      let comparisonYear = baselineYear; let endYear = localEmissionsYear;
      if (baselineYearIndex !== -1 && localEmissionsYear >= baselineYear) {
        const baselineTotal = stackedSeriesData.reduce((sum, s) => sum + (s.data[baselineYearIndex] || 0), 0);
        // At the base year itself, look ahead to 2050
        endYear = localEmissionsYear === baselineYear ? 2050 : localEmissionsYear;
        const selectedYearIndex = years.indexOf(endYear);
        const selectedYearTotal = selectedYearIndex !== -1
          ? stackedSeriesData.reduce((sum, s) => sum + (s.data[selectedYearIndex] || 0), 0)
          : currentYearTotal;
        const change = selectedYearTotal - baselineTotal;
        if (baselineTotal > 0) changePercent = ((change / baselineTotal) * 100).toFixed(1);
        changeColor = change > 0 ? '#b91c1c' : change < 0 ? '#15803d' : '#64748b';
        changeIcon  = change > 0 ? 'fa-arrow-up' : change < 0 ? 'fa-arrow-down' : 'fa-minus';
        comparisonText = `${endYear === localEmissionsYear ? 'vs 2025' : `by ${endYear}`}`;
      } else if (years.length >= 2) {
        const firstYearTotal = stackedSeriesData.reduce((sum, s) => sum + (s.data[0] || 0), 0);
        const change = currentYearTotal - firstYearTotal;
        if (firstYearTotal > 0) changePercent = ((change / firstYearTotal) * 100).toFixed(1);
        changeColor = change > 0 ? '#b91c1c' : change < 0 ? '#15803d' : '#64748b';
        changeIcon  = change > 0 ? 'fa-arrow-up' : change < 0 ? 'fa-arrow-down' : 'fa-minus';
        comparisonText = `vs ${years[0]}`;
        comparisonYear = years[0];
      }
      const lineChartTitle = emissionsDataSource === 'clasp'
        ? 'Electricity emissions by product'
        : emissionsType === 'direct'
          ? 'Refrigerant emissions over time'
          : emissionsType === 'indirect'
            ? 'Electricity emissions over time'
            : 'Electricity and refrigerant emissions over time';
      const trendDirection = Number(changePercent) > 0 ? 'increase' : Number(changePercent) < 0 ? 'decrease' : 'stay the same';
      const trendDescription = years.length >= 2
        ? `Emissions would ${trendDirection}${Number(changePercent) ? ` by ${Math.abs(Number(changePercent))}%` : ''} from ${comparisonYear} to ${endYear} in the scenario “${scenarioLabel}”.`
        : 'Insufficient data to calculate trend.';
      const topSource = currentYearBreakdown.length > 0
        ? currentYearBreakdown.reduce((a, b) => a.value > b.value ? a : b)
        : null;
      const breakdownDescription = topSource
        ? `In ${localEmissionsYear}, the largest share comes from ${topSource.name.toLowerCase()}: ${((topSource.value / (currentYearBreakdownTotal || currentYearTotal)) * 100).toFixed(0)}% (${mt(topSource.value)} ${unitLabel()}).`
        : `In ${localEmissionsYear}, these emissions are zero.`;

      const emissionTypeLabel = emissionsDataSource === 'clasp'
        ? 'Electricity emissions'
        : emissionsType === 'total' ? 'Total emissions'
        : emissionsType === 'direct' ? 'Refrigerant emissions'
        : 'Electricity emissions';
      const emissionTypeIcon = emissionsDataSource === 'clasp'
        ? 'fa-plug-circle-bolt'
        : emissionsType === 'total' ? 'fa-layer-group'
        : 'fa-arrows-split-up-and-left';

      emissionsDetail.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0.75rem;padding:1rem 1.25rem;border-bottom:1px solid rgba(0,0,0,0.07);background:#fff;">
          <div style="display:flex;align-items:center;gap:1rem;">
            <div style="width:42px;height:42px;border-radius: 12px;background:linear-gradient(135deg,#e0f2fe,#bae6fd);display:flex;align-items:center;justify-content:center;flex-shrink:0;">
              <i class="fa-solid fa-location-dot" style="color:#0284c7;font-size:1.1rem;"></i>
            </div>
            <div>
              <div style="display:flex;flex-wrap:wrap;align-items:baseline;gap:0.5rem;">
                <span style="font-size:1.15rem;font-weight:800;color:#0f172a;letter-spacing:-0.01em;">${country.country_name}</span>${sure.label === 'uncertain' ? '<span style="font-size:0.8rem;font-weight:600;color:#475569;">uncertain</span>' : ''}
                <span style="font-size:0.75rem;font-weight:500;color:#64748b;background:#f1f5f9;padding:0.15rem 0.5rem;border-radius:999px;">${region}</span>
              </div>
              <div style="display:flex;align-items:center;gap:0.75rem;margin-top:0.2rem;">
                <span style="font-size:0.9rem;font-weight:700;color:#C25B33;">
                  <i class="fa-solid fa-cloud" style="margin-right:0.25rem;font-size:0.8rem;"></i>${mt(currentYearTotal)} ${unitLabel()}
                </span>
                <span style="font-size:0.8rem;font-weight:500;color:${changeColor};">
                  <i class="fa-solid ${changeIcon}" style="margin-right:0.2rem;font-size:0.75rem;"></i>${Math.abs(Number(changePercent))}% ${comparisonText}
                </span>
              </div>
            </div>
          </div>
          <div style="display:flex;gap:0.4rem;flex-wrap:wrap;align-items:center;">
            <span style="font-size:0.75rem;font-weight:600;color:#475569;background:#f8fafc;border:1px solid #e2e8f0;padding:0.25rem 0.6rem;border-radius:6px;display:inline-flex;align-items:center;gap:0.3rem;">
              <i class="fa-solid fa-calendar" style="color: #64748b;font-size:0.75rem;"></i>${localEmissionsYear}
            </span>
            <span style="font-size:0.75rem;font-weight:600;color:#475569;background:#f8fafc;border:1px solid #e2e8f0;padding:0.25rem 0.6rem;border-radius:6px;display:inline-flex;align-items:center;gap:0.3rem;">
              <i class="fa-solid fa-flask" style="color: #64748b;font-size:0.75rem;"></i>${scenarioLabel}
            </span>
            <span style="font-size:0.75rem;font-weight:600;color:#475569;background:#f8fafc;border:1px solid #e2e8f0;padding:0.25rem 0.6rem;border-radius:6px;display:inline-flex;align-items:center;gap:0.3rem;">
              <i class="fa-solid ${emissionTypeIcon}" style="color: #64748b;font-size:0.75rem;"></i>${emissionTypeLabel}
            </span>
          </div>
        </div>
        <div style="padding:1rem 1.25rem;">
        ${missing ? `<p style="font-size:0.85rem;color:#1e293b;line-height:1.6;margin:0 0 0.75rem;">We have no data on ${missing} for this country, so the real total is higher.</p>` : ''}
        ${sureText ? `<p style="font-size:0.85rem;color:#1e293b;line-height:1.6;margin:0 0 0.75rem;">${sureText} <a href="/methodology/emissions-map#certainty" style="color:#0369a1;">How we check this</a></p>` : ''}
        <div class="country-charts-grid">
          <div class="chart-box" style="background:transparent;border:none;border-top:1px solid rgba(0,0,0,0.06);padding:0.75rem 0;">
            <div style="font-size:0.75rem;font-weight:600;color:#0369a1;margin-bottom:0.5rem;">
              <i class="fa-solid fa-chart-area" style="margin-right:0.3rem;color:#52B788;"></i>${lineChartTitle}
            </div>
            <div class="emissions-line-chart" style="width:100%;height:200px;"></div>
          </div>
          <div class="chart-box" style="background:transparent;border:none;border-top:1px solid rgba(0,0,0,0.06);padding:0.75rem 0;">
            <div style="font-size:0.75rem;font-weight:600;color:#0369a1;margin-bottom:0.5rem;">
              <i class="fa-solid fa-chart-pie" style="margin-right:0.3rem;color:#52B788;"></i>${localEmissionsYear} Breakdown
            </div>
            <div class="emissions-pie-chart" style="width:100%;height:200px;"></div>
          </div>
        </div>
        <div class="country-insight" style="background:transparent;border:none;border-top:1px solid rgba(0,0,0,0.06);padding:1rem 0 1rem 1rem;border-left:3px solid #52B788;">
          <div style="font-size:0.8rem;font-weight:600;color:#2D5252;margin-bottom:0.5rem;">
            <i class="fa-solid fa-lightbulb" style="color:#52B788;margin-right:0.35rem;"></i>Analysis for ${country.country_name}
          </div>
          <p style="font-size:0.85rem;color:#1e293b;line-height:1.6;margin:0;">
            ${trendDescription} ${breakdownDescription} ${netZeroNote(subcoolData.find((r: any) => r.country_code === code))}
            <span style="display:block;margin-top:0.5rem;font-size:0.75rem;color:#64748b;">
              Data source: ${dataSourceLabel} • Scenario: ${scenarioLabel}
            </span>
          </p>
        </div>
        </div>
      `;

      // Render charts after DOM update
      setTimeout(() => {
        import('echarts').then((echartsLib) => {
          const lineContainer = emissionsDetail.querySelector('.emissions-line-chart') as HTMLElement;
          const pieContainer  = emissionsDetail.querySelector('.emissions-pie-chart')  as HTMLElement;
          if (emissionsCountryLineChart) { emissionsCountryLineChart.dispose(); emissionsCountryLineChart = null; }
          if (emissionsCountryPieChart)  { emissionsCountryPieChart.dispose();  emissionsCountryPieChart = null; }
          if (lineContainer && years.length > 0 && stackedSeriesData.length > 0) {
            emissionsCountryLineChart = echartsLib.init(lineContainer, { textStyle: { fontFamily: CHART_FONT } });
            emissionsCountryLineChart.setOption({
              grid: { top: lineContainer.clientWidth < 320 ? 56 : 30, right: 25, bottom: 32, left: 66 },
              legend: { show: true, top: 0, left: 'center', itemWidth: 14, itemHeight: 10, textStyle: { fontSize: 12, color: '#475569', fontWeight: 500 }, itemGap: 10 },
              xAxis: { type: 'category', data: years.map(String), axisLabel: { fontSize: 12, fontWeight: 500, color: '#475569' }, axisLine: { lineStyle: { color: '#cbd5e1' } }, axisTick: { show: false }, boundaryGap: false },
              yAxis: { type: 'value', minInterval: 0.1, axisLabel: { fontSize: 12, fontWeight: 500, color: '#475569', formatter: (v: number) => v.toLocaleString('en-GB', { maximumFractionDigits: 1 }) }, splitLine: { lineStyle: { color: '#e2e8f0' } }, name: `Annual emissions (${unitLabel()})`, nameLocation: 'middle', nameGap: 50, nameTextStyle: { fontSize: 12, color: '#64748b', fontWeight: 500 } },
              series: stackedSeriesData.map(s => ({ name: s.name, type: 'line', stack: 'total', symbol: 'none', color: s.color, lineStyle: { width: 0 }, areaStyle: { opacity: 0.8 }, emphasis: { focus: 'series' }, data: s.data })),
              tooltip: { trigger: 'axis', textStyle: { fontSize: 12 }, axisPointer: { type: 'cross', lineStyle: { type: 'solid' }, crossStyle: { type: 'solid' }, label: { backgroundColor: '#6a7985' } }, formatter: (params: any) => { let total = 0; let html = `<strong style="font-size:12px">${params[0].axisValue}</strong><br/>`; params.forEach((p: any) => { if (p.value > 0) { html += `<span style="display:inline-block;width:8px;height:8px;background:${p.color};border-radius:50%;margin-right:4px;"></span>${p.seriesName}: ${mt(p.value)} Mt/yr<br/>`; total += p.value; } }); html += `<strong>Total: ${mt(total)} Mt/yr</strong>`; return html; } }
            });
          } else if (lineContainer) {
            lineContainer.innerHTML = note('Zero in all years');
          }
          if (pieContainer && currentYearBreakdown.length > 0) {
            emissionsCountryPieChart = echartsLib.init(pieContainer, { textStyle: { fontFamily: CHART_FONT } });
            const narrow = pieContainer.clientWidth < 320; // on a phone the names stand below the ring, so that no word is broken
            const all = currentYearBreakdown.reduce((n, c) => n + c.value, 0);
            emissionsCountryPieChart.setOption({
              tooltip: { trigger: 'item', textStyle: { fontSize: 12 }, formatter: (params: any) => `<strong>${params.name}</strong><br/>${mt(params.value)} ${unitLabel()} (${share(params.percent)})` },
              legend: { show: narrow, bottom: 0, left: 'center', itemWidth: 14, itemHeight: 10, textStyle: { fontSize: 12, color: '#475569', fontWeight: 500 }, formatter: (name: string) => `${name} ${share(((currentYearBreakdown.find((c) => c.name === name)?.value ?? 0) / all) * 100)}` },
              series: [{ type: 'pie', radius: ['32%', '56%'], center: ['50%', narrow ? '40%' : '52%'], avoidLabelOverlap: true, itemStyle: { borderRadius: 4, borderColor: '#fff', borderWidth: 2 }, label: { show: !narrow, position: 'outside', fontSize: 13, fontWeight: 500, color: '#475569', formatter: (params: any) => `${params.name}\n${share(params.percent)}` }, labelLine: { show: !narrow, length: 6, length2: 6 }, emphasis: { label: { show: !narrow, fontSize: 15, fontWeight: 'bold' }, itemStyle: { shadowBlur: 10, shadowOffsetX: 0, shadowColor: 'rgba(0,0,0,0.5)' } }, data: currentYearBreakdown.map(c => ({ name: c.name, value: c.value, itemStyle: { color: c.color } })) }]
            });
          } else if (pieContainer) {
            pieContainer.innerHTML = note(`Zero in ${localEmissionsYear}`);
          }
        });
      }, 100);
    }

    function syncPanelVisibility() {
      const chartsContainer = document.getElementById('emissions-charts-container');
      const countryDetail = document.getElementById('emissions-country-detail');
      if (chartsContainer) chartsContainer.style.display = selectedCountry ? 'none' : '';
      if (countryDetail) countryDetail.style.display = selectedCountry ? '' : 'none';
    }

    function showGlobalEmissionsDetail() {
      const emissionsDetail = document.querySelector('#emissions-country-detail .country-detail') as HTMLElement;
      if (!emissionsDetail) return;
      if (emissionsCountryPieChart)  { emissionsCountryPieChart.dispose();  emissionsCountryPieChart = null; }
      if (emissionsCountryLineChart) { emissionsCountryLineChart.dispose(); emissionsCountryLineChart = null; }
      const scenarioLabel = emissionsDataSource === 'clasp'
        ? CLASP_SCENARIO_NAMES[emissionsScenario] || emissionsScenario
        : HEAT_SCENARIO_NAMES[emissionsScenario]  || emissionsScenario;
      const totals = getEmissionsTotals() as { total: number; direct?: number; indirect?: number };
      // Global total follows the Direct/Indirect selector in the GCI view (EM-37)
      const globalTotal = emissionsDataSource === 'subcool' && emissionsType === 'direct'
        ? (totals.direct ?? 0)
        : emissionsDataSource === 'subcool' && emissionsType === 'indirect'
          ? (totals.indirect ?? 0)
          : totals.total;
      const globalUnit = unitLabel().replace('CO₂', 'CO<sub>2</sub>');
      emissionsDetail.innerHTML = `
        <div class="country-placeholder" style="text-align:center;padding:2.5rem 1.5rem;">
          <i class="fa-solid fa-map-location-dot" style="font-size:3rem;color:#52B788;margin-bottom:1rem;display:block;"></i>
          <h4 style="margin-bottom:0.75rem;font-size:1.1rem;">Select a Country</h4>
          <p style="font-size:0.9rem;color:#64748b;line-height:1.5;max-width:280px;margin:0 auto 1.25rem;">
            Click a country on the map, or choose it under "Country Selected" in the menu, to view detailed emissions breakdown and trends.
          </p>
          <div style="background:linear-gradient(135deg,#EBF4F4 0%,#F5FAFA 100%);border-radius: 12px;padding:1rem;border-left:3px solid #52B788;">
            <div style="font-size:0.75rem;color:#64748b;margin-bottom:0.5rem;">
              <i class="fa-solid fa-globe" style="margin-right:0.35rem;"></i>Global Total (${localEmissionsYear} • ${scenarioLabel})
            </div>
            <div style="font-size:1.5rem;font-weight:700;color:#0369a1;">
              ${mt(globalTotal)} ${globalUnit}
            </div>
          </div>
        </div>
      `;
    }

    // ---- emissions charts container ----

    function updateEmissionsCharts(echartsLib: any) {
      setTimeout(() => {
        renderNewEmissionsTimeline(echartsLib);
      }, 50);
    }

    function renderNewEmissionsTimeline(echartsLib: any) {
      if (!localClaspEnergy.length || !subcoolData.length) return; // no data: the note over the chart says so, no line at zero
      // The three steps below the chart, added one after the other
      const years = [2025, 2030, 2035, 2040, 2045, 2050];
      const power = (y: number, key: string) => localClaspEnergy.reduce((s: number, r: any) => s + (r.year === y ? r[key] ?? 0 : 0), 0);
      const leakRows = subcoolData.filter((r: any) => years.includes(r.year) && ['BAU', 'KIP_PLUS'].includes(r.scenario_name));
      const leaks = (y: number, scenario: string) => leakRows.reduce((s: number, r: any) => s + (r.year === y && r.scenario_name === scenario ? r.direct_emission_mt ?? 0 : 0), 0);
      const line = (name: string, color: string, key: string, scenario: string): ScenarioLine =>
        ({ name, color, data: years.map((y) => [y, +(power(y, key) + leaks(y, scenario)).toFixed(1)]) });
      const series = [
        line(HEAT_SCENARIO_NAMES.BAU, SCENARIO.BAU, 'bau_co2_mt', 'BAU'),
        line('Efficient appliances', SCENARIO.GB, 'bat_co2_mt', 'BAU'),
        line('+ better refrigerants', SCENARIO.KIP_PLUS, 'bat_co2_mt', 'KIP_PLUS'),
        line('+ clean electricity', SCENARIO.NZH, 'bat_co2_nzg_mt', 'KIP_PLUS'),
      ];

      setChart('chart-emissions-timeline-static', scenarioLinesOption(series, {
        min: 2025, max: 2050, startYear: 2025, unit: 'Mt CO₂e/yr', caption: '',
      }), echartsLib);
    }

    // ---- main view update ----

    function updateEmissionsView(echartsLib: any) {
      updateNewEmissionsMap();
      updateEmissionsProgress();
      updateEmissionsCharts(echartsLib);
      if (selectedCountry) {
        const country = countriesData.find((c: any) => c.country_code === selectedCountry);
        if (country) updateEmissionsCountryDetail(selectedCountry, country);
      } else {
        showGlobalEmissionsDetail();
      }
      syncPanelVisibility();
    }

    // ---- async initialization ----

    async function initEmissionsMap(echartsLib: any) {
      const topojson = (window as any).topojson;
      const container = document.getElementById('emissions-map-container');
      if (!container) return;
      d3.select('#emissions-map-container').selectAll('svg').remove();
      const width  = container.clientWidth  || 800;
      const height = container.clientHeight || 400;
      emissionsMapSvg = d3.select('#emissions-map-container')
        .append('svg')
        .attr('width', '100%').attr('height', '100%')
        .attr('viewBox', `0 0 ${width} ${height}`)
        .attr('preserveAspectRatio', 'xMidYMid meet');
      // Ocean click = deselect
      emissionsMapSvg.append('rect')
        .attr('width', width).attr('height', height)
        .attr('fill', 'transparent').style('cursor', 'pointer')
        .on('click', () => {
          selectedCountry = null;
          clearCountryHighlights();
          showGlobalEmissionsDetail();
          syncPanelVisibility();
          const url = new URL(window.location.href);
          url.searchParams.delete('country');
          goto(url.pathname + url.search, { replaceState: true, noScroll: true });
        });
      const projection = d3.geoNaturalEarth1().scale(width / 6).translate([width / 2, height / 1.8]);
      const path = d3.geoPath().projection(projection);
      try {
        const world = await d3.json('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json');
        const countries = topojson.feature(world, world.objects.countries);
        const countryValues = getCountryValuesForMap();
        emissionsMapSvg.selectAll('path')
          .data(countries.features)
          .enter()
          .append('path')
          .attr('d', path)
          .attr('class', 'country-path emissions-path')
          .attr('data-code', (dd: any) => mapCode(dd.id) || '')
          .attr('fill', (dd: any) => {
            const code = mapCode(dd.id) ?? '';
            return emissionsColor(countryValues[code]);
          })
          .on('mouseover', handleEmissionsHover)
          .on('mouseout', handleOut)
          .on('click', handleClick);
        updateNewEmissionsLegend();
        updateEmissionsProgress();
      } catch (err) {
        console.error('Emissions map error:', err);
      }
    }

    // ---- event handler wiring ----

    function setupEmissionsEventHandlers(echartsLib: any) {
      // Source toggle (CLASP / HEAT)
      document.querySelectorAll<HTMLButtonElement>('#emissions-source-toggles .toggle-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('#emissions-source-toggles .toggle-btn').forEach(b => { b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
          btn.classList.add('active');
          btn.setAttribute('aria-pressed', 'true');
          emissionsDataSource = (btn.dataset.source as 'clasp' | 'subcool') || 'clasp';
          // Rebuild scenario dropdown for the new data source
          const scenarioSelect = document.getElementById('emissions-scenario-select') as HTMLSelectElement | null;
          if (scenarioSelect) {
            // NZH retired 2026-04-22
            emissionsScenario = 'BAU';
            fillScenarioSelect();
            updateScenarioHint();
            syncYearRange();
          }
          // Toggle appliance row vs emission-type row
          const appRow  = document.getElementById('emissions-appliance-row');
          const typeRow = document.getElementById('emissions-type-row');
          if (appRow)  appRow.style.display  = emissionsDataSource === 'clasp'   ? 'flex' : 'none';
          if (typeRow) typeRow.style.display  = emissionsDataSource === 'subcool' ? 'flex' : 'none';
          const claspNote = document.getElementById('emissions-clasp-note');
          if (claspNote) claspNote.style.display = emissionsDataSource === 'clasp' ? '' : 'none';
          updateEmissionsView(echartsLib);
        });
      });

      // Year slider
      const emissionsYearSlider = document.getElementById('emissions-year-slider') as HTMLInputElement | null;
      const updateYearThumbDisplay = () => {
        if (!emissionsYearSlider) return;
        const display = document.getElementById('emissions-year-display');
        if (!display) return;
        display.textContent = String(emissionsYearSlider.value);
        const min = Number(emissionsYearSlider.min);
        const pct = (Number(emissionsYearSlider.value) - min) / (2050 - min);
        const thumbW = 16;
        const trackW = emissionsYearSlider.offsetWidth;
        display.style.left = trackW > 0
          ? (pct * (trackW - thumbW) + thumbW / 2) + 'px'
          : (pct * 100) + '%';
        display.style.transform = 'translateX(-50%)';
      };
      // Kigali+ and the two net zero scenarios start in 2025; the other scenarios start in 2020
      const syncYearRange = () => {
        if (!emissionsYearSlider) return;
        const min = ['KIP_PLUS', 'NATIONAL', 'NET_ZERO'].includes(emissionsScenario) ? 2025 : 2020;
        emissionsYearSlider.min = String(min); // the browser moves an earlier year up to the new start
        localEmissionsYear = Number(emissionsYearSlider.value);
        const label = document.getElementById('emissions-year-min');
        if (label) label.textContent = String(min);
        updateYearThumbDisplay();
      };
      if (emissionsYearSlider) {
        emissionsYearSlider.addEventListener('input', () => {
          localEmissionsYear = Number(emissionsYearSlider.value);
          updateYearThumbDisplay();
          updateEmissionsView(echartsLib);
        });
        requestAnimationFrame(() => updateYearThumbDisplay());
      }

      // Scenario assumption hints (NZH retired 2026-04-22)
      const SCENARIO_HINTS: Record<string, string> = {
        'BAU':  BAU_MEANING,
        'GB':   'Appliance standards rise to recommended global benchmark levels',
        'BAT':  'Average efficiency rises to match today\'s best available technology',
        'KIP':      'As “No new policies”, with a simplified path for the refrigerant limits agreed under the Kigali Amendment',
        'KIP_PLUS': 'As “No new policies”, with a faster change of refrigerants than agreed',
        'IEA':      'Electricity gets cleaner as in the Current Policies Scenario of the IEA. The values for the European Union do not change, because its law already counts in “No new policies”.',
        'NATIONAL': 'Kigali+ and emission-free electricity by each country’s own target year. Countries without a target year follow “Current policies (IEA)”.',
        'NET_ZERO': 'Kigali+ and emission-free electricity between 2035 and 2045 (IEA)',
      };
      function updateScenarioHint() {
        const hint = document.getElementById('emissions-scenario-hint');
        if (!hint) return;
        const sel = document.getElementById('emissions-scenario-select') as HTMLSelectElement | null;
        const key = sel?.value ?? '';
        hint.textContent = SCENARIO_HINTS[key] ?? '';
        hint.style.display = SCENARIO_HINTS[key] ? '' : 'none';
      }

      // Scenario dropdown
      const emissionsScenarioSelect = document.getElementById('emissions-scenario-select') as HTMLSelectElement | null;
      if (emissionsScenarioSelect) {
        emissionsScenarioSelect.addEventListener('change', () => {
          emissionsScenario = emissionsScenarioSelect.value;
          updateScenarioHint();
          syncYearRange();
          updateEmissionsView(echartsLib);
        });
        updateScenarioHint();
      }

      // Appliance toggles (CLASP)
      document.querySelectorAll<HTMLButtonElement>('#emissions-appliance-toggles .toggle-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const appliance = btn.dataset.appliance;
          if (!appliance) return;
          btn.classList.toggle('active');
          btn.setAttribute('aria-pressed', String(btn.classList.contains('active')));
          if (btn.classList.contains('active')) {
            if (!localEmissionsAppliances.includes(appliance)) localEmissionsAppliances.push(appliance);
          } else {
            localEmissionsAppliances = localEmissionsAppliances.filter(a => a !== appliance);
          }
          updateEmissionsView(echartsLib);
        });
      });

      // Emission type toggles (HEAT)
      document.querySelectorAll<HTMLButtonElement>('#emissions-type-toggles .toggle-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('#emissions-type-toggles .toggle-btn').forEach(b => { b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
          btn.classList.add('active');
          btn.setAttribute('aria-pressed', 'true');
          emissionsType = (btn.dataset.type as 'total' | 'direct' | 'indirect') || 'total';
          updateEmissionsView(echartsLib);
        });
      });
    }

    // ---- main async entry point ----

    async function initEmissions() {
      try {
        const [d3Mod, topojsonMod, echartsLib] = await Promise.all([
          import('d3'),
          import('topojson-client'),
          import('echarts')
        ]);
        d3 = d3Mod;
        (window as any).topojson = topojsonMod;

        // Regions and countries are small tables — always available from layout props.
        regionsData   = regions;
        countriesData = countries;

        // Phase 1 — render map and wire events immediately (no heavy data needed).
        await initEmissionsMap(echartsLib);
        setupEmissionsEventHandlers(echartsLib);
        showGlobalEmissionsDetail();
        syncPanelVisibility();

        // Phase 2 — load full heavy data for the emissions map (all columns, all rows).
        if (claspEnergy.length > 0) {
          localClaspEnergy = claspEnergy;
          subcoolData      = subcool;
        } else {
          try {
            const heavyData = await loadEmissionsHeavyData(SUPABASE_URL, SUPABASE_KEY);
            localClaspEnergy = heavyData.claspEnergy;
            subcoolData      = heavyData.subcool;
          } catch (err) {
            console.error('EmissionsPillar: failed to load emissions data', err);
          }
        }
        computedApplianceTimeseries = buildApplianceTimeseries(localClaspEnergy, subcoolData);
        rankRows = subcoolData;
        mapDataLoaded = true;
        updateEmissionsView(echartsLib);

        // Resize handler
        const handleResize = () => {
          Object.entries(charts).forEach(([id, chart]) => {
            if (!chart) return;
            const el = document.getElementById(id);
            if (!el) return;
            const w = el.clientWidth;
            const h = el.clientHeight || parseInt(el.style.minHeight) || 280;
            if (w > 10) chart.resize({ width: w, height: h });
          });
        };
        window.addEventListener('resize', handleResize);
      } catch (err) {
        console.error('EmissionsPillar init error:', err);
      }
    }

    initEmissions().then(() => {
      // Expose country-apply function for reactive URL sync
      // Does NOT call goto() — that's only for direct map clicks
      function applyEmissionsCountry(code: string | null) {
        if (!code) {
          selectedCountry = null;
          clearCountryHighlights();
          showGlobalEmissionsDetail();
          syncPanelVisibility();
          return;
        }
        selectedCountry = code;
        highlightCountryOnMap(code);
        const country = countriesData.find((c: any) => c.country_code === code);
        if (country) updateEmissionsCountryDetail(code, country);
        syncPanelVisibility();
      }
      _applyEmissionsCountry = applyEmissionsCountry;

      // Apply country from URL on initial load
      const _initialEmissionsCountry = new URLSearchParams(window.location.search).get('country');
      if (_initialEmissionsCountry) applyEmissionsCountry(_initialEmissionsCountry);
    });

    return () => {
      clearTimeout(revealTimer);
      // Dispose all ECharts instances
      Object.values(charts).forEach(c => { try { c?.dispose(); } catch { /* noop */ } });
      chartObservers.forEach(obs => obs.disconnect());
      if (emissionsCountryLineChart) { try { emissionsCountryLineChart.dispose(); } catch { /* noop */ } }
      if (emissionsCountryPieChart)  { try { emissionsCountryPieChart.dispose();  } catch { /* noop */ } }
    };
  });
</script>

<section id="view-emissions" class="view-section" class:active>
  <div class="pillar-stack">
    <PageLanding view="emissions" facts={landingFacts} note="These figures cover cooling at home only. {h ? `That was about ${pct((h.in2022 / 4100) * 100)} of the 4.1 Gt from all cooling in 2022 (UNEP, 2025; share calculated by HEAT). The figure for 2050 is high because electricity gets cleaner only where a law in force requires it. In “${HEAT_SCENARIO_NAMES.IEA}”, it would be ${gt(h.in2050Iea)}. The calculation is rough: the result for 2050 could be between ${gt(h.range2050[0])} and ${gt(h.range2050[1])}. ` : ''}The Progress page shows 7.2 Gt for 2050 because it covers all cooling, under Business as usual (UNEP)." />

    <!-- 1 · WHAT DRIVES IT -->
    <div class="ep-chart-wrapper">
      <h2 data-topic="What drives it" class="sec-title">Air conditioners {!h || h.acShareOfGrowth < 50 ? 'cause the most emissions' : h.acShareOfGrowth >= 95 ? 'cause almost all of the growth' : 'cause most of the growth'}.</h2>
      <p class="sec-body">{#if h}Without new policies, emissions from air conditioners in homes would {riseOrFall(h.productGrowth.AC)} between 2025 and 2050, because their number would grow from {billion(h.stock.AC)} to {billion(h.acStock2050)} billion. Emissions from refrigerators would {riseOrFall(h.productGrowth.REF)} and those from fans would {riseOrFall(h.productGrowth.FAN)}. {/if}This scenario keeps the emissions per kWh of electricity at the last measured level, except where a law in force lowers them, as in the European Union. Cleaner electricity in other countries and the agreed Kigali steps are scenarios of their own.</p>
      <ApplianceGrowthChart
        applianceTimeseries={computedApplianceTimeseries}
        failed={mapDataLoaded && !rankRows.length}
      />
    </div>

    <!-- 2 · WHERE IT HAPPENS -->
    <div class="chapter-card ep-map-intro" class:revealed>
      <h2 data-topic="Where it happens" class="sec-title">Today, emissions are highest in {h ? listed(h.largestToday) : 'a few large countries'}.</h2>
      <p class="sec-body">The map shows each country's emissions from air conditioners, refrigerators and fans in homes. {#if h}By 2050, {h.largest2050} would {h.largest2050 === h.largestToday[0] ? 'still ' : ''}be first without new policies. {/if}Results for which one of our five checks found a problem are marked “uncertain”, with the reason. All other results are rough estimates or rest on a published figure. Click a country, or choose it under "Country Selected" in the menu, to see its electricity and refrigerant emissions up to 2050.</p>
    </div>

    <div class="map-charts-connected emissions-map-block">
    <div class="map-section">
    <div class="card-panel map-card" style="padding: 0 0 0.5rem;">
      <!-- Filters, above the map they control -->
      <div class="map-filters" id="emissions-filters-panel">
        <div class="filter-row" style="gap: 1rem; flex-wrap: nowrap; align-items: flex-start;">
          <!-- Data Source Toggle -->
          <div class="filter-group">
            <span class="filter-label" id="emissions-source-label">View</span>
            <div class="toggle-group" id="emissions-source-toggles" role="group" aria-labelledby="emissions-source-label">
              <button class="toggle-btn active" data-source="subcool" type="button" aria-pressed="true" title="Electricity and refrigerant emissions, with the Kigali and net zero scenarios">All emissions</button>
              <button class="toggle-btn" data-source="clasp" type="button" aria-pressed="false" title="Electricity emissions only, by appliance and efficiency level">Electricity only</button>
            </div>
          </div>

          <!-- Year Slider -->
          <div class="filter-group" style="min-width: 180px;">
            <label class="filter-label" for="emissions-year-slider">Year</label>
            <div style="display: flex; align-items: center; gap: 0.5rem;">
              <span id="emissions-year-min" style="font-size: 0.75rem; color: #64748b; font-weight: 600; white-space: nowrap;">2020</span>
              <div style="flex: 1; position: relative; padding-top: 1.6rem;">
                <span id="emissions-year-display" style="position: absolute; top: 0; left: 16.67%; transform: translateX(-50%); font-size: 0.75rem; color: #64748b; font-weight: 600; white-space: nowrap; pointer-events: none;">2030</span>
                <input type="range" id="emissions-year-slider" min="2020" max="2050" value="2025" style="width: 100%; display: block;" />
              </div>
              <span style="font-size: 0.75rem; color: #64748b; font-weight: 600; white-space: nowrap;">2050</span>
            </div>
          </div>

          <!-- Scenario Dropdown -->
          <div class="filter-group">
            <label class="filter-label" for="emissions-scenario-select">Scenario</label>
            <select id="emissions-scenario-select" class="filter-select" style="min-width: 120px;">
              {#each HEAT_SCENARIOS as s}<option value={s}>{HEAT_SCENARIO_NAMES[s]}</option>{/each}
            </select>
            <div id="emissions-scenario-hint" class="ep-scenario-hint">{BAU_MEANING}</div>
          </div>

          <!-- Emission Type Toggles (for Subcool/GCI) -->
          <div class="filter-group" id="emissions-type-row">
            <span class="filter-label" id="emissions-type-label">Type of emissions</span>
            <div class="toggle-group" id="emissions-type-toggles" role="group" aria-labelledby="emissions-type-label">
              <button class="toggle-btn active" data-type="total" type="button" aria-pressed="true">Total</button>
              <button class="toggle-btn" data-type="direct" type="button" aria-pressed="false">Refrigerants</button>
              <button class="toggle-btn" data-type="indirect" type="button" aria-pressed="false">Electricity</button>
            </div>
          </div>

          <!-- Appliance Toggles (for CLASP) - shown when CLASP selected -->
          <div class="filter-group" id="emissions-appliance-row" style="display: none;">
            <span class="filter-label" id="emissions-appliance-label">Appliances</span>
            <div class="toggle-group" id="emissions-appliance-toggles" role="group" aria-labelledby="emissions-appliance-label">
              <button class="toggle-btn active" data-appliance="Air Conditioning" type="button" aria-pressed="true">Air conditioners</button>
              <button class="toggle-btn active" data-appliance="Refrigerator-Freezers" type="button" aria-pressed="true">Refrigerators</button>
              <button class="toggle-btn active" data-appliance="Ceiling and Portable Fans" type="button" aria-pressed="true">Fans</button>
            </div>
          </div>
        </div>
      </div>
      <div id="emissions-clasp-note" style="display: none; font-size: 0.75rem; color: #64748b; margin-bottom: 0.5rem; padding: 0.35rem 0.5rem; background: rgba(3,105,161,0.04); border-left: 2px solid #0369a1; border-radius: 0 4px 4px 0;">
        <i class="fa-solid fa-circle-info" style="color: #0369a1; margin-right: 0.3rem; font-size: 0.75rem;"></i>
        <strong>Electricity only:</strong> Refrigerant emissions are left out here. Choose "All emissions" to see both. The mark “uncertain” refers to electricity and refrigerant emissions together.
      </div>
      <div style="position: relative;">
        <div id="emissions-map-container" class="map-surface"></div>
        {#if !mapDataLoaded}
          <div class="ep-loading-overlay">
            <i class="fa-solid fa-spinner fa-spin"></i>
            <span>Loading data…</span>
          </div>
        {:else if !rankRows.length}
          <div class="ep-loading-overlay" role="status">The emissions data could not be loaded. Please reload the page to try again.</div>
        {/if}
      </div>
      <div class="legend legend-row">
        <span class="legend-label" id="emissions-legend-label">Total emissions (Mt CO₂e/yr):</span>
        <div id="emissions-legend" class="legend-items"></div>
      </div>
      <div class="progress-bar" id="emissions-progress"></div>

      <!-- Map Source Citation -->
      <div style="display: flex; align-items: center; gap: 0.5rem; padding: 0.4rem 0 0.25rem; border-top: 1px solid #f1f5f9; margin-top: 0.4rem;">
        <span style="font-size: 0.75rem; color: #64748b; font-weight: 500; white-space: nowrap;">Data source:</span>
        <span style="font-size: 0.75rem; color: #64748b;">{OWN_CALCULATION} with data from <a href="https://www.clasp.ngo/tools/mepsy/" target="_blank" rel="noopener noreferrer">CLASP</a>, the <a href="https://www.iea.org/reports/the-future-of-cooling" target="_blank" rel="noopener noreferrer">IEA</a>, <a href="https://ember-energy.org/data/yearly-electricity-data/" target="_blank" rel="noopener noreferrer">Ember</a>, the <a href="https://www.green-cooling-initiative.org/country-data" target="_blank" rel="noopener noreferrer">Green Cooling Initiative</a> (units in 13 countries) and national statistics, and with <a href="/dashboard/policy">national laws</a>. <a href="/methodology/emissions-map">Methodology</a></span>
      </div>
    </div>

    </div><!-- /map-section -->
    <div id="emissions-charts-container" class="charts-section"></div>
    <div class="country-card-inline" id="emissions-country-detail" style="display: none;">
      <div class="country-detail"></div>
    </div>
    <ol class="ep-notes">
      <li>The colours show absolute emissions. They are not adjusted for population or climate, so the map does not rank how well countries perform.</li>
      <li>The map and the charts use the same data. All countries are calculated with the same method. A published national figure sets the electricity use of air conditioners where it passes one test, which is the same for every country. All other countries use one formula, so a single country can be wrong by a factor of two or more. Refrigerant losses, the size of the units and laws in force also follow one rule for all countries. <a href="/methodology/emissions-map">Methodology</a></li>
      <li><strong>Uncertain</strong> means that one of five checks found a problem. For example, the result does not agree with a published figure, the three products would use more electricity than all homes, or central cooling is missing. A country without this mark is not automatically confirmed, because many have no published figure to compare. <a href="/methodology/emissions-map#certainty">The five checks</a></li>
      <li>In “{HEAT_SCENARIO_NAMES.NET_ZERO}”, electricity is free of emissions by 2035 in advanced economies, by 2040 in China and by 2045 elsewhere (<a href="https://www.iea.org/reports/net-zero-roadmap-a-global-pathway-to-keep-the-15-0c-goal-in-reach" target="_blank" rel="noopener noreferrer">IEA, 2023</a>). “{HEAT_SCENARIO_NAMES.NATIONAL}” uses each country’s own target year, which is mostly later. These targets cover the whole economy, and using them for electricity is a HEAT assumption. The scenarios on the map leave out more efficient appliances; the last chart on this page includes them.</li>
    </ol>
    </div><!-- /map-charts-connected -->
    {#if mapDataLoaded}<div class="chapter-card" class:revealed><EmissionRankingChart rows={rankRows} {countries} /></div>{/if}

    <!-- 3 · HOW FAR IT CAN FALL -->
    <div class="ep-chart-wrapper">
      <h2 data-topic="How far it can fall" class="sec-title">Large cuts also need clean electricity.</h2>
      <p class="sec-body">{#if h}By 2050, the best appliances and a faster change of refrigerants (Kigali+) would together bring emissions to {mt(h.twoSteps)} Mt. That is {h.twoSteps < h.today ? 'only ' : ''}about {pct((h.twoSteps / h.today - 1) * 100)} {h.twoSteps < h.today ? 'below' : 'above'} today's level, because the number of air conditioners keeps growing. With emission-free electricity in all countries as well, {mt(h.allSteps)} Mt would remain. In “{HEAT_SCENARIO_NAMES.NATIONAL}”, which includes Kigali+ but no better appliances, it would be {mt(h.in2050National)} Mt.{:else}The best appliances and better refrigerants offset the growth in the number of units. Clean electricity removes most of the rest.{/if}</p>
      <h3 class="chart-title">Yearly emissions from cooling in homes, one step added at a time</h3>
      <p class="chart-subtitle">Million tonnes of CO₂e (Mt), electricity and refrigerants{h ? `, ${h.countries.ALL} countries and territories` : ''}, 2025 to 2050. Values after 2025 are scenarios</p>
      <div style="position: relative;">
        <div id="chart-emissions-timeline-static" class="chart-surface" style="width:100%;height:340px;min-height:340px;"></div>
        {#if !mapDataLoaded}
          <div class="ep-loading-overlay">
            <i class="fa-solid fa-spinner fa-spin"></i>
            <span>Loading data…</span>
          </div>
        {:else if !rankRows.length}
          <div class="ep-loading-overlay" role="status">The emissions data could not be loaded. Please reload the page to try again.</div>
        {/if}
      </div>
      <div class="ep-chart-source" style="display:flex;justify-content:flex-start;align-items:center;gap:0.5rem;flex-wrap:wrap;font-size:0.75rem;margin-top:1rem;">
        <span>{OWN_CALCULATION}, a rough estimate. Savings from better appliances: <a href="https://www.clasp.ngo/tools/mepsy/" target="_blank" rel="noopener noreferrer">CLASP Mepsy</a>. Emission-free electricity: <a href="https://www.iea.org/reports/net-zero-roadmap-a-global-pathway-to-keep-the-15-0c-goal-in-reach" target="_blank" rel="noopener noreferrer">IEA, 2023</a></span>
      </div>

      <h3 class="ep-levers-title">The three steps</h3>
      <ol class="ep-levers">
        <li><strong>Efficient appliances</strong><span>If every new appliance matched the most efficient models on sale today, electricity emissions in 2050 would be {h ? `${pct(h.powerCut)} lower` : 'lower'} than without new policies. It also means that less clean electricity has to be built.</span><a href="/dashboard/meps">Product Efficiency <i class="fa-solid fa-arrow-right"></i></a></li>
        <li><strong>Better refrigerants</strong><span>The steps agreed under the Kigali Amendment, the global agreement to phase down climate-damaging refrigerants, would cut refrigerant emissions in 2050{h ? ` by ${pct(h.kigaliCut)}, which is ${mt(h.kigaliSaving)} Mt` : ''}. A faster change (Kigali+), shown in the chart, would cut them {h ? `by ${pct(h.kigaliPlusCut)}` : 'further'}.</span><a href="/dashboard/kigali">Refrigerant Transition <i class="fa-solid fa-arrow-right"></i></a></li>
        <li><strong>Clean electricity</strong><span>Electricity would be free of emissions between 2035 and 2045, as in the scenario “{HEAT_SCENARIO_NAMES.NET_ZERO}”.</span><a href="/dashboard/policy">National Plans &amp; Commitments <i class="fa-solid fa-arrow-right"></i></a></li>
      </ol>

      <ol class="ep-notes">
        <li>The figures cover air conditioners, refrigerators and fans in homes. The whole cooling sector, with commercial cooling and the cold chain, emitted 4.1 Gt CO₂e in 2022 (<a href="https://www.unep.org/resources/global-cooling-watch-2025" target="_blank" rel="noopener noreferrer">UNEP Global Cooling Watch 2025</a>). There, refrigerants cause about one third of the emissions. {#if h}Here their share is {pct(h.leakShare)} in 2025. {/if}The shares differ because this page counts only equipment in homes.</li>
        <li>Fans contain no refrigerant, so they cause only electricity emissions.</li>
        {#if h}<li>The {pct(h.kigaliCut)} and {pct(h.kigaliPlusCut)} compare with no new policies in 2050: {mt(h.kigaliLeaks)} and {mt(h.kigaliPlusLeaks)} against {mt(h.leaks2050)} Mt CO₂e of refrigerant emissions.</li>{/if}
      </ol>
      <details class="page-fold">
        <summary>Further reading</summary>
        <ul>
          <li><a href="https://climateactiontracker.org" target="_blank" rel="noopener noreferrer">Climate Action Tracker</a></li>
          <li><a href="https://www.climatewatchdata.org" target="_blank" rel="noopener noreferrer">Climate Watch</a></li>
          <li><a href="https://www.iea.org/reports/electricity-2026" target="_blank" rel="noopener noreferrer">IEA Electricity 2026</a> and <a href="https://www.iea.org/reports/electricity-mid-year-update-2026" target="_blank" rel="noopener noreferrer">Electricity Mid-Year Update 2026</a></li>
          <li><a href="https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A32024R0573" target="_blank" rel="noopener noreferrer">EU F-Gas Regulation 2024</a></li>
          <li><a href="https://www.ceew.in/publications/refrigerant-lifecycle-management-circular-economy-for-sustainable-cooling-india" target="_blank" rel="noopener noreferrer">CEEW (India): Activating Circular Economy for Sustainable Cooling (2023)</a></li>
          <li><a href="https://www.ceew.in/publications/air-conditioner-technician-demand-and-Sustainability" target="_blank" rel="noopener noreferrer">CEEW (India): Formalising Air Conditioner Technician Training and Certification (2025)</a></li>
          <li><a href="https://www.caixinglobal.com/2025-11-13/china-breaks-global-power-use-records-amid-heat-and-recovery-102382036.html" target="_blank" rel="noopener noreferrer">China Electricity Council and NEA, via Caixin: summer 2025 power use records</a></li>
        </ul>
      </details>
    </div>
  </div>
</section>

<style>
  /* ===========================
     MAP INTRO SECTION
     =========================== */
  .ep-map-intro {
    padding-bottom: 20px;
  }

  /* ===========================
     CHART SUBTITLE & ADDL NOTE
     =========================== */

  .ep-loading-overlay {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    background: rgba(255, 255, 255, 0.85);
    color: #64748b;
    font-size: 0.85rem;
    pointer-events: none;
  }

  .ep-loading-overlay i {
    font-size: 1.4rem;
    color: #2D7D5A;
  }

  .ep-chart-source {
    font-size: 0.75rem;
    color: #64748b;
    text-align: right;
    margin-top: 0.5rem;
    font-style: italic;
  }

  .ep-scenario-hint {
    /* the long text does not widen its column, so the controls beside it keep their width */
    width: 0;
    min-width: 100%;
    font-size: 0.75rem;
    color: #64748b;
    margin-top: 0.3rem;
    line-height: 1.4;
  }


  .ep-chart-source a {
    color: #0369a1;
    text-decoration: none;
  }

  /* Larger eyebrow for THE CHALLENGE / THE WAY FORWARD */



  /* Remove inter-section gap — rely on section padding for breathing room */
  :global(#view-emissions .pillar-stack) {
    gap: 0;
  }

  /* Chart wrapper — mirrors chapter-card */
  .ep-chart-wrapper {
    border-top: 1px solid rgba(0, 0, 0, 0.06);
    padding: 48px 64px;
  }

  /* Map container — matches horizontal padding */
  :global(.map-charts-connected.emissions-map-block) {
    padding-left: 64px !important;
    padding-right: 64px !important;
  }

  @media (max-width: 900px) {
    :global(#view-emissions .chapter-card) {
      padding: 28px 24px;
    }
    .ep-chart-wrapper {
      padding: 28px 24px;
    }
    :global(.map-charts-connected.emissions-map-block) {
      padding-left: 24px !important;
      padding-right: 24px !important;
    }
    /* The block already has the page margin on phones */
    :global(.main-content .view-section .emissions-map-block .card-panel.map-card) {
      padding-left: 0 !important;
      padding-right: 0 !important;
    }
  }

  /* RESPONSIVE */

  .ep-levers-title { font-size: 1.15rem; font-weight: 800; color: #0f172a; margin: 2.25rem 0 0.9rem; }
  .ep-levers { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1.25rem 2.25rem; }
  .ep-levers li { display: flex; flex-direction: column; gap: 0.35rem; padding-top: 0.9rem; border-top: 2px solid #cbd5e1; font-size: 0.92rem; color: #475569; line-height: 1.55; }
  .ep-levers strong { font-size: 1rem; color: #0f172a; }
  .ep-levers a { margin-top: auto; color: #0369a1; font-weight: 600; text-decoration: none; }
  .ep-levers a:hover, .ep-levers a:focus-visible { text-decoration: underline; }

  .ep-notes { margin: 1.75rem 0 0; padding: 0.9rem 0 0 1.1rem; border-top: 1px solid #e2e8f0; font-size: 0.75rem; color: #475569; line-height: 1.55; }
  .ep-notes li { margin: 0 0 0.35rem; }
  .ep-notes a { color: #0369a1; }
  .emissions-map-block .map-card { margin-bottom: 0; }
  .emissions-map-block .ep-notes { margin: 0.5rem 0 2.5rem; border-top: none; }
  :global(#emissions-filters-panel .filter-label) { color: #475569; }
  .emissions-map-block .map-card a, .ep-chart-source a { color: #0369a1; text-decoration: underline; text-underline-offset: 2px; }
  :global(#emissions-filters-panel.map-filters) { margin-top: 0; border-top: none; padding-top: 0; }

  @media (max-width: 760px) {
    .ep-levers { grid-template-columns: 1fr; }
  }
</style>
