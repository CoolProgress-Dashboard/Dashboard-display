<script lang="ts">
  import { CHART_FONT } from '$lib/components/charts/scenario-lines';
  import PageLanding from '$lib/components/shared/PageLanding.svelte';
  import { scenarioLinesOption, type ScenarioLine } from '$lib/components/charts/scenario-lines';
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/stores';
  import {
    CLASP_SCENARIO_NAMES, CLASP_APPLIANCES, CLASP_APPLIANCE_SHORT,
    HEAT_SCENARIOS, HEAT_SCENARIO_NAMES, HEAT_SUBSECTOR_SHORT,
    SUPABASE_URL, SUPABASE_KEY,
    CLASP_DATASET_VERSION, CLASP_LOADED_AT
  } from '$lib/components/shared/config';
  import { mt } from '$lib/components/shared/config';
  import { EMISSION_APPLIANCE, SCENARIO, EMISSION, NO_DATA } from '$lib/components/shared/colors';
  import { loadEmissionsHeavyData, loadApplianceChartData, buildApplianceTimeseries } from '$lib/services/dashboard-data';
  import type { ApplianceTimeseriesRecord } from '$lib/services/dashboard-types';
  import ApplianceGrowthChart from '$lib/components/charts/ApplianceGrowthChart.svelte';

  export let active: boolean = false;
  export let onPillarInfoClick: (() => void) | null = null;
  // Data props — passed from dashboard sub-route pages
  export let claspEnergy: any[] = [];
  export let subcool: any[] = [];
  export let countries: any[] = [];
  export let emissions: any[] = [];
  export let regions: any[] = [];
  export let applianceTimeseries: any[] = [];
  export let coolingMilestones: any[] = [];
  // Populated inside onMount after heavy data loads; declared here so Svelte
  // reactivity propagates it as a prop to ApplianceGrowthChart.
  let computedApplianceTimeseries: ApplianceTimeseriesRecord[] = [];
  // Tracks whether Phase 2 heavy data (map + trajectory chart) has loaded
  let mapDataLoaded = false;
  export let emissionsYear: number = 2030;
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
    let emissionsRegion = '';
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

    // Complete ISO 3166-1 numeric to alpha-3 mapping
    const countryIdToCode: Record<string, string> = {
      '4': 'AFG', '8': 'ALB', '12': 'DZA', '16': 'ASM', '20': 'AND',
      '24': 'AGO', '28': 'ATG', '31': 'AZE', '32': 'ARG', '36': 'AUS',
      '40': 'AUT', '44': 'BHS', '48': 'BHR', '50': 'BGD', '51': 'ARM',
      '52': 'BRB', '56': 'BEL', '60': 'BMU', '64': 'BTN', '68': 'BOL',
      '70': 'BIH', '72': 'BWA', '76': 'BRA', '84': 'BLZ', '90': 'SLB',
      '96': 'BRN', '100': 'BGR', '104': 'MMR', '108': 'BDI', '112': 'BLR',
      '116': 'KHM', '120': 'CMR', '124': 'CAN', '132': 'CPV', '140': 'CAF',
      '144': 'LKA', '148': 'TCD', '152': 'CHL', '156': 'CHN', '158': 'TWN',
      '170': 'COL', '174': 'COM', '178': 'COG', '180': 'COD', '184': 'COK',
      '188': 'CRI', '191': 'HRV', '192': 'CUB', '196': 'CYP', '203': 'CZE',
      '204': 'BEN', '208': 'DNK', '212': 'DMA', '214': 'DOM', '218': 'ECU',
      '222': 'SLV', '226': 'GNQ', '231': 'ETH', '232': 'ERI', '233': 'EST',
      '238': 'FLK', '242': 'FJI', '246': 'FIN', '250': 'FRA', '260': 'ATF',
      '262': 'DJI', '266': 'GAB', '268': 'GEO', '270': 'GMB', '275': 'PSE',
      '276': 'DEU', '288': 'GHA', '296': 'KIR', '300': 'GRC', '304': 'DNK',
      '308': 'GRD', '320': 'GTM', '324': 'GIN', '328': 'GUY', '332': 'HTI',
      '340': 'HND', '348': 'HUN', '352': 'ISL', '356': 'IND', '360': 'IDN',
      '364': 'IRN', '368': 'IRQ', '372': 'IRL', '376': 'ISR', '380': 'ITA',
      '384': 'CIV', '388': 'JAM', '392': 'JPN', '398': 'KAZ', '400': 'JOR',
      '404': 'KEN', '408': 'PRK', '410': 'KOR', '414': 'KWT', '417': 'KGZ',
      '418': 'LAO', '422': 'LBN', '426': 'LSO', '428': 'LVA', '430': 'LBR',
      '434': 'LBY', '440': 'LTU', '442': 'LUX', '450': 'MDG', '454': 'MWI',
      '458': 'MYS', '462': 'MDV', '466': 'MLI', '470': 'MLT', '478': 'MRT',
      '480': 'MUS', '484': 'MEX', '496': 'MNG', '498': 'MDA', '499': 'MNE',
      '504': 'MAR', '508': 'MOZ', '512': 'OMN', '516': 'NAM', '520': 'NRU',
      '524': 'NPL', '528': 'NLD', '540': 'NCL', '548': 'VUT', '554': 'NZL',
      '558': 'NIC', '562': 'NER', '566': 'NGA', '570': 'NIU', '578': 'NOR',
      '583': 'FSM', '584': 'MHL', '585': 'PLW', '586': 'PAK', '591': 'PAN',
      '598': 'PNG', '600': 'PRY', '604': 'PER', '608': 'PHL', '616': 'POL',
      '620': 'PRT', '624': 'GNB', '626': 'TLS', '630': 'USA', '634': 'QAT',
      '642': 'ROU', '643': 'RUS', '646': 'RWA', '659': 'KNA', '662': 'LCA',
      '670': 'VCT', '678': 'STP', '682': 'SAU', '686': 'SEN', '688': 'SRB',
      '690': 'SYC', '694': 'SLE', '702': 'SGP', '703': 'SVK', '704': 'VNM',
      '705': 'SVN', '706': 'SOM', '710': 'ZAF', '716': 'ZWE', '724': 'ESP',
      '728': 'SSD', '729': 'SDN', '732': 'ESH', '740': 'SUR', '748': 'SWZ',
      '752': 'SWE', '756': 'CHE', '760': 'SYR', '762': 'TJK', '764': 'THA',
      '768': 'TGO', '776': 'TON', '780': 'TTO', '784': 'ARE', '788': 'TUN',
      '792': 'TUR', '795': 'TKM', '798': 'TUV', '800': 'UGA', '804': 'UKR',
      '807': 'MKD', '818': 'EGY', '826': 'GBR', '834': 'TZA', '840': 'USA',
      '854': 'BFA', '858': 'URY', '860': 'UZB', '862': 'VEN', '882': 'WSM',
      '887': 'YEM', '894': 'ZMB'
    };

    function normalizeId(id: string | number | null | undefined): string {
      if (id === undefined || id === null) return '';
      const num = parseInt(String(id), 10);
      if (isNaN(num)) return String(id);
      return String(num);
    }

    // ---- data helpers ----

    function getCountryRegion(code: string): string {
      const rec = regionsData.find((r: any) => r.country_code === code);
      return rec?.region || '';
    }

    function getClaspCO2(record: any, scenario: string): number {
      switch (scenario) {
        case 'BAU': return record.bau_co2_mt || 0;
        case 'GB':  return record.gb_co2_mt  || 0;
        case 'NZH': return record.nzh_co2_mt || 0;
        case 'BAT': return record.bat_co2_mt  || 0;
        default:    return record.bau_co2_mt  || 0;
      }
    }

    // Direct and total emissions include HFCs, so they are CO₂e; CLASP and GCI indirect rows are energy CO₂.
    function unitLabel(): string {
      return emissionsDataSource === 'subcool' && emissionsType !== 'indirect' ? 'Mt CO₂e/yr' : 'Mt CO₂/yr';
    }

    function noClaspAppliancesSelected(): boolean {
      return emissionsDataSource === 'clasp' && localEmissionsAppliances.length === 0;
    }

    function getFilteredClaspData() {
      return localClaspEnergy.filter((r: any) => {
        if (r.year !== localEmissionsYear) return false;
        if (!localEmissionsAppliances.includes(r.appliance)) return false;
        if (emissionsRegion) {
          if (getCountryRegion(r.country_code) !== emissionsRegion) return false;
        }
        return true;
      });
    }

    function getFilteredSubcoolData() {
      return subcoolData.filter((r: any) => {
        if (r.year !== localEmissionsYear) return false;
        if (r.scenario_name !== emissionsScenario) return false;
        if (emissionsRegion) {
          if (getCountryRegion(r.country_code) !== emissionsRegion) return false;
        }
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

    // Fixed classes in Mt a year, so a colour means the same amount in every year and for every filter.
    // Each step is about three times the one before: most countries sit below 10, a few above 100.
    const EMISSION_CLASSES = [
      { from: 0,   color: '#fff3b0', range: 'below 1' },
      { from: 1,   color: '#fdd268', range: '1 to 3' },
      { from: 3,   color: '#f99b3e', range: '3 to 10' },
      { from: 10,  color: '#e4572e', range: '10 to 30' },
      { from: 30,  color: '#ad1f23', range: '30 to 100' },
      { from: 100, color: '#5a0a14', range: '100 and above' },
    ];

    function getEmissionsColor(value: number): string {
      if (!value) return NO_DATA;
      return EMISSION_CLASSES.findLast(c => value >= c.from)?.color ?? NO_DATA;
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
          if (emissionsRegion && getCountryRegion(r.country_code) !== emissionsRegion) return false;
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
          if (emissionsRegion && getCountryRegion(r.country_code) !== emissionsRegion) return false;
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
        if (labelEl) labelEl.textContent = 'Annual indirect emissions (Mt CO₂/yr):';
        return;
      }
      container.innerHTML = [...EMISSION_CLASSES, { color: NO_DATA, range: 'No data' }].map(c =>
        `<div class="legend-item"><div class="legend-color" style="background:${c.color}"></div>${c.range}</div>`
      ).join('');
      // Update legend label to reflect current emission type
      const labelEl = document.getElementById('emissions-legend-label');
      if (labelEl) {
        const typeText = emissionsDataSource === 'subcool'
          ? (emissionsType === 'direct' ? 'Annual direct emissions (Mt CO₂e/yr):' : emissionsType === 'indirect' ? 'Annual indirect emissions (Mt CO₂/yr):' : 'Annual total emissions (Mt CO₂e/yr):')
          : 'Annual indirect emissions (Mt CO₂/yr):';
        labelEl.textContent = typeText;
      }
    }

    // Bar under the map: share of countries in each colour class
    function updateEmissionsProgress() {
      const bar = document.getElementById('emissions-progress');
      if (!bar) return;
      const colors = Object.values(getCountryValuesForMap()).filter(v => v > 0).map(getEmissionsColor);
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
          return getEmissionsColor(countryValues[code] || 0);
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
      const code = countryIdToCode[normalizeId(d.id)];
      if (!code) {
        tt.innerHTML = `<em>Unknown country</em>`;
        tt.style.opacity = '1';
        tt.style.left = (event.pageX + 10) + 'px';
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
            : `<strong>${countryName}</strong><br><em>No CLASP data available</em>`;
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
          tooltipContent = `<strong>${countryName}</strong><br>
            <span style="color:#64748b;font-size:0.85em">CLASP (Indirect) | ${scenarioName} | ${localEmissionsYear}</span><br>
            <strong>Indirect: ${mt(total)} Mt CO₂/yr</strong><br>${breakdown}`;
        }
      } else {
        const countryRecords = subcoolData.filter((r: any) =>
          r.country_code === code && r.year === localEmissionsYear && r.scenario_name === emissionsScenario
        );
        if (countryRecords.length === 0) {
          tooltipContent = `<strong>${countryName}</strong><br><em>No GCI data available</em>`;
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
          const typeLabel = emissionsType === 'direct' ? 'Direct' : emissionsType === 'indirect' ? 'Indirect' : 'Total';
          const displayValue = emissionsType === 'direct' ? direct : emissionsType === 'indirect' ? indirect : total;
          let breakdown = '';
          Object.entries(bySubsector).forEach(([sub, vals]) => {
            const subVal = emissionsType === 'direct' ? (vals as any).direct : emissionsType === 'indirect' ? (vals as any).indirect : ((vals as any).direct + (vals as any).indirect);
            if (subVal > 0) breakdown += `${(HEAT_SUBSECTOR_SHORT as any)[sub] || sub}: ${mt(subVal)} Mt/yr<br>`;
          });
          tooltipContent = `<strong>${countryName}</strong><br>
            <span style="color:#64748b;font-size:0.85em">GCI/HEAT | ${scenarioName} | ${localEmissionsYear}</span><br>
            <strong>${typeLabel}: ${mt(displayValue)} ${unitLabel()}</strong><br>${breakdown}`;
        }
      }
      tt.innerHTML = tooltipContent;
      tt.style.opacity = '1';
      tt.style.left = (event.pageX + 10) + 'px';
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
      const code = countryIdToCode[normalizeId(d.id)];
      if (!code) return;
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
      const regionRec = regionsData.find((r: any) => r.country_code === code);
      const region = regionRec?.region || country.region || 'N/A';
      const applianceColors: Record<string, string> = {
        'Air Conditioning': EMISSION_APPLIANCE.AC,
        'Ceiling and Portable Fans': EMISSION_APPLIANCE.FANS,
        'Refrigerator-Freezers': EMISSION_APPLIANCE.FRIDGES,
        'Split residential air conditioners': EMISSION_APPLIANCE.AC,
        'Domestic refrigeration': EMISSION_APPLIANCE.FRIDGES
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
        dataSourceLabel = 'CLASP (Indirect)';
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
        dataSourceLabel = 'GCI Data';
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
          stackedSeriesData.push({ name: 'Direct (Refrigerants)', data: directData, color: emissionTypeColors['Direct'] });
        }
        if (emissionsType !== 'direct' && indirectData.some(v => v > 0)) {
          stackedSeriesData.push({ name: 'Indirect (Energy)', data: indirectData, color: emissionTypeColors['Indirect'] });
        }
        const currentYearSubcoolData = countrySubcoolData.filter((r: any) => r.year === localEmissionsYear);
        const directTotal   = currentYearSubcoolData.reduce((sum: number, r: any) => sum + (r.direct_emission_mt   || 0), 0);
        const indirectTotal = currentYearSubcoolData.reduce((sum: number, r: any) => sum + (r.indirect_emission_mt || 0), 0);
        // Pie follows the Direct/Indirect selector so it matches the header total (EM-37)
        if (emissionsType !== 'indirect' && directTotal > 0) currentYearBreakdown.push({ name: 'Direct', value: directTotal, color: emissionTypeColors['Direct'] });
        if (emissionsType !== 'direct' && indirectTotal > 0) currentYearBreakdown.push({ name: 'Indirect', value: indirectTotal, color: emissionTypeColors['Indirect'] });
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
      let comparisonYear = baselineYear;
      if (baselineYearIndex !== -1 && localEmissionsYear >= baselineYear) {
        const baselineTotal = stackedSeriesData.reduce((sum, s) => sum + (s.data[baselineYearIndex] || 0), 0);
        const selectedYearIndex = years.indexOf(localEmissionsYear);
        const selectedYearTotal = selectedYearIndex !== -1
          ? stackedSeriesData.reduce((sum, s) => sum + (s.data[selectedYearIndex] || 0), 0)
          : currentYearTotal;
        const change = selectedYearTotal - baselineTotal;
        if (baselineTotal > 0) changePercent = ((change / baselineTotal) * 100).toFixed(1);
        changeColor = change > 0 ? '#ef4444' : change < 0 ? '#22c55e' : '#64748b';
        changeIcon  = change > 0 ? 'fa-arrow-up' : change < 0 ? 'fa-arrow-down' : 'fa-minus';
        comparisonText = 'vs 2025';
      } else if (years.length >= 2) {
        const firstYearTotal = stackedSeriesData.reduce((sum, s) => sum + (s.data[0] || 0), 0);
        const change = currentYearTotal - firstYearTotal;
        if (firstYearTotal > 0) changePercent = ((change / firstYearTotal) * 100).toFixed(1);
        changeColor = change > 0 ? '#ef4444' : change < 0 ? '#22c55e' : '#64748b';
        changeIcon  = change > 0 ? 'fa-arrow-up' : change < 0 ? 'fa-arrow-down' : 'fa-minus';
        comparisonText = `vs ${years[0]}`;
        comparisonYear = years[0];
      }
      const lineChartTitle = emissionsDataSource === 'clasp'
        ? 'Emissions by Appliance Over Time'
        : emissionsType === 'direct'
          ? 'Direct Emissions Over Time'
          : emissionsType === 'indirect'
            ? 'Indirect Emissions Over Time'
            : 'Direct vs Indirect Emissions Over Time';
      const trendDirection = Number(changePercent) > 0 ? 'increase' : Number(changePercent) < 0 ? 'decrease' : 'remain stable';
      const trendDescription = years.length >= 2
        ? `Emissions are projected to ${trendDirection} by ${Math.abs(Number(changePercent))}% from ${comparisonYear} to ${localEmissionsYear} under the ${scenarioLabel} scenario.`
        : 'Insufficient data to calculate trend.';
      const topSource = currentYearBreakdown.length > 0
        ? currentYearBreakdown.reduce((a, b) => a.value > b.value ? a : b)
        : null;
      const breakdownDescription = topSource
        ? `In ${localEmissionsYear}, ${topSource.name} accounts for the largest share at ${((topSource.value / (currentYearBreakdownTotal || currentYearTotal)) * 100).toFixed(0)}% (${mt(topSource.value)} ${unitLabel()}).`
        : 'No detailed breakdown available for the selected year.';

      const emissionTypeLabel = emissionsDataSource === 'clasp'
        ? 'Indirect (Energy)'
        : emissionsType === 'total' ? 'Total Emissions'
        : emissionsType === 'direct' ? 'Direct Emissions'
        : 'Indirect Emissions';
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
              <div style="display:flex;align-items:baseline;gap:0.5rem;">
                <span style="font-size:1.15rem;font-weight:800;color:#0f172a;letter-spacing:-0.01em;">${country.country_name}</span>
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
            ${trendDescription} ${breakdownDescription}
            <span style="display:block;margin-top:0.5rem;font-size:0.75rem;color:#64748b;">
              <em>Data source: ${dataSourceLabel} • Scenario: ${scenarioLabel}</em>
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
              grid: { top: 30, right: 25, bottom: 32, left: 66 },
              legend: { show: true, top: 0, left: 'center', itemWidth: 14, itemHeight: 10, textStyle: { fontSize: 12, color: '#475569', fontWeight: 500 }, itemGap: 10 },
              xAxis: { type: 'category', data: years.map(String), axisLabel: { fontSize: 12, fontWeight: 500, color: '#475569' }, axisLine: { lineStyle: { color: '#cbd5e1' } }, axisTick: { show: false }, boundaryGap: false },
              yAxis: { type: 'value', minInterval: 0.1, axisLabel: { fontSize: 12, fontWeight: 500, color: '#475569', formatter: (v: number) => v.toLocaleString('en-GB', { maximumFractionDigits: 1 }) }, splitLine: { lineStyle: { color: '#e2e8f0' } }, name: `Annual emissions (${unitLabel()})`, nameLocation: 'middle', nameGap: 50, nameTextStyle: { fontSize: 12, color: '#64748b', fontWeight: 500 } },
              series: stackedSeriesData.map(s => ({ name: s.name, type: 'line', stack: 'total', smooth: true, symbol: 'none', color: s.color, lineStyle: { width: 0 }, areaStyle: { opacity: 0.8 }, emphasis: { focus: 'series' }, data: s.data })),
              tooltip: { trigger: 'axis', textStyle: { fontSize: 12 }, axisPointer: { type: 'cross', lineStyle: { type: 'solid' }, crossStyle: { type: 'solid' }, label: { backgroundColor: '#6a7985' } }, formatter: (params: any) => { let total = 0; let html = `<strong style="font-size:12px">${params[0].axisValue}</strong><br/>`; params.forEach((p: any) => { if (p.value > 0) { html += `<span style="display:inline-block;width:8px;height:8px;background:${p.color};border-radius:50%;margin-right:4px;"></span>${p.seriesName}: ${mt(p.value)} Mt/yr<br/>`; total += p.value; } }); html += `<strong>Total: ${mt(total)} Mt/yr</strong>`; return html; } }
            });
          } else if (lineContainer) {
            lineContainer.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;color: #64748b;font-size:0.75rem;">No data available</div>';
          }
          if (pieContainer && currentYearBreakdown.length > 0) {
            emissionsCountryPieChart = echartsLib.init(pieContainer, { textStyle: { fontFamily: CHART_FONT } });
            emissionsCountryPieChart.setOption({
              tooltip: { trigger: 'item', textStyle: { fontSize: 12 }, formatter: (params: any) => `<strong>${params.name}</strong><br/>${mt(params.value)} ${unitLabel()} (${params.percent}%)` },
              legend: { show: false },
              series: [{ type: 'pie', radius: ['32%', '56%'], center: ['50%', '52%'], avoidLabelOverlap: true, itemStyle: { borderRadius: 4, borderColor: '#fff', borderWidth: 2 }, label: { show: true, position: 'outside', fontSize: 13, fontWeight: 500, color: '#475569', overflow: 'break', formatter: (params: any) => `${params.name}\n${params.percent}%` }, labelLine: { show: true, length: 6, length2: 6 }, emphasis: { label: { show: true, fontSize: 15, fontWeight: 'bold' }, itemStyle: { shadowBlur: 10, shadowOffsetX: 0, shadowColor: 'rgba(0,0,0,0.5)' } }, data: currentYearBreakdown.map(c => ({ name: c.name, value: c.value, itemStyle: { color: c.color } })) }]
            });
          } else if (pieContainer) {
            pieContainer.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;color: #64748b;font-size:0.75rem;">No data for selected year</div>';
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
      // x-axis runs 2023–2050 (min=2023 so 2025 sits slightly right of y-axis)
      // BAU gets a 2023 value so the tail starts exactly at the y-axis
      const projYears = [2025, 2030, 2035, 2040, 2045, 2050];
      const bauYears  = [2023, 2025, 2030, 2035, 2040, 2045, 2050];
      const series: ScenarioLine[] = [];

      const CLASP_CHART_SCENARIOS = ['BAU', 'GB', 'BAT'];
      const CLASP_LINE_COLORS: Record<string, string> = {
        BAU: SCENARIO.BAU,
        GB:  SCENARIO.GB,
        BAT: SCENARIO.BAT,
      };

      // BAU 2023 tail point uses the actual 2023 CLASP rows (numbers audit A50); interpolation
      // between 2020 and 2025 is only a fallback if the 2023 rows are missing.
      const bauSum = (year: number) => +localClaspEnergy
        .filter((r: any) => r.year === year && localEmissionsAppliances.includes(r.appliance))
        .reduce((t: number, r: any) => t + getClaspCO2(r, 'BAU'), 0).toFixed(1);
      const bau2023Actual = bauSum(2023);
      const bau2023 = bau2023Actual > 0 ? bau2023Actual : +(bauSum(2020) * 0.4 + bauSum(2025) * 0.6).toFixed(1);

      CLASP_CHART_SCENARIOS.forEach((scenario) => {
        const dataYears = scenario === 'BAU' ? bauYears : projYears;
        const xyData: [number, number][] = dataYears.map((y) => {
          if (scenario === 'BAU' && y === 2023) return [2023, bau2023];
          const filtered = localClaspEnergy.filter((r: any) =>
            r.year === y && localEmissionsAppliances.includes(r.appliance)
          );
          const val = +filtered.reduce((total: number, r: any) => total + getClaspCO2(r, scenario), 0).toFixed(1);
          return [y, val];
        });
        series.push({ name: (CLASP_SCENARIO_NAMES as any)[scenario], color: CLASP_LINE_COLORS[scenario], data: xyData });
      });

      setChart('chart-emissions-timeline-static', scenarioLinesOption(series, {
        min: 2023, max: 2050, startYear: 2025, unit: 'Mt CO₂/yr',
        caption: 'Yearly emissions from electricity use, in million tonnes of CO₂ (Mt)',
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

    // ---- region filter population ----

    function populateEmissionsRegionFilter() {
      const select = document.getElementById('emissions-region-select') as HTMLSelectElement | null;
      if (!select) return;
      const regions = new Set<string>();
      regionsData.forEach((r: any) => { if (r.region) regions.add(r.region); });
      select.innerHTML = '<option value="">All Regions</option>';
      Array.from(regions).sort().forEach(r => {
        const opt = document.createElement('option');
        opt.value = r; opt.textContent = r;
        select.appendChild(opt);
      });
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
          .attr('data-code', (dd: any) => countryIdToCode[normalizeId(dd.id)] || '')
          .attr('fill', (dd: any) => {
            const code = countryIdToCode[normalizeId(dd.id)];
            return getEmissionsColor(countryValues[code] || 0);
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
            scenarioSelect.innerHTML = '';
            // NZH retired per Ari/CLASP 2026-04-22
            const scenarios = emissionsDataSource === 'clasp' ? ['BAU', 'GB', 'BAT'] : HEAT_SCENARIOS;
            const names     = emissionsDataSource === 'clasp' ? CLASP_SCENARIO_NAMES : HEAT_SCENARIO_NAMES;
            (scenarios as string[]).forEach(s => {
              const opt = document.createElement('option');
              opt.value = s; opt.textContent = (names as any)[s] || s;
              scenarioSelect.appendChild(opt);
            });
            emissionsScenario = (scenarios as string[])[0];
            updateScenarioHint();
            syncYearRange();
          }
          // Toggle appliance row vs emission-type row
          const appRow  = document.getElementById('emissions-appliance-row');
          const typeRow = document.getElementById('emissions-type-row');
          if (appRow)  appRow.style.display  = emissionsDataSource === 'clasp'   ? 'flex' : 'none';
          if (typeRow) typeRow.style.display  = emissionsDataSource === 'subcool' ? 'flex' : 'none';
          // Toggle source citation
          const creditClasp = document.getElementById('emissions-source-credit-clasp');
          const creditGci   = document.getElementById('emissions-source-credit-gci');
          if (creditClasp) creditClasp.style.display = emissionsDataSource === 'clasp' ? 'inline-flex' : 'none';
          if (creditGci)   creditGci.style.display   = emissionsDataSource === 'subcool' ? 'inline-flex' : 'none';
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
      // Kigali+ data start in 2025; the other scenarios start in 2020
      const syncYearRange = () => {
        if (!emissionsYearSlider) return;
        const min = emissionsScenario === 'KIP_PLUS' ? 2025 : 2020;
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

      // Scenario assumption hints (NZH retired per Ari/CLASP 2026-04-22)
      const SCENARIO_HINTS: Record<string, string> = {
        'BAU':  'No new policies beyond today\'s baseline',
        'GB':   'Appliance standards rise to recommended global benchmark levels',
        'BAT':  'Average efficiency rises to match today\'s best available technology',
        'KIP':      'Full Kigali Amendment phase-down schedule implemented',
        'KIP_PLUS': 'Accelerated phase-down beyond Kigali Amendment targets',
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

      // Region dropdown
      const emissionsRegionSelect = document.getElementById('emissions-region-select') as HTMLSelectElement | null;
      if (emissionsRegionSelect) {
        emissionsRegionSelect.addEventListener('change', () => {
          emissionsRegion = emissionsRegionSelect.value;
          updateEmissionsView(echartsLib);
        });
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
        populateEmissionsRegionFilter();
        await initEmissionsMap(echartsLib);
        setupEmissionsEventHandlers(echartsLib);
        showGlobalEmissionsDetail();
        syncPanelVisibility();

        // Phase 1b — kick off chart data fetch in the background (does NOT block the map).
        // Uses loadApplianceChartData (fewer columns, filtered HEAT scenarios) so it
        // completes long before the full heavy-data load. The chart switches from its
        // static fallback to live data as soon as this resolves.
        loadApplianceChartData(SUPABASE_URL, SUPABASE_KEY)
          .then(({ clasp, subcool: sc }) => {
            computedApplianceTimeseries = buildApplianceTimeseries(clasp, sc);
          })
          .catch(err => console.error('EmissionsPillar: chart data load failed', err));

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
    <PageLanding view="emissions" />

    <!-- 1 · WHAT DRIVES IT -->
    <div class="ep-chart-wrapper">
      <h2 data-topic="What drives it" class="sec-title">Air conditioners cause almost all of the growth.</h2>
      <p class="sec-body">Without new policies, emissions from household air conditioners more than double between 2025 and 2050. Emissions from refrigerators and fans stay almost flat.</p>
      <ApplianceGrowthChart
        applianceTimeseries={computedApplianceTimeseries}
        {coolingMilestones}
      />
    </div>

    <!-- 2 · WHERE IT HAPPENS -->
    <div class="chapter-card ep-map-intro" class:revealed>
      <h2 data-topic="Where it happens" class="sec-title">Emissions are highest in China and India.</h2>
      <p class="sec-body">The map shows each country's emissions from household air conditioners and refrigerators. Click a country, or choose it under "Country Selected" in the menu, to see its electricity and refrigerant emissions up to 2050.</p>
    </div>

    <div class="map-charts-connected emissions-map-block">
    <div class="map-section">
    <div class="card-panel map-card" style="padding: 0 0 0.5rem;">
      <!-- Filters, above the map they control -->
      <div class="map-filters" id="emissions-filters-panel">
        <div class="filter-row" style="gap: 1rem; flex-wrap: nowrap; align-items: flex-start;">
          <!-- Data Source Toggle -->
          <div class="filter-group">
            <span class="filter-label" id="emissions-source-label">Source</span>
            <div class="toggle-group" id="emissions-source-toggles" role="group" aria-labelledby="emissions-source-label">
              <button class="toggle-btn active" data-source="subcool" type="button" aria-pressed="true" title="Direct and indirect emissions with Kigali scenarios (GCI/GIZ data)">GCI</button>
              <button class="toggle-btn" data-source="clasp" type="button" aria-pressed="false" title="Indirect emissions only (energy-related CO₂) by appliance">CLASP</button>
            </div>
          </div>

          <!-- Year Slider -->
          <div class="filter-group" style="min-width: 180px;">
            <label class="filter-label" for="emissions-year-slider">Year</label>
            <div style="display: flex; align-items: center; gap: 0.5rem;">
              <span id="emissions-year-min" style="font-size: 0.75rem; color: #64748b; font-weight: 600; white-space: nowrap;">2020</span>
              <div style="flex: 1; position: relative; padding-top: 1.6rem;">
                <span id="emissions-year-display" style="position: absolute; top: 0; left: 33.33%; transform: translateX(-50%); font-size: 0.75rem; color: #64748b; font-weight: 600; white-space: nowrap; pointer-events: none;">2030</span>
                <input type="range" id="emissions-year-slider" min="2020" max="2050" value="2030" style="width: 100%; display: block;" />
              </div>
              <span style="font-size: 0.75rem; color: #64748b; font-weight: 600; white-space: nowrap;">2050</span>
            </div>
          </div>

          <!-- Scenario Dropdown -->
          <div class="filter-group">
            <label class="filter-label" for="emissions-scenario-select">Scenario</label>
            <select id="emissions-scenario-select" class="filter-select" style="min-width: 120px;">
              <option value="BAU">Business as Usual</option>
              <option value="KIP">Kigali Implementation</option>
              <option value="KIP_PLUS">Kigali+</option>
            </select>
            <div id="emissions-scenario-hint" class="ep-scenario-hint">No new policies beyond today's baseline</div>
          </div>

          <!-- Emission Type Toggles (for Subcool/GCI) -->
          <div class="filter-group" id="emissions-type-row">
            <span class="filter-label" id="emissions-type-label">Emissions Type</span>
            <div class="toggle-group" id="emissions-type-toggles" role="group" aria-labelledby="emissions-type-label">
              <button class="toggle-btn active" data-type="total" type="button" aria-pressed="true">Total</button>
              <button class="toggle-btn" data-type="direct" type="button" aria-pressed="false">Direct</button>
              <button class="toggle-btn" data-type="indirect" type="button" aria-pressed="false">Indirect</button>
            </div>
          </div>

          <!-- Appliance Toggles (for CLASP) - shown when CLASP selected -->
          <div class="filter-group" id="emissions-appliance-row" style="display: none;">
            <span class="filter-label" id="emissions-appliance-label">Appliances</span>
            <div class="toggle-group" id="emissions-appliance-toggles" role="group" aria-labelledby="emissions-appliance-label">
              <button class="toggle-btn active" data-appliance="Air Conditioning" type="button" aria-pressed="true">Household AC</button>
              <button class="toggle-btn active" data-appliance="Refrigerator-Freezers" type="button" aria-pressed="true">Household Refrigerators</button>
              <button class="toggle-btn active" data-appliance="Ceiling and Portable Fans" type="button" aria-pressed="true">Household Fans</button>
            </div>
          </div>
        </div>
      </div>
      <div id="emissions-clasp-note" style="display: none; font-size: 0.75rem; color: #64748b; margin-bottom: 0.5rem; padding: 0.35rem 0.5rem; background: rgba(3,105,161,0.04); border-left: 2px solid #0369a1; border-radius: 0 4px 4px 0;">
        <i class="fa-solid fa-circle-info" style="color: #0369a1; margin-right: 0.3rem; font-size: 0.75rem;"></i>
        <strong>CLASP view:</strong> Only indirect emissions from energy consumption are shown. Switch to GCI for direct + indirect emissions.
      </div>
      <div style="position: relative;">
        <div id="emissions-map-container" class="map-surface"></div>
        {#if !mapDataLoaded}
          <div class="ep-loading-overlay">
            <i class="fa-solid fa-spinner fa-spin"></i>
            <span>Loading data…</span>
          </div>
        {/if}
      </div>
      <div class="legend legend-row">
        <span class="legend-label" id="emissions-legend-label">Annual total emissions (Mt CO₂e/yr):</span>
        <div id="emissions-legend" class="legend-items"></div>
      </div>
      <div class="progress-bar" id="emissions-progress"></div>

      <!-- Map Source Citation -->
      <div style="display: flex; align-items: center; gap: 0.5rem; padding: 0.4rem 0 0.25rem; border-top: 1px solid #f1f5f9; margin-top: 0.4rem;">
        <span style="font-size: 0.75rem; color: #64748b; font-weight: 500; white-space: nowrap;">Data source:</span>
        <div id="emissions-source-credit-clasp" style="display: none;">
          <a href="https://www.clasp.ngo/tools/mepsy/" target="_blank" rel="noopener noreferrer"
            style="display: inline-flex; align-items: center; gap: 0.35rem; text-decoration: none; color: #0369a1; font-size: 0.75rem;">
            <img src="/images/clasp-logo.png" alt="CLASP" style="height: 16px; width: auto; object-fit: contain; opacity: 0.85;" />
            <span style="font-weight: 500;">Mepsy Tool</span>
            <i class="fa-solid fa-arrow-up-right-from-square" style="font-size: 0.75rem; opacity: 0.7;"></i>
          </a>
          <span style="font-size: 0.75rem; color: #64748b; border-left: 1px solid #e2e8f0; padding-left: 0.5rem;">
            {#if CLASP_DATASET_VERSION}v{CLASP_DATASET_VERSION}{/if}{#if CLASP_DATASET_VERSION && CLASP_LOADED_AT} &middot; {/if}{#if CLASP_LOADED_AT}loaded {CLASP_LOADED_AT}{/if}
          </span>
        </div>
        <div id="emissions-source-credit-gci" style="display: inline-flex; align-items: center; gap: 0.5rem;">
          <a href="https://www.green-cooling-initiative.org/country-data#!total-emissions/all-sectors/absolute" target="_blank" rel="noopener noreferrer"
            style="display: inline-flex; align-items: center; gap: 0.35rem; text-decoration: none; color: #0369a1; font-size: 0.75rem;">
            <img src="/images/giz-logo.png" alt="GIZ" style="height: 16px; width: auto; object-fit: contain; opacity: 0.85;" />
            <img src="/images/heat-logo.png" alt="HEAT GmbH" style="height: 16px; width: auto; object-fit: contain; opacity: 0.85;" />
            <span style="font-weight: 500;">Green Cooling Initiative Country Data</span>
            <i class="fa-solid fa-arrow-up-right-from-square" style="font-size: 0.75rem; opacity: 0.7;"></i>
          </a>
        </div>
      </div>
    </div>

    </div><!-- /map-section -->
    <div id="emissions-charts-container" class="charts-section"></div>
    <div class="country-card-inline" id="emissions-country-detail" style="display: none;">
      <div class="country-detail"></div>
    </div>
    <ol class="ep-notes">
      <li>The colours show absolute emissions. They are not adjusted for population or climate, so the map does not rank how well countries perform.</li>
      <li>The map uses the Green Cooling Initiative model. Its electricity emissions are higher than those in the CLASP model used for the two charts, so the totals should not be compared. <a href="/methodology/emissions-map">Methodology</a></li>
      <li>In the map data for 2030, air conditioners in China emit about 15 times as much as refrigerators. In most other large countries it is one to five times as much. China's value should therefore be read with care.</li>
    </ol>
    </div><!-- /map-charts-connected -->

    <!-- 3 · HOW FAR IT CAN FALL -->
    <div class="ep-chart-wrapper">
      <h2 data-topic="How far it can fall" class="sec-title">Better technology can turn the growth into a decline.</h2>
      <p class="sec-body">With the most efficient appliances on sale today, electricity emissions in 2050 would be 60% lower than without new policies, and below today's level.</p>
      <div style="position: relative;">
        <div id="chart-emissions-timeline-static" class="chart-surface" style="width:100%;height:340px;min-height:340px;"></div>
        {#if !mapDataLoaded}
          <div class="ep-loading-overlay">
            <i class="fa-solid fa-spinner fa-spin"></i>
            <span>Loading data…</span>
          </div>
        {/if}
      </div>
      <div class="ep-scenario-legend">
        <div class="ep-scenario-item">
          <span class="ep-scenario-dot" style="background:{SCENARIO.BAU}"></span>
          <span><strong>Business as Usual (BAU):</strong> No new policies. New appliances stay at today's baseline efficiency.</span>
        </div>
        <div class="ep-scenario-item">
          <span class="ep-scenario-dot" style="background:{SCENARIO.GB}"></span>
          <span><strong>Global Benchmark (GB):</strong> Standards rise to the levels recommended by CLASP and United for Efficiency (U4E).</span>
        </div>
        <div class="ep-scenario-item">
          <span class="ep-scenario-dot" style="background:{SCENARIO.BAT}"></span>
          <span><strong>Best Available Technology (BAT):</strong> Every new appliance matches the most efficient models on sale today.</span>
        </div>
      </div>
      <div class="ep-chart-source" style="display:flex;justify-content:flex-start;align-items:center;gap:0.5rem;flex-wrap:wrap;font-size:0.75rem;margin-top:1rem;">
        <span>Data from the <a href="https://www.clasp.ngo/tools/mepsy/" target="_blank" rel="noopener noreferrer">Mepsy tool</a></span>
        <a href="https://www.clasp.ngo/tools/mepsy/" target="_blank" rel="noopener noreferrer">
          <img src="/images/clasp-logo.png" alt="CLASP" style="height:16px;vertical-align:middle;opacity:0.8;" />
        </a>
      </div>

      <h3 class="ep-levers-title">Three steps bring emissions down</h3>
      <ol class="ep-levers">
        <li><strong>Efficient appliances</strong><span>60% lower electricity emissions in 2050 with the best technology.</span><a href="/dashboard/meps">Product Efficiency <i class="fa-solid fa-arrow-right"></i></a></li>
        <li><strong>Climate-friendly refrigerants</strong><span>80% lower refrigerant emissions in 2050 when the Kigali Amendment is implemented.</span><a href="/dashboard/kigali">Refrigerant Transition <i class="fa-solid fa-arrow-right"></i></a></li>
        <li><strong>Clean electricity</strong><span>Removes the electricity emissions that remain after efficiency.</span><a href="/dashboard/policy">Policy <i class="fa-solid fa-arrow-right"></i></a></li>
      </ol>

      <ol class="ep-notes">
        <li>The figures cover household air conditioners, refrigerators and fans. The map shows fans only in the CLASP view. The whole cooling sector, with commercial cooling and the cold chain, emitted 4.1 Gt CO₂e in 2022 (<a href="https://www.unep.org/resources/global-cooling-watch-2025" target="_blank" rel="noopener noreferrer">UNEP Global Cooling Watch 2025</a>). There, refrigerants cause about one third of the emissions. Here it is about one fifth, because this page counts only household equipment, for 2025 and with other models.</li>
        <li>Electricity emissions come from the CLASP Mepsy tool and refrigerant emissions from the Green Cooling Initiative (GIZ and HEAT). Fans contain no refrigerant.</li>
        <li>The 80% compares full implementation of the Kigali Amendment with no new policies, 117.1 against 600.9 Mt CO₂e in 2050.</li>
      </ol>
      <details class="page-fold">
        <summary>Further reading</summary>
        <ul>
          <li><a href="https://climateactiontracker.org" target="_blank" rel="noopener noreferrer">Climate Action Tracker</a></li>
          <li><a href="https://www.climatewatchdata.org" target="_blank" rel="noopener noreferrer">Climate Watch</a></li>
          <li><a href="https://www.iea.org/reports/electricity-2026" target="_blank" rel="noopener noreferrer">IEA Electricity 2026</a></li>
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
    font-size: 0.75rem;
    color: #64748b;
    font-style: italic;
    margin-top: 0.3rem;
    line-height: 1.4;
  }

  .ep-scenario-legend {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    margin-top: 0.75rem;
    font-size: 0.75rem;
    color: #475569;
    line-height: 1.5;
  }

  .ep-scenario-item {
    display: flex;
    align-items: flex-start;
    gap: 0.5rem;
  }

  .ep-scenario-dot {
    display: inline-block;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    flex-shrink: 0;
    margin-top: 0.3rem;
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
  .emissions-map-block .ep-notes { margin-bottom: 2.5rem; }
  :global(#emissions-filters-panel.map-filters) { margin-top: 0; border-top: none; padding-top: 0; }

  @media (max-width: 760px) {
    .ep-levers { grid-template-columns: 1fr; }
  }
</style>
