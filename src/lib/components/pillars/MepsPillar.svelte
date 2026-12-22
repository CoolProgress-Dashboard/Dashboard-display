<script lang="ts">
  import PageLanding from '$lib/components/shared/PageLanding.svelte';
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { STATUS, NO_DATA } from '$lib/components/shared/colors';
  import AnimatedCounter from '$lib/components/hero/AnimatedCounter.svelte';
  import { partners } from '$lib/data/partner-data';
  import MepsLevelChart from '$lib/components/charts/MepsLevelChart.svelte';
  import MepsLookup from '$lib/components/charts/MepsLookup.svelte';
  import PeakLoadChart from '$lib/components/charts/PeakLoadChart.svelte';
  import type { Meps, Country, MepsTimelineRecord, MepsLevelRecord, PeakLoadRecord } from '$lib/services/dashboard-types';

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
  export let peakLoadData: PeakLoadRecord[] = [];

  // Animated stat cards data
  const mepsStats = [
    {
      value: 'Up to 5x',
      label: 'efficiency gap between the best and worst ACs on sale',
      context: 'The best air conditioners on sale are up to five times as efficient as the least efficient models still sold (IEA, The Future of Cooling, 2018). Top split ACs exceed a cooling seasonal performance factor (CSPF) of 8.0 (the U4E High Efficiency tier), while markets without MEPS still sell units below CSPF 3.0.'
    },
    {
      value: '1,300',
      label: 'TWh a year saved by 2050',
      context: 'If emerging and developing economies adopted minimum energy performance standards (MEPS) at the U4E Model Regulation level for lighting, air conditioners, refrigerators, motors and transformers, they would save about 1,300 TWh of electricity a year by 2050, over 4% of their projected demand. Source: UN SDSN CEET, Energy Rating Labels brief (2024), based on U4E Country Savings Assessments.'
    },
    {
      value: '40 to 50%',
      label: 'electricity saved with best available technology, 2050',
      context: 'If only the best available appliances were sold, emerging and developing economies could use 40 to 50% less electricity in 2050 than under business as usual (UN SDSN CEET, 2024). For air conditioners alone the saving could reach 60 to 70%.'
    },
    {
      value: '120+',
      label: 'countries with cooling MEPS',
      context: 'More than 120 countries have a minimum energy performance standard (MEPS) for air conditioners, refrigerators or fans (CLASP Policy Resource Center records, 2026), but standards vary enormously in stringency, scope and enforcement.'
    }
  ];

  // Chart highlights
  const chartHighlights = [
    {
      icon: 'fa-earth-americas',
      title: 'MEPS & Labels Coverage Map',
      description: 'See which countries have MEPS or labels for each household appliance',
      color: '#0369a1'
    },
    {
      icon: 'fa-magnifying-glass',
      title: 'Country Lookup',
      description: 'Check one country and appliance directly',
      color: '#0284c7'
    },
    {
      icon: 'fa-clock-rotate-left',
      title: 'MEPS Stringency Over Time',
      description: 'Track how efficiency standards have evolved across major economies',
      color: '#0369a1'
    }
  ];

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
      fact: 'The regional MEPS, introduced in 2020, set CSPF 3.08 for models under 3.52 kW cooling capacity.',
      source: 'ASEAN Centre for Energy',
      url: 'https://aseanenergy.org/blogs/aseans-path-to-harmonised-air-conditioner-standards-progress-challenges-and-economic-implications'
    }
  ];

  // Filter MEPS-relevant partners: CCC first, HEAT last
  const mepsPartnerIds = ['ccc', 'clasp', 'u4e', 'iea', 'giz', 'heat'];
  const mepsPartners = mepsPartnerIds
    .map(id => partners.find(p => p.id === id))
    .filter((p): p is NonNullable<typeof p> => p != null);

  let revealed = false;
  let mepsHasCountry = false; // tracks whether a country is selected (for prompt visibility)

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
      if (!code) return { level: 'none', label: 'No Data' };
      const records = getMapFilteredMeps().filter(m => m.country_code === code);
      if (!records.length) return { level: 'critical', label: 'No Policies' };
      const hasMeps = records.some(r => isMepsRecord(r));
      const hasLabel = records.some(r => isLabelRecord(r));
      if (hasMeps && hasLabel) return { level: 'both', label: 'MEPS & Labels' };
      if (hasMeps) return { level: 'meps', label: 'MEPS Only' };
      if (hasLabel) return { level: 'labels', label: 'Labels Only' };
      return { level: 'limited', label: 'Other Policies' };
    }

    // Cool slate grey for "No Policies", clearly distinct from the warm
    // NO_DATA beige (ME-36)
    const NO_POLICY_GREY = '#b8c0cc';

    function getMepsColor(level: string): string {
      switch (level) {
        case 'both':     return STATUS.ADVANCED;
        case 'meps':     return '#2563eb';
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
        charts[id] = echartsLib.init(el);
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
        <div class="legend-item"><div class="legend-color" style="background:${STATUS.ADVANCED}"></div>MEPS &amp; Labels</div>
        <div class="legend-item"><div class="legend-color" style="background:#2563eb"></div>MEPS Only</div>
        <div class="legend-item"><div class="legend-color" style="background:${STATUS.DEVELOPING}"></div>Labels Only</div>
        <div class="legend-item"><div class="legend-color" style="background:${STATUS.MINIMAL}"></div>Other Policies</div>
        <div class="legend-item"><div class="legend-color" style="background:${NO_POLICY_GREY}"></div>No Policies</div>
        <div class="legend-item"><div class="legend-color" style="background:${NO_DATA}"></div>No Data</div>
      `;
    }

    function updateMepsProgress() {
      const setWidth = (id: string, pct: number) => {
        const el = document.getElementById(id);
        if (el) el.style.width = `${pct}%`;
      };
      const codes = new Set(countries.map(c => c.country_code));
      const total = codes.size;
      const counts = { both: 0, meps: 0, labels: 0, critical: 0 };
      codes.forEach(code => {
        const status = getMepsStatus(code);
        if (status.level === 'both') counts.both++;
        else if (status.level === 'meps') counts.meps++;
        else if (status.level === 'labels') counts.labels++;
        else if (status.level === 'critical') counts.critical++;
      });
      if (!total) {
        setWidth('meps-progress-both', 0); setWidth('meps-progress-meps', 0);
        setWidth('meps-progress-labels', 0); setWidth('meps-progress-critical', 0);
        return;
      }
      setWidth('meps-progress-both', (counts.both / total) * 100);
      setWidth('meps-progress-meps', (counts.meps / total) * 100);
      setWidth('meps-progress-labels', (counts.labels / total) * 100);
      setWidth('meps-progress-critical', (counts.critical / total) * 100);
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
      updateMepsProgress();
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

    // ---- Global MEPS detail panel ----
    function showGlobalMepsDetail() {
      mepsHasCountry = false;
      const parentEl = document.getElementById('meps-country-detail') as HTMLElement | null;
      if (parentEl) parentEl.style.display = 'none';
    }

    // ---- Country detail panel ----
    function updateMepsCountryDetail(code: string) {
      selectedMepsCountry = code;
      const parentEl = document.getElementById('meps-country-detail') as HTMLElement | null;
      const container = parentEl?.querySelector('.country-detail') as HTMLElement | null;
      if (!container || !parentEl) return;

      // Show detail, hide prompt (via Svelte reactive variable)
      mepsHasCountry = true;
      parentEl.style.display = 'block';

      const country = countries.find(c => c.country_code === code);
      const allRecords = mepsData.filter(m => m.country_code === code);

      if (!country) {
        container.innerHTML = `<div style="padding:1rem;color:#64748b;">No data for ${esc(code)}</div>`;
        return;
      }

      const status = getMepsStatus(code);
      const statusColor = getMepsColor(status.level);
      const equipTypes = ['Air Conditioning', 'Domestic Refrigeration', 'Fans'];
      const equipColors: Record<string, string> = { 'Air Conditioning': '#2D7D5A', 'Domestic Refrigeration': '#52B788', 'Fans': '#D4A843' };
      const equipIcons: Record<string, string> = { 'Air Conditioning': 'fa-snowflake', 'Domestic Refrigeration': 'fa-temperature-low', 'Fans': 'fa-fan' };

      let html = `<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0.75rem;padding:1rem 1.25rem;border-bottom:1px solid rgba(0,0,0,0.07);background:#fff;">
        <div style="display:flex;align-items:center;gap:1rem;">
          <div style="width:42px;height:42px;border-radius:10px;background:linear-gradient(135deg,#e0f2fe,#bae6fd);display:flex;align-items:center;justify-content:center;flex-shrink:0;">
            <i class="fa-solid fa-location-dot" style="color:#0284c7;font-size:1.1rem;"></i>
          </div>
          <div>
            <div style="display:flex;align-items:baseline;gap:0.5rem;">
              <span style="font-size:1.15rem;font-weight:800;color:#0f172a;letter-spacing:-0.01em;">${esc(country.country_name)}</span>
              <span style="font-size:0.75rem;font-weight:500;color:#64748b;background:#f1f5f9;padding:0.15rem 0.5rem;border-radius:999px;">${esc(country.region)}</span>
            </div>
            <div style="margin-top:0.25rem;display:flex;align-items:center;gap:0.5rem;">
              <span style="font-size:0.8rem;font-weight:700;color:${statusColor};background:${statusColor}18;padding:0.15rem 0.6rem;border-radius:999px;border:1px solid ${statusColor}30;">${EQUIP_LABELS[mepsEquipmentTypes[0]] ?? ''}: ${status.label}</span>
            </div>
          </div>
        </div>
      </div>
      <div style="padding:1rem 1.25rem;">`;

      if (allRecords.length === 0) {
        html += `<div style="text-align:center;padding:2rem;color:#64748b;"><i class="fa-solid fa-circle-info" style="font-size:1.5rem;margin-bottom:0.5rem;display:block;color:#0284c7;"></i><strong style="display:block;margin-bottom:0.25rem;color:#0f172a;">No policies recorded</strong><span style="font-size:0.85rem;">This country has no MEPS or labelling policies in the database.</span></div>`;
      } else {
        html += `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:1.25rem;">`;
        equipTypes.forEach(et => {
          const appRecs = allRecords.filter(r => r.equipment_type === et);
          if (appRecs.length === 0) return;
          const color = equipColors[et];
          const icon = equipIcons[et];
          const mepsR = appRecs.filter(r => isMepsRecord(r));
          const labelsR = appRecs.filter(r => isLabelRecord(r));
          const adoptedYears = appRecs.map(r => r.year_adopted).filter(Boolean) as number[];
          const firstAdopted = adoptedYears.length ? Math.min(...adoptedYears) : null;

          html += `<div style="border-top:2px solid ${color};padding-top:0.75rem;">
            <div style="display:flex;align-items:center;gap:0.5rem;margin-bottom:0.5rem;">
              <i class="fa-solid ${icon}" style="color:${color};font-size:0.9rem;"></i>
              <span style="font-weight:700;font-size:0.9rem;color:#0f172a;">${EQUIP_LABELS[et] ?? et}</span>
            </div>
            <div style="display:flex;gap:0.4rem;margin-bottom:0.5rem;flex-wrap:wrap;">
              ${mepsR.length ? `<span style="font-size:0.7rem;background:#EBF4EE;color:#2D7D5A;padding:2px 7px;border-radius:4px;font-weight:600;">MEPS</span>` : ''}
              ${labelsR.length ? `<span style="font-size:0.7rem;background:#fef3d0;color:#7a5a00;padding:2px 7px;border-radius:4px;font-weight:600;">Labels</span>` : ''}
              ${firstAdopted ? `<span style="font-size:0.7rem;color:#94a3b8;">Since ${firstAdopted}</span>` : ''}
            </div>`;
          appRecs.forEach(r => {
            const name = r.policy_name || 'Unnamed Policy';
            const truncName = name.length > 80 ? name.substring(0, 77) + '...' : name;
            const hasMep = isMepsRecord(r);
            const bColor = hasMep ? '#2D7D5A' : '#D4A843';
            html += `<div style="border-left:3px solid ${bColor};padding:0.3rem 0 0.3rem 0.6rem;margin-bottom:0.35rem;">
              <div style="font-size:0.77rem;color:#1e293b;line-height:1.4;">${esc(truncName)}</div>
              <div style="display:flex;gap:0.35rem;align-items:center;margin-top:0.15rem;flex-wrap:wrap;">
                ${hasMep ? `<span style="font-size:0.62rem;background:#EBF4EE;color:#2D7D5A;padding:1px 5px;border-radius:3px;font-weight:600;">MEPS</span>` : ''}
                ${isLabelRecord(r) ? `<span style="font-size:0.62rem;background:#fef3d0;color:#7a5a00;padding:1px 5px;border-radius:3px;font-weight:600;">Label</span>` : ''}
                ${r.requirement_type ? `<span style="font-size:0.62rem;background:#f1f5f9;color:#475569;padding:1px 5px;border-radius:3px;">${esc(r.requirement_type)}</span>` : ''}
                ${r.year_adopted ? `<span style="font-size:0.62rem;color:#64748b;">${r.year_adopted}${r.year_revised && r.year_revised !== r.year_adopted ? ' (rev. ' + r.year_revised + ')' : ''}</span>` : ''}
              </div>
            </div>`;
          });
          html += `</div>`;
        });
        html += `</div>`;
      }
      html += `</div>`;
      container.innerHTML = html;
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
        legend: { data: tlSeries.map(s => s.name), top: 0, textStyle: { fontSize: 10 }, itemWidth: 14, itemHeight: 10 },
        grid: { left: 70, right: 20, bottom: 35, top: '22%' },
        xAxis: {
          type: 'value', min: minYear - 1, max: maxYear + 1,
          axisLabel: { fontSize: 12, fontWeight: 'bold' as const, color: '#1e293b', formatter: (v: number) => String(Math.round(v)) },
          axisLine: { show: true, lineStyle: { color: '#cbd5e1' } },
          axisTick: { show: true, lineStyle: { color: '#cbd5e1' } },
          splitLine: { show: true, lineStyle: { type: 'dashed', opacity: 0.2 } }
        },
        yAxis: { type: 'value', min: -0.6, max: 1.6, splitNumber: 1, axisLabel: { show: false }, axisTick: { show: false }, axisLine: { show: false }, splitLine: { show: false } },
        series: [
          {
            type: 'scatter', data: [], silent: true,
            markLine: {
              silent: true, symbol: 'none', animation: false,
              data: [
                { yAxis: 0, label: { show: true, formatter: 'Labels', position: 'start', fontSize: 13, fontWeight: 'bold' as const, color: '#0f172a', padding: [0, 8, 0, 0] }, lineStyle: { color: '#0f172a', opacity: 0.25, type: 'solid', width: 1 } },
                { yAxis: 1, label: { show: true, formatter: 'MEPS', position: 'start', fontSize: 13, fontWeight: 'bold' as const, color: '#0f172a', padding: [0, 8, 0, 0] }, lineStyle: { color: '#0f172a', opacity: 0.25, type: 'solid', width: 1 } }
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
          <span style="margin-left:auto;font-size:0.75rem;color:#64748b;background:#f1f5f9;padding:2px 8px;border-radius:10px;">${appRecs.length} ${appRecs.length === 1 ? 'policy' : 'policies'}</span>
        </div>`;
        if (appRecs.length === 0) {
          html += `<div style="color:#94a3b8;font-size:0.8rem;font-style:italic;">No policies for this appliance</div>`;
        } else {
          html += `<div style="display:flex;gap:0.75rem;margin-bottom:0.75rem;flex-wrap:wrap;">
            <div style="font-size:0.75rem;color:#334155;"><span style="color:${STATUS.ADVANCED};font-weight:700;">${mepsR.length}</span> MEPS</div>
            <div style="font-size:0.75rem;color:#334155;"><span style="color:${STATUS.DEVELOPING};font-weight:700;">${labelsR.length}</span> Labels</div>
            <div style="font-size:0.75rem;color:#334155;"><span style="font-weight:600;">${mandatory}</span> Mandatory</div>
            <div style="font-size:0.75rem;color:#334155;"><span style="font-weight:600;">${voluntary}</span> Voluntary</div>
          </div>`;
          if (firstAdopted || lastRevised) {
            html += `<div style="font-size:0.72rem;color:#64748b;margin-bottom:0.6rem;">`;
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
            if (hasMep) typeBadges.push(`<span style="font-size:0.65rem;background:#EBF4EE;color:#2D7D5A;padding:1px 5px;border-radius:3px;font-weight:600;">MEPS</span>`);
            if (hasLbl) typeBadges.push(`<span style="font-size:0.65rem;background:#fef3d0;color:#7a5a00;padding:1px 5px;border-radius:3px;font-weight:600;">Label</span>`);
            const reqBadge = r.requirement_type ? `<span style="font-size:0.65rem;background:#f1f5f9;color:#475569;padding:1px 5px;border-radius:3px;">${esc(r.requirement_type)}</span>` : '';
            html += `<div style="border-left:3px solid ${borderColor};padding:0.35rem 0 0.35rem 0.5rem;margin-bottom:0.4rem;background:transparent;border-radius:0;">
              <div style="font-size:0.78rem;color:#1e293b;line-height:1.4;">${esc(truncName)}</div>
              <div style="display:flex;gap:0.4rem;align-items:center;margin-top:0.2rem;flex-wrap:wrap;">
                ${typeBadges.join('')}
                ${reqBadge}
                ${r.year_adopted ? `<span style="font-size:0.65rem;color:#64748b;">${r.year_adopted}${r.year_revised && r.year_revised !== r.year_adopted ? ' (rev. ' + r.year_revised + ')' : ''}</span>` : ''}
                ${r.status ? `<span style="font-size:0.62rem;color:#94a3b8;">${esc(r.status)}</span>` : ''}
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
        legend: { data: ['MEPS', 'Labels'], top: 5, textStyle: { fontSize: 11 } },
        grid: { left: '3%', right: '4%', bottom: '10%', top: '15%', containLabel: true },
        xAxis: { type: 'category', data: allYears.map(String), axisLabel: { fontSize: 10, interval: 'auto' } },
        yAxis: { type: 'value', name: 'Cumulative', nameTextStyle: { fontSize: 11 } },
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
            if (selectedMepsCountry) updateMepsCountryDetail(selectedMepsCountry);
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
        .fitExtent([[2, 2], [width - 2, height - 2]], { type: 'Sphere' });

      const path = d3Lib.geoPath().projection(projection);

      // Ocean click — deselect country and return to global view
      mepsMapSvg.append('rect')
        .attr('width', width).attr('height', height)
        .attr('fill', 'transparent')
        .style('cursor', 'pointer')
        .on('click', () => {
          selectedMepsCountry = '';
          mepsMapSvg.selectAll('.country-path').classed('country-selected', false);
          showGlobalMepsDetail();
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
            updateMepsCountryDetail(code);
            updateMepsView();
            if (typeof (window as any).__dashboardSetCountry === 'function') {
              (window as any).__dashboardSetCountry(code);
            }
          });

        updateMepsLegend();
        updateMepsProgress();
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
          updateMepsCountryDetail(selectedMepsCountry);
          updateMepsView();
        } else {
          updateMepsGlobalCharts();
          showGlobalMepsDetail();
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
          showGlobalMepsDetail();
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
        updateMepsCountryDetail(code);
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
    <!-- ═══ Ch01 THE CHALLENGE ═══ -->
    <div class="chapter-card" class:revealed style="border-top: none;">
      <div style="display:flex;align-items:center;gap:0.6rem;flex-wrap:wrap;margin-bottom:0.5rem;">
        <span class="meps-eyebrow meps-eyebrow-xl" style="margin-bottom:0;">The Challenge</span>
        <span class="appliance-scope-badge"><i class="fa-solid fa-wind"></i> Household room ACs</span>
        <span class="appliance-scope-badge"><i class="fa-solid fa-snowflake"></i> Household refrigerators</span>
        <span class="appliance-scope-badge"><i class="fa-solid fa-fan"></i> Household fans</span>
      </div>
      <h2 class="meps-section-title" data-topic="Why it matters">Most of the global market still prioritises low-cost, inefficient cooling equipment.</h2>
      <p class="meps-body-text">As the world warms, the number of air conditioners and refrigerators in use is set to keep climbing, and with it the electricity they draw and the emissions they cause. The strain shows first on the grid. In Saudi Arabia air conditioning accounts for around 70% of total electricity demand, and in Middle East countries with year-round cooling its share of peak load can reach 50% or more (IEA, The Future of Cooling, 2018). In India its share of the peak could rise from about 10% today to 45% by 2050 (IEA). During heatwaves, when everyone switches on at once, that surge pushes grids to their limits and raises the risk of outages.</p>
      <p class="meps-body-text">Minimum Energy Performance Standards (MEPS) are the key policy for bending this curve. They set the efficiency floor for every unit sold, and because cooling equipment lasts 10 to 15 years, every inefficient unit sold today locks in a decade or more of wasted energy. Yet many countries still have no MEPS for cooling, or have standards that are weak or long outdated.</p>
      <p class="meps-body-text">To shift this trajectory, two tools must work in tandem: Minimum Energy Performance Standards (MEPS) that legally set a floor on efficiency, and Energy Labels that drive consumer demand toward top-performing products.</p>

      <div class="meps-explainer">
        <div class="meps-explainer-item">
          <div class="meps-explainer-icon"><i class="fa-solid fa-gauge-high"></i></div>
          <div>
            <strong>Minimum Energy Performance Standards (MEPS)</strong> set the efficiency floor: the least efficient product that can legally be sold. They remove inefficient equipment from the market entirely.
          </div>
        </div>
        <div class="meps-explainer-item">
          <div class="meps-explainer-icon"><i class="fa-solid fa-tag"></i></div>
          <div>
            <strong>Energy labels</strong> inform consumers and drive demand for better products. Labels without binding standards still leave the market open to the cheapest, least efficient units.
          </div>
        </div>
        <div class="meps-explainer-item">
          <div class="meps-explainer-icon"><i class="fa-solid fa-arrow-trend-up"></i></div>
          <div>
            <strong>Together</strong> they reduce energy bills, lower grid stress, support government procurement and rebates, and prevent locking in decades of energy waste from long-lived equipment.
          </div>
        </div>
      </div>

      <div class="meps-counters">
        {#each mepsStats as stat, i}
          <div class="meps-counter-wrapper" style="transition-delay: {200 + i * 100}ms">
            <AnimatedCounter
              value={stat.value}
              label={stat.label}
              context={stat.context}
              duration={1800 + i * 150}
            />
          </div>
        {/each}
      </div>
    </div>

    <!-- U4E Country Savings Assessments: savings potential, up front (ME-22) -->
    <a href="https://csa.united4efficiency.org/" target="_blank" rel="noopener noreferrer" class="u4e-cta-box">
      <div class="u4e-cta-left">
        <img src="/images/u4e-logo.png" alt="U4E, United for Efficiency" class="u4e-logo" />
      </div>
      <div class="u4e-cta-content">
        <div class="u4e-cta-eyebrow">What stronger standards could save</div>
        <div class="u4e-cta-title">Country Savings Assessments</div>
        <p class="u4e-cta-desc">
          U4E has quantified the electricity, emissions and money that <strong>156 developing countries</strong>
          could save by adopting ambitious MEPS for room air conditioners, refrigerators and other products.
          Each country report sets out the projected cut in electricity use, CO₂ emissions and consumer bills,
          with regional assessments for ASEAN, East Africa, SADC, West Africa and more.
        </p>
        <p class="u4e-cta-desc u4e-cta-example">
          <strong>Example, Nigeria:</strong> the air conditioner MEPS approved in February 2025, developed with U4E support,
          are expected to save <strong>11.5 TWh of electricity a year by 2040</strong> and <strong>39 million tonnes of CO₂ in total between 2025 and 2040</strong>,
          as the required efficiency rises 6% by 2026, 36% by 2029 and 48% by 2031.
        </p>
      </div>
      <div class="u4e-cta-arrow"><i class="fa-solid fa-arrow-up-right-from-square"></i></div>
    </a>

    <!-- Ch02 GLOBAL COVERAGE -->
    <div class="chapter-card" class:revealed>
      <span class="meps-eyebrow">Global Coverage</span>
      <h2 class="meps-section-title" data-topic="Global progress">Progress is real but deeply uneven across regions.</h2>
      <p class="meps-body-text">More than 120 countries now have some form of cooling-related efficiency standard, yet the gap between leaders and laggards is wider than ever. East Asia and the EU set demanding efficiency floors, while large parts of South Asia, Africa and Latin America still allow low-efficiency units that use two to three times more electricity than the best on the market. The map and charts below capture this patchwork: progress measured not in headlines, but in kilowatt-hours avoided and markets transformed.</p>

      <div class="meps-highlights-grid">
        {#each chartHighlights as highlight}
          <div class="meps-highlight-card">
            <div class="meps-highlight-icon" style="color: {highlight.color}">
              <i class="fa-solid {highlight.icon}"></i>
            </div>
            <div class="meps-highlight-text">
              <strong>{highlight.title}</strong>
              <span>{highlight.description}</span>
            </div>
          </div>
        {/each}
      </div>

      <div class="meps-regional-spotlights">
        <div class="meps-regional-card">
          <div class="meps-regional-icon" style="color: #D4A843">
            <i class="fa-solid fa-earth-asia"></i>
          </div>
          <div class="meps-regional-body">
            <strong class="meps-regional-title">ASEAN Harmonization</strong>
            <p>Southeast Asian economies are converging on shared MEPS frameworks through the ASEAN Economic Community. <strong>Singapore</strong> raised its MEPS again in April 2025 to CSPF 6.10, the U4E Group 1 level. <strong>Malaysia</strong> has had MEPS for room ACs since 2013 (CLASP records). <strong>The Philippines</strong> is developing updated MEPS with support from CLASP and the Department of Energy. <strong>Indonesia</strong> is advancing tiered efficiency labels linked to a future mandatory MEPS floor, with ongoing technical support from U4E and CLASP. CLASP and U4E are supporting the region toward common test protocols, a prerequisite for cross-border market harmonization that would allow manufacturers to produce to a single regional standard.</p>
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

      <!-- Asia's efficiency programmes: one compact card per programme -->
      <h3 class="meps-regional-title" style="margin-top:2rem;font-size:1.2rem;font-weight:800;color:#1e293b;">Asia's efficiency programmes</h3>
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

    <!-- ═══ MAP INTRO ═══ -->
    <div class="chapter-card" class:revealed>
      <span class="meps-eyebrow">Country & Regional View</span>
      <h2 class="meps-section-title" data-topic="Standards map">Explore the MEPS regulation of your country and region.</h2>
      <div class="meps-howto">
        <div class="meps-howto-title"><i class="fa-solid fa-hand-pointer"></i> How the map works</div>
        <ul>
          <li>Pick one appliance with the buttons at the top of the map: household air conditioners, refrigerators or fans.</li>
          <li>Colours show the policy status: teal means MEPS and an energy label, blue means MEPS only, amber means a label only, peach means other policies only, slate grey means no policy on record, and beige means no data.</li>
          <li>Hover over a country for a quick summary. Click it to open its policy list below the map, and click the sea to clear the selection.</li>
          <li>To check one country and appliance directly, use the lookup under the map.</li>
        </ul>
      </div>
    </div>

    <!-- DATA: MEPS Coverage Map -->
    <div class="card-panel map-card">
      <div class="card-header combined-map-header">
        <!-- Description highlight box -->
        <div class="map-view-description">
          <i class="fa-solid fa-sliders" style="margin-right: 0.5rem;"></i>
          Choose one appliance at a time: air conditioners, refrigerators or fans.
        </div>
        <!-- Title -->
        <div class="combined-map-header-top">
          <div class="card-title">
            <i class="fa-solid fa-bolt"></i> MEPS &amp; Labels Coverage
          </div>
        </div>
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
          <span class="legend-label">Policy Status:</span>
          <div id="meps-legend" class="legend-items"></div>
        </div>
        <div class="meps-map-metric-note">
          <i class="fa-solid fa-circle-info"></i>
          The map shows whether a country has MEPS or labels for the selected appliance (CLASP Policy Resource Center). It shows coverage, not stringency; see the MEPS Stringency chart below for levels.
        </div>
        <div class="progress-bar" id="meps-progress">
          <span class="progress-segment" id="meps-progress-both" title="MEPS & Labels" style="background:#4A9088"></span>
          <span class="progress-segment" id="meps-progress-meps" title="MEPS Only" style="background:#2563eb"></span>
          <span class="progress-segment" id="meps-progress-labels" title="Labels Only" style="background:#D4A843"></span>
          <span class="progress-segment" id="meps-progress-critical" title="No Policies" style="background:#b8c0cc"></span>
        </div>
      </div>
    </div>

    <!-- Country Detail (populated when clicking a country on the map) -->
    <div class="country-card-inline" id="meps-country-detail" style="display:none;">
      <div class="country-detail"></div>
    </div>

    <!-- Country select prompt -->
    <div class="meps-country-select-prompt" id="meps-select-prompt" style:display={mepsHasCountry ? 'none' : 'flex'}>
      <i class="fa-solid fa-earth-americas meps-csp-icon"></i>
      <strong class="meps-csp-heading">Select a country on the map above</strong>
      <span class="meps-csp-sub">Explore its MEPS status and energy efficiency policy details</span>
    </div>

    <!-- DATA: Country x appliance lookup -->
    <div class="meps-level-wrapper">
      <MepsLookup {mepsData} {mepsTimeline} />
    </div>

    <!-- ═══ RECENT MEPS UPDATES ═══ -->
    <div class="chapter-card" class:revealed>
      <span class="meps-eyebrow">Standards in Motion</span>
      <h2 class="meps-section-title" data-topic="Recent updates">Recent MEPS Updates Across Key Markets</h2>
      <p class="meps-body-text">Efficiency standards are not static. Several major markets have recently updated or are actively revising their MEPS, reflecting growing ambition and alignment with net-zero pathways. The cards below summarise the latest changes, and the MEPS Stringency chart that follows shows how strict each market's level is and how it has moved over time.</p>

      <a
        href="https://www.clasp.ngo/updates/bridging-the-cooling-gap/"
        target="_blank"
        rel="noopener noreferrer"
        class="meps-clasp-infobox"
      >
        <div class="meps-clasp-infobox-left">
          <img src="/images/clasp-logo.png" alt="CLASP" class="meps-clasp-logo" />
        </div>
        <div class="meps-clasp-infobox-body">
          <strong class="meps-clasp-infobox-title">Bridging the Cooling Gap: Efficiency as a Driver for Appliance Access</strong>
          <p>Doubling the efficiency of cooling appliances in India, Indonesia and Nigeria does not just cut emissions, it makes cooling <em>affordable</em>. Lower running costs expand access for low-income households who can bear the purchase price but not the monthly electricity bill. CLASP (January 2025) finds that doubling the efficiency of fans, refrigerators and ACs in these three countries by 2030 would cut their total cost of ownership by close to 60% in 2050 and bring cooling appliances within reach of an additional 510 million people.</p>
        </div>
      </a>

      <div class="meps-updates-grid">
        <div class="meps-update-card">
          <div class="meps-update-flag"><i class="fa-solid fa-bolt" style="color:#c51b00;"></i></div>
          <div class="meps-update-body">
            <strong class="meps-update-country">China: Household Refrigerators</strong>
            <p>China issued GB 12021.2-2025 in May 2025, mandatory from 1 June 2026. The revised standard redefines the national efficiency baseline roughly 40% tighter than the 2015 edition, so even the entry grade demands substantially better performance. As the world's largest refrigerator producer and market, the revision will ripple through export markets globally. Source: SAMR / CLASP.</p>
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
            <p>The updated ASEAN roadmap (endorsed by energy ministers in 2021) targets ISO CSPF 3.7 as Step 1 and CSPF 6.09 as Step 2 (by 2025), equal to China's floor for cooling-only inverter ACs (the MEPS Stringency chart shows China's heat-pump floor, CSPF 5.17). Singapore got there first: since April 2025 its single-split MEPS equals CSPF 6.10, the first ASEAN market to reach the U4E Group 1 recommendation. Several member states still sit near the old regional floor of CSPF 3.08 (U4E, 2022), so the regional target remains the benchmark to legislate. Source: ACE / U4E / NEA.</p>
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
      <p class="meps-data-disclaimer"><i class="fa-solid fa-circle-info"></i> Values checked against legal texts and U4E/CLASP publications where available (July 2026); estimates and unconfirmed points are flagged in the MEPS Stringency chart tooltips and methodology.</p>
    </div>

    <!-- DATA: MEPS Stringency Chart -->
    <div class="meps-level-wrapper">
      <MepsLevelChart {mepsTimeline} {mepsLevels} />
      <p class="meps-data-disclaimer"><i class="fa-solid fa-circle-info"></i> Values checked against legal texts where available (July 2026); estimates and unconfirmed points are flagged in the tooltips. See the methodology for conversion equations and the full audit trail.</p>
    </div>

    <!-- ═══ INVERTERS: tracked on the Progress page (peer call 1 Dec 2026: separate the inverter story from MEPS) ═══ -->
    <div class="chapter-card" class:revealed>
      <p class="meps-inverter-pointer"><i class="fa-solid fa-gauge-high"></i> <span>Efficiency standards are one driver of the shift to inverter air conditioners. How fast that shift is happening, region by region, is tracked on the <a href="/dashboard/progress#topic=inverter-share">Progress page</a>.</span></p>
    </div>

    <!-- ═══ HOT AND HUMID CONDITIONS (ME-16) ═══ -->
    <div class="chapter-card" class:revealed>
      <span class="meps-eyebrow">Built for the Real Climate</span>
      <h2 class="meps-section-title" data-topic="Hot climates">Efficiency ratings fade exactly when cooling is needed most.</h2>
      <p class="meps-body-text">Most AC efficiency ratings are measured at 35°C outdoors. Many of the fastest-growing cooling markets regularly run far hotter, and the hotter it gets outside, the harder a unit must work. Lab tests in India by the Centre for Science and Environment found that above 35°C, efficiency falls by about <strong>2.5% for every extra degree</strong>, and at 45°C to 50°C units drew <strong>17% to 28% more power</strong> while delivering less cooling.</p>
      <p class="meps-body-text">Humidity adds a second, hidden load. In humid climates such as Southeast Asia, coastal India and West Africa, much of an AC's work is pulling moisture out of indoor air, which conventional units do by over-cooling the air, wasting energy and comfort. That is why test methods matter: seasonal metrics based on local temperature bins, such as India's ISEER or Nigeria's NSEER, and high-ambient tests give a far truer picture than a single 35°C rating.</p>

      <div class="meps-highlight-row">
        <div class="meps-highlight-pill" style="border-color:#D97540;">
          <i class="fa-solid fa-temperature-arrow-up" style="color:#D97540;"></i>
          <strong>−2.5% per °C</strong>
          <span>efficiency lost for every degree above the 35°C rating point (CSE lab tests, India)</span>
        </div>
        <div class="meps-highlight-pill" style="border-color:#0369a1;">
          <i class="fa-solid fa-droplet" style="color:#0369a1;"></i>
          <strong>Hidden load</strong>
          <span>in humid climates, removing moisture takes a large share of the cooling effort</span>
        </div>
        <div class="meps-highlight-pill" style="border-color:#2D7D5A;">
          <i class="fa-solid fa-trophy" style="color:#2D7D5A;"></i>
          <strong>5x lower impact</strong>
          <span>achieved by the Global Cooling Prize winners under Indian field conditions</span>
        </div>
      </div>

      <p class="meps-body-text">The Global Cooling Prize, launched by the Government of India, Mission Innovation and RMI, set out to solve exactly this problem. Prototypes were field-tested near New Delhi and lab-tested in Ahmedabad and Chennai between September 2020 and March 2021, and the two winners, Daikin with Nikken Sekkei and Gree with Tsinghua University, achieved <strong>more than five times lower climate impact</strong> than a standard unit. Both did it by handling heat and humidity separately: Daikin with two adapted indoor units that control temperature and moisture independently, Gree by switching between vapour compression, evaporative cooling and ventilation depending on the weather outside. Their lifecycle cost of ownership was estimated at around half that of the baseline unit. These designs show how much headroom remains above today's standards, and why the next generation of MEPS should be tested under the hot, humid conditions where most new ACs will be installed.</p>
      <p class="meps-data-disclaimer"><i class="fa-solid fa-circle-info"></i> Sources: <a href="https://www.downtoearth.org.in/environment/cse-study-questions-energy-performance-of-acs-with-bee-star-rating-55072" target="_blank" rel="noopener noreferrer">CSE study on BEE-rated ACs (2016)</a>; <a href="https://globalcoolingprize.org/2021/04/" target="_blank" rel="noopener noreferrer">Global Cooling Prize winners announcement (2021)</a>.</p>
    </div>

    <!-- Peak Load Chart -->
    <div class="meps-chart-wrapper">
      <div class="chart-card-header">
        <span class="meps-eyebrow">Grid Impact</span>
      </div>
      <div class="chart-card-body">
        <p class="chart-hint">This chart shows cooling's current and projected share of peak electricity demand by country. Hover over bars to see the baseline and 2050 shares and the change in percentage points.</p>
        <PeakLoadChart {peakLoadData} />
      </div>
    </div>

    <!-- ═══ SUPER-EFFICIENT FANS ═══ -->
    <div class="chapter-card" class:revealed>
      <div style="display:flex;align-items:center;gap:0.6rem;flex-wrap:wrap;margin-bottom:0.5rem;">
        <span class="meps-eyebrow meps-eyebrow-xl" style="margin-bottom:0;">Beyond ACs</span>
        <span class="appliance-scope-badge"><i class="fa-solid fa-fan"></i> Household fans</span>
      </div>
      <h2 class="meps-section-title" data-topic="Efficient fans">Super-Efficient Fans: A Quiet Revolution in Affordable Cooling</h2>
      <p class="meps-body-text">Electric fans are the most widely owned cooling appliance in the world. For billions of people who cannot afford or access air conditioning they are the main way to keep cool, but they are not only a substitute: many households, for example in India, own both and use fans alongside their AC. That makes fans a critical target for efficiency standards. Super-efficient fans (SEFs) now use approximately <strong>50% less electricity</strong> than conventional models while delivering equivalent or better airflow, thanks to brushless DC motor technology.</p>

      <div class="meps-highlight-row">
        <div class="meps-highlight-pill" style="border-color:#0369a1;">
          <i class="fa-solid fa-fan" style="color:#0369a1;"></i>
          <strong>About 5%</strong>
          <span>of the 60+ million fans sold in India each year are BEE 5-star rated (2023)</span>
        </div>
        <div class="meps-highlight-pill" style="border-color:#2D7D5A;">
          <i class="fa-solid fa-bolt" style="color:#2D7D5A;"></i>
          <strong>~50%</strong>
          <span>less electricity than conventional fans of equivalent cooling performance</span>
        </div>
        <div class="meps-highlight-pill" style="border-color:#D4A843;">
          <i class="fa-solid fa-arrow-trend-down" style="color:#D4A843;"></i>
          <strong>Falling prices</strong>
          <span>significant cost reductions achieved as volumes scale, narrowing the premium over conventional fans</span>
        </div>
      </div>

      <p class="meps-body-text">India's BEE 5-star label programme has been instrumental in scaling the SEF market, achieving significant price reductions as volumes grow. A similar market transformation potential exists across South and Southeast Asia and Sub-Saharan Africa, regions where fan ownership is high, whether as the main cooling appliance or alongside a growing number of ACs. Extending fan MEPS to cover brushless DC technology, combined with energy labels, can leapfrog decades of gradual improvement.</p>
    </div>

    <!-- ═══ THE COST OF INACTION ═══ -->
    <div class="chapter-card" class:revealed>
      <span class="meps-eyebrow">The Cost of Inaction</span>
      <h2 class="meps-section-title" data-topic="Environmental dumping">Environmental Dumping</h2>
      <p class="meps-body-text">When standards are weak or nonexistent, it results in environmental dumping: manufacturers offload their least efficient models into markets that don't have efficiency regulations, or that have weaker or outdated ones. Every year, millions of these units are installed, locking in 10 to 15 years of excess energy consumption that no retrofit can resolve. With the best products up to five times as efficient as the worst still on sale (IEA, 2018), implementing robust MEPS and labels is the most effective way to prevent decades of energy waste and unnecessary grid stress.</p>
    </div>

    <!-- ═══ Ch03 THE WAY FORWARD ═══ -->
    <div class="chapter-card" class:revealed>
      <span class="meps-eyebrow meps-eyebrow-xl">The Way Forward</span>
      <h2 class="meps-section-title" data-topic="Closing the gap">Closing the Standards Gap: From Lock-in to Leapfrogging</h2>
      <p class="meps-body-text">Most of the global market remains trapped in a cycle of inefficiency. By the time a consumer buys a cooling unit, the climate impact is already largely determined by the market's "efficiency floor." Efficiency is measured by the Cooling Seasonal Performance Factor (CSPF) or Energy Efficiency Ratio (EER). While best-in-class split ACs achieve a CSPF above 8.0, many unregulated markets still permit units below 3.0. UN SDSN analysis finds that MEPS at the U4E model level for key appliances would save about 1,300 TWh a year in emerging and developing economies by 2050, and that selling only best-available products could cut their electricity use by 40 to 50%.</p>
      <p class="meps-body-text">The primary barrier is a global patchwork of inconsistent standards. More than 120 countries have MEPS, but they vary widely in stringency and enforcement. Closing this gap requires: (1) increasing MEPS stringency to match global benchmarks; (2) ensuring fans, refrigerators, and commercial chillers are covered; (3) strengthening capacity so standards exist in practice, not just on paper. Countries like Rwanda, Ghana, and Senegal are already demonstrating that nations can skip decades of incremental progress and move directly to high-efficiency standards by adopting U4E Model Regulation Guidelines.</p>
    </div>

    <!-- ═══ RESOURCES ═══ -->
    <div class="chapter-card" class:revealed>
      <span class="meps-eyebrow">Explore Global Standards and Initiatives</span>
      <h2 class="meps-section-title" data-topic="Resources">Resources on Energy Efficiency Standards</h2>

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

      <div class="meps-partner-bar">
        <div class="meps-partner-header">
          <i class="fa-solid fa-database"></i>
          <span class="meps-partner-title">Data Sources</span>
        </div>
        <div class="meps-partner-logos">
          {#each mepsPartners as partner (partner.id)}
            <a href={partner.coolingUrl} target="_blank" rel="noopener noreferrer" class="meps-partner-logo" title={partner.fullName}>
              <img src={partner.logoPath} alt={partner.name} />
            </a>
          {/each}
        </div>
      </div>

      <div class="meps-source-footer">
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
     MEPS EXPLAINER ITEMS
     =========================== */
  .meps-explainer {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    margin: 0 0 1rem;
  }

  .meps-explainer-item {
    display: flex;
    align-items: flex-start;
    gap: 0.75rem;
    background: transparent;
    border: none;
    border-top: 1px solid rgba(0, 0, 0, 0.06);
    border-radius: 0;
    padding: 0.75rem 0;
    font-size: 0.82rem;
    color: #334155;
    line-height: 1.6;
  }

  .meps-explainer-icon {
    width: 28px;
    height: 28px;
    border-radius: 6px;
    background: rgba(3, 105, 161, 0.1);
    color: #0369a1;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 0.75rem;
    flex-shrink: 0;
    margin-top: 0.1rem;
  }

  /* ===========================
     ANIMATED COUNTER GRID
     Adapts the HeroSection counter pattern for a white/light background.
     =========================== */
  .meps-counters {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 0.75rem;
    margin: 0 0 1.25rem;
  }

  .meps-counter-wrapper {
    opacity: 0;
    transform: translateY(12px);
    transition: opacity 0.5s ease, transform 0.5s ease;
  }

  .revealed .meps-counter-wrapper {
    opacity: 1;
    transform: translateY(0);
  }

  /* Override AnimatedCounter glassmorphic style for light background */
  .meps-counters :global(.counter-card) {
    background: transparent;
    border: none;
    border-top: 1px solid rgba(0,0,0,0.06);
    border-radius: 0;
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
    min-height: unset;
    padding: 1rem 0;
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .meps-counters :global(.counter-card:hover) {
    background: transparent;
    transform: none;
    box-shadow: none;
  }

  .meps-counters :global(.counter-display) {
    font-size: 1.8rem;
    color: #0369a1;
  }

  .meps-counters :global(.counter-label) {
    font-size: 0.72rem;
    color: #0369a1;
  }

  .meps-counters :global(.counter-tooltip) {
    background: #0f172a !important;
    color: #ffffff !important;
    z-index: 99999;
    box-shadow: 0 12px 40px rgba(0,0,0,0.7), 0 0 0 1px rgba(0,0,0,0.3);
    opacity: 1 !important;
    -webkit-backdrop-filter: none !important;
    backdrop-filter: none !important;
  }

  /* ===========================
     PARTNER LOGOS BAR
     Mirrors OverviewPillar partner-bar pattern.
     =========================== */
  .meps-partner-bar {
    padding: 0.75rem 0;
    margin: 0 0 0.75rem;
    border-top: 1px solid #f1f5f9;
    opacity: 0;
    transform: translateY(6px);
    transition: opacity 0.6s ease 0.9s, transform 0.6s ease 0.9s;
  }

  .revealed .meps-partner-bar {
    opacity: 1;
    transform: translateY(0);
  }

  .meps-partner-header {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    margin-bottom: 0.6rem;
  }

  .meps-partner-header > i {
    color: #0369a1;
    font-size: 0.8rem;
  }

  .meps-partner-title {
    font-size: 0.78rem;
    font-weight: 700;
    color: #333;
  }

  .meps-partner-logos {
    display: flex;
    align-items: center;
    gap: 1.5rem;
    flex-wrap: wrap;
  }

  .meps-partner-logo {
    display: flex;
    align-items: center;
    justify-content: center;
    opacity: 0.55;
    transition: opacity 0.25s ease, transform 0.25s ease;
    flex-shrink: 0;
  }

  .meps-partner-logo:hover {
    opacity: 1;
    transform: translateY(-2px);
  }

  .meps-partner-logo img {
    max-width: 80px;
    max-height: 32px;
    object-fit: contain;
  }

  /* ===========================
     SOURCE ATTRIBUTION FOOTER
     =========================== */
  .meps-source-footer {
    text-align: center;
    font-size: 0.68rem;
    color: #94a3b8;
    padding-top: 0.5rem;
    border-top: 1px solid #f1f5f9;
    opacity: 0;
    transition: opacity 0.6s ease 1.1s;
  }

  .revealed .meps-source-footer {
    opacity: 1;
  }

  .meps-source-footer a {
    color: #64748b;
    text-decoration: none;
    border-bottom: 1px solid transparent;
    transition: color 0.2s ease, border-color 0.2s ease;
  }

  .meps-source-footer a:hover {
    color: #0369a1;
    border-bottom-color: #0369a1;
  }

  .meps-source-footer a:last-child {
    color: #0369a1;
    font-weight: 600;
  }

  /* ===========================
     SUPER-EFFICIENT FANS HIGHLIGHT PILLS
     =========================== */
  .meps-highlight-row {
    display: flex;
    gap: 1rem;
    flex-wrap: wrap;
    margin: 1rem 0;
  }

  .meps-highlight-pill {
    flex: 1;
    min-width: 200px;
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    border-left: 3px solid #0369a1;
    padding: 0.75rem 1rem;
    background: #f8fafc;
    border-radius: 0 6px 6px 0;
    font-size: 0.82rem;
    color: #334155;
  }

  .meps-highlight-pill strong {
    font-size: 1.15rem;
    font-weight: 800;
    color: #0f172a;
  }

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
    font-size: 0.82rem;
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

  /* ===========================
     CLASP INFO BOX
     =========================== */
  .meps-clasp-infobox {
    display: flex;
    gap: 1.5rem;
    align-items: flex-start;
    background: #f0f9ff;
    border: 1px solid #bae6fd;
    border-left: 4px solid #0369a1;
    border-radius: 8px;
    padding: 1.25rem 1.5rem;
    margin: 1rem 0 1.5rem;
    color: inherit;
    text-decoration: none;
    transition: box-shadow 0.2s ease, transform 0.15s ease, border-color 0.2s ease;
  }

  .meps-clasp-infobox:hover {
    border-color: #7dd3fc;
    box-shadow: 0 8px 24px rgba(3, 105, 161, 0.12);
    transform: translateY(-1px);
  }

  .meps-clasp-infobox-left {
    flex-shrink: 0;
  }

  .meps-clasp-logo {
    max-width: 80px;
    max-height: 32px;
    object-fit: contain;
    opacity: 0.85;
  }

  .meps-clasp-infobox-body {
    font-size: 0.84rem;
    color: #334155;
    line-height: 1.6;
  }

  .meps-clasp-infobox-title {
    display: block;
    font-size: 0.92rem;
    font-weight: 700;
    color: #0f172a;
    margin-bottom: 0.4rem;
  }

  .meps-clasp-infobox-body p {
    margin: 0 0 0.5rem;
  }

  /* ===========================
     RESPONSIVE
     =========================== */
  @media (max-width: 1024px) {
    .meps-counters {
      grid-template-columns: repeat(2, 1fr);
    }

    .meps-highlights-grid {
      grid-template-columns: 1fr;
    }
  }

  @media (max-width: 768px) {
    .meps-story-card {
      padding: 1.25rem;
    }

    .meps-headline {
      font-size: 1.1rem;
    }

    .meps-story-header {
      flex-direction: column;
      gap: 0.5rem;
    }

    .meps-counters {
      grid-template-columns: repeat(2, 1fr);
      gap: 0.5rem;
    }

    .meps-counters :global(.counter-display) {
      font-size: 1.4rem;
    }

    .meps-partner-logos {
      gap: 1rem;
    }

    .meps-partner-logo img {
      max-width: 60px;
      max-height: 26px;
    }
  }

  @media (max-width: 600px) {
    .meps-counters {
      grid-template-columns: 1fr 1fr;
    }

    .meps-counters :global(.counter-card) {
      min-height: 85px;
      padding: 0.75rem 0.5rem;
    }

    .meps-counters :global(.counter-display) {
      font-size: 1.2rem;
    }

    .meps-counters :global(.counter-label) {
      font-size: 0.65rem;
    }
  }

  /* ===========================
     CHART HIGHLIGHTS GRID (inline icon + text)
     =========================== */
  .meps-highlights-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 0;
    margin: 0 0 1.5rem;
  }

  .meps-highlight-card {
    display: flex;
    flex-direction: row;
    align-items: flex-start;
    gap: 0.75rem;
    padding: 0.75rem 1rem 0.75rem 0;
    border-top: 1px solid rgba(0, 0, 0, 0.06);
  }

  .meps-highlight-icon {
    font-size: 1rem;
    flex-shrink: 0;
    margin-top: 0.15rem;
    width: 18px;
    text-align: center;
  }

  .meps-highlight-text {
    display: flex;
    flex-direction: column;
    gap: 0.1rem;
  }

  .meps-highlight-text strong {
    font-size: 0.84rem;
    font-weight: 700;
    color: #0f172a;
    line-height: 1.3;
  }

  .meps-highlight-text span {
    font-size: 0.76rem;
    color: #64748b;
    line-height: 1.5;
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

  /* Charts section - flat, no box */
  .meps-charts-section {
    background: transparent;
    padding: 1.25rem 0;
    border-radius: 0;
    border: none;
    box-sizing: border-box;
    max-width: 100%;
    overflow: hidden;
  }

  .meps-charts-section :global(.chart-card) {
    max-width: 100%;
    box-sizing: border-box;
    overflow: hidden;
  }

  .meps-charts-section :global(.chart-card-body) {
    max-width: 100%;
    box-sizing: border-box;
    overflow: hidden;
  }

  .card-subtitle-text {
    font-size: 0.75rem;
    color: #64748b;
    margin-top: 0.15rem;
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

  /* U4E Country Savings Assessments CTA */
  .u4e-cta-box {
    display: flex;
    align-items: center;
    gap: 1.25rem;
    margin: 1rem 64px 0;
    padding: 1.1rem 1.4rem;
    background: linear-gradient(135deg, #f0fdf9, #e8f5ff);
    border: 1.5px solid #99e6d4;
    border-left: 4px solid #0d9488;
    border-radius: 12px;
    text-decoration: none;
    color: inherit;
    transition: box-shadow 0.2s, transform 0.15s;
  }

  .u4e-cta-box:hover {
    box-shadow: 0 6px 18px rgba(13, 148, 136, 0.12);
    transform: translateY(-1px);
  }

  .u4e-cta-left {
    flex-shrink: 0;
    width: 56px;
  }

  .u4e-logo {
    width: 100%;
    height: auto;
    object-fit: contain;
  }

  .u4e-cta-content {
    flex: 1;
    min-width: 0;
  }

  .u4e-cta-eyebrow {
    font-size: 0.72rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #0d9488;
    margin-bottom: 0.15rem;
  }

  .u4e-cta-title {
    font-size: 1.05rem;
    font-weight: 700;
    color: #0f172a;
    margin-bottom: 0.3rem;
  }

  .u4e-cta-desc {
    font-size: 0.87rem;
    color: #475569;
    margin: 0;
    line-height: 1.55;
  }

  .u4e-cta-example {
    margin-top: 0.6rem;
    padding: 0.5rem 0.7rem;
    background: rgba(255, 255, 255, 0.7);
    border-left: 3px solid #008751;
    border-radius: 0 6px 6px 0;
  }

  .u4e-cta-arrow {
    flex-shrink: 0;
    font-size: 0.9rem;
    color: #0d9488;
    opacity: 0.7;
  }


  :global(#meps-country-detail) {
    padding-left: 64px !important;
    padding-right: 64px !important;
  }

  .meps-eyebrow {
    display: inline-block;
    font-size: 0.85rem;
    font-weight: 800;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #0369a1;
    margin-bottom: 16px;
  }

  .meps-eyebrow.meps-eyebrow-xl {
    font-size: 0.85rem;
    letter-spacing: 0.14em;
    margin-bottom: 14px;
  }

  .appliance-scope-badge {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    font-size: 0.65rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: #475569;
    background: #f1f5f9;
    border: 1px solid #cbd5e1;
    border-radius: 999px;
    padding: 0.2rem 0.55rem;
    white-space: nowrap;
  }

  .appliance-scope-badge i {
    font-size: 0.6rem;
    color: #64748b;
  }

  .meps-country-select-prompt {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    gap: 0.4rem;
    padding: 1rem 2rem;
    background: linear-gradient(160deg, #f0f9ff 0%, #dbeafe 100%);
    border-top: 1px solid #bae6fd;
    min-height: 70px;
  }

  .meps-csp-icon {
    font-size: 2.5rem;
    color: #0284c7;
    display: block;
    margin-bottom: 0.25rem;
  }

  .meps-csp-heading {
    font-size: 1.15rem;
    font-weight: 700;
    color: #0369a1;
    display: block;
    margin: 0;
  }

  .meps-csp-sub {
    font-size: 0.9rem;
    color: #0c4a6e;
    line-height: 1.6;
    max-width: 520px;
    display: block;
    margin: 0;
  }

  .meps-section-title {
    font-size: 2.2rem;
    font-weight: 900;
    color: #0f172a;
    letter-spacing: -0.025em;
    margin: 0 0 20px;
    line-height: 1.15;
  }

  .meps-body-text {
    font-size: 1rem;
    font-weight: 500;
    color: #1e293b;
    line-height: 1.78;
    margin: 0 0 16px;
  }

  /* ME-45: short "how it works" guide above the map */
  .meps-howto {
    margin-top: 0.85rem;
    background: #f0f7fb;
    border-left: 4px solid #0369a1;
    border-radius: 0 8px 8px 0;
    padding: 0.7rem 1rem;
  }
  .meps-howto-title {
    font-size: 0.78rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: #0369a1;
    margin-bottom: 0.35rem;
  }
  .meps-howto-title i { margin-right: 0.35rem; }
  .meps-howto ul {
    margin: 0;
    padding-left: 1.1rem;
    font-size: 0.86rem;
    line-height: 1.55;
    color: #334155;
  }
  .meps-howto li + li { margin-top: 0.15rem; }

  .meps-map-metric-note {
    display: flex;
    align-items: flex-start;
    gap: 0.4rem;
    font-size: 0.7rem;
    color: #94a3b8;
    font-style: italic;
    margin: 0.35rem 0 0.25rem;
    line-height: 1.5;
  }

  .meps-map-metric-note i {
    margin-top: 0.15rem;
    flex-shrink: 0;
  }

  .meps-data-disclaimer {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    font-size: 0.78rem;
    color: #64748b;
    font-style: italic;
    margin: 0.75rem 0 0;
    padding: 0.5rem 0.75rem;
    background: #f8fafc;
    border-left: 3px solid #cbd5e1;
    border-radius: 0 4px 4px 0;
  }

  /* ===========================
     INVERTER POINTER (story lives on the Progress page)
     =========================== */
  .meps-inverter-pointer {
    display: flex;
    gap: 0.6rem;
    align-items: baseline;
    margin: 0;
    font-size: 0.95rem;
    color: #334155;
    line-height: 1.6;
  }
  .meps-inverter-pointer i { color: #15803d; }
  .meps-inverter-pointer a { color: #15803d; font-weight: 700; }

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
  .meps-asia-country { font-size: 0.7rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: #0369a1; }
  .meps-asia-programme { font-size: 0.88rem; font-weight: 700; color: #0f172a; line-height: 1.35; }
  .meps-asia-fact { font-size: 0.78rem; color: #475569; line-height: 1.55; margin: 0; }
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
    border-radius: 10px;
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
    font-size: 0.78rem;
    color: #475569;
    line-height: 1.55;
    margin: 0;
  }

  @media (max-width: 768px) {
    .meps-resources-grid {
      grid-template-columns: 1fr;
    }

    .meps-section-title {
      font-size: 1.25rem;
    }
  }

  /* Combined map header */
  .combined-map-header {
    flex-direction: column;
    align-items: stretch;
    gap: 0.5rem;
  }

  .combined-map-header-top {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  .map-controls-row {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    flex-wrap: wrap;
  }

  .map-view-description {
    font-size: 0.8rem;
    color: #0369a1;
    padding: 0.5rem 0 0.5rem 0.75rem;
    background: transparent;
    border-radius: 0;
    border-left: 3px solid #0369a1;
  }

  /* MAP HEIGHT */
  #meps-map-container {
    height: 480px;
  }

  @media (min-width: 1400px) {
    #meps-map-container {
      height: 600px;
    }
  }

  @media (min-width: 1600px) {
    #meps-map-container {
      height: 660px;
    }
  }

  @media (max-width: 768px) {
    #meps-map-container {
      height: 360px;
    }
  }

  /* Peak Load chart wrapper — clean divider, no card-panel box */
  .meps-chart-wrapper {
    border-top: 1px solid rgba(0,0,0,0.06);
    padding: 40px 64px;
  }
  @media (max-width: 768px) { .meps-chart-wrapper { padding: 28px 24px; } }
</style>
