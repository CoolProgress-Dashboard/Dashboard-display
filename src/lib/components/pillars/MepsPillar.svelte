<script lang="ts">
  import { CHART_FONT } from '$lib/components/charts/scenario-lines';
  import JraiaProgress from './JraiaProgress.svelte';
  import PageLanding from '$lib/components/shared/PageLanding.svelte';
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { STATUS, NO_DATA } from '$lib/components/shared/colors';
  import MepsLevelChart from '$lib/components/charts/MepsLevelChart.svelte';
  import MepsLookup from '$lib/components/charts/MepsLookup.svelte';
  import PeakLoadChart from '$lib/components/charts/PeakLoadChart.svelte';
  import type { Meps, Country, MepsTimelineRecord, MepsLevelRecord } from '$lib/services/dashboard-types';

  export let active: boolean = false;
  // Passed by the route; kept for API compatibility with the pillar info modal
  export let onPillarInfoClick: (() => void) | null = null;
  export let mepsRegionData: Array<{ name: string; meps: number; labels: number; total: number }> = [];
  export let mepsEquipmentData: Array<{ type: string; meps: number; labels: number }> = [];
  export let mepsShowRegionCard: boolean = true;
  export let mepsEquipmentCountryHtml: string = '';
  // Props providing raw MEPS records and country list for the D3 choropleth maps
  export let mepsData: Meps[] = [];
  export let countries: Country[] = [];
  // Supabase meps_level_timeline_v2 rows for the stringency chart (falls back
  // to the bundled v2 JSON inside MepsLevelChart when empty)
  export let mepsTimeline: MepsTimelineRecord[] = [];
  export let mepsLevels: MepsLevelRecord[] = [];

  // Animated stat cards data

  // Chart highlights

  // Asia programme cards. Facts checked against the linked source; an empty
  // fact means it could not be verified, so only name and link are shown.
  const asiaProgrammes: Array<{ country: string; programme: string; fact: string; source: string; url: string }> = [
    {
      country: 'Singapore',
      programme: 'NEA Mandatory Energy Labelling and MEPS',
      fact: 'Between 2015 and 2024 the average efficiency of air conditioners improved by 61% and of refrigerators by 45%, saving households over S$560 million a year (NEA, June 2026).',
      source: 'NEA',
      url: 'https://www.nea.gov.sg/media/news/news/index/regulations-strengthened-to-encourage-more-energy-efficient-purchases'
    },
    {
      country: 'India',
      programme: 'BEE Standards and Labelling (star labels)',
      fact: 'Star labelling began in May 2006. Room air conditioners and frost-free refrigerators are among the appliances with mandatory labels.',
      source: 'Bureau of Energy Efficiency',
      url: 'https://beeindia.gov.in/show_content.php?level=1&lid=322&ls_id=372'
    },
    {
      country: 'Indonesia',
      programme: 'ESDM SKEM (AC MEPS and star rating)',
      fact: 'AC efficiency is set in CSPF. A 2023 Ministerial Decision sets a minimum CSPF of 3.4 and a star rating of up to 4 stars.',
      source: 'ESDM',
      url: 'https://www.esdm.go.id/en/media-center/news-archives/tingkatkan-efisiensi-energi-pemerintah-terus-perbarui-nilai-skem'
    },
    {
      country: 'Thailand',
      programme: 'EGAT Energy Efficiency Label No. 5 (air conditioners)',
      fact: 'A voluntary label that EGAT has run for over 30 years.',
      source: 'EGAT',
      url: 'https://www.egat.co.th/home/en/?p=19566'
    },
    {
      country: 'South Korea',
      programme: 'Energy Efficiency Grade Label',
      fact: 'A mandatory label with grades 1 to 5, adopted in 1993 and applied together with MEPS.',
      source: 'CLASP Policy Resource Center',
      url: 'https://cprc-clasp.ngo/policies/energy-efficiency-grade-label-air-conditioners'
    },
    {
      country: 'Japan',
      programme: 'Top Runner Programme (ECCJ)',
      fact: 'Target standards for home air conditioners were set in 2006 and extended to commercial units in 2008.',
      source: 'ECCJ',
      url: 'https://www.eccj.or.jp/top_runner/'
    },
    {
      country: 'Philippines',
      programme: 'DOE Philippine Energy Labelling Programme',
      fact: '',
      source: 'Philippine Energy Plan 2023 to 2050, Vol. II',
      url: 'https://doe.gov.ph/sites/default/files/pdf/pep/PEP%202023-2050%20%28Volume%20II%29.pdf'
    },
    {
      country: 'ASEAN',
      programme: 'Harmonised air conditioner MEPS',
      fact: 'The regional target for 2020 was CSPF 3.08 for models under 3.52 kW cooling capacity.',
      source: 'ASEAN Centre for Energy',
      url: 'https://aseanenergy.org/blogs/aseans-path-to-harmonised-air-conditioner-standards-progress-challenges-and-economic-implications'
    }
  ];


  let revealed = false;
  let lookupCountry = 'NGA';
  let lookupAppliance = 'Air Conditioning';

  // Country sync — exposed after D3 init
  let _applyMepsCountry: ((code: string | null) => void) | null = null;
  $: { const _c = $page?.url?.searchParams?.get('country') ?? null; if (_applyMepsCountry) _applyMepsCountry(_c); }

  onMount(() => {
    // Reveal animation timer
    const revealTimer = setTimeout(() => {
      revealed = true;
    }, 150);

    // =========================================================
    // MEPS PILLAR — D3 MAP & ECHARTS INITIALIZATION
    // Extracted from _page_legacy.svelte onMount closure.
    // All functions are self-contained within this onMount so
    // they close over the reactive Svelte props (mepsData,
    // countries) and local state variables
    // declared below.
    // =========================================================

    // ---- Local state (mirrors legacy page-level variables) ----
    let mepsRegionFilter = '';
    // Default appliance set before any async init so a deep-linked country
    // (?country=XXX) is never evaluated against an empty filter (ME-31)
    let mepsEquipmentTypes: string[] = ['Air Conditioning'];
    let selectedMepsCountry = '';
    const EQUIP_LABELS: Record<string, string> = { 'Air Conditioning': 'Household air conditioners', 'Domestic Refrigeration': 'Household refrigerators', 'Fans': 'Household fans' };
    let mepsMapSvg: any = null;

    // ---- ECharts instance registry ----
    const charts: Record<string, any> = {};
    const chartObservers: Map<string, ResizeObserver> = new Map();

    // ---- Tooltip element (shared map tooltip in the DOM) ----
    const tooltip = document.getElementById('tooltip') as HTMLElement | null;

    // ---- Bundled D3 (same as Kigali, no CDN; ME-41) ----
    let d3Ref: any = null;

    // ---- Escape DB strings before inserting them into innerHTML (ME-41) ----
    const esc = (v: unknown): string => String(v ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

    // ---- ISO numeric → alpha-3 mapping (complete; aligned with the Kigali table, ME-30) ----
    const countryIdToCode: Record<string, string> = {
      '4': 'AFG', '8': 'ALB', '12': 'DZA', '16': 'ASM', '20': 'AND',
      '24': 'AGO', '28': 'ATG', '31': 'AZE', '32': 'ARG', '36': 'AUS',
      '40': 'AUT', '44': 'BHS', '48': 'BHR', '50': 'BGD', '51': 'ARM',
      '52': 'BRB', '56': 'BEL', '60': 'BMU', '64': 'BTN', '68': 'BOL',
      '70': 'BIH', '72': 'BWA', '76': 'BRA', '84': 'BLZ', '86': 'IOT',
      '90': 'SLB', '96': 'BRN', '100': 'BGR', '104': 'MMR', '108': 'BDI',
      '112': 'BLR', '116': 'KHM', '120': 'CMR', '124': 'CAN', '132': 'CPV',
      '140': 'CAF', '144': 'LKA', '148': 'TCD', '152': 'CHL', '156': 'CHN',
      '158': 'TWN', '170': 'COL', '174': 'COM', '178': 'COG', '180': 'COD',
      '184': 'COK', '188': 'CRI', '191': 'HRV', '192': 'CUB', '196': 'CYP',
      '203': 'CZE', '204': 'BEN', '208': 'DNK', '212': 'DMA', '214': 'DOM',
      '218': 'ECU', '222': 'SLV', '226': 'GNQ', '231': 'ETH', '232': 'ERI',
      '233': 'EST', '238': 'FLK', '242': 'FJI', '246': 'FIN', '250': 'FRA',
      '260': 'ATF', '262': 'DJI', '266': 'GAB', '268': 'GEO', '270': 'GMB',
      '275': 'PSE', '276': 'DEU', '288': 'GHA', '296': 'KIR', '300': 'GRC',
      '304': 'GRL', '308': 'GRD', '320': 'GTM', '324': 'GIN', '328': 'GUY',
      '332': 'HTI', '340': 'HND', '344': 'HKG', '348': 'HUN', '352': 'ISL',
      '356': 'IND', '360': 'IDN', '364': 'IRN', '368': 'IRQ', '372': 'IRL',
      '376': 'ISR', '380': 'ITA', '384': 'CIV', '388': 'JAM', '392': 'JPN',
      '398': 'KAZ', '400': 'JOR', '404': 'KEN', '408': 'PRK', '410': 'KOR',
      '414': 'KWT', '417': 'KGZ', '418': 'LAO', '422': 'LBN', '426': 'LSO',
      '428': 'LVA', '430': 'LBR', '434': 'LBY', '440': 'LTU', '442': 'LUX',
      '450': 'MDG', '454': 'MWI', '458': 'MYS', '462': 'MDV', '466': 'MLI',
      '470': 'MLT', '478': 'MRT', '480': 'MUS', '484': 'MEX', '496': 'MNG',
      '498': 'MDA', '499': 'MNE', '504': 'MAR', '508': 'MOZ', '512': 'OMN',
      '516': 'NAM', '520': 'NRU', '524': 'NPL', '528': 'NLD', '540': 'NCL',
      '548': 'VUT', '554': 'NZL', '558': 'NIC', '562': 'NER', '566': 'NGA',
      '570': 'NIU', '578': 'NOR', '583': 'FSM', '584': 'MHL', '585': 'PLW',
      '586': 'PAK', '591': 'PAN', '598': 'PNG', '600': 'PRY', '604': 'PER',
      '608': 'PHL', '616': 'POL', '620': 'PRT', '624': 'GNB', '626': 'TLS',
      '630': 'PRI', '634': 'QAT', '642': 'ROU', '643': 'RUS', '646': 'RWA',
      '659': 'KNA', '662': 'LCA', '670': 'VCT', '678': 'STP', '682': 'SAU',
      '686': 'SEN', '688': 'SRB', '690': 'SYC', '694': 'SLE', '702': 'SGP',
      '703': 'SVK', '704': 'VNM', '705': 'SVN', '706': 'SOM', '710': 'ZAF',
      '716': 'ZWE', '724': 'ESP', '728': 'SSD', '729': 'SDN', '732': 'ESH',
      '740': 'SUR', '748': 'SWZ', '752': 'SWE', '756': 'CHE', '760': 'SYR',
      '762': 'TJK', '764': 'THA', '768': 'TGO', '776': 'TON', '780': 'TTO',
      '784': 'ARE', '788': 'TUN', '792': 'TUR', '795': 'TKM', '798': 'TUV',
      '800': 'UGA', '804': 'UKR', '807': 'MKD', '818': 'EGY', '826': 'GBR',
      '834': 'TZA', '840': 'USA', '854': 'BFA', '858': 'URY', '860': 'UZB',
      '862': 'VEN', '882': 'WSM', '887': 'YEM', '894': 'ZMB'
    };

    function normalizeId(id: string | number | null | undefined): string {
      if (id === undefined || id === null) return '';
      const num = parseInt(String(id), 10);
      if (isNaN(num)) return String(id);
      return String(num);
    }

    // ---- Region merge map ----
    const REGION_MAP: Record<string, string> = {
      'Eastern Asia': 'Asia', 'South-eastern Asia': 'Asia', 'Southern Asia': 'Asia',
      'Central Asia': 'Asia', 'East Asia & Pacific': 'Asia', 'South Asia': 'Asia',
      'East Asia': 'Asia', 'Southeast Asia': 'Asia', 'Asia': 'Asia',
      'Sub-Saharan Africa': 'Africa', 'Northern Africa': 'Africa', 'North Africa': 'Africa', 'Africa': 'Africa',
      'Latin America': 'Americas', 'Latin America & Caribbean': 'Americas', 'Northern America': 'Americas',
      'North America': 'Americas', 'Central America': 'Americas', 'South America': 'Americas',
      'Caribbean': 'Americas', 'Americas': 'Americas',
      'EU': 'Europe', 'Non-EU': 'Europe', 'Europe & Central Asia': 'Europe',
      'Western Europe': 'Europe', 'Eastern Europe': 'Europe', 'Europe': 'Europe',
      'Middle East & North Africa': 'Middle East', 'Middle East': 'Middle East',
      'Australia and New Zealand': 'Oceania', 'Polynesia': 'Oceania', 'Melanesia': 'Oceania',
      'Micronesia': 'Oceania', 'Oceania': 'Oceania', 'Pacific': 'Oceania'
    };

    function getMergedRegion(region: string | undefined | null): string {
      if (!region) return 'Other';
      return REGION_MAP[region] || 'Other';
    }

    // ---- Policy record classification helpers ----
    function isMepsRecord(r: Meps): boolean {
      return !!(r.policy_instrument?.includes('MEPS') || r.policy_instrument?.includes('Minimum Performance Standard'));
    }

    function isLabelRecord(r: Meps): boolean {
      return !!(r.policy_instrument?.includes('Label'));
    }

    // ---- Filter helpers (operate on the mepsData prop) ----
    function getFilteredMeps(): Meps[] {
      return mepsData.filter(m => {
        if (mepsRegionFilter && m.region !== mepsRegionFilter) return false;
        if (!mepsEquipmentTypes.includes(m.equipment_type || '')) return false;
        return true;
      });
    }

    function getMapFilteredMeps(): Meps[] {
      return mepsData.filter(m => {
        if (mepsRegionFilter && m.region !== mepsRegionFilter) return false;
        if (!mepsEquipmentTypes.includes(m.equipment_type || '')) return false;
        return true;
      });
    }

    // ---- MEPS status / colour helpers ----
    function getMepsStatus(code: string | undefined): { level: string; label: string } {
      if (!code) return { level: 'none', label: 'No data' };
      const records = getMapFilteredMeps().filter(m => m.country_code === code);
      if (!records.length) return { level: 'critical', label: 'No policy' };
      const hasMeps = records.some(r => isMepsRecord(r));
      const hasLabel = records.some(r => isLabelRecord(r));
      if (hasMeps && hasLabel) return { level: 'both', label: 'Standard and label' };
      if (hasMeps) return { level: 'meps', label: 'Standard only' };
      if (hasLabel) return { level: 'labels', label: 'Label only' };
      return { level: 'limited', label: 'Other policy' };
    }

    // Cool slate grey for "No Policies", clearly distinct from the warm
    // NO_DATA beige (ME-36)
    const NO_POLICY_GREY = '#b8c0cc';

    function getMepsColor(level: string): string {
      switch (level) {
        case 'both':     return STATUS.ADVANCED;
        case 'meps':     return '#5A8FC2';
        case 'labels':   return STATUS.DEVELOPING;
        case 'limited':  return STATUS.MINIMAL;
        case 'critical': return NO_POLICY_GREY;
        default:         return NO_DATA;
      }
    }

    // ---- ECharts helpers ----
    const getChartEl = (id: string) => document.getElementById(id) as HTMLDivElement | null;

    const setChart = (id: string, option: any) => {
      const el = getChartEl(id);
      if (!el) return;
      let needsInit = !charts[id];
      if (!needsInit && charts[id].getDom && charts[id].getDom() !== el) {
        if (chartObservers.has(id)) { chartObservers.get(id)!.disconnect(); chartObservers.delete(id); }
        charts[id].dispose();
        needsInit = true;
      }
      if (needsInit) {
        el.style.width = '';
        if (!el.style.height) el.style.height = el.style.minHeight || '280px';
        void el.offsetWidth;
        const echartsLib = (window as any).__echartsLib;
        if (!echartsLib) return;
        charts[id] = echartsLib.init(el, { textStyle: { fontFamily: CHART_FONT } });
      }
      charts[id].setOption(option, true);
      if (needsInit && !chartObservers.has(id)) {
        const obs = new ResizeObserver(() => {
          if (!charts[id]) return;
          const w = el.clientWidth;
          const h = el.clientHeight || parseInt(el.style.minHeight) || 280;
          if (w > 10 && h > 10) charts[id].resize({ width: w, height: h });
        });
        obs.observe(el);
        chartObservers.set(id, obs);
      }
    };

    // ---- Legend & progress bar updates ----
    function updateMepsLegend() {
      const legend = document.getElementById('meps-legend');
      if (!legend) return;
      legend.innerHTML = `
        <div class="legend-item"><div class="legend-color" style="background:${STATUS.ADVANCED}"></div>Standard and label</div>
        <div class="legend-item"><div class="legend-color" style="background:#5A8FC2"></div>Standard only</div>
        <div class="legend-item"><div class="legend-color" style="background:${STATUS.DEVELOPING}"></div>Label only</div>
        <div class="legend-item"><div class="legend-color" style="background:${STATUS.MINIMAL}"></div>Other policy</div>
        <div class="legend-item"><div class="legend-color" style="background:${NO_POLICY_GREY}"></div>No policy</div>
        <div class="legend-item"><div class="legend-color" style="background:${NO_DATA}"></div>No data</div>
      `;
    }

    // ---- Map colour update ----
    function updateMepsMap() {
      if (!mepsMapSvg) return;
      const d3Lib = d3Ref;
      if (!d3Lib) return;
      mepsMapSvg.selectAll('.country-path')
        .transition().duration(300)
        .attr('fill', function(this: any) {
          const code = d3Lib.select(this).attr('data-code');
          const status = getMepsStatus(code);
          return getMepsColor(status.level);
        });
      updateMepsLegend();
    }

    // ---- Meta pills / filter status bar ----
    function updateMepsMetaPills() {
      const regionPill = document.getElementById('meps-meta-region');
      const equipPill = document.getElementById('meps-meta-equipment');
      if (regionPill) regionPill.innerHTML = `<i class="fa-solid fa-earth-americas"></i> ${esc(mepsRegionFilter || 'All Regions')}`;
      if (equipPill) {
        const equipText = EQUIP_LABELS[mepsEquipmentTypes[0]] ?? mepsEquipmentTypes[0] ?? '';
        equipPill.innerHTML = `<i class="fa-solid fa-cogs"></i> ${equipText}`;
      }
      updateMepsFilterStatusBar();
    }

    function updateMepsFilterStatusBar() {
      const regionTag = document.getElementById('meps-filter-region');
      const equipTag = document.getElementById('meps-filter-equipment');
      if (regionTag) regionTag.innerHTML = `<i class="fa-solid fa-earth-americas"></i> ${esc(mepsRegionFilter || 'All Regions')}`;
      if (equipTag) {
        const equipText = EQUIP_LABELS[mepsEquipmentTypes[0]] ?? mepsEquipmentTypes[0] ?? '';
        equipTag.innerHTML = `<i class="fa-solid fa-cogs"></i> ${equipText}`;
      }
      const statusTitle = document.getElementById('meps-status-title');
      if (statusTitle) statusTitle.textContent = 'Product Efficiency Analysis';
    }

    // The map, its appliance buttons and the menu set the country and appliance of the lookup below the map
    function showInLookup(code: string) {
      selectedMepsCountry = code;
      lookupCountry = code;
    }

    // ---- Country charts (timeline + policy details) ----
    function updateMepsCountryCharts(code: string, records: Meps[]) {
      const country = countries.find(c => c.country_code === code);
      const countryName = country?.country_name || code;
      const equipTypes = ['Air Conditioning', 'Domestic Refrigeration', 'Fans'];
      const equipShort: Record<string, string> = { 'Air Conditioning': 'AC', 'Domestic Refrigeration': 'Fridge', 'Fans': 'Fans' };
      const equipColors: Record<string, string> = { 'Air Conditioning': '#2D7D5A', 'Domestic Refrigeration': '#52B788', 'Fans': '#D4A843' };

      // Update chart title elements
      const chart2Title = document.getElementById('meps-chart2-title');
      if (chart2Title) {
        chart2Title.innerHTML = `<span style="background:linear-gradient(135deg,${STATUS.ADVANCED},${STATUS.GOOD});color:white;padding:0.25rem 0.6rem;border-radius:4px;margin-right:0.4rem;">${esc(countryName)}</span> Policy Timeline`;
      }
      const setTitle = (id: string, text: string) => { const el = document.getElementById(id); if (el) el.textContent = text; };
      setTitle('meps-chart2-subtitle', 'When MEPS and Labels were introduced');
      const chart3Title = document.getElementById('meps-chart3-title');
      if (chart3Title) {
        chart3Title.innerHTML = `<span style="background:linear-gradient(135deg,${STATUS.ADVANCED},${STATUS.GOOD});color:white;padding:0.25rem 0.6rem;border-radius:4px;margin-right:0.4rem;">${esc(countryName)}</span> Policy Details`;
      }
      setTitle('meps-chart3-subtitle', 'Complete breakdown by appliance, instrument and status');

      mepsShowRegionCard = false;

      // Build timeline scatter series
      const timelineEvents: { year: number; name: string; equip: string; isMeps: boolean }[] = [];
      records.forEach(r => {
        const year = r.year_adopted || r.year_revised;
        if (!year) return;
        const name = r.policy_name || r.equipment_type || 'Policy';
        const equip = r.equipment_type || '';
        if (isMepsRecord(r)) timelineEvents.push({ year, name, equip, isMeps: true });
        if (isLabelRecord(r)) timelineEvents.push({ year, name, equip, isMeps: false });
      });

      const allEventYears = timelineEvents.map(e => e.year).filter(Boolean);
      const minYear = allEventYears.length ? Math.min(...allEventYears) : 2000;
      const maxYear = allEventYears.length ? Math.max(...allEventYears) : 2025;

      const jitterMap: Record<string, number> = {};
      const getJitter = (year: number, catIdx: number) => {
        const key = `${year}_${catIdx}`;
        const idx = jitterMap[key] || 0;
        jitterMap[key] = idx + 1;
        if (idx === 0) return 0;
        const sign = idx % 2 === 1 ? 1 : -1;
        return sign * Math.ceil(idx / 2) * 0.12;
      };

      const tlSeries: any[] = [];
      equipTypes.forEach(et => {
        const short = equipShort[et];
        const color = equipColors[et];
        const mepsTimeData = timelineEvents
          .filter(e => e.equip === et && e.isMeps)
          .map(e => ({ value: [e.year, 1 + getJitter(e.year, 1)], name: e.name }));
        if (mepsTimeData.length > 0) {
          tlSeries.push({ name: `${short} MEPS`, type: 'scatter', symbolSize: 14, symbol: 'circle', color, data: mepsTimeData, label: { show: false } });
        }
        const labelData = timelineEvents
          .filter(e => e.equip === et && !e.isMeps)
          .map(e => ({ value: [e.year, 0 + getJitter(e.year, 0)], name: e.name }));
        if (labelData.length > 0) {
          tlSeries.push({ name: `${short} Label`, type: 'scatter', symbolSize: 14, symbol: 'diamond', color, data: labelData, label: { show: false } });
        }
      });

      setChart('chart-meps-timeline', {
        tooltip: { trigger: 'item', formatter: (params: any) => `<strong>${esc(params.data.name)}</strong><br>Year: ${params.data.value[0]}<br>${params.seriesName}` },
        legend: { data: tlSeries.map(s => s.name), top: 0, textStyle: { fontSize: 12 }, itemWidth: 14, itemHeight: 10 },
        grid: { left: 70, right: 20, bottom: 35, top: '22%' },
        xAxis: {
          type: 'value', min: minYear - 1, max: maxYear + 1,
          axisLabel: { fontSize: 12, fontWeight: 'bold' as const, color: '#1e293b', formatter: (v: number) => String(Math.round(v)) },
          axisLine: { show: true, lineStyle: { color: '#cbd5e1' } },
          axisTick: { show: true, lineStyle: { color: '#cbd5e1' } },
          splitLine: { show: true, lineStyle: { opacity: 0.2 } }
        },
        yAxis: { type: 'value', min: -0.6, max: 1.6, splitNumber: 1, axisLabel: { show: false }, axisTick: { show: false }, axisLine: { show: false }, splitLine: { show: false } },
        series: [
          {
            type: 'scatter', data: [], silent: true,
            markLine: {
              silent: true, symbol: 'none', animation: false,
              data: [
                { yAxis: 0, label: { show: true, formatter: 'Labels', position: 'start', fontSize: 13, fontWeight: 'bold' as const, color: '#0f172a', padding: [0, 8, 0, 0] }, lineStyle: { type: 'solid', color: '#0f172a', opacity: 0.25, width: 1 } },
                { yAxis: 1, label: { show: true, formatter: 'MEPS', position: 'start', fontSize: 13, fontWeight: 'bold' as const, color: '#0f172a', padding: [0, 8, 0, 0] }, lineStyle: { type: 'solid', color: '#0f172a', opacity: 0.25, width: 1 } }
              ]
            }
          },
          ...tlSeries
        ]
      });

      // Build policy detail HTML cards and push to MepsEquipmentChart via prop
      let html = `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:1.25rem;">`;
      equipTypes.forEach(et => {
        const appRecs = records.filter(r => r.equipment_type === et);
        const color = equipColors[et];
        const mepsR = appRecs.filter(r => isMepsRecord(r));
        const labelsR = appRecs.filter(r => isLabelRecord(r));
        const mandatory = appRecs.filter(r => r.requirement_type === 'Mandatory').length;
        const voluntary = appRecs.filter(r => r.requirement_type === 'Voluntary').length;
        const adoptedYears = appRecs.map(r => r.year_adopted).filter(Boolean) as number[];
        const revisedYears = appRecs.map(r => r.year_revised).filter(Boolean) as number[];
        const firstAdopted = adoptedYears.length ? Math.min(...adoptedYears) : null;
        const lastRevised = revisedYears.length ? Math.max(...revisedYears) : null;
        html += `<div style="border:none;border-top:1px solid rgba(0,0,0,0.06);padding:1rem 0;border-left:none;">`;
        html += `<div style="display:flex;align-items:center;gap:0.5rem;margin-bottom:0.75rem;">
          <span style="font-weight:700;font-size:0.95rem;color:${color}">${EQUIP_LABELS[et] ?? et}</span>
          <span style="margin-left:auto;font-size:0.75rem;color:#64748b;background:#f1f5f9;padding:2px 8px;border-radius: 12px;">${appRecs.length} ${appRecs.length === 1 ? 'policy' : 'policies'}</span>
        </div>`;
        if (appRecs.length === 0) {
          html += `<div style="color: #64748b;font-size:0.8rem;font-style:italic;">No policies for this appliance</div>`;
        } else {
          html += `<div style="display:flex;gap:0.75rem;margin-bottom:0.75rem;flex-wrap:wrap;">
            <div style="font-size:0.75rem;color:#334155;"><span style="color:${STATUS.ADVANCED};font-weight:700;">${mepsR.length}</span> MEPS</div>
            <div style="font-size:0.75rem;color:#334155;"><span style="color:${STATUS.DEVELOPING};font-weight:700;">${labelsR.length}</span> Labels</div>
            <div style="font-size:0.75rem;color:#334155;"><span style="font-weight:600;">${mandatory}</span> Mandatory</div>
            <div style="font-size:0.75rem;color:#334155;"><span style="font-weight:600;">${voluntary}</span> Voluntary</div>
          </div>`;
          if (firstAdopted || lastRevised) {
            html += `<div style="font-size:0.75rem;color:#64748b;margin-bottom:0.6rem;">`;
            if (firstAdopted) html += `First adopted: <strong>${firstAdopted}</strong>`;
            if (firstAdopted && lastRevised) html += ` &middot; `;
            if (lastRevised) html += `Last revised: <strong>${lastRevised}</strong>`;
            html += `</div>`;
          }
          appRecs.forEach(r => {
            const name = r.policy_name || 'Unnamed Policy';
            const truncName = name.length > 80 ? name.substring(0, 77) + '...' : name;
            const hasMep = isMepsRecord(r);
            const hasLbl = isLabelRecord(r);
            const borderColor = hasMep ? '#2D7D5A' : '#D4A843';
            const typeBadges: string[] = [];
            if (hasMep) typeBadges.push(`<span style="font-size:0.75rem;background:#EBF4EE;color:#2D7D5A;padding:1px 5px;border-radius:3px;font-weight:600;">MEPS</span>`);
            if (hasLbl) typeBadges.push(`<span style="font-size:0.75rem;background:#fef3d0;color:#7a5a00;padding:1px 5px;border-radius:3px;font-weight:600;">Label</span>`);
            const reqBadge = r.requirement_type ? `<span style="font-size:0.75rem;background:#f1f5f9;color:#475569;padding:1px 5px;border-radius:3px;">${esc(r.requirement_type)}</span>` : '';
            html += `<div style="border-left:3px solid ${borderColor};padding:0.35rem 0 0.35rem 0.5rem;margin-bottom:0.4rem;background:transparent;border-radius:0;">
              <div style="font-size:0.75rem;color:#1e293b;line-height:1.4;">${esc(truncName)}</div>
              <div style="display:flex;gap:0.4rem;align-items:center;margin-top:0.2rem;flex-wrap:wrap;">
                ${typeBadges.join('')}
                ${reqBadge}
                ${r.year_adopted ? `<span style="font-size:0.75rem;color:#64748b;">${r.year_adopted}${r.year_revised && r.year_revised !== r.year_adopted ? ' (rev. ' + r.year_revised + ')' : ''}</span>` : ''}
                ${r.status ? `<span style="font-size:0.75rem;color: #64748b;">${esc(r.status)}</span>` : ''}
              </div>
            </div>`;
          });
        }
        html += `</div>`;
      });
      html += `</div>`;
      mepsEquipmentCountryHtml = html;
    }

    // ---- Global chart update (region + equipment coverage charts) ----
    function updateMepsGlobalCharts() {
      const filtered = getFilteredMeps();

      const setTitle = (id: string, text: string) => { const el = document.getElementById(id); if (el) el.textContent = text; };
      setTitle('meps-chart2-title', 'Policy Adoption Timeline');
      setTitle('meps-chart2-subtitle', 'Cumulative MEPS & Labels adoption over time');
      setTitle('meps-chart3-title', 'Equipment Type Coverage');
      setTitle('meps-chart3-subtitle', 'Countries with MEPS vs Labels by appliance');

      mepsShowRegionCard = true;
      mepsEquipmentCountryHtml = '';

      const REGION_TOTALS: Record<string, number> = {
        'Asia': 49, 'Africa': 54, 'Americas': 35, 'Europe': 44, 'Middle East': 17, 'Oceania': 14
      };
      const regionStats: Record<string, { meps: Set<string>; labels: Set<string> }> = {};
      filtered.forEach(m => {
        const r = getMergedRegion(m.region);
        if (!regionStats[r]) regionStats[r] = { meps: new Set(), labels: new Set() };
        if (isMepsRecord(m)) regionStats[r].meps.add(m.country_code);
        if (isLabelRecord(m)) regionStats[r].labels.add(m.country_code);
      });
      const desiredOrder = ['Asia', 'Africa', 'Americas', 'Europe', 'Middle East', 'Oceania'];
      mepsRegionData = desiredOrder
        .filter(r => regionStats[r])
        .map(r => ({ name: r, meps: regionStats[r].meps.size, labels: regionStats[r].labels.size, total: REGION_TOTALS[r] || 1 }));

      // Cumulative timeline chart
      const yearMeps: Record<number, number> = {};
      const yearLabels: Record<number, number> = {};
      filtered.forEach(m => {
        if (m.year_adopted) {
          if (isMepsRecord(m)) yearMeps[m.year_adopted] = (yearMeps[m.year_adopted] || 0) + 1;
          if (isLabelRecord(m)) yearLabels[m.year_adopted] = (yearLabels[m.year_adopted] || 0) + 1;
        }
      });
      const allYears = [...new Set([...Object.keys(yearMeps), ...Object.keys(yearLabels)].map(Number))].sort((a, b) => a - b);
      let cumMeps = 0, cumLabels = 0;
      const cumMepsData = allYears.map(y => { cumMeps += (yearMeps[y] || 0); return cumMeps; });
      const cumLabelsData = allYears.map(y => { cumLabels += (yearLabels[y] || 0); return cumLabels; });

      setChart('chart-meps-timeline', {
        tooltip: { trigger: 'axis', formatter: (params: any) => { let tip = `<strong>${params[0].axisValue}</strong>`; params.forEach((p: any) => { tip += `<br>${p.marker} ${p.seriesName}: ${p.value}`; }); return tip; } },
        legend: { data: ['MEPS', 'Labels'], top: 5, textStyle: { fontSize: 12 } },
        grid: { left: '3%', right: '4%', bottom: '10%', top: '15%', containLabel: true },
        xAxis: { type: 'category', data: allYears.map(String), axisLabel: { fontSize: 12, interval: 'auto' } },
        yAxis: { type: 'value', name: 'Cumulative', nameTextStyle: { fontSize: 12 } },
        series: [
          { name: 'MEPS', type: 'line', data: cumMepsData, smooth: true, areaStyle: { opacity: 0.2 }, color: '#2D7D5A' },
          { name: 'Labels', type: 'line', data: cumLabelsData, smooth: true, areaStyle: { opacity: 0.2 }, color: '#D4A843' }
        ]
      });

      // Equipment coverage chart data
      const allMepsForEquipChart = mepsData.filter(m => {
        if (mepsRegionFilter && m.region !== mepsRegionFilter) return false;
        return true;
      });
      const equipTypes = ['Air Conditioning', 'Domestic Refrigeration', 'Fans'];
      mepsEquipmentData = equipTypes.map(et => ({
        type: et,
        meps: new Set(allMepsForEquipChart.filter(r => r.equipment_type === et && isMepsRecord(r)).map(r => r.country_code)).size,
        labels: new Set(allMepsForEquipChart.filter(r => r.equipment_type === et && isLabelRecord(r)).map(r => r.country_code)).size
      }));
    }

    // ---- Master MEPS update ----
    function updateMepsCharts() {
      if (selectedMepsCountry) {
        const records = mepsData.filter(m => m.country_code === selectedMepsCountry);
        updateMepsCountryCharts(selectedMepsCountry, records);
      } else {
        updateMepsGlobalCharts();
      }
    }

    function updateMepsView() {
      updateMepsMap();
      updateMepsCharts();
      updateMepsMetaPills();
      const viewingEl = document.getElementById('meps-viewing');
      if (viewingEl) viewingEl.textContent = mepsRegionFilter || 'Global';
    }

    // ---- Equipment type toggle filter initialisation ----
    function initMepsFilters() {
      const regionSelect = document.getElementById('meps-region-filter') as HTMLSelectElement | null;
      if (regionSelect) {
        const regions = new Set(mepsData.map(m => m.region).filter(Boolean));
        regionSelect.innerHTML = '<option value="">All Regions</option>';
        Array.from(regions).sort().forEach(r => {
          const opt = document.createElement('option');
          opt.value = r as string;
          opt.textContent = r as string;
          regionSelect.appendChild(opt);
        });
        regionSelect.addEventListener('change', () => {
          mepsRegionFilter = regionSelect.value;
          updateMepsView();
        });
      }

      // One appliance at a time: the map never combines appliance types
      const toggleContainer = document.getElementById('meps-equipment-toggles');
      if (toggleContainer) {
        const equipTypes = ['Air Conditioning', 'Domestic Refrigeration', 'Fans'];
        mepsEquipmentTypes = [equipTypes[0]];
        toggleContainer.innerHTML = '';
        equipTypes.forEach(et => {
          const btn = document.createElement('button');
          const isActive = et === equipTypes[0];
          btn.className = isActive ? 'toggle-btn active' : 'toggle-btn';
          btn.type = 'button';
          btn.dataset.equipment = et;
          btn.setAttribute('aria-pressed', String(isActive));
          btn.textContent = EQUIP_LABELS[et] ?? et;
          btn.addEventListener('click', () => {
            if (mepsEquipmentTypes[0] === et) return;
            mepsEquipmentTypes = [et];
            toggleContainer.querySelectorAll<HTMLButtonElement>('.toggle-btn').forEach(b => {
              const on = b.dataset.equipment === et;
              b.classList.toggle('active', on);
              b.setAttribute('aria-pressed', String(on));
            });
            updateMepsView();
            lookupAppliance = et;
          });
          toggleContainer.appendChild(btn);
        });
      }
    }

    // ---- Map height constants: MEPS coverage is shorter (has appliance toggles above),
    //      Inverter is taller (fewer controls, needs the extra space). ----
    const MEPS_MAP_HEIGHT = 480;

    // ---- MEPS choropleth D3 map ----
    async function initMepsMap(d3Lib: any, topojsonLib: any) {
      const container = document.getElementById('meps-map-container');
      if (!container) return;

      const width = container.clientWidth || 800;
      const height = container.clientHeight || MEPS_MAP_HEIGHT;

      mepsMapSvg = d3Lib.select('#meps-map-container')
        .append('svg')
        .attr('width', '100%')
        .attr('height', '100%')
        .attr('viewBox', `0 0 ${width} ${height}`)
        .attr('preserveAspectRatio', 'xMidYMid meet');

      const projection = d3Lib.geoNaturalEarth1()
        .fitExtent([[2, 2], [width - 2, height - 2]], { type: 'MultiPoint', coordinates: [[-180, 0], [180, 0], [0, 84], [0, -56]] });

      const path = d3Lib.geoPath().projection(projection);

      // Ocean click — deselect country and return to global view
      mepsMapSvg.append('rect')
        .attr('width', width).attr('height', height)
        .attr('fill', 'transparent')
        .style('cursor', 'pointer')
        .on('click', () => {
          selectedMepsCountry = '';
          mepsMapSvg.selectAll('.country-path').classed('country-selected', false);
          updateMepsView();
          if (typeof (window as any).__dashboardClearCountry === 'function') {
            (window as any).__dashboardClearCountry();
          }
        });

      try {
        const world = await d3Lib.json('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json');
        const countriesGeo = topojsonLib.feature(world, world.objects.countries);
        countriesGeo.features = countriesGeo.features.filter((d: any) => d.properties?.name !== 'Antarctica' && countryIdToCode[normalizeId(d.id)] !== 'ATA');

        mepsMapSvg.selectAll('path')
          .data(countriesGeo.features)
          .enter()
          .append('path')
          .attr('d', path)
          .attr('class', 'country-path')
          .attr('data-code', (d: any) => countryIdToCode[normalizeId(d.id)] || '')
          .attr('fill', (d: any) => {
            const code = countryIdToCode[normalizeId(d.id)];
            return getMepsColor(getMepsStatus(code).level);
          })
          .on('mouseover', (event: MouseEvent, d: any) => {
            const code = countryIdToCode[normalizeId(d.id)];
            const country = countries.find(c => c.country_code === code);
            const status = getMepsStatus(code);
            const recs = getMapFilteredMeps().filter(m => m.country_code === code);
            const updateYears = recs.map(r => r.year_revised || r.year_adopted).filter(Boolean) as number[];
            const lastUpdate = updateYears.length ? Math.max(...updateYears) : null;
            let html = `<strong style="font-size:1.05em;color:#0f2a47">${esc(country?.country_name || code || 'Unknown')}</strong>`
              + `<br><span style="font-size:0.8em;color:#64748b">${EQUIP_LABELS[mepsEquipmentTypes[0]] ?? ''}</span>`
              + `<br><span style="display:inline-flex;align-items:center;gap:5px;font-weight:700;color:#0f2a47"><span style="width:9px;height:9px;border-radius:50%;background:${getMepsColor(status.level)};display:inline-block;border:1px solid rgba(0,0,0,0.2)"></span>${status.label}</span>`;
            if (lastUpdate) html += `<br><span style="font-size:1.25em;font-weight:800;color:#0f2a47">Last updated: ${lastUpdate}</span>`;
            if (tooltip) {
              tooltip.innerHTML = html;
              (tooltip as any).style.opacity = 1;
              (tooltip as any).style.left = (event.pageX + 10) + 'px';
              (tooltip as any).style.top = (event.pageY + 10) + 'px';
            }
          })
          .on('mouseout', () => { if (tooltip) (tooltip as any).style.opacity = 0; })
          .on('click', (_event: MouseEvent, d: any) => {
            const code = countryIdToCode[normalizeId(d.id)];
            if (!code) return;
            const country = countries.find(c => c.country_code === code);
            if (!country) return;
            selectedMepsCountry = code;
            // Highlight selected country on map
            mepsMapSvg.selectAll('.country-path')
              .classed('country-selected', (pd: any) => countryIdToCode[normalizeId((pd as any).id)] === code);
            showInLookup(code);
            updateMepsView();
            if (typeof (window as any).__dashboardSetCountry === 'function') {
              (window as any).__dashboardSetCountry(code);
            }
          });

        updateMepsLegend();
      } catch (error) {
        console.error('MEPS map error:', error);
      }
    }

    // =========================================================
    // ASYNC INIT — load D3, TopoJSON, ECharts then run setup
    // =========================================================
    (async () => {
      try {
        const [d3Mod, topojsonMod] = await Promise.all([
          import('d3'),
          import('topojson-client')
        ]);
        const d3Lib: any = d3Mod;
        const topojsonLib: any = topojsonMod;
        d3Ref = d3Lib;

        // Expose ECharts on window so setChart can find it
        const echartsModule = await import('echarts');
        (window as any).__echartsLib = echartsModule;

        // Initialise filters (populates equipment toggle buttons)
        initMepsFilters();

        // Render MEPS coverage map immediately (visible on load)
        await initMepsMap(d3Lib, topojsonLib);

        // If URL had a country selected before D3 loaded, apply map highlight now
        if (selectedMepsCountry && mepsMapSvg) {
          const _code = selectedMepsCountry;
          mepsMapSvg.selectAll('.country-path')
            .classed('country-selected', (pd: any) => countryIdToCode[normalizeId((pd as any).id)] === _code);
        }

        // Initial render: keep a deep-linked country instead of resetting to
        // the global view (ME-31)
        if (selectedMepsCountry) {
          showInLookup(selectedMepsCountry);
          updateMepsView();
        } else {
          updateMepsGlobalCharts();
        }

      } catch (err) {
        console.error('MepsPillar init error:', err);
      }
    })();

      // ── Country sync (URL ↔ map) ──────────────────────────────────────────
      function applyMepsCountry(code: string | null) {
        if (!code) {
          selectedMepsCountry = '';
          if (mepsMapSvg) mepsMapSvg.selectAll('.country-path').classed('country-selected', false);
          updateMepsView();
          return;
        }
        const country = countries.find(c => c.country_code === code);
        if (!country) return;
        selectedMepsCountry = code;
        // Highlight on map using data-code attribute (works after D3 has loaded)
        if (mepsMapSvg) {
          const d3Lib = d3Ref;
          if (d3Lib) {
            mepsMapSvg.selectAll('.country-path')
              .classed('country-selected', function(this: any) {
                return d3Lib.select(this).attr('data-code') === code;
              });
          }
        }
        showInLookup(code);
        updateMepsView();
      }
      _applyMepsCountry = applyMepsCountry;
      const _initMepsCountry = new URLSearchParams(window.location.search).get('country');
      if (_initMepsCountry) applyMepsCountry(_initMepsCountry);

    // =========================================================
    // CLEANUP — dispose ECharts instances and observers
    // =========================================================
    return () => {
      clearTimeout(revealTimer);
      chartObservers.forEach(obs => obs.disconnect());
      chartObservers.clear();
      Object.values(charts).forEach((chart: any) => {
        try { chart.dispose(); } catch (_) { /* ignore */ }
      });
      // Remove map SVG to avoid duplicate renders on remount
      const mepsContainer = document.getElementById('meps-map-container');
      if (mepsContainer) mepsContainer.innerHTML = '';
    };
  });
</script>

<section id="view-meps" class="view-section" class:active>
  <div class="pillar-stack">
    <PageLanding view="meps" />
    <!-- WHO HAS STANDARDS -->

    <div class="chapter-card" class:revealed>
      <h2 class="sec-title" data-topic="Standards map">In more than 80 countries, a standard is already in force.</h2>
      <p class="sec-body">The count covers air conditioners, refrigerators and fans (<a href="https://cprc-clasp.ngo/" target="_blank" rel="noopener noreferrer">CLASP, 2026</a>). Others have adopted a standard or are preparing one. Choose an appliance, then click a country to see its rules below the map.</p>
    </div>

    <div class="card-panel map-card">
      <div>
        <h3 class="chart-title">Which countries have a minimum standard, a label or both</h3>
        <!-- Equipment toggles -->
        <div class="meps-map-toggles">
          <div class="toggle-group" id="meps-equipment-toggles">
            <!-- Populated dynamically by initMepsFilters -->
          </div>
        </div>
      </div>

      <div>
        <div id="meps-map-container" class="map-surface"></div>
        <div class="legend legend-row">
                    <div id="meps-legend" class="legend-items"></div>
        </div>
        <p class="chart-source">The map includes standards that are only adopted or in preparation, and it does not show how strict they are. Sweden appears as "Label only" because the source lists only its own label; the EU standards for air conditioners and refrigerators apply there too. Source: <a href="https://cprc-clasp.ngo/" target="_blank" rel="noopener noreferrer">CLASP Policy Resource Center</a></p>
      </div>
    </div>

    <div class="meps-level-wrapper">
      <MepsLookup {mepsData} {mepsTimeline} {countries} bind:selectedCountry={lookupCountry} bind:selectedAppliance={lookupAppliance} />
    </div>

    <!-- HOW STRICT -->

    <div class="chapter-card" class:revealed>
      <h2 class="sec-title" data-topic="How strict">Leading markets are tightening their rules.</h2>
      <p class="sec-body">Manufacturers sell their least efficient models where standards are low or missing, and every unit then stays in use for 10 to 12 years on average (<a href="https://www.iea.org/reports/the-future-of-cooling" target="_blank" rel="noopener noreferrer">IEA, 2018</a>). Singapore and Japan already reach the level that U4E recommends for small units in hot and humid climates, and so does China for inverter units that only cool. India, Brazil, the EU and the USA are still below it.</p>
    </div>

    <div class="meps-level-wrapper">
      <MepsLevelChart {mepsTimeline} {mepsLevels} />
      
    </div>

    <div class="chapter-card" class:revealed>
      <details class="page-fold">
        <summary>Recent changes in key markets</summary>
        <div>
      <div class="meps-updates-grid">
        <div class="meps-update-card">
          <div class="meps-update-flag"><i class="fa-solid fa-bolt" style="color:#c51b00;"></i></div>
          <div class="meps-update-body">
            <strong class="meps-update-country">China: Household Refrigerators</strong>
            <p>China issued GB 12021.2-2025 in 2025, mandatory from 1 June 2026. The revised standard redefines the national efficiency baseline roughly 40% tighter than the 2015 edition, so even the entry grade demands substantially better performance. As the world's largest refrigerator producer and market, the revision will ripple through export markets globally. Source: SAMR / CLASP.</p>
          </div>
        </div>
        <div class="meps-update-card">
          <div class="meps-update-flag"><i class="fa-solid fa-bolt" style="color:#008751;"></i></div>
          <div class="meps-update-body">
            <strong class="meps-update-country">Nigeria: Room Air Conditioners</strong>
            <p>Nigeria's Energy Commission and SON approved new AC MEPS on 25 February 2025, developed with U4E support. Measured in NSEER (Nigeria-specific seasonal bins), efficiency must improve 6% by 2026, 36% by 2029, and 48% by 2031, with a refrigerant GWP cap from 2029, a decisive step for one of Africa's fastest-growing AC markets. Source: U4E / ECN.</p>
          </div>
        </div>
        <div class="meps-update-card">
          <div class="meps-update-flag"><i class="fa-solid fa-bolt" style="color:#0369a1;"></i></div>
          <div class="meps-update-body">
            <strong class="meps-update-country">ASEAN: Regional Harmonization</strong>
            <p>ASEAN aims for a common minimum of CSPF 3.7 as a first step and 6.09 as a second. U4E recommended the second step for 2025; the <a href="https://aseanenergy.org/blogs/aseans-path-to-harmonised-air-conditioner-standards-progress-challenges-and-economic-implications" target="_blank" rel="noopener noreferrer">ASEAN Centre for Energy</a> now gives 2030. The second step is equal to China's floor for cooling-only inverter ACs (the line in the chart above shows the lower limit for units that also heat, CSPF 5.17). Singapore got there first: since April 2025 its single-split MEPS equals CSPF 6.10, the first ASEAN market to reach the U4E Group 1 recommendation. Several member states still sit near the old regional target of CSPF 3.08 (U4E, 2022), so the regional target remains the benchmark to legislate. Source: ACE / U4E / NEA.</p>
          </div>
        </div>
        <div class="meps-update-card">
          <div class="meps-update-flag"><i class="fa-solid fa-bolt" style="color:#7B5269;"></i></div>
          <div class="meps-update-body">
            <strong class="meps-update-country">East &amp; Southern Africa: Harmonized Regional MEPS</strong>
            <p>SADC approved harmonized AC and refrigerator MEPS in November 2023 (CSPF 4.5 now, 6.1 from 2027, matching the U4E recommendation), and the EAC gazetted identical standards in July 2025. Mauritius became the first country to enforce the AC standard nationally, from 1 September 2025; transposition elsewhere is under way. Source: SADCSTAN / EAC / U4E.</p>
          </div>
        </div>
      </div>
        </div>
      </details>
      <details class="page-fold">
        <summary>Regions and Asian programmes in detail</summary>
        <div>
      <div class="meps-regional-spotlights">
        <div class="meps-regional-card">
          <div class="meps-regional-icon" style="color: #D4A843">
            <i class="fa-solid fa-earth-asia"></i>
          </div>
          <div class="meps-regional-body">
            <strong class="meps-regional-title">ASEAN Harmonization</strong>
            <p>Southeast Asian economies are converging on shared MEPS frameworks through the ASEAN Economic Community. <strong>Singapore</strong> raised its MEPS again in April 2025 to CSPF 6.10, the U4E Group 1 level. <strong>Malaysia</strong> has had MEPS for room ACs since 2013 (CLASP records). <strong>The Philippines</strong> is developing updated MEPS with support from CLASP and the Department of Energy. <strong>Indonesia</strong> combines a minimum standard with efficiency labels in several steps. CLASP and U4E are supporting the region toward common test protocols, a prerequisite for cross-border market harmonization that would allow manufacturers to produce to a single regional standard.</p>
          </div>
        </div>
        <div class="meps-regional-card">
          <div class="meps-regional-icon" style="color: #0369a1">
            <i class="fa-solid fa-earth-africa"></i>
          </div>
          <div class="meps-regional-body">
            <strong class="meps-regional-title">Africa: Bridging the Efficiency Gap</strong>
            <p>Africa is expected to see the world's fastest growth in cooling demand, making the standards set today decisive. Regional blocs and national governments are moving from fragmented rules to harmonised, high-ambition MEPS across all sub-regions. In West Africa, ECOWAS has adopted regional MEPS and shared compliance tools are emerging. East and Southern Africa have gazetted and approved regional MEPS and labels for ACs and refrigerators, including tiered requirements that tighten over time and alignment to UNEP-U4E best-practice guidance. North Africa is tightening and extending long-running national standards. Central Africa has initiated a regional MEPS development track.</p>
          </div>
        </div>
      </div>
      <p style="margin:0.25rem 0 0.9rem;font-size:0.9rem;color:#475569;">Most room ACs are made and sold in Asia. These national and regional programmes set the bar for them.</p>
      <div class="meps-asia-grid">
        {#each asiaProgrammes as prog}
          <div class="meps-asia-card">
            <span class="meps-asia-country">{prog.country}</span>
            <strong class="meps-asia-programme">{prog.programme}</strong>
            {#if prog.fact}<p class="meps-asia-fact">{prog.fact}</p>{/if}
            <a class="meps-asia-link" href={prog.url} target="_blank" rel="noopener noreferrer">{prog.source} <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
          </div>
        {/each}
      </div>
        </div>
      </details>
    </div>

    <!-- WHAT IS SOLD -->
    <JraiaProgress section="inverter" />

    <!-- WHY IT MATTERS -->

    <div class="chapter-card" class:revealed>
      <h2 class="sec-title" data-topic="Why it matters">Efficient air conditioners keep the power grid stable.</h2>
      <p class="sec-body">On hot days, everyone cools at the same time. The less electricity each air conditioner needs, the fewer power plants a country has to build for those few hours.</p>
      <PeakLoadChart />
      <details class="page-fold">
        <summary>Air conditioners lose efficiency on the hottest days</summary>
        <div>
      <p class="sec-body">Most efficiency ratings for air conditioners are measured at 35°C outdoors. Many of the fastest-growing cooling markets regularly run far hotter, and the hotter it gets outside, the harder a unit must work. Lab tests in India by the <a href="https://www.downtoearth.org.in/environment/cse-study-questions-energy-performance-of-acs-with-bee-star-rating-55072" target="_blank" rel="noopener noreferrer">Centre for Science and Environment</a> found that above 35°C, efficiency falls by about <strong>2.5% for every extra degree</strong>, and at 45°C to 50°C units drew <strong>17% to 28% more power</strong> while delivering less cooling.</p>
      <p class="sec-body">Humidity adds a second load. Seasonal ratings based on local temperatures, such as India's ISEER or Nigeria's NSEER, give a far truer picture than a single test at 35°C.</p>
        </div>
      </details>
      <details class="page-fold">
        <summary>The Global Cooling Prize: five times lower climate impact</summary>
        <div>
      <p class="sec-body">The Global Cooling Prize, launched by the Government of India, Mission Innovation and RMI, set out to solve exactly this problem. Prototypes were field-tested near New Delhi and lab-tested in Ahmedabad and Chennai between September 2020 and March 2021, and the two winners, Daikin with Nikken Sekkei and Gree with Tsinghua University, achieved <strong>more than five times lower climate impact</strong> than a standard unit. Both did it by handling heat and humidity separately: Daikin with two adapted indoor units that control temperature and moisture independently, Gree by switching between vapour compression, evaporative cooling and ventilation depending on the weather outside. Their lifecycle cost of ownership was estimated at around half that of the baseline unit. These designs show how much headroom remains above today's standards, and why the next generation of MEPS should be tested under the hot, humid conditions where most new ACs will be installed.</p>
      <p class="meps-data-disclaimer"><i class="fa-solid fa-circle-info"></i> Sources: <a href="https://www.downtoearth.org.in/environment/cse-study-questions-energy-performance-of-acs-with-bee-star-rating-55072" target="_blank" rel="noopener noreferrer">CSE study on BEE-rated ACs (2016)</a>; <a href="https://globalcoolingprize.org/2021/04/" target="_blank" rel="noopener noreferrer">Global Cooling Prize winners announcement (2021)</a>.</p>
        </div>
      </details>
    </div>

    <!-- CLOSING THE GAP -->

    <div class="chapter-card" class:revealed>
      <h2 class="sec-title" data-topic="Closing the gap">Countries can move straight to high standards.</h2>
      <p class="sec-body">The model regulation of United for Efficiency (U4E) asks for a seasonal efficiency (CSPF) of at least 6.1 for small air conditioners in warm climates. The West African standard of 2017 equals only about 3.0 (<a href="/methodology/meps-stringency">how we compare the levels</a>). With the U4E model regulations, a country can skip decades of small steps and adopt a high standard directly.</p>
      <div class="side-note">
        <p><strong>What stronger standards could save.</strong> United for Efficiency has calculated the savings in electricity, emissions and money for <a href="https://csa.united4efficiency.org/" target="_blank" rel="noopener noreferrer">156 developing countries</a>. In Nigeria, the standard for air conditioners approved in February 2025 is expected to save 11.5 TWh of electricity a year by 2040, and 39 million tonnes of CO₂ in total between 2025 and 2040 (<a href="https://united4efficiency.org/nigerian-government-approves-new-meps-for-air-conditioners-to-boost-energy-efficiency/" target="_blank" rel="noopener noreferrer">U4E, 2025</a>).</p>
      </div>
      <details class="page-fold">
        <summary>Efficient fans: half the electricity for the same airflow</summary>
        <div>
      <p class="sec-body">Electric fans are the most widely owned cooling appliance in the world. For billions of people who cannot afford or access air conditioning they are the main way to keep cool, but they are not only a substitute: many households, for example in India, own both and use fans alongside their AC. That makes fans a critical target for efficiency standards. Super-efficient fans use about <strong>50% less electricity</strong> than conventional models (<a href="https://energyanalysis.lbl.gov/publications/potential-global-benefits-improved" target="_blank" rel="noopener noreferrer">LBNL, 2013</a>) while delivering equivalent or better airflow, thanks to brushless DC motor technology.</p>
      <p class="sec-body">India's BEE 5-star label programme has been instrumental in scaling the SEF market, achieving significant price reductions as volumes grow. A similar market transformation potential exists across South and Southeast Asia and Sub-Saharan Africa, regions where fan ownership is high, whether as the main cooling appliance or alongside a growing number of ACs. Extending fan MEPS to cover brushless DC technology, combined with energy labels, can leapfrog decades of gradual improvement.</p>
        </div>
      </details>
      <details class="page-fold">
        <summary>Efficiency makes cooling affordable (CLASP)</summary>
        <div>
      <p class="sec-body">Lower running costs bring cooling within reach of households that can pay for an appliance but not for the electricity it uses. <a href="https://www.clasp.ngo/updates/bridging-the-cooling-gap/" target="_blank" rel="noopener noreferrer">CLASP (January 2025)</a> looked at India, Indonesia and Nigeria. If fans, refrigerators and air conditioners there became twice as efficient by 2030, their total cost of ownership would fall by close to 60% in 2050, and another 510 million people could afford cooling.</p>
        </div>
      </details>
      <details class="page-fold">
        <summary>Further reading</summary>
        <div>
      <div class="meps-resources-grid">
        <a href="https://united4efficiency.org/resources/model-regulation-guidelines/" target="_blank" rel="noopener noreferrer" class="meps-resource-card">
          <div class="meps-resource-icon"><i class="fa-solid fa-file-lines"></i></div>
          <div class="meps-resource-body">
            <strong class="meps-resource-title">U4E Model Regulation Guidelines</strong>
            <p class="meps-resource-desc">Ready-to-use regulatory templates for ACs and refrigerators designed specifically for developing and emerging economies.</p>
          </div>
        </a>
        <a href="https://cprc-clasp.ngo/" target="_blank" rel="noopener noreferrer" class="meps-resource-card">
          <div class="meps-resource-icon"><i class="fa-solid fa-globe"></i></div>
          <div class="meps-resource-body">
            <strong class="meps-resource-title">CLASP Policy Resource Center</strong>
            <p class="meps-resource-desc">Toolkits to compare MEPS and labelling requirements across countries and calculate carbon savings of shifting to higher standards.</p>
          </div>
        </a>
        <a href="https://www.iea.org/reports/energy-efficiency-2025" target="_blank" rel="noopener noreferrer" class="meps-resource-card">
          <div class="meps-resource-icon"><i class="fa-solid fa-chart-line"></i></div>
          <div class="meps-resource-body">
            <strong class="meps-resource-title">IEA: Energy Efficiency 2025/2026</strong>
            <p class="meps-resource-desc">Annual report providing the global benchmark for how efficiency is progressing across sectors, with latest CSPF and EER trend data.</p>
          </div>
        </a>
        <a href="https://www.iea.org/reports/energy-efficiency-policy-toolkit" target="_blank" rel="noopener noreferrer" class="meps-resource-card">
          <div class="meps-resource-icon"><i class="fa-solid fa-toolbox"></i></div>
          <div class="meps-resource-body">
            <strong class="meps-resource-title">IEA Energy Efficiency Policy Toolkit 2025</strong>
            <p class="meps-resource-desc">Interactive tool providing a "how-to" for implementing MEPS and labelling schemes, including quality infrastructure requirements.</p>
          </div>
        </a>
        <a href="https://www.nea.gov.sg/media/news/news/index/regulations-strengthened-to-encourage-more-energy-efficient-purchases" target="_blank" rel="noopener noreferrer" class="meps-resource-card">
          <div class="meps-resource-icon"><i class="fa-solid fa-bolt"></i></div>
          <div class="meps-resource-body">
            <strong class="meps-resource-title">Singapore NEA: Regulations Strengthened (June 2026)</strong>
            <p class="meps-resource-desc">NEA announcement on tighter MEPS and labelling, with the measured gains in air conditioner and refrigerator efficiency from 2015 to 2024.</p>
          </div>
        </a>
        <a href="https://aseanenergy.org/blogs/aseans-path-to-harmonised-air-conditioner-standards-progress-challenges-and-economic-implications" target="_blank" rel="noopener noreferrer" class="meps-resource-card">
          <div class="meps-resource-icon"><i class="fa-solid fa-earth-asia"></i></div>
          <div class="meps-resource-body">
            <strong class="meps-resource-title">ASEAN Centre for Energy: Harmonised AC Standards</strong>
            <p class="meps-resource-desc">Progress, challenges and economic implications of harmonising air conditioner MEPS across ASEAN member states.</p>
          </div>
        </a>
        <a href="https://beeindia.gov.in/show_content.php?level=1&lid=322&ls_id=372" target="_blank" rel="noopener noreferrer" class="meps-resource-card">
          <div class="meps-resource-icon"><i class="fa-solid fa-star-half-stroke"></i></div>
          <div class="meps-resource-body">
            <strong class="meps-resource-title">India BEE: Standards and Labelling Programme</strong>
            <p class="meps-resource-desc">Official page of India's Bureau of Energy Efficiency on its star labelling scheme, with the list of appliances covered.</p>
          </div>
        </a>
        <a href="https://www.cleanenergyministerial.org/initiatives-campaigns/super-efficient-equipment-and-deployment-sead-initiative/" target="_blank" rel="noopener noreferrer" class="meps-resource-card">
          <div class="meps-resource-icon"><i class="fa-solid fa-star"></i></div>
          <div class="meps-resource-body">
            <strong class="meps-resource-title">SEAD Initiative</strong>
            <p class="meps-resource-desc">Voluntary collaboration among governments to accelerate the market for highly efficient appliances, through shared product benchmarks and policy guidance.</p>
          </div>
        </a>
      </div>
        </div>
      </details>
      <div class="page-sources">
        Sources:
        <a href="https://cprc-clasp.ngo/" target="_blank" rel="noopener noreferrer">CLASP CPRC</a>
        &middot;
        <a href="https://united4efficiency.org/resources/model-regulation-guidelines/" target="_blank" rel="noopener noreferrer">U4E Model Regulations</a>
        &middot;
        <a href="https://www.heat-international.de/" target="_blank" rel="noopener noreferrer">HEAT GmbH</a>
        &middot;
        <a href="/methodology">Methodology</a>
      </div>
    </div>
  </div>
</section>

<style>
  /* ===========================
     SOURCE ATTRIBUTION FOOTER
     =========================== */





  /* ===========================
     RECENT MEPS UPDATES GRID
     =========================== */
  .meps-updates-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    gap: 1rem;
    margin: 1rem 0;
  }

  .meps-update-card {
    display: flex;
    gap: 0.75rem;
    border-top: 1px solid rgba(0,0,0,0.06);
    padding: 1rem 0;
  }

  .meps-update-flag {
    font-size: 1.2rem;
    flex-shrink: 0;
    width: 32px;
    text-align: center;
    margin-top: 0.1rem;
  }

  .meps-update-body {
    font-size: 0.92rem;
    color: #334155;
    line-height: 1.6;
  }

  .meps-update-country {
    display: block;
    font-size: 0.88rem;
    font-weight: 700;
    color: #0f172a;
    margin-bottom: 0.35rem;
  }

  .meps-update-body p {
    margin: 0;
  }

  /* Regional spotlight cards */
  .meps-regional-spotlights {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.75rem;
    margin-bottom: 0.85rem;
  }

  .meps-regional-card {
    display: flex;
    gap: 0.75rem;
    background: transparent;
    border: none;
    border-top: 1px solid rgba(0,0,0,0.06);
    border-radius: 0;
    padding: 1rem 0;
    align-items: flex-start;
  }

  .meps-regional-icon {
    font-size: 2rem;
    flex-shrink: 0;
    margin-top: 0.1rem;
    opacity: 0.75;
  }

  .meps-regional-title {
    display: block;
    font-size: 0.8rem;
    font-weight: 700;
    color: #1e293b;
    margin-bottom: 0.35rem;
  }

  .meps-regional-body p {
    font-size: 0.75rem;
    color: #475569;
    line-height: 1.65;
    margin: 0;
  }

  @media (max-width: 768px) {
    .meps-regional-spotlights {
      grid-template-columns: 1fr;
    }
  }

  /* ===========================
     DESIGN SYSTEM — NARRATIVE TYPOGRAPHY
     Matches OverviewPillar flow-eyebrow / flow-title pattern
     =========================== */
  :global(#view-meps .pillar-stack) {
    gap: 0;
  }

  :global(#view-meps .chapter-card) {
    padding-top: 40px;
    padding-bottom: 40px;
  }

  :global(#view-meps .map-card) {
    padding-left: 64px !important;
    padding-right: 64px !important;
  }

  @media (max-width: 1200px) {
    :global(#view-meps .map-card) {
      padding-left: 32px !important;
      padding-right: 32px !important;
    }
  }

  @media (max-width: 900px) {
    :global(#view-meps .map-card) {
      padding-left: 20px !important;
      padding-right: 20px !important;
    }
  }

  .meps-level-wrapper {
    padding: 0 64px;
  }





  /* ME-45: short "how it works" guide above the map */



  .meps-data-disclaimer { font-size: 0.78rem; color: #64748b; margin: 0.5rem 0 1.5rem; }

  /* ===========================
     ASIA PROGRAMMES STRIP
     =========================== */
  .meps-asia-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 14px;
    margin: 1.25rem 0 0;
  }
  .meps-asia-card {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 12px 14px;
    border-top: 3px solid #0369a1;
    background: #f8fafc;
    border-radius: 0 0 6px 6px;
    min-width: 0;
  }
  .meps-asia-country { font-size: 0.75rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: #0369a1; }
  .meps-asia-programme { font-size: 0.88rem; font-weight: 700; color: #0f172a; line-height: 1.35; }
  .meps-asia-fact { font-size: 0.88rem; color: #475569; line-height: 1.55; margin: 0; }
  .meps-asia-link { margin-top: auto; padding-top: 4px; font-size: 0.75rem; font-weight: 600; color: #0369a1; overflow-wrap: anywhere; }

  /* ===========================
     RESOURCES GRID — 2-column card grid
     =========================== */
  .meps-resources-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px;
    margin: 0 0 32px;
  }

  .meps-resource-card {
    display: flex;
    align-items: flex-start;
    gap: 14px;
    background: transparent;
    border: none;
    border-top: 1px solid rgba(0,0,0,0.06);
    border-radius: 0;
    padding: 20px 0;
    text-decoration: none;
    color: inherit;
  }

  .meps-resource-card:hover .meps-resource-title {
    color: #0284c7;
  }

  .meps-resource-icon {
    width: 36px;
    height: 36px;
    border-radius: 12px;
    background: rgba(3,105,161,0.10);
    color: #0369a1;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 0.95rem;
    flex-shrink: 0;
    margin-top: 2px;
  }

  .meps-resource-body {
    flex: 1;
    min-width: 0;
  }

  .meps-resource-title {
    display: block;
    font-size: 0.88rem;
    font-weight: 700;
    color: #0369a1;
    margin-bottom: 5px;
    line-height: 1.35;
  }

  .meps-resource-desc {
    font-size: 0.75rem;
    color: #475569;
    line-height: 1.55;
    margin: 0;
  }

  @media (max-width: 768px) {
    .meps-resources-grid {
      grid-template-columns: 1fr;
    }

  }
</style>
