<script lang="ts">
  import PageLanding from '$lib/components/shared/PageLanding.svelte';
  import { scenarioLinesOption, CHART_FONT, type ScenarioLine } from '$lib/components/charts/scenario-lines';
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import AnimatedCounter from '$lib/components/hero/AnimatedCounter.svelte';
  import { partners, globalCoolingPledge } from '$lib/data/partner-data';
  import { SCENARIO, NO_DATA, GWP_BAND } from '$lib/components/shared/colors';
  import { loadSubcoolGlobalSummary, loadRefrigerantBankData } from '$lib/services/dashboard-data';
  import type { RefrigerantBankRecord } from '$lib/services/dashboard-types';
  import { SUPABASE_URL, SUPABASE_KEY } from '$lib/components/shared/config';

  export let active: boolean = false;
  // Passed by the route page; not used inside this component.
  export const onPillarInfoClick: (() => void) | null = null;

  // Data props — passed from parent (dashboard page) after Supabase load
  export let kigaliData: any[] = [];
  export let countries: any[] = [];
  export let refrigerants: any[] = [];
  export let countryScheduleOverrides: any[] = [];

  // Lazily-loaded subcool summary for the direct-emissions chart
  let subcoolSummary: { scenario_name: string; year: number; direct_emission_mt: number }[] = [];
  let subcoolLoadFailed = false;
  // Lazily-loaded refrigerant bank data for the bank-share bar chart
  let bankShareData: RefrigerantBankRecord[] = [];
  let bankViewMode: 'share' | 'tonnes' | 'climate' = 'share';

  // Derive ratification count live from the kip table. Fallback (used only
  // before data loads) per UNEP Ozone Secretariat, checked Oct 2026:
  // 175 parties (174 countries plus the EU) as of 5 Oct 2026, latest Israel
  // (5 Oct 2026), before that Madagascar (10 Aug 2026). To re-check or sync,
  // run scripts/check_kigali_ratifications.mjs.
  $: ratifiedCount = kigaliData.filter((k: any) => k.kigali_party === 1).length || 175;
  // The count includes the EU (EUN row), so countries = parties minus one.
  $: ratifiedCountries = Math.max(ratifiedCount - 1, 0);
  const LATEST_RATIFICATION = 'Israel, October 2026';

  // Animated stat cards
  $: kigaliStats = [
    {
      value: String(ratifiedCount),
      label: 'Kigali parties ratified',
      context: `${ratifiedCount} parties (${ratifiedCountries} countries plus the EU) have ratified the Kigali Amendment, including all major HFC producers (China, India, the US and the EU). Source: UNEP Ozone Secretariat, checked October 2026.`
    },
    {
      value: 'up to 0.5°C',
      label: 'warming avoided by 2100 if fully implemented',
      context: 'Full Kigali implementation avoids 0.3 to 0.5°C of global warming by 2100 by phasing down HFC production and consumption by more than 80% (WMO/UNEP Scientific Assessment 2022).'
    },
    {
      value: '80%',
      label: 'HFC phase-down target',
      context: 'Kigali requires parties to phase down HFC consumption by over 80% from baseline levels, with staggered timelines for developed and developing countries.'
    },
    {
      value: 'GWP 3',
      label: 'R-290 propane (natural refrigerant, IPCC AR4)',
      context: 'R-290 (propane) has a 100-year global warming potential (GWP) of just 3, compared to 2,088 for R-410A (IPCC AR4 values, the basis used under the Kigali Amendment). Manufacturers in China and India already mass-produce R-290 split ACs.'
    }
  ];

  // Chart highlights - what each visualization shows
  const chartHighlights = [
    {
      icon: 'fa-temperature-arrow-up',
      title: 'GWP Ladder',
      description: 'See which refrigerants carry the highest climate impact (IPCC AR4 GWP values)',
      color: '#C25B33'
    },
    {
      icon: 'fa-chart-area',
      title: 'Refrigerant Bank',
      description: 'Track how the refrigerant bank shifts from HCFC-22 to HFCs, 2015 to 2030',
      color: '#2D7D5A'
    },
    {
      icon: 'fa-earth-americas',
      title: 'Country Compliance',
      description: 'Map Kigali ratification and implementation progress worldwide',
      color: '#52B788'
    },
    {
      icon: 'fa-chart-line',
      title: 'Direct Emissions Trend',
      description: 'Compare business-as-usual, Kigali, and accelerated scenarios for refrigerant emissions',
      color: '#2D7D5A'
    }
  ];

  // Kigali pillar partners: UNEP Ozone → GIZ → HEAT (last)
  const kigaliPartnerIds = ['unep-ozone', 'giz', 'heat'];
  const kigaliPartners = kigaliPartnerIds
    .map(id => partners.find(p => p.id === id))
    .filter((p): p is NonNullable<typeof p> => p != null);

  let revealed = false;

  // Non-Article 5 parties on the special Kigali schedule (Annex F footnote):
  // 5% by 2020, 35% by 2025. The kip table codes them "A2" like every other
  // non-Article 5 party, so they are identified by country code (NU-20 D-4).
  const SPECIAL_NA5_CODES = new Set(['BLR', 'KAZ', 'RUS', 'TJK', 'UZB']);

  // Group type normalizer — kip table stores codes like "A2", "Group 1 A5", "Group 2 A5"
  function getGroupCategory(g: string, code?: string): 'nonA5' | 'nonA5star' | 'a5g1' | 'a5g2' | 'unknown' {
    if (!g) return 'unknown';
    if (code && SPECIAL_NA5_CODES.has(code)) return 'nonA5star';
    const t = g.trim().toUpperCase().replace(/[\s-]+/g, '');
    if (t.includes('*') || t.includes('STAR') || t === 'A2*' || t === 'NA5*') return 'nonA5star';
    if (t === 'A2' || t === 'NA5' || t === 'NONA5' || t.startsWith('NONARTICLE5') || t.startsWith('NONARTICLE')) return 'nonA5';
    if (t === 'A5G2' || t.includes('GROUP2')) return 'a5g2';
    if (t === 'A5' || t === 'A5G1' || t.startsWith('ARTICLE5') || t.includes('GROUP1')) return 'a5g1';
    return 'unknown';
  }

  function getGroupDisplayName(groupType: string, code?: string): string {
    const cat = getGroupCategory(groupType, code);
    if (cat === 'nonA5')    return 'Non-Article 5';
    if (cat === 'nonA5star') return 'Non-Article 5 ★';
    if (cat === 'a5g1')     return 'Article 5, Group 1';
    if (cat === 'a5g2')     return 'Article 5, Group 2';
    return groupType || 'Unknown';
  }

  // An approved KIP is "more ambitious" when an Article 5 country commits to
  // a first cut deeper than the Kigali default (more than 10% by 2029, or more
  // than 12% when the first step falls in another year).
  function isAmbitiousOverride(o: any): boolean {
    if (!o) return false;
    const oCat = getGroupCategory(o.group_type ?? '');
    const pct = o.step1_pct ?? 0;
    if (oCat === 'a5g1' || oCat === 'a5g2') {
      const yr = o.step1_year;
      if (yr === 2029) return pct > 10;
      return yr != null && pct > 12;
    }
    return pct > 10;
  }
  $: ambitiousKipCount = countryScheduleOverrides.filter((o: any) => {
    const cat = getGroupCategory(o.group_type ?? '');
    return (cat === 'a5g1' || cat === 'a5g2') && isAmbitiousOverride(o);
  }).length;

  // ── EU HFC quota (Reg 517/2014 to 2023, Reg 2024/573 from 2024) ──────────────
  // Quota as % of the 2009-2012 baseline, key steps only (numbers audit C60).
  // These are remaining quota, not reductions.
  const EU_FGAS_STEPS = [
    { year: 2015, pct: 100 },
    { year: 2016, pct: 93  },
    { year: 2018, pct: 63  },
    { year: 2021, pct: 45  },
    { year: 2024, pct: 24  },
    { year: 2027, pct: 12  },
    { year: 2030, pct: 5   },
    { year: 2036, pct: 4   },
    { year: 2048, pct: 2   },
    { year: 2050, pct: 0   },
  ];

  // ISO alpha-3 codes of all 27 EU member states
  const EU_MEMBER_STATES = new Set([
    'AUT','BEL','BGR','HRV','CYP','CZE','DNK','EST','FIN','FRA',
    'DEU','GRC','HUN','IRL','ITA','LVA','LTU','LUX','MLT','NLD',
    'POL','PRT','ROU','SVK','SVN','ESP','SWE'
  ]);

  // Exposed from onMount so the reactive statement can trigger a map recolor
  // when countryScheduleOverrides data arrives (handles late async data arrival)
  let _refreshKigaliColors: (() => void) | null = null;
  $: if (countryScheduleOverrides.length > 0 && _refreshKigaliColors) {
    _refreshKigaliColors();
  }

  // Country sync — exposed after D3 init
  let _applyKigaliCountry: ((code: string | null) => void) | null = null;
  $: { const _c = $page?.url?.searchParams?.get('country') ?? null; if (_applyKigaliCountry) _applyKigaliCountry(_c); }

  onMount(() => {
    // ── Reveal animation ─────────────────────────────────────────────────────
    const revealTimer = setTimeout(() => { revealed = true; }, 150);

    // ── Script loader ─────────────────────────────────────────────────────────
    const loadScript = (src: string): Promise<void> =>
      new Promise((resolve, reject) => {
        const existing = document.querySelector(`script[src="${src}"]`);
        if (existing && (existing as HTMLScriptElement & { dataset: DOMStringMap }).dataset.loaded) {
          resolve();
          return;
        }
        const script = (existing as HTMLScriptElement) || document.createElement('script');
        script.src = src;
        script.async = true;
        script.onload = () => { (script as any).dataset.loaded = 'true'; resolve(); };
        script.onerror = () => reject(new Error(`Failed to load ${src}`));
        if (!existing) document.head.appendChild(script);
      });

    // ── Async init ────────────────────────────────────────────────────────────
    // ECharts library reference — set once after dynamic import so all functions can use it
    let echartsLib: any = null;

    let kigaliMapSvg: any = null;
    let d3Lib: any = null;
    let kigaliRegionFilter = '';

    // ECharts instance registry and resize observers
    const charts: Record<string, any> = {};
    const chartObservers: Map<string, ResizeObserver> = new Map();
    let forceReinitCharts = false;

    // Complete ISO 3166-1 numeric → alpha-3 mapping (shared with legacy page)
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

    // ── Helpers ───────────────────────────────────────────────────────────────
    function normalizeId(id: string | number | null | undefined): string {
      if (id === undefined || id === null) return '';
      const num = parseInt(String(id), 10);
      if (isNaN(num)) return String(id);
      return String(num);
    }

    function findParentWidth(el: HTMLElement): number {
      let node: HTMLElement | null = el;
      while (node) {
        const rect = node.getBoundingClientRect();
        if (rect.width > 50) return rect.width;
        node = node.parentElement;
      }
      return 0;
    }

    function getChartEl(id: string): HTMLDivElement | null {
      return document.getElementById(id) as HTMLDivElement | null;
    }

    function setChart(id: string, option: any) {
      const el = getChartEl(id);
      if (!el) return;
      let needsInit = !charts[id];
      if (!needsInit && charts[id].getDom && charts[id].getDom() !== el) {
        if (chartObservers.has(id)) { chartObservers.get(id)!.disconnect(); chartObservers.delete(id); }
        charts[id].dispose();
        needsInit = true;
      }
      if (!needsInit && forceReinitCharts) {
        if (chartObservers.has(id)) { chartObservers.get(id)!.disconnect(); chartObservers.delete(id); }
        charts[id].dispose();
        delete charts[id];
        needsInit = true;
        el.removeAttribute('_echarts_instance_');
        el.innerHTML = '';
        el.style.position = '';
        el.style.overflow = '';
        void el.offsetWidth;
      }
      if (needsInit) {
        const section = el.closest('.view-section') as HTMLElement | null;
        const sectionActive = section?.classList.contains('active');
        if (sectionActive) {
          el.style.width = '';
          if (!el.style.height) el.style.height = el.style.minHeight || '280px';
          void el.offsetWidth;
          charts[id] = echartsLib!.init(el);
        } else {
          let w = 0;
          let h = el.clientHeight || el.offsetHeight || 0;
          if (section) w = (section as HTMLElement).clientWidth - 80;
          if (w < 50) { w = findParentWidth(el); if (w > 50) w -= 40; }
          if (w < 50) w = 600;
          if (h < 50) h = parseInt(el.style.minHeight) || parseInt(el.getAttribute('style')?.match(/min-height:\s*(\d+)/)?.[1] || '') || 280;
          charts[id] = echartsLib!.init(el, null, { width: Math.floor(w), height: Math.floor(h) });
        }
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
    }

    function forceResizeViewCharts() {
      const section = document.getElementById('view-kigali');
      if (!section) return;
      section.querySelectorAll<HTMLElement>('.chart-surface').forEach(el => {
        const chartId = el.id;
        if (!chartId || !charts[chartId]) return;
        const w = el.clientWidth;
        const h = el.clientHeight || parseInt(el.style.minHeight) || 280;
        if (w > 10) charts[chartId].resize({ width: w, height: h });
      });
    }

    function clearCountryHighlights() {
      document.querySelectorAll('.country-selected').forEach(path => {
        path.classList.remove('country-selected');
      });
    }

    // ── Kigali status / colour helpers ────────────────────────────────────────
    function getKigaliStatus(code: string | undefined): { level: string; label: string } {
      if (!code) return { level: 'nodata', label: 'No Data' };
      const record = kigaliData.find((k: any) => k.country_code === code);
      if (!record) return { level: 'nodata', label: 'No Data' };
      return record.kigali_party === 1
        ? { level: 'ratified', label: 'Ratified' }
        : { level: 'notratified', label: 'Not Ratified' };
    }

    // KIP override lookup — reads current prop value directly (not cached at mount time)
    // This avoids a timing bug where data arrives after onMount and the map stays all-grey.
    function getKipOverride(code: string): any | null {
      return countryScheduleOverrides.find((o: any) => o.country_code === code) ?? null;
    }

    function getKipTier(code: string): 'ambitious' | 'standard' | 'none' {
      // EU member states → ambitious (stricter domestic F-Gas regulation)
      if (EU_MEMBER_STATES.has(code)) return 'ambitious';
      // Other Non-Article 5 countries → standard (teal); they have binding plans but not more ambitious than Kigali
      const kigaliRec = kigaliData.find((k: any) => k.country_code === code);
      if (kigaliRec?.kigali_party === 1) {
        const cat = getGroupCategory(kigaliRec.group_type ?? '', code);
        if (cat === 'nonA5' || cat === 'nonA5star') return 'standard';
      }
      const o = getKipOverride(code);
      if (!o) return 'none';
      return isAmbitiousOverride(o) ? 'ambitious' : 'standard';
    }

    function getKigaliColor(level: string, code?: string): string {
      if (level === 'notratified') return '#e5e7eb';
      if (level === 'nodata')      return NO_DATA;
      // ratified — shade by KIP ambition
      if (code) {
        const tier = getKipTier(code);
        if (tier === 'ambitious') return '#2D7D5A'; // forest green — exceeds 10%
        if (tier === 'standard')  return '#6BADA0'; // teal — approved 10% KIP
      }
      return '#B8D4C4'; // light sage — ratified, no approved KIP yet
    }

    // ── Legend ─────────────────────────────────────────────────
    function updateKigaliLegend() {
      const legend = document.getElementById('kigali-legend');
      if (!legend) return;
      legend.innerHTML = `
    <div class="legend-item"><div class="legend-color" style="background:#2D7D5A"></div>More ambitious HFC reduction plan</div>
    <div class="legend-item"><div class="legend-color" style="background:#6BADA0"></div>Standard HFC reduction plan</div>
    <div class="legend-item"><div class="legend-color" style="background:#B8D4C4;border:1px solid #a0c0b4;"></div>Ratified only</div>
    <div class="legend-item"><div class="legend-color" style="background:#e5e7eb;border:1px solid #cbd5e1;"></div>Not ratified</div>
  `;
    }

    // ── Map ───────────────────────────────────────────────────────────────────
    async function initKigaliMap() {
      const d3 = d3Lib;
      const container = document.getElementById('kigali-map-container');
      if (!container) return;

      const width = container.clientWidth || 800;
      const height = container.clientHeight || 400;

      kigaliMapSvg = d3.select('#kigali-map-container')
        .append('svg')
        .attr('width', '100%')
        .attr('height', '100%')
        .attr('viewBox', `0 0 ${width} ${height}`)
        .attr('preserveAspectRatio', 'xMidYMid meet');

      // Ocean background rect captures click → reset to global view
      kigaliMapSvg.append('rect')
        .attr('width', width)
        .attr('height', height)
        .attr('fill', 'transparent')
        .style('cursor', 'pointer')
        .on('click', () => {
          clearCountryHighlights();
          updateKigaliView();
          showGlobalKigaliDetail();
          if (typeof (window as any).__dashboardClearCountry === 'function') {
            (window as any).__dashboardClearCountry();
          }
        });

      const projection = d3.geoNaturalEarth1()
        .scale(Math.min(width / 6.3, height / 3.15))
        .translate([width / 2, height / 2]);

      const path = d3.geoPath().projection(projection);

      // Tooltip element — reuse a shared one if it exists, else create a local one
      const tooltip: HTMLElement = (document.getElementById('tooltip') as HTMLElement) ||
        (() => {
          const t = document.createElement('div');
          t.id = 'kigali-tooltip';
          t.style.cssText = 'position:fixed;background:#1e293b;color:#fff;padding:8px 12px;border-radius:6px;font-size:0.8rem;pointer-events:none;z-index:99999;opacity:0;transition:opacity 0.15s;';
          document.body.appendChild(t);
          return t;
        })();

      try {
        const world = await d3.json('/countries-50m.json');
        const countriesGeo = (window as any).topojson.feature(world, world.objects.countries);

        kigaliMapSvg.selectAll('path')
          .data(countriesGeo.features)
          .enter()
          .append('path')
          .attr('d', path)
          .attr('class', 'kigali-path country-path')
          .attr('data-code', (d: any) => countryIdToCode[normalizeId(d.id)] || '')
          .attr('fill', (d: any) => {
            const code = countryIdToCode[normalizeId(d.id)];
            return getKigaliColor(getKigaliStatus(code).level, code);
          })
          .on('mouseover', (event: MouseEvent, d: any) => {
            const code = countryIdToCode[normalizeId((d as any).id)];
            const country = countries.find((c: any) => c.country_code === code);
            const status = getKigaliStatus(code);
            tooltip.innerHTML = `
              <strong>${country?.country_name || code || 'Unknown'}</strong><br>
              <span style="color:${status.level === 'ratified' ? '#4ade80' : '#f87171'}">${status.label}</span>
            `;
            (tooltip.style as any).opacity = '1';
            tooltip.style.left = (event.pageX + 10) + 'px';
            tooltip.style.top = (event.pageY + 10) + 'px';
          })
          .on('mouseout', () => { (tooltip.style as any).opacity = '0'; })
          .on('click', (_event: MouseEvent, d: any) => {
            const code = countryIdToCode[normalizeId((d as any).id)];
            const country = countries.find((c: any) => c.country_code === code);
            if (!country) return;
            // Highlight on map
            kigaliMapSvg.selectAll('.kigali-path')
              .classed('country-selected', (pd: any) =>
                countryIdToCode[normalizeId((pd as any).id)] === code
              );
            // Show country detail
            updateKigaliCountryDetail(code);
            // Update viewing pill
            const viewingEl = document.getElementById('kigali-viewing');
            if (viewingEl) viewingEl.textContent = country.country_name || code;
            if (typeof (window as any).__dashboardSetCountry === 'function') {
              (window as any).__dashboardSetCountry(code);
            }
          });

        updateKigaliLegend();
      } catch (error) {
        console.error('Kigali map error:', error);
      }
    }

    function updateKigaliMap() {
      if (!kigaliMapSvg || !d3Lib) return;
      kigaliMapSvg.selectAll('.kigali-path')
        .transition()
        .duration(300)
        .attr('fill', function(this: any) {
          const code = d3Lib.select(this).attr('data-code');
          return getKigaliColor(getKigaliStatus(code).level, code);
        });
      updateKigaliLegend();
    }
    // Expose so reactive statement can recolor when data arrives after mount
    _refreshKigaliColors = updateKigaliMap;

    // ── Chart render functions ────────────────────────────────────────────────

    // Coloured by GWP band (AR4), same as the ladder on this page; two gases in one band differ in shade.
    // 6 minor compounds removed for clarity.
    const REFR_COLORS: Record<string, string> = {
      'HCFC-22':   '#eda27f', // high, lighter: same as R-22 on the Progress page
      'HFC-134a':  GWP_BAND.HIGH.color,
      'HFC-32':    GWP_BAND.MEDIUM.color,
      'HFC-125':   GWP_BAND.VERY_HIGH.color,
      'HFC-143a':  '#7a1710', // very high, darker
      'HFC-152a':  GWP_BAND.LOW.color,
    };

    // Static fallback (pre-computed A5+NA5 combined bank tonnes for 4 key years)
    const BANK_STATIC: Record<string, number[]> = {
      'HCFC-22':   [2864648.11, 2338147.08, 1748939.73, 1027107.17],
      'HFC-134a':  [1257163.04, 1606893.01, 1766732.41, 1912600.59],
      'HFC-32':    [ 484525.86,  944831.85, 1411977.64, 1762102.58],
      'HFC-125':   [ 521160.27,  769894.80, 1025673.93, 1198728.92],
      'HFC-143a':  [ 163099.48,  223127.51,  326280.94,  419045.68],
      'HFC-152a':  [   7624.29,   21705.23,   27016.05,   28661.28],
    };
    const BANK_YEARS = ['2015', '2020', '2025', '2030'];

    function renderRefrigerantBankShare() {
      // 100-year GWPs from IPCC AR4, the basis used under the Kigali Amendment
      // (same basis as every GWP figure on this page).
      const REFR_GWP: Record<string, number> = {
        'HCFC-22': 1810, 'HFC-134a': 1430, 'HFC-32': 675,
        'HFC-125': 3500, 'HFC-143a': 4470, 'HFC-152a': 124,
      };

      // Build per-year totals and per-refrigerant tonnes from Supabase or static
      const refrs = Object.keys(BANK_STATIC);
      const yearLabels = BANK_YEARS;
      const nYears = yearLabels.length;

      // raw[refrigerant][yearIndex] = combined bank tonnes
      const raw: Record<string, number[]> = {};
      refrs.forEach(r => { raw[r] = Array(nYears).fill(0); });

      if (bankShareData && bankShareData.length > 0) {
        // Aggregate A5 + NA5 from Supabase (skip minor compounds removed for clarity)
        bankShareData.forEach((row: any) => {
          const yi = yearLabels.indexOf(String(row.year));
          if (yi === -1 || !raw[row.refrigerant]) return;
          raw[row.refrigerant][yi] += (row.bank_tonnes || 0);
        });
      } else {
        // Use static fallback
        refrs.forEach(r => { raw[r] = [...BANK_STATIC[r]]; });
      }

      // Compute display data based on view mode
      let displayData: Record<string, number[]> = {};
      let yAxisName: string;
      let yAxisFormatter: (v: number) => string;
      const totals = Array(nYears).fill(0);
      refrs.forEach(r => raw[r].forEach((v: number, i: number) => { totals[i] += v; }));

      if (bankViewMode === 'tonnes') {
        refrs.forEach(r => { displayData[r] = raw[r]; });
        yAxisName = 'Bank mass (tonnes)';
        yAxisFormatter = (v: number) => v >= 1000000 ? `${(v/1000000).toFixed(1)}Mt` : v >= 1000 ? `${(v/1000).toFixed(0)}kt` : `${v}`;
      } else if (bankViewMode === 'climate') {
        refrs.forEach(r => {
          const gwp = REFR_GWP[r] ?? 1;
          displayData[r] = raw[r].map((v: number) => Math.round(v * gwp / 100000) / 10);
        });
        yAxisName = 'Bank climate impact, stock (Mt CO\u2082e, AR4 GWP)';
        yAxisFormatter = (v: number) => `${v}`;
      } else {
        refrs.forEach(r => {
          displayData[r] = raw[r].map((v: number, i: number) => totals[i] > 0 ? Math.round(v / totals[i] * 1000) / 10 : 0);
        });
        yAxisName = 'Mass share of bank (%)';
        yAxisFormatter = (v: number) => `${v}%`;
      }

      setChart('chart-kigali-transition', {
        textStyle: { fontFamily: CHART_FONT },
        tooltip: {
          trigger: 'axis',
          axisPointer: { type: 'shadow' },
          formatter: function(params: any) {
            let html = `<strong>${params[0].axisValue}</strong><br/>`;
            const visible = params.filter((p: any) => p.value > 0);
            visible.sort((a: any, b: any) => b.value - a.value);
            const unit = bankViewMode === 'share' ? '% of bank mass' : bankViewMode === 'climate' ? ' Mt CO₂e (AR4 GWP)' : ' t';
            visible.forEach((p: any) => {
              const val = bankViewMode === 'tonnes'
                ? (p.value >= 1000000 ? `${(p.value/1000000).toFixed(2)} Mt` : `${Math.round(p.value/1000)} kt`)
                : `${p.value.toFixed(1)}${unit}`;
              html += `<span style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${p.color};margin-right:4px;"></span>${p.seriesName}: <strong>${val}</strong><br/>`;
            });
            return html;
          }
        },
        grid: { left: '6%', right: '6%', bottom: '28%', top: '8%', containLabel: true },
        legend: {
          bottom: 0,
          left: 'center',
          type: 'scroll',
          textStyle: { color: '#1e293b', fontSize: 12, fontWeight: 700 },
          padding: [5, 0, 0, 0]
        },
        xAxis: {
          type: 'category',
          data: yearLabels,
          axisLabel: { fontSize: 13, color: '#1e293b', fontWeight: 700 }
        },
        yAxis: {
          type: 'value',
          name: yAxisName,
          nameTextStyle: { color: '#1e293b', fontSize: 13, fontWeight: 700 },
          ...(bankViewMode === 'share' ? { max: 100 } : {}),
          axisLabel: { formatter: yAxisFormatter, fontSize: 13, color: '#1e293b', fontWeight: 700 }
        },
        series: refrs.map(r => ({
          name: r,
          type: 'bar',
          stack: 'total',
          data: displayData[r],
          itemStyle: { color: REFR_COLORS[r] ?? '#94a3b8', borderColor: '#fff', borderWidth: 1 },
          label: {
            show: false
          }
        }))
      });
    }

    function renderKigaliDirectEmissions() {
      const scenarioColors: Record<string, string> = {
        'BAU': SCENARIO.BAU,
        'KIP': SCENARIO.KIP,
        'KIP_PLUS': SCENARIO.KIP_PLUS
      };
      const scenarioNames: Record<string, string> = {
        'BAU': 'Business as Usual',
        'KIP': 'Kigali Implementation',
        'KIP_PLUS': 'Kigali+ (accelerated)'
      };

      const el = document.getElementById('chart-kigali-direct-emissions');
      const showMessage = (html: string) => {
        if (charts['chart-kigali-direct-emissions']) {
          try { charts['chart-kigali-direct-emissions'].dispose(); } catch (_) {}
          delete charts['chart-kigali-direct-emissions'];
          const obs = chartObservers.get('chart-kigali-direct-emissions');
          if (obs) { obs.disconnect(); chartObservers.delete('chart-kigali-direct-emissions'); }
        }
        if (el) {
          el.removeAttribute('_echarts_instance_');
          el.innerHTML = `<div style="display:flex;align-items:center;justify-content:center;height:100%;color:#64748b;font-size:0.85rem;gap:0.5rem;text-align:center;padding:0 1rem;">${html}</div>`;
        }
      };

      if (!subcoolSummary || subcoolSummary.length === 0) {
        if (subcoolLoadFailed) {
          showMessage('<i class="fa-solid fa-triangle-exclamation" style="color:#C25B33;"></i> Emissions data could not be loaded. Please reload the page to try again.');
        } else {
          showMessage('<i class="fa-solid fa-circle-notch fa-spin" style="color:#52B788;"></i> Loading emissions data…');
        }
        return;
      }

      // Aggregate global direct emissions: sum across all countries + subsectors
      const scenarios = ['BAU', 'KIP', 'KIP_PLUS'];
      const allYears = Array.from(new Set(subcoolSummary.map((r: any) => r.year)))
        .sort() as number[];
      // Show 2020 to 2050 at every 5-year mark (numbers audit C40)
      const years: number[] = allYears.filter((y: number) => y >= 2020 && y <= 2050 && y % 5 === 0);

      const rawData: Record<string, (number | null)[]> = {};
      scenarios.forEach((s: string) => { rawData[s] = []; });

      years.forEach((y: number) => {
        scenarios.forEach((s: string) => {
          const rows = subcoolSummary.filter((r: any) => r.year === y && r.scenario_name === s);
          const totalDirect = rows.reduce((sum: number, r: any) => sum + (r.direct_emission_mt || 0), 0);
          rawData[s].push(totalDirect > 0 ? Math.round(totalDirect * 10) / 10 : null);
        });
      });

      // Plot the modelled values as they are (numbers audit C42): the
      // scenarios equal BAU in 2020 and diverge after that.
      const activeScenarios = scenarios.filter((s: string) => rawData[s].some((v: any) => v != null && v > 0));
      if (activeScenarios.length === 0) {
        showMessage('<i class="fa-solid fa-triangle-exclamation" style="color:#C25B33;"></i> No direct-emissions data available.');
        return;
      }
      // Clear any loading message before ECharts takes over the element
      if (el && !charts['chart-kigali-direct-emissions']) el.innerHTML = '';
      const lines: ScenarioLine[] = activeScenarios.map((s: string) => ({
        name: scenarioNames[s],
        color: scenarioColors[s],
        data: years.map((y, i) => [y, rawData[s][i]]).filter(d => d[1] != null) as [number, number][]
      }));

      setChart('chart-kigali-direct-emissions', scenarioLinesOption(lines, {
        min: 2020, max: 2050, startYear: 2020, unit: 'Mt CO₂e/yr',
        caption: 'Yearly refrigerant emissions, in million tonnes of CO₂e (Mt)',
      }));
    }

    // ── updateKigaliCharts — called after filter changes ──────────────────────
    function updateKigaliCharts() {
      renderRefrigerantBankShare();
      renderKigaliDirectEmissions();
    }

    // ── Country detail panels ─────────────────────────────────────────────────
    function showGlobalKigaliDetail() {
      const container = document.querySelector('#kigali-country-detail .country-detail') as HTMLElement;
      if (!container) return;
      container.innerHTML = `
        <div class="country-placeholder" style="text-align:center;padding:2rem;color:#64748b;">
          <i class="fa-solid fa-map-location-dot" style="font-size:2rem;color:#52B788;margin-bottom:0.75rem;display:block;"></i>
          <h4 style="color:#2D5A3D;margin-bottom:0.5rem;">Select a Country</h4>
          <p style="font-size:0.85rem;">Click on any country in the map above to view Kigali Amendment and refrigerant transition details.</p>
        </div>
      `;
    }

    function updateKigaliCountryDetail(code: string) {
      const container = document.querySelector('#kigali-country-detail .country-detail') as HTMLElement;
      if (!container) return;

      const country = countries.find((c: any) => c.country_code === code);
      if (!country) {
        container.innerHTML = `<h4>Unknown Country</h4><p class="side-muted">No data available for ${code}</p>`;
        return;
      }

      const kigaliRecord = kigaliData.find((k: any) => k.country_code === code);
      // Missing records read "No data", not "Not ratified" (KI-30)
      const kigaliStatus = !kigaliRecord ? 'No data'
        : kigaliRecord.kigali_party === 1 ? 'Ratified' : 'Not ratified';
      const groupType = kigaliRecord?.group_type || 'Unknown';
      // Only state Montreal status when the column was actually loaded
      // (dashboard-data.ts selects montreal_protocol_party, NU-20 D-2).
      const mp = kigaliRecord?.montreal_protocol_party;
      const montrealStatus = mp === 1 ? 'Party' : mp === 0 ? 'Not a party' : null;

      // Subcool (direct emissions) data from refrigerants prop
      const subcool2030BAU = refrigerants.filter((r: any) => r.country_code === code && r.year === 2030 && r.scenario_name === 'BAU');
      const subcool2030KIP = refrigerants.filter((r: any) => r.country_code === code && r.year === 2030 && r.scenario_name === 'KIP');
      const bauDirect  = subcool2030BAU.reduce((s: number, r: any) => s + (r.direct_emission_mt || 0), 0);
      const kipDirect  = subcool2030KIP.reduce((s: number, r: any) => s + (r.direct_emission_mt || 0), 0);
      const bauIndirect = subcool2030BAU.reduce((s: number, r: any) => s + (r.indirect_emission_mt || 0), 0);

      // Savings badge only when the country has KIP rows (KI-23); a KIP value
      // above BAU is shown as an increase, not as "--x%".
      const hasKip = subcool2030KIP.length > 0 && kipDirect > 0;
      const kipChangePct = hasKip && bauDirect > 0 ? (kipDirect - bauDirect) / bauDirect * 100 : null;
      const kipChangeLabel = kipChangePct == null ? ''
        : kipChangePct <= 0 ? `${Math.abs(kipChangePct).toFixed(1)}% below BAU`
        : `${kipChangePct.toFixed(1)}% above BAU`;

      // Normalize raw group type code (e.g. "A2" → "nonA5") for display and logic
      const groupCat = getGroupCategory(groupType, code);
      const groupDisplayName = getGroupDisplayName(groupType, code);

      const isEU = EU_MEMBER_STATES.has(code);
      const kipOverride = getKipOverride(code);
      const tier = getKipTier(code); // 'ambitious' | 'standard' | 'none'

      // Timeline card colors based on tier
      let timelineLabel = 'Phase-Down Timeline';
      let timelineAccent: string;
      let timelineBg: string;
      if (isEU) {
        timelineLabel = 'EU HFC quota, % of 2009-2012 baseline (Reg 517/2014 to 2023, Reg 2024/573 from 2024)';
        timelineAccent = '#93c5fd';
        timelineBg = 'linear-gradient(135deg,#1e3a5f,#2d6bb5)';
      } else if (tier === 'ambitious') {
        timelineAccent = '#A8D5A2';
        timelineBg = 'linear-gradient(135deg,#1A3D2B 0%,#2D5A3D 100%)';
      } else if (tier === 'standard') {
        timelineAccent = '#A8D5C8';
        timelineBg = 'linear-gradient(135deg,#1A3D3D 0%,#2D6060 100%)';
      } else {
        timelineAccent = '#C0DDD0';
        timelineBg = 'linear-gradient(135deg,#2A4A40 0%,#3A6858 100%)';
      }

      // Build timeline as array; replace first step with actual KIP target when available.
      // Kigali chips are reductions vs baseline ("−10% by 2029"); EU chips are
      // remaining quota ("2030: 5%"), so the two never read alike (KI-22, C59/C60).
      const tsEU = isEU ? EU_FGAS_STEPS.map((s: any) => ({ label: `${s.year}: ${s.pct}%`, isKip: false })) : null;
      const kip1 = (kipOverride && kipOverride.step1_pct != null && kipOverride.step1_year != null)
        ? { label: `−${kipOverride.step1_pct}% by ${kipOverride.step1_year}`, isKip: true } : null;
      const kip2 = (kipOverride?.step2_pct != null && kipOverride?.step2_year != null)
        ? { label: `−${kipOverride.step2_pct}% by ${kipOverride.step2_year}`, isKip: true } : null;

      let timelineSteps: { label: string; isKip: boolean }[] = [];
      if (isEU && tsEU) {
        timelineSteps = tsEU;
      } else if (groupCat === 'nonA5star') {
        timelineSteps = [
          { label: '−5% by 2020', isKip: false }, { label: '−35% by 2025', isKip: false },
          { label: '−70% by 2029', isKip: false }, { label: '−80% by 2034', isKip: false },
          { label: '−85% by 2036', isKip: false }
        ];
      } else if (groupCat === 'nonA5') {
        timelineSteps = [
          { label: '−10% by 2019', isKip: false }, { label: '−40% by 2024', isKip: false },
          { label: '−70% by 2029', isKip: false }, { label: '−80% by 2034', isKip: false },
          { label: '−85% by 2036', isKip: false }
        ];
      } else if (groupCat === 'a5g1') {
        timelineSteps = [
          { label: 'Freeze: 2024', isKip: false },
          kip1 ?? { label: '−10% by 2029', isKip: false },
          kip2 ?? { label: '−30% by 2035', isKip: false },
          { label: '−50% by 2040', isKip: false },
          { label: '−80% by 2045', isKip: false }
        ];
      } else if (groupCat === 'a5g2') {
        timelineSteps = [
          { label: 'Freeze: 2028', isKip: false },
          kip1 ?? { label: '−10% by 2032', isKip: false },
          { label: '−20% by 2037', isKip: false },
          { label: '−30% by 2042', isKip: false },
          { label: '−85% by 2047', isKip: false }
        ];
      }

      const statusColor = kigaliRecord?.kigali_party !== 1 ? '#94a3b8'
        : tier === 'ambitious' ? '#2D7D5A'
        : tier === 'standard'  ? '#6BADA0'
        : '#B8D4C4';

      container.innerHTML = `
        <h4 style="margin:0 0 0.75rem;color:#2D5A3D;font-size:1rem;">${country.country_name}</h4>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.75rem;margin-bottom:0.75rem;">
          <div style="background:#f8fafb;border-radius:8px;padding:0.6rem 0.75rem;border-left:3px solid ${statusColor};">
            <div style="font-size:0.68rem;color:#64748b;text-transform:uppercase;letter-spacing:0.5px;">Kigali Status</div>
            <div style="font-size:0.9rem;font-weight:700;color:${statusColor};">${kigaliStatus}</div>
          </div>
          <div style="background:#f8fafb;border-radius:8px;padding:0.6rem 0.75rem;border-left:3px solid #6BADA0;">
            <div style="font-size:0.68rem;color:#64748b;text-transform:uppercase;letter-spacing:0.5px;">Group Type</div>
            <div style="font-size:0.9rem;font-weight:700;color:#1e293b;">${groupDisplayName}</div>
          </div>
        </div>
        ${timelineSteps.length > 0 ? `
<div style="background:${timelineBg};border-radius:12px;padding:1rem 1.25rem;margin-bottom:0.75rem;box-shadow:0 2px 8px rgba(0,0,0,0.15);">
  <div style="font-size:0.75rem;font-weight:700;color:${timelineAccent};margin-bottom:0.65rem;letter-spacing:0.5px;text-transform:uppercase;display:flex;align-items:center;gap:0.5rem;flex-wrap:wrap;">
    <span><i class="fa-solid fa-clock-rotate-left" style="margin-right:0.4rem;"></i>${timelineLabel}</span>
    ${tier === 'ambitious' && kipOverride && !isEU ? `<span style="font-size:0.62rem;font-weight:700;color:#fff;background:rgba(255,255,255,0.18);border:1px solid rgba(255,255,255,0.3);border-radius:12px;padding:0.15rem 0.55rem;text-transform:uppercase;letter-spacing:0.3px;">More ambitious first target</span>` : ''}
  </div>
  <div style="display:flex;gap:0.4rem;flex-wrap:wrap;">
    ${timelineSteps.map((s: any) => `<span style="background:${s.isKip ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.13)'};color:#fff;padding:0.3rem 0.7rem;border-radius:20px;font-size:0.8rem;font-weight:${s.isKip ? '700' : '600'};white-space:nowrap;border:1px solid ${s.isKip ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.18)'};">${s.label}</span>`).join('')}
  </div>
</div>` : ''}
        ${bauDirect > 0 ? `
        <div style="margin-bottom:0.75rem;">
          <div style="font-size:0.75rem;font-weight:700;color:#2D7D5A;margin-bottom:0.4rem;"><i class="fa-solid fa-chart-line" style="margin-right:0.3rem;"></i>Direct emissions in 2030 (projected, Mt CO₂e/yr)</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.4rem;">
            <div style="text-align:center;background:#fdf0ec;border-radius:6px;padding:0.4rem;">
              <div style="font-size:0.65rem;color:#C25B33;">Business as usual (BAU)</div>
              <div style="font-size:0.85rem;font-weight:700;color:#991b1b;">${bauDirect.toFixed(2)} Mt CO₂e/yr</div>
            </div>
            ${hasKip ? `<div style="text-align:center;background:#fefce8;border-radius:6px;padding:0.4rem;">
              <div style="font-size:0.65rem;color:#D4A843;">Kigali Implementation</div>
              <div style="font-size:0.85rem;font-weight:700;color:#92400e;">${kipDirect.toFixed(2)} Mt CO₂e/yr</div>
              ${kipChangeLabel ? `<div style="font-size:0.6rem;color:#2D7D5A;">${kipChangeLabel}</div>` : ''}
            </div>` : ''}
          </div>
        </div>
        ${bauIndirect > 0 ? `<div style="font-size:0.72rem;color:#64748b;">
          <i class="fa-solid fa-bolt" style="color:#D4A843;margin-right:0.3rem;"></i>Indirect (electricity): ${bauIndirect.toFixed(2)} Mt CO₂/yr (2030, BAU)
        </div>` : ''}` : ''}
        <div style="margin-top:0.5rem;font-size:0.68rem;color:#94a3b8;">
          ${montrealStatus ? `Montreal Protocol: ${montrealStatus} \u00B7 ` : ''}Source: UNEP Ozone Secretariat, HEAT Subcool Model
        </div>
      `;
    }

    // ── Filters initialisation ────────────────────────────────────────────────
    function initKigaliFilters() {
      // (filter toggles removed — bank-share chart has no interactive filters)
      document.querySelectorAll<HTMLButtonElement>('.k-bank-toggle-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.k-bank-toggle-btn').forEach((b: Element) => {
            b.classList.remove('active');
            b.setAttribute('aria-pressed', 'false');
          });
          btn.classList.add('active');
          btn.setAttribute('aria-pressed', 'true');
          bankViewMode = btn.dataset.bankView as 'share' | 'tonnes' | 'climate';
          renderRefrigerantBankShare();
        });
      });
    }

    // ── Main view update ──────────────────────────────────────────────────────
    function updateKigaliView() {
      updateKigaliMap();
      updateKigaliCharts();
      const viewingEl = document.getElementById('kigali-viewing');
      if (viewingEl) viewingEl.textContent = kigaliRegionFilter || 'Global';
    }

    // ── Window resize handler ─────────────────────────────────────────────────
    const onWindowResize = () => forceResizeViewCharts();

    // ── Boot sequence ─────────────────────────────────────────────────────────
    let cleanupDone = false;

    (async () => {
      try {
        const [d3Mod, topojsonMod] = await Promise.all([
          import('d3'),
          import('topojson-client')
        ]);
        // Assign shared closure references so all helper functions can use them
        d3Lib = d3Mod;
        (window as any).topojson = topojsonMod;
        echartsLib = await import('echarts');

        // Map (requires D3 + TopoJSON + kigali/countries data)
        await initKigaliMap();

        // Filters wires up DOM event listeners
        initKigaliFilters();

        // Initial render (direct-emissions chart shows a loading state until subcool data arrives)
        updateKigaliView();
        showGlobalKigaliDetail();

        // Lazy-load subcool summary for the direct-emissions chart
        loadSubcoolGlobalSummary(SUPABASE_URL, SUPABASE_KEY).then((rows) => {
          if (rows && rows.length > 0) {
            subcoolSummary = rows;
          } else {
            subcoolLoadFailed = true;
          }
          renderKigaliDirectEmissions();
        }).catch((err) => {
          console.warn('[KigaliPillar] subcool summary load failed:', err);
          subcoolLoadFailed = true;
          renderKigaliDirectEmissions();
        });

        // Lazy-load refrigerant bank data for the bank-share bar chart
        loadRefrigerantBankData(SUPABASE_URL, SUPABASE_KEY).then((rows) => {
          if (rows && rows.length > 0) {
            bankShareData = rows;
            renderRefrigerantBankShare();
          }
        }).catch((err) => {
          console.warn('[KigaliPillar] bank share data load failed, using static data:', err);
        });

        // ── Country sync (URL ↔ map) ──────────────────────────────────────────
        function applyKigaliCountry(code: string | null) {
          if (!code) {
            clearCountryHighlights();
            updateKigaliView();
            showGlobalKigaliDetail();
            return;
          }
          const country = countries.find((c: any) => c.country_code === code);
          if (!country) return;
          if (kigaliMapSvg) {
            kigaliMapSvg.selectAll('.kigali-path')
              .classed('country-selected', (pd: any) =>
                countryIdToCode[normalizeId((pd as any).id)] === code
              );
          }
          updateKigaliCountryDetail(code);
          const viewingEl = document.getElementById('kigali-viewing');
          if (viewingEl) viewingEl.textContent = country.country_name || code;
        }
        _applyKigaliCountry = applyKigaliCountry;
        const _initKigaliCountry = new URLSearchParams(window.location.search).get('country');
        if (_initKigaliCountry) applyKigaliCountry(_initKigaliCountry);

        // Resize listener
        window.addEventListener('resize', onWindowResize);
      } catch (err) {
        console.error('KigaliPillar init error:', err);
      }
    })();

    // ── Cleanup ───────────────────────────────────────────────────────────────
    return () => {
      if (cleanupDone) return;
      cleanupDone = true;
      clearTimeout(revealTimer);
      window.removeEventListener('resize', onWindowResize);
      // Disconnect all resize observers
      chartObservers.forEach(obs => obs.disconnect());
      chartObservers.clear();
      // Dispose ECharts instances
      Object.values(charts).forEach((c: any) => { try { c.dispose(); } catch (_) {} });
      // Remove Kigali map SVG
      if (kigaliMapSvg) {
        try { kigaliMapSvg.remove(); } catch (_) {}
        kigaliMapSvg = null;
      }
      // Remove locally created tooltip if any
      const localTooltip = document.getElementById('kigali-tooltip');
      if (localTooltip) localTooltip.remove();
    };
  });
</script>

<section id="view-kigali" class="view-section" class:active>
  <div class="pillar-stack">
    <PageLanding view="kigali" />

    <!-- ═══════════════════════════════════════════════════
         SECTION 1 — THE CHALLENGE
         ═══════════════════════════════════════════════════ -->
    <div class="k-section" class:revealed style="border-top: none;">
      <div style="display:flex;align-items:center;gap:0.6rem;flex-wrap:wrap;margin-bottom:0.5rem;">
        <span class="k-eyebrow k-eyebrow-xl" style="margin-bottom:0;">The Challenge</span>
        <span class="k-scope-badge"><i class="fa-solid fa-wind"></i> Residential AC</span>
        <span class="k-scope-badge"><i class="fa-solid fa-snowflake"></i> Domestic Refrigerators</span>
      </div>
      <h2 data-topic="Leak risk" class="k-title k-title-xl">Refrigerant leaks are a massive climate risk.</h2>
      <p class="k-body">Refrigerants are the essential "working fluids" that enable cooling by circulating through equipment to absorb and release heat, but they present a massive "invisible" climate risk through leakage during manufacturing, operation, servicing, and disposal.</p>
      <p class="k-body">While the Montreal Protocol has already eliminated ozone-depleting CFCs and is phasing out HCFCs, their common replacements, hydrofluorocarbons (HFCs), are potent greenhouse gases with a Global Warming Potential (GWP) hundreds to thousands of times higher than CO₂. Common refrigerants like R-134a (GWP 1,430) and R-410A (GWP 2,088; 100-year values from IPCC AR4, the Kigali basis) mean that even minor leaks contribute significantly to global heating. Left unchecked, HFC growth alone could add 0.3 to 0.5°C of warming by 2100. To avert this, the Kigali Amendment establishes a legally binding pathway to phase down HFC production and consumption by over 80%, driving the global transition toward climate-friendly, low-GWP alternatives.</p>
      <div class="kigali-problem-stats">
        <div class="kigali-problem-stat">
          <div class="kps-value">R-410A</div>
          <div class="kps-gwp">GWP 2,088 (AR4)</div>
          <div class="kps-label">The dominant AC refrigerant in most markets today: 2,088 times more warming per kg than CO₂ over 100 years (IPCC AR4)</div>
        </div>
        <div class="kigali-problem-stat">
          <div class="kps-value">R-134a</div>
          <div class="kps-gwp">GWP 1,430 (AR4)</div>
          <div class="kps-label">Widely installed in car air conditioning and older refrigerators</div>
        </div>
        <div class="kigali-problem-stat kps-highlight">
          <div class="kps-value">up to +0.5°C</div>
          <div class="kps-gwp">by 2100</div>
          <div class="kps-label">HFC emissions under business as usual could add 0.3 to 0.5°C by 2100 (WMO/UNEP 2022), on top of CO₂ from electricity</div>
        </div>
      </div>
    </div>

    <!-- ═══════════════════════════════════════════════════
         SECTION 1a — GWP VOCABULARY (KI-15: objective GWP terms + infographic)
         Thresholds anchored on existing regulation; values are 100-year GWPs
         (IPCC AR4, the basis used under the Kigali Amendment). Bands: very high,
         high, medium (150 to 750), low (10 to 150), ultra-low (<10), per Manuel 6 Nov.
         ═══════════════════════════════════════════════════ -->
    <div class="k-section" class:revealed>
      <span class="k-eyebrow k-eyebrow-xl">Speaking the Same Language</span>
      <h2 data-topic="What low GWP means" class="k-title k-title-xl">What does "low GWP" actually mean?</h2>
      <p class="k-body">Global warming potential (GWP) measures how much heat one kilogram of a gas traps over 100 years, compared with one kilogram of CO₂ (GWP 1). There is no single official definition of "low GWP": the term is used for anything from below 1,000 down to below 10, which makes claims hard to compare. CoolProgress uses the vocabulary below, with each boundary taken from a threshold that already appears in regulation.</p>

      <div class="k-gwp-wrap">
      <div class="k-gwp-axis" aria-hidden="true">
        <span class="k-gwp-line"></span>
        <span class="k-gwp-target">Target</span>
      </div>
      <div class="k-gwp-ladder" role="list" aria-label="Refrigerant global warming potential categories, from very high to ultra-low (the target)">
        <div class="k-gwp-row" role="listitem">
          <div class="k-gwp-band" style="--band:{GWP_BAND.VERY_HIGH.color};--band-text:{GWP_BAND.VERY_HIGH.text};width:100%;">
            <span class="k-gwp-name">Very high</span>
            <span class="k-gwp-range">2,500 and above</span>
            <span class="k-gwp-eg">HFC-23 (14,800), R-404A (3,922), R-507A (3,985)</span>
          </div>
        </div>
        <div class="k-gwp-row" role="listitem">
          <div class="k-gwp-band" style="--band:{GWP_BAND.HIGH.color};--band-text:{GWP_BAND.HIGH.text};width:90%;">
            <span class="k-gwp-name">High</span>
            <span class="k-gwp-range">750 to 2,500</span>
            <span class="k-gwp-eg">R-410A (2,088), HCFC-22 (1,810), R-134a (1,430)</span>
          </div>
        </div>
        <div class="k-gwp-row" role="listitem">
          <div class="k-gwp-band" style="--band:{GWP_BAND.MEDIUM.color};--band-text:{GWP_BAND.MEDIUM.text};width:80%;">
            <span class="k-gwp-name">Medium</span>
            <span class="k-gwp-range">150 to 750</span>
            <span class="k-gwp-eg">R-32 (675), R-454B (466)</span>
          </div>
        </div>
        <div class="k-gwp-row" role="listitem">
          <div class="k-gwp-band" style="--band:{GWP_BAND.LOW.color};--band-text:{GWP_BAND.LOW.text};width:70%;">
            <span class="k-gwp-name">Low</span>
            <span class="k-gwp-range">10 to 150</span>
            <span class="k-gwp-eg">HFC/HFO blends such as R-454C (148)</span>
          </div>
        </div>
        <div class="k-gwp-row" role="listitem">
          <div class="k-gwp-band" style="--band:{GWP_BAND.ULTRA_LOW.color};--band-text:{GWP_BAND.ULTRA_LOW.text};width:60%;">
            <span class="k-gwp-name">Ultra-low</span>
            <span class="k-gwp-range">below 10</span>
            <span class="k-gwp-eg">R-290 propane (3), R-600a isobutane (3), R-744 CO₂ (1), R-717 ammonia (0), pure HFOs such as R-1234yf (4)</span>
          </div>
        </div>
      </div>
      </div>

      <div class="k-card-grid-2" style="margin-top:1rem;">
        <div class="k-card">
          <strong class="k-card-title">Where the boundaries come from</strong>
          <p class="k-card-body"><strong>2,500:</strong> the EU F-Gas Regulation bans refrigerants at or above this GWP for servicing refrigeration equipment. <strong>750:</strong> the EU limit for new single split ACs holding less than 3 kg of refrigerant (tightening to 150 from 2029, followed by a complete ban on fluorinated gases for new single split ACs below 12 kW from 2035 where natural-refrigerant alternatives such as R-290 exist), close to the US AIM Act limit of 700 for new residential AC. <strong>150:</strong> the EU F-Gas Regulation (2024/573) limit for many categories of new equipment. <strong>10:</strong> the definition of ultra-low GWP in California's SB 1206. New York's Part 494 sets a similar limit of 10, measured over 20 years rather than 100.</p>
        </div>
        <div class="k-card">
          <strong class="k-card-title">Why the low end matters</strong>
          <p class="k-card-body">A refrigerant marketed as "low GWP" can still be hundreds of times more warming than CO₂: R-32 is a big improvement on R-410A, but at 675 it sits in the medium band, a transition step, not the end point. Ultra-low-GWP refrigerants are the long-term target. Whatever the refrigerant, lifecycle management (preventing leaks, recovering gas at servicing and at end of life) cuts emissions from the equipment already installed.</p>
        </div>
      </div>
      <p class="k-body" style="font-size:0.75rem;color:#64748b;margin-top:0.75rem;">GWP values are 100-year figures from the IPCC Fourth Assessment Report (AR4), the basis used under the Kigali Amendment (by contrast, the Progress page market average uses IPCC AR6 GWP100, where R-32 is 771 and R-454B is 531). Sources:
        <a href="https://www.mee.gov.cn/xxgk2018/xxgk/xxgk05/202311/W020231107360722528476.pdf" target="_blank" rel="noopener noreferrer" style="color:#0369a1;font-weight:600;">China MEE 2024 HFC quota plan</a> ·
        <a href="https://eur-lex.europa.eu/eli/reg/2024/573/oj/eng" target="_blank" rel="noopener noreferrer" style="color:#0369a1;font-weight:600;">EU F-Gas Regulation 2024/573</a> ·
        <a href="https://www.epa.gov/climate-hfcs-reduction/aim-act" target="_blank" rel="noopener noreferrer" style="color:#0369a1;font-weight:600;">US EPA AIM Act</a>
      </p>
    </div>

    <!-- ═══════════════════════════════════════════════════
         SECTION 1b — THE FRAMEWORK (KI-08: Montreal-to-Kigali primer)
         ═══════════════════════════════════════════════════ -->
    <div class="k-section" class:revealed>
      <span class="k-eyebrow k-eyebrow-xl">The Framework</span>
      <h2 data-topic="Montreal to Kigali" class="k-title k-title-xl">From Montreal to Kigali: the treaty machinery behind the phase-down.</h2>
      <p class="k-body">The Montreal Protocol (1987) is widely considered the most successful environmental treaty in history: it eliminated nearly 99% of ozone-depleting substances, including the CFCs once standard in cooling, and it is universally ratified. The Kigali Amendment, adopted at the 28th Meeting of the Parties in Kigali, Rwanda in October 2016 and in force since 1 January 2019, extends that proven machinery to HFCs. HFCs do not damage the ozone layer, but they are potent greenhouse gases, so the amendment commits parties to phase down HFC production and consumption by more than 80%, on legally binding schedules differentiated between developed (non-Article 5) and developing (Article 5) countries, shown below.</p>
      <div class="kigali-problem-stats">
        <div class="kigali-problem-stat">
          <div class="kps-value">1987</div>
          <div class="kps-gwp">Montreal Protocol</div>
          <div class="kps-label">Signed to protect the ozone layer; phased out CFCs and is phasing out HCFCs. Ratified by every UN member state.</div>
        </div>
        <div class="kigali-problem-stat">
          <div class="kps-value">2016</div>
          <div class="kps-gwp">Kigali Amendment</div>
          <div class="kps-label">Adopted at MOP28 in Rwanda: extends the Protocol to HFCs, the first global, binding phase-down of a greenhouse gas family.</div>
        </div>
        <div class="kigali-problem-stat">
          <div class="kps-value">2019</div>
          <div class="kps-gwp">Entry into force</div>
          <div class="kps-label">First reduction step for developed countries in 2019; consumption freeze for most developing countries from 2024.</div>
        </div>
        <div class="kigali-problem-stat kps-highlight">
          <div class="kps-value">{ratifiedCount}</div>
          <div class="kps-gwp">parties in 2026</div>
          <div class="kps-label">{ratifiedCountries} countries plus the EU have ratified, including all major HFC producers. Latest: {LATEST_RATIFICATION}.</div>
        </div>
      </div>
      <p class="k-body">Implementation is coordinated by the UNEP Ozone Secretariat and financed for developing countries through the Multilateral Fund (MLF), replenished with a record USD 965 million for 2024 to 2026, the largest replenishment to date, with a major share for Kigali HFC Implementation Plans (KIPs). The Fund's Executive Committee meets twice a year to approve country plans and projects; its 98th meeting took place in Montreal in June 2026.</p>
      <p class="k-body" style="font-size:0.78rem;">
        <a href="https://ozone.unep.org/treaties/montreal-protocol" target="_blank" rel="noopener noreferrer" style="color:#0369a1;font-weight:600;">Ozone Secretariat: the Montreal Protocol <i class="fa-solid fa-arrow-up-right-from-square" style="font-size:0.6rem;"></i></a>
        &nbsp;·&nbsp;
        <a href="https://ozone.unep.org/all-ratifications" target="_blank" rel="noopener noreferrer" style="color:#0369a1;font-weight:600;">Ratification status <i class="fa-solid fa-arrow-up-right-from-square" style="font-size:0.6rem;"></i></a>
        &nbsp;·&nbsp;
        <a href="https://www.multilateralfund.org/meetings" target="_blank" rel="noopener noreferrer" style="color:#0369a1;font-weight:600;">Multilateral Fund meetings <i class="fa-solid fa-arrow-up-right-from-square" style="font-size:0.6rem;"></i></a>
      </p>
    </div>

    <!-- DATA 1: Direct emissions chart -->
    <div class="kigali-story-bridge">
      <div class="kigali-bridge-label">
        <span class="bridge-num">DATA</span>
        <i class="fa-solid fa-chart-area"></i>
        Without action, direct refrigerant emissions from home ACs and fridges rise about 80% by 2050
      </div>
      <div class="chart-card-header" style="padding: 1rem 1rem 0;">
        <p class="chart-subtitle">Global direct (refrigerant) emissions under three scenarios: Business as Usual (no new policies), Kigali Implementation (the agreed HFC phase-down schedules), and Kigali+ (an accelerated transition to low-GWP refrigerants). Scenario lines diverge after 2020.</p>
        <div style="display:flex;gap:0.4rem;flex-wrap:wrap;margin-top:0.3rem;">
          <span class="k-scope-badge"><i class="fa-solid fa-wind"></i> Residential AC</span>
          <span class="k-scope-badge"><i class="fa-solid fa-snowflake"></i> Domestic Refrigerators</span>
          <span class="k-scope-badge" style="color:#64748b;background:#f8fafc;">Direct emissions only</span>
        </div>
        <span style="font-size: 0.72rem; color: #64748b; display: inline-flex; align-items: center; gap: 0.3rem;">
          <i class="fa-solid fa-database" style="color: #0369a1; font-size: 0.65rem;"></i>
          Data from Green Cooling Initiative · HEAT &amp; GIZ &nbsp;·&nbsp;
          <a href="https://www.green-cooling-initiative.org/country-data#!total-emissions/all-sectors/absolute" target="_blank" rel="noopener noreferrer" style="color: #0369a1; text-decoration: none; font-weight: 600;">More information <i class="fa-solid fa-arrow-up-right-from-square" style="font-size: 0.6rem;"></i></a>
        </span>
      </div>
      <div class="chart-card-body">
        <div id="chart-kigali-direct-emissions" class="chart-surface" style="width: 100%; height: 380px; min-height: 380px;"></div>
      </div>
      <p class="kigali-chart-caption">Full Kigali implementation cuts direct refrigerant emissions by about 80% compared with business as usual by 2050, avoiding roughly 0.5 GtCO₂e (480 Mt) per year. Business-as-usual emissions rise from 330 Mt CO₂e/yr in 2020 to about 600 Mt in 2050, about 1.8 times.</p>
    </div>

    <!-- ═══════════════════════════════════════════════════
         SECTION 2 — GLOBAL PROGRESS
         ═══════════════════════════════════════════════════ -->
    <div class="k-section" class:revealed>
      <span class="k-eyebrow k-eyebrow-xl">Global Progress</span>
      <h2 data-topic="Ratification" class="k-title k-title-xl">{ratifiedCount} Parties Have Ratified. Now Comes the Hard Part.</h2>
      <p class="k-body">As of October 2026, {ratifiedCount} parties ({ratifiedCountries} countries plus the EU) have ratified the Kigali Amendment, bringing all major HFC producers, including China, India, the US and the EU, under a legally binding framework. However, ratification is only the initial milestone. The true measure of success lies in execution: whether national phase-down schedules translate into converted manufacturing lines, modernised safety codes for flammable alternatives, and robust recovery infrastructure. The transition depends on shifting the entire market from high-GWP HFCs to climate-safe, sustainable alternatives.</p>

      <!-- Chart highlights -->
      <div class="kigali-chart-highlights">
        <div class="kigali-highlights-grid">
          {#each chartHighlights as highlight}
            <div class="kigali-highlight-card">
              <div class="kigali-highlight-icon" style="color: {highlight.color}">
                <i class="fa-solid {highlight.icon}"></i>
              </div>
              <div class="kigali-highlight-text">
                <strong>{highlight.title}</strong>
                <span>{highlight.description}</span>
              </div>
            </div>
          {/each}
        </div>
      </div>

      <!-- Animated stat cards -->
      <div class="kigali-counters">
        {#each kigaliStats as stat, i}
          <div class="kigali-counter-wrapper" style="transition-delay: {200 + i * 100}ms">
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


    <!-- ═══════════════════════════════════════════════════
         SECTION 3 — THE WAY FORWARD
         ═══════════════════════════════════════════════════ -->
    <div class="k-section" class:revealed>
      <span class="k-eyebrow k-eyebrow-xl">The Way Forward</span>
      <h2 data-topic="Safe alternatives" class="k-title k-title-xl">Safe Alternatives Exist and Are Already Being Deployed.</h2>
      <p class="k-body">There are proven, climate-safe alternatives to high-GWP refrigerants. The Kigali Amendment, adopted in 2016, establishes a legally binding schedule to phase down the most harmful HFCs by over 80%.</p>

      <!-- Phase-down groups: 4-card grid (Annex F) -->
      <div class="kigali-stages-grid">
        <div class="kigali-stage-item" style="--step-accent:#0369a1;">
          <div class="kigali-stage-label" style="background:#0369a1;color:#fff;">
            Non-Article 5
            <div class="kgsl-sub">Developed countries</div>
          </div>
          <div class="kigali-stage-baseline">Avg HFC 2011–2013 + 15% of HCFC baseline</div>
          <div class="kigali-stage-milestones">
            <div class="kgs-step"><span class="kgs-yr">2019</span><span class="kgs-red">−10%</span></div>
            <div class="kgs-step"><span class="kgs-yr">2024</span><span class="kgs-red">−40%</span></div>
            <div class="kgs-step"><span class="kgs-yr">2029</span><span class="kgs-red">−70%</span></div>
            <div class="kgs-step"><span class="kgs-yr">2034</span><span class="kgs-red">−80%</span></div>
            <div class="kgs-step kgs-final"><span class="kgs-yr">2036</span><span class="kgs-red">−85%</span></div>
          </div>
          <p class="kigali-stage-note">EU, USA, Japan, Australia, most OECD countries.</p>
        </div>
        <div class="kigali-stage-item" style="--step-accent:#1d6d8f;">
          <div class="kigali-stage-label" style="background:#1d6d8f;color:#fff;">
            Non-Article 5 ★
            <div class="kgsl-sub">Belarus, Kazakhstan, Russia, Tajikistan, Uzbekistan</div>
          </div>
          <div class="kigali-stage-baseline">Avg HFC 2011–2013 + 25% of HCFC baseline</div>
          <div class="kigali-stage-milestones">
            <div class="kgs-step"><span class="kgs-yr">2020</span><span class="kgs-red">−5%</span></div>
            <div class="kgs-step"><span class="kgs-yr">2025</span><span class="kgs-red">−35%</span></div>
            <div class="kgs-step"><span class="kgs-yr">2029</span><span class="kgs-red">−70%</span></div>
            <div class="kgs-step"><span class="kgs-yr">2034</span><span class="kgs-red">−80%</span></div>
            <div class="kgs-step kgs-final"><span class="kgs-yr">2036</span><span class="kgs-red">−85%</span></div>
          </div>
          <p class="kigali-stage-note">Slightly later start, same end target as Non-Article 5.</p>
        </div>
        <div class="kigali-stage-item" style="--step-accent:#0284c7;">
          <div class="kigali-stage-label" style="background:#0284c7;color:#fff;">
            Article 5, Group 1
            <div class="kgsl-sub">Most developing countries</div>
          </div>
          <div class="kigali-stage-baseline">Avg HFC 2020–2022 + 65% of HCFC baseline</div>
          <div class="kigali-stage-milestones">
            <div class="kgs-step"><span class="kgs-yr">2024</span><span class="kgs-freeze-badge">Freeze</span></div>
            <div class="kgs-step"><span class="kgs-yr">2029</span><span class="kgs-red">−10%</span></div>
            <div class="kgs-step"><span class="kgs-yr">2035</span><span class="kgs-red">−30%</span></div>
            <div class="kgs-step"><span class="kgs-yr">2040</span><span class="kgs-red">−50%</span></div>
            <div class="kgs-step kgs-final"><span class="kgs-yr">2045</span><span class="kgs-red">−80%</span></div>
          </div>
          <p class="kigali-stage-note">Africa, Latin America, Southeast Asia and most other developing countries.</p>
        </div>
        <div class="kigali-stage-item" style="--step-accent:#0ea5e9;">
          <div class="kigali-stage-label" style="background:#0ea5e9;color:#fff;">
            Article 5, Group 2
            <div class="kgsl-sub">High-ambient-temperature countries</div>
          </div>
          <div class="kigali-stage-baseline">Avg HFC 2024–2026 + 65% of HCFC baseline</div>
          <div class="kigali-stage-milestones">
            <div class="kgs-step"><span class="kgs-yr">2028</span><span class="kgs-freeze-badge">Freeze</span></div>
            <div class="kgs-step"><span class="kgs-yr">2032</span><span class="kgs-red">−10%</span></div>
            <div class="kgs-step"><span class="kgs-yr">2037</span><span class="kgs-red">−20%</span></div>
            <div class="kgs-step"><span class="kgs-yr">2042</span><span class="kgs-red">−30%</span></div>
            <div class="kgs-step kgs-final"><span class="kgs-yr">2047</span><span class="kgs-red">−85%</span></div>
          </div>
          <p class="kigali-stage-note">Bahrain, India, Iran, Iraq, Kuwait, Oman, Pakistan, Qatar, Saudi Arabia, UAE.</p>
        </div>
      </div>

      <!-- Transition pathway stepper -->
      <div class="kigali-stepper" style="margin-top: 0.75rem;">
        <div class="kigali-step">
          <div class="kigali-step-dot current"></div>
          <div class="kigali-step-label">
            <span class="kigali-step-stage">Today</span>
            <span class="kigali-step-desc">High-GWP HFCs (R-410A, R-134a) dominate most markets</span>
          </div>
        </div>
        <div class="kigali-step-arrow"><i class="fa-solid fa-arrow-right"></i></div>
        <div class="kigali-step">
          <div class="kigali-step-dot transition"></div>
          <div class="kigali-step-label">
            <span class="kigali-step-stage">Transition</span>
            <span class="kigali-step-desc">Lower-GWP HFCs (R-32, GWP 675) and very-low-GWP HFC/HFO blends (GWP below 150, e.g. R-454C); IPCC AR4 values</span>
          </div>
        </div>
        <div class="kigali-step-arrow"><i class="fa-solid fa-arrow-right"></i></div>
        <div class="kigali-step">
          <div class="kigali-step-dot target"></div>
          <div class="kigali-step-label">
            <span class="kigali-step-stage">Target</span>
            <span class="kigali-step-desc">Natural refrigerants with negligible climate impact: R-290 (GWP 3), CO₂ (GWP 1), ammonia (GWP 0), IPCC AR4 values</span>
          </div>
        </div>
      </div>

      <p class="k-body" style="margin-top: 1.25rem;">The transition pathway runs from high-GWP HFCs toward increasingly sustainable options: lower-GWP HFCs like R-32 (GWP 675), very-low-GWP HFC/HFO blends (GWP below 150, e.g. R-454C), and natural refrigerants: R-290 propane (GWP 3), R-600a isobutane (GWP 3), R-744 CO₂ (GWP 1), and R-717 ammonia (GWP 0), all 100-year IPCC AR4 values. Natural refrigerants are the end state. They carry negligible direct climate impact and avoid the PFAS concerns increasingly associated with HFOs. All GWP values are 100-year figures from IPCC AR4, the basis used under the Kigali Amendment.</p>

      <!-- Market momentum callout -->
      <div class="k-callout k-callout-strong">
        <strong>Market Momentum</strong>: R-290 (propane) split ACs are already in mass production. In India, Godrej &amp; Boyce converted its split-AC line to R-290, with capacity for 300,000 units a year and more than 600,000 units sold with no reported safety incidents by 2019. In China, Midea, Gree, Haier and other leading manufacturers have converted production lines to R-290 with Multilateral Fund support. Leapfrogging straight to natural refrigerants is a proven, ready-to-scale option.
        <div style="margin-top:0.5rem;font-size:0.75rem;">
          Sources:
          <a href="https://iifiir.org/en/news/hydrocarbons-as-refrigerants-in-air-conditioning" target="_blank" rel="noopener noreferrer" style="color:#0369a1;font-weight:600;">IIR, Hydrocarbons as refrigerants in air conditioning (2019)</a>
          &nbsp;·&nbsp;
          <a href="https://www.unep.org/ozonaction/resources/factsheet/demonstrating-feasibility-r-290-based-ac-manufacturing-chinas-midea-and-meizhi" target="_blank" rel="noopener noreferrer" style="color:#0369a1;font-weight:600;">UNEP OzonAction, R-290 AC manufacturing at Midea</a>
          &nbsp;·&nbsp;
          <a href="https://www.green-cooling-initiative.org/news-media/publications/publication-detail/2025/04/02/r290-split-air-conditioners-resource-guide-update-2025" target="_blank" rel="noopener noreferrer" style="color:#0369a1;font-weight:600;">Green Cooling Initiative, R290 Split Air Conditioners Resource Guide (2025)</a>
        </div>
      </div>
    </div>

    <!-- ═══════════════════════════════════════════════════
         SECTION 3b — RATIFICATION & KIP PROGRESS MAP
         ═══════════════════════════════════════════════════ -->
    <div class="k-section" class:revealed>
      <span class="k-eyebrow k-eyebrow-xl">Ratification Progress</span>
      <h2 data-topic="Who has ratified" class="k-title k-title-xl">Who Has Ratified, and What Are Their Commitments?</h2>
      <p class="k-body">{ratifiedCount} parties ({ratifiedCountries} countries plus the EU) have ratified the Kigali Amendment, committing to legally binding HFC phase-down schedules. Developing countries (Article 5) with an approved Kigali Implementation Plan (KIP) have set their first reduction target{#if ambitiousKipCount > 0}, and {ambitiousKipCount} of them go beyond the 10% default{:else}, some going beyond the 10% default{/if}. Click any country to see its group, phase-down schedule, and approved KIP target.</p>

      <!-- Ratification Map -->
      <div class="chart-card map-card" style="margin-top:1.25rem;">
        <div class="chart-card-body" style="padding:0;">
          <div id="kigali-map-container" style="width:100%;height:520px;cursor:pointer;"></div>
        </div>
        <!-- Legend -->
        <div id="kigali-legend" style="display:flex;gap:0.75rem;flex-wrap:wrap;align-items:center;justify-content:center;font-size:0.75rem;padding:0.75rem 1rem;border-top:1px solid #e2e8f0;background:#f8fafb;"></div>
        <!-- What the map categories mean (closed by default) -->
        <details class="k-map-key">
          <summary class="k-map-key-btn"><i class="fa-solid fa-book-open"></i> Definitions <i class="fa-solid fa-chevron-down k-map-key-chev"></i></summary>
          <div class="k-map-key-body">
          <p class="k-map-key-intro"><strong>Ratified</strong> means a country has completed its national approval of the Kigali Amendment and is now legally bound by its HFC phase-down schedule. A <strong>Kigali Implementation Plan (KIP)</strong> is a developing country's national plan, approved and funded by the Multilateral Fund, that sets how and when it makes its first HFC cut.</p>
          <dl class="k-map-key-grid">
            <div><dt><span class="k-key-sw" style="background:#2D7D5A"></span>More ambitious HFC reduction plan</dt><dd>Developing (Article 5) countries whose approved KIP commits to a first HFC cut deeper than the Kigali default of 10% by 2029. EU member states are also shown here, because the EU F-Gas Regulation goes further than Kigali.</dd></div>
            <div><dt><span class="k-key-sw" style="background:#6BADA0"></span>Standard HFC reduction plan</dt><dd>Developing countries whose approved KIP matches the Kigali default first cut, and developed (non-Article 5) countries outside the EU, which follow the Kigali schedule as agreed.</dd></div>
            <div><dt><span class="k-key-sw" style="background:#B8D4C4;border:1px solid #a0c0b4"></span>Ratified only</dt><dd>Countries that have ratified and are bound by the schedule but have no approved KIP on record yet, so no national reduction plan is shown.</dd></div>
            <div><dt><span class="k-key-sw" style="background:#e5e7eb;border:1px solid #cbd5e1"></span>Not ratified</dt><dd>Countries that have not yet ratified the Kigali Amendment, so they are not legally bound by its HFC phase-down.</dd></div>
          </dl>
          </div>
        </details>
        <!-- Country detail panel -->
        <div id="kigali-country-detail" style="border-top:1px solid #e2e8f0;padding:1rem;">
          <div style="display:flex;align-items:center;gap:0.5rem;margin-bottom:0.75rem;font-size:0.72rem;color:#64748b;">
            <i class="fa-solid fa-location-dot" style="color:#6BADA0;"></i>
            Viewing: <strong id="kigali-viewing" style="color:#1e293b;">Global</strong>
          </div>
          <div class="country-detail"></div>
        </div>
        <!-- Source bar -->
        <div class="kigali-map-source-bar">
          <i class="fa-solid fa-database"></i>
          <span>Source: <a href="https://ozone.unep.org/treaties/montreal-protocol/amendments/kigali-amendment-2016-amendment-montreal-protocol-agreed" target="_blank" rel="noopener noreferrer">UNEP Ozone Secretariat</a> &nbsp;·&nbsp; KIP data: <a href="https://www.multilateralfund.org/" target="_blank" rel="noopener noreferrer">Multilateral Fund (KIP approvals up to ExCom 97; ExCom 98 approvals of June 2026 not yet included)</a></span>
        </div>
      </div>

      <!-- Phase-down vs Phase-out insight -->
      <div style="margin-top:1.75rem;">
        <h3 class="k-title" style="font-size:1.15rem;margin-bottom:0.6rem;">Kigali Phases Down HFCs, but the World Still Needs a Phase-Out</h3>
        <p class="k-body">The Kigali Amendment commits parties to reducing HFC consumption by 80–85% from baseline levels, but not to zero. HFCs will continue to be produced and used at reduced volumes indefinitely under current international law. Closing the climate gap fully requires a complete phase-<em>out</em>: eliminating HFC production and consumption entirely. The EU has already shown it is achievable: the F-Gas Regulation (2024/573) mandates a full HFC phase-out by 2050, going far beyond what Kigali demands. For the world to stay on a 1.5°C pathway, other major economies will need to follow.</p>

        <div style="margin-top:1rem;background:#f0f9ff;border-radius:10px;padding:0.85rem 1rem;border-left:3px solid #0369a1;display:flex;align-items:flex-start;gap:0.75rem;">
          <img src="/images/iea-logo.png" alt="IEA" style="height:28px;width:auto;object-fit:contain;flex-shrink:0;margin-top:0.1rem;opacity:0.9;" />
          <div>
            <div style="font-size:0.7rem;font-weight:700;color:#0369a1;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:0.25rem;">IEA: The Future of Cooling</div>
            <p style="font-size:0.82rem;color:#1e293b;margin:0 0 0.35rem;line-height:1.5;">Space cooling demand is projected to triple by 2050. The IEA identifies the refrigerant transition, alongside efficiency improvements, as critical to limiting the climate impact of cooling.</p>
            <a href="https://www.iea.org/reports/the-future-of-cooling" target="_blank" rel="noopener noreferrer" style="font-size:0.75rem;color:#0369a1;font-weight:600;text-decoration:none;">IEA, The Future of Cooling (2018) <i class="fa-solid fa-arrow-up-right-from-square" style="font-size:0.65rem;margin-left:0.2rem;"></i></a>
          </div>
        </div>
      </div>
    </div>

    <!-- ═══════════════════════════════════════════════════
         SECTION D — PROGRESS: DECLINING GWP
         ═══════════════════════════════════════════════════ -->
    <div class="k-section" class:revealed>
      <span class="k-eyebrow">Market Progress</span>
      <h2 data-topic="Refrigerant bank" class="k-title">What Is in the Global Refrigerant Bank?</h2>
      <p class="k-body">The "refrigerant bank" is the total quantity of refrigerants currently circulating in equipment worldwide: the stock that will eventually leak or be recovered. Tracking its composition shows which compounds dominate today, and how the mix is projected to shift as HFC phase-downs take hold and low-GWP alternatives scale up.</p>
    </div>

    <!-- Refrigerant bank share bar chart -->
    <div class="kigali-story-bridge">
      <div class="kigali-bridge-label">
        <span class="bridge-num">DATA</span>
        <i class="fa-solid fa-chart-bar"></i>
        The refrigerant bank has tipped from HCFC-22 to HFCs
      </div>
      <div class="chart-card-header" style="padding: 1rem 1rem 0; border-bottom: none; display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 0.5rem;">
        <div class="k-bank-toggle-row">
          <button class="k-bank-toggle-btn active" data-bank-view="share" type="button" aria-pressed="true">Mass share (%)</button>
          <button class="k-bank-toggle-btn" data-bank-view="tonnes" type="button" aria-pressed="false">Bank mass (tonnes)</button>
          <button class="k-bank-toggle-btn" data-bank-view="climate" type="button" aria-pressed="false">Climate impact (Mt CO₂e, AR4 GWP)</button>
        </div>
        <p class="chart-subtitle" style="color: #334155; font-weight: 600;">Share of the six largest compounds in the global refrigerant bank (A5 + non-A5, tonnes). Static extract from COPA/GIZ (2025). Climate impact uses 100-year IPCC AR4 GWPs.</p>
        <div style="display:flex;gap:0.4rem;flex-wrap:wrap;margin-top:0.3rem;">
          <span class="k-scope-badge"><i class="fa-solid fa-wind"></i> Residential AC</span>
          <span class="k-scope-badge"><i class="fa-solid fa-snowflake"></i> Domestic Refrigerators</span>
          <span class="k-scope-badge"><i class="fa-solid fa-truck-ramp-box"></i> Commercial Refrigeration</span>
        </div>
        <span style="font-size: 0.72rem; color: #64748b; display: inline-flex; align-items: center; gap: 0.3rem;">
          <i class="fa-solid fa-database" style="color: #0369a1; font-size: 0.65rem;"></i>
          from consumption data reported to the Ozone Secretariat &nbsp;·&nbsp;
          <a href="https://www.copalliance.org/imglib/publications/2025-04_COPA_Global%20Banks%20ODS%20HFC_update.pdf" target="_blank" rel="noopener noreferrer" style="color: #0369a1; text-decoration: none; font-weight: 600;">COPA GIZ <i class="fa-solid fa-arrow-up-right-from-square" style="font-size: 0.6rem;"></i></a>
        </span>
      </div>
      <div class="chart-card-body">
        <div id="chart-kigali-transition" class="chart-surface" style="width: 100%; height: 400px; min-height: 400px;"></div>
      </div>
      <p class="kigali-chart-caption">HCFC-22 made up more than half of the global bank in 2015 but is declining under Montreal Protocol schedules; by 2025 HFCs together hold about 72%. HFC-32 (from 9% to 28%) and HFC-134a are rising, as AC makers move from R-22 and R-410A to R-32. R-410A appears as its two components, HFC-32 and HFC-125. Colours follow the GWP bands at the top of this page: dark red and red are very high, both oranges high, yellow medium, light green low.</p>
    </div>

    <!-- ═══════════════════════════════════════════════════
         SECTION 4 — LIFECYCLE REFRIGERANT MANAGEMENT
         ═══════════════════════════════════════════════════ -->
    <div class="k-section" class:revealed>
      <span class="k-eyebrow">Responsible Deployment</span>
      <h2 data-topic="Managing the transition" class="k-title">Managing the Transition</h2>
      <p class="k-body">Transitioning to low-GWP alternatives requires addressing specific physical properties. These are not barriers, but technical requirements already being successfully managed in leading markets.</p>

      <!-- 6-step lifecycle infographic -->
      <div class="k-lifecycle-steps">
        <div class="k-lifecycle-step" style="--step-color: #0369a1;">
          <div class="k-lifecycle-step-num">1</div>
          <div class="k-lifecycle-step-body">
            <strong>Policy &amp; Standards</strong>
            <span>GWP limits, import bans, labelling requirements, and phase-down schedules set the regulatory floor.</span>
          </div>
        </div>
        <div class="k-lifecycle-arrow">→</div>
        <!-- Step 2 — links to Workforce Training section below -->
        <div class="k-lifecycle-step k-step-linked" style="--step-color: #0284c7;">
          <div class="k-lifecycle-step-num">2</div>
          <div class="k-lifecycle-step-body">
            <strong>Technician Training</strong>
            <span>Certified technicians for safe handling, installation, and servicing of flammable and toxic refrigerants.</span>
          </div>
          <div class="k-step-more-indicator" style="color:#0284c7;"><i class="fa-solid fa-arrow-down" style="font-size:0.55rem;"></i> Workforce Training</div>
        </div>
        <div class="k-lifecycle-arrow">→</div>
        <!-- Step 3 — links to Technical Safeguards section below -->
        <div class="k-lifecycle-step k-step-linked" style="--step-color: #2D7D5A;">
          <div class="k-lifecycle-step-num">3</div>
          <div class="k-lifecycle-step-body">
            <strong>Responsible Deployment</strong>
            <span>Updated installation codes, building regulations, and safety protocols for new low-GWP equipment.</span>
          </div>
          <div class="k-step-more-indicator" style="color:#2D7D5A;"><i class="fa-solid fa-arrow-down" style="font-size:0.55rem;"></i> Technical Safeguards</div>
        </div>
        <div class="k-lifecycle-arrow">→</div>
        <div class="k-lifecycle-step" style="--step-color: #D4A843;">
          <div class="k-lifecycle-step-num">4</div>
          <div class="k-lifecycle-step-body">
            <strong>Leak Prevention</strong>
            <span>Regular maintenance, better fittings, and leak detection reduce in-use emissions from active equipment.</span>
          </div>
        </div>
        <div class="k-lifecycle-arrow">→</div>
        <div class="k-lifecycle-step" style="--step-color: #C25B33;">
          <div class="k-lifecycle-step-num">5</div>
          <div class="k-lifecycle-step-body">
            <strong>End-of-Life Recovery</strong>
            <span>Capturing refrigerant at scrapping prevents venting. Requires collection infrastructure and trained technicians.</span>
          </div>
        </div>
        <div class="k-lifecycle-arrow">→</div>
        <div class="k-lifecycle-step" style="--step-color: #7c3aed;">
          <div class="k-lifecycle-step-num">6</div>
          <div class="k-lifecycle-step-body">
            <strong>Reclamation &amp; Destruction</strong>
            <span>Recovered gases purified for reuse or destroyed. Destruction capacity remains scarce in many regions.</span>
          </div>
        </div>
      </div>

      <!-- ── Connected section: Workforce Training (Step 2) ── -->
      <div class="k-connected-heading" style="--ch-color: #0284c7; margin-top: 1.75rem;">
        <div class="k-ch-badge">
          <span class="k-ch-stepnum">2</span>
          <span>Step 2: Technician Training, Details</span>
        </div>
        <h3 class="k-sub-heading" style="margin-top:0.5rem;margin-bottom:0.5rem;">Workforce Training &amp; Certification</h3>
        <p class="k-body" style="font-size:0.9rem;margin-bottom:0.75rem;">Safe refrigerant transition depends on a trained, certified workforce. Technicians working with flammable (R-290, R-32) and toxic (NH₃) refrigerants must be qualified to handle, install, service, and recover these substances safely. Without certified technicians, low-GWP adoption stalls and refrigerants are vented rather than recovered.</p>
        <div class="k-card-grid-2">
          <div class="k-card k-step-card" style="--card-accent:#0284c7;">
            <strong class="k-card-title"><i class="fa-solid fa-certificate" style="color:#0369a1;margin-right:0.5rem;"></i>National Certification Schemes</strong>
            <p class="k-card-body">Countries implementing Kigali commitments are establishing mandatory certification for refrigerant handling. U4E and UNEP support national QCR (Qualifications, Certification, and Regulation) frameworks linking technician licensing to environmental outcomes.</p>
            <a href="https://wedocs.unep.org/20.500.11822/28364" target="_blank" rel="noopener noreferrer" class="k-resource-link" style="font-size:0.75rem;margin-top:0.5rem;display:inline-block;">UNEP: Certification of RAC service technicians <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
          </div>
          <div class="k-card k-step-card" style="--card-accent:#0284c7;">
            <strong class="k-card-title"><i class="fa-solid fa-graduation-cap" style="color:#2D7D5A;margin-right:0.5rem;"></i>Training Programmes</strong>
            <p class="k-card-body">GIZ Proklima's "Fit for Green Cooling" offers modular training on natural refrigerants (CO₂, NH₃, hydrocarbons) for technicians and trainers. National Ozone Units (NOUs), the government offices that implement the Montreal Protocol in each country, coordinate in-country capacity building, and industry programmes support peer learning.</p>
            <a href="https://www.green-cooling-initiative.org/green-cooling/fit-for-green-cooling" target="_blank" rel="noopener noreferrer" class="k-resource-link" style="font-size:0.75rem;margin-top:0.5rem;display:inline-block;">GIZ Proklima: Fit for Green Cooling <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
          </div>
        </div>
      </div>

      <!-- ── Connected section: Technical Safeguards (Steps 3–5) ── -->
      <div class="k-connected-heading" style="--ch-color: #2D7D5A; margin-top: 1.75rem;">
        <div class="k-ch-badge">
          <span class="k-ch-stepnum">3</span>
          <span>Step 3: Responsible Deployment, Technical Safeguards</span>
        </div>
        <h3 class="k-sub-heading" style="margin-top:0.5rem;margin-bottom:0.5rem;">Technical Considerations for Alternative Refrigerants</h3>
        <div class="k-card-grid-2">
          <div class="k-card k-safeguard-card" style="--card-accent:#C25B33;">
            <strong class="k-card-title">Flammability (A2L/A3)</strong>
            <p class="k-card-body">R-32 and R-290 require updated building codes, installation standards, and technician training, protocols that are well established where these refrigerants are already deployed at scale.</p>
          </div>
          <div class="k-card k-safeguard-card" style="--card-accent:#92400e;">
            <strong class="k-card-title">Toxicity (Ammonia/R-717)</strong>
            <p class="k-card-body">Highly efficient but toxic and corrosive to copper. Requires steel piping, ventilated machine rooms, and rigorous safety training, particularly in industrial refrigeration.</p>
          </div>
          <div class="k-card k-safeguard-card" style="--card-accent:#0369a1;">
            <strong class="k-card-title">High Pressure (CO₂/R-744)</strong>
            <p class="k-card-body">Operates at significantly higher pressures. Requires specialised "transcritical" equipment and technician expertise, but is widely deployed in commercial refrigeration.</p>
          </div>
          <div class="k-card k-safeguard-card" style="--card-accent:#7c3aed;">
            <strong class="k-card-title">PFAS Concerns (certain HFOs)</strong>
            <p class="k-card-body">While some HFOs offer low GWP, they face regulatory scrutiny around PFAS substances. Natural refrigerants (R-290, CO₂, Ammonia) avoid these concerns entirely.</p>
          </div>
        </div>
      </div>

      <p class="kigali-lifecycle-note" style="margin-top:1rem;">
        <i class="fa-solid fa-circle-info"></i>
        Lifecycle refrigerant management is under-addressed but offers major near-term mitigation potential.
        See: <a href="https://www.ccacoalition.org/resources/guidance-sustainable-cooling-approaches-enhanced-ndcs" target="_blank" rel="noopener noreferrer">CCAC Guidance on Sustainable Cooling</a>
        · <a href="https://kigalisim.org/" target="_blank" rel="noopener noreferrer">KigaliSim (UC Berkeley)</a>
      </p>

      <!-- Cooling Pledge Badge -->
      <div class="kigali-pledge-badge">
        <div class="pledge-icon"><i class="fa-solid fa-handshake-angle"></i></div>
        <div class="pledge-content">
          <strong>Global Cooling Pledge Alignment</strong>
          <span>Target: cut cooling emissions at least 68% below 2022 levels by 2050 &middot; {globalCoolingPledge.signatoryCountries} signatory countries</span>
        </div>
        <a href={globalCoolingPledge.progressReportUrl} target="_blank" rel="noopener noreferrer" class="pledge-link">Progress Report</a>
      </div>
    </div>

    <!-- ═══════════════════════════════════════════════════
         SECTION 5 — RESOURCES
         ═══════════════════════════════════════════════════ -->
    <div class="k-section" class:revealed>
      <span class="k-eyebrow">Go Deeper</span>
      <h2 data-topic="Resources" class="k-title">Resources on the Refrigerant Transition</h2>
      <p class="k-body">Regulations, technical guidance, and country-level data on HFC phase-down, natural refrigerants, and lifecycle management, curated for policymakers, procurement teams, and industry.</p>

      <!-- Worked example: China HFC quotas (figures read from MEE plans for 2024 and 2027, CHEAA for 2026) -->
      <div class="k-card" style="margin-bottom:1rem;">
        <strong class="k-card-title">Worked example: China's HFC quotas</strong>
        <p class="k-card-body">China's Ministry of Ecology and Environment (MEE) sets yearly HFC production, domestic use and import quotas by gas and by company. Under Kigali, China's HFC production and use are frozen at their baseline from 2024. The 2024 plan sets the controlled-use production quota at the baseline of 1.853 billion tCO₂e, the domestic-use production quota at 0.895 billion tCO₂e and the import quota at 0.01 billion tCO₂e. The October 2026 release (the 2027 plan) keeps all three totals the same as in 2026.</p>
        <div style="display:flex;flex-wrap:wrap;gap:0.6rem;margin:0.5rem 0 0.75rem;">
          <div style="flex:1 1 9rem;background:#f1f5f9;border-radius:8px;padding:0.6rem 0.75rem;"><div style="font-size:1.1rem;font-weight:700;color:#0f172a;">1.853 bn tCO₂e</div><div style="font-size:0.75rem;color:#64748b;">Production quota, 2024 and 2027 (same total)</div></div>
          <div style="flex:1 1 9rem;background:#f1f5f9;border-radius:8px;padding:0.6rem 0.75rem;"><div style="font-size:1.1rem;font-weight:700;color:#0f172a;">0.895 bn tCO₂e</div><div style="font-size:0.75rem;color:#64748b;">Domestic-use production quota, 2024 and 2027</div></div>
          <div style="flex:1 1 9rem;background:#f1f5f9;border-radius:8px;padding:0.6rem 0.75rem;"><div style="font-size:1.1rem;font-weight:700;color:#0f172a;">0.01 bn tCO₂e</div><div style="font-size:0.75rem;color:#64748b;">Import quota, 2024 and 2027</div></div>
          <div style="flex:1 1 9rem;background:#f1f5f9;border-radius:8px;padding:0.6rem 0.75rem;"><div style="font-size:1.1rem;font-weight:700;color:#0f172a;">797,845 t</div><div style="font-size:0.75rem;color:#64748b;">2026 production quotas, up 5,963 t on 2025 (CHEAA)</div></div>
        </div>
        <p class="k-card-body">For 2026, CHEAA reports HFC-32 quotas up 1,171 t and HFC-134a up 3,242 t. The 2027 plan adds 150 t of HFC-236fa for semiconductor gases. The totals in tCO₂e stay flat because the cap is a freeze, while the tonnes shift between gases.</p>
        <a href="https://www.mee.gov.cn/xxgk2018/xxgk/xxgk05/202311/W020231107360722528476.pdf" target="_blank" rel="noopener noreferrer" class="k-resource-link">MEE 2024 plan (PDF, Chinese) <i class="fa-solid fa-file-pdf"></i></a>
        <a href="https://www.mee.gov.cn/xxgk2018/xxgk/xxgk05/202610/W020261019356998263126.pdf" target="_blank" rel="noopener noreferrer" class="k-resource-link" style="margin-left:0.75rem;">MEE October 2026 release (PDF, Chinese) <i class="fa-solid fa-file-pdf"></i></a>
        <a href="https://en.cheaa.org/contents/483/13080.html" target="_blank" rel="noopener noreferrer" class="k-resource-link" style="margin-left:0.75rem;">CHEAA English summary <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
        <a href="https://www.mee.gov.cn/zcwj/zcjd/202504/t20250430_1118737.shtml" target="_blank" rel="noopener noreferrer" class="k-resource-link" style="margin-left:0.75rem;">MEE announcement <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
        <a href="https://doi.org/10.1038/s41612-025-01289-1" target="_blank" rel="noopener noreferrer" class="k-resource-link" style="margin-left:0.75rem;">Peking University study <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
      </div>

      <div class="k-card-grid-2">
        <div class="k-card k-resource-card">
          <strong class="k-card-title">EU F-Gas Regulation (2024/573)</strong>
          <p class="k-card-body">World's most ambitious HFC phase-out. Mandates full phase-out of virgin HFCs by 2050, sets GWP limits &lt;150 for most small split ACs by 2027/2029, and introduces a complete HFC elimination for new single split ACs below 12 kW from 2035. Entered into force March 2024.</p>
          <a href="https://eia-international.org/report/a-concise-guide-to-eu-phase-out-of-hydrofluorocarbon-super-pollutants/" target="_blank" rel="noopener noreferrer" class="k-resource-link">EIA plain-language guide <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
          <a href="https://eia-international.org/wp-content/uploads/2026-EIA-A-Concise-Guide-to-the-EU-F-Gas-Regulation-SINGLE-PAGES.pdf" target="_blank" rel="noopener noreferrer" class="k-resource-link" style="margin-left:0.75rem;">Download PDF <i class="fa-solid fa-file-pdf"></i></a>
          <a href="https://eur-lex.europa.eu/eli/reg/2024/573/oj/eng" target="_blank" rel="noopener noreferrer" class="k-resource-link" style="margin-left:0.75rem;">Full legal text <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
        </div>
        <div class="k-card k-resource-card">
          <strong class="k-card-title">EIA UK: F-Gas and HFC Campaign</strong>
          <p class="k-card-body">The UK-based Environmental Investigation Agency's policy work on EU HFC phase-down, Kigali Amendment implementation, and illegal refrigerant trade. Includes country briefings and regulatory analysis.</p>
          <a href="https://eia-international.org/climate/international-regulation-of-ozone-and-climate-under-the-montreal-protocol/hfc-phase-out/" target="_blank" rel="noopener noreferrer" class="k-resource-link">EIA UK F-Gas work <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
        </div>
        <div class="k-card k-resource-card">
          <strong class="k-card-title">UNEP OzonAction: Kigali Fact Sheet Series</strong>
          <p class="k-card-body">Index of Kigali-specific fact sheets covering HFC phase-down timetables, compliance assistance for developing countries, and technical guidance for National Ozone Units.</p>
          <a href="https://www.unep.org/ozonaction/resources/factsheet/ozonaction-series-fact-sheets-relevant-kigali-amendment-quick-links" target="_blank" rel="noopener noreferrer" class="k-resource-link">Kigali fact sheets <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
          <a href="https://www.unep.org/ozonaction/resources" target="_blank" rel="noopener noreferrer" class="k-resource-link" style="margin-left:0.75rem;">Full OzonAction library <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
        </div>
        <div class="k-card k-resource-card">
          <strong class="k-card-title">US EPA Technology Transitions Rule (AIM Act)</strong>
          <p class="k-card-body">Sets GWP limit of 700 for new residential AC systems from 2025/2026, effectively ending R-410A in new equipment across the United States.</p>
          <a href="https://www.epa.gov/climate-hfcs-reduction/aim-act" target="_blank" rel="noopener noreferrer" class="k-resource-link">EPA AIM Act page <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
          <a href="https://eia-international.org/climate/international-regulation-of-ozone-and-climate-under-the-montreal-protocol/hfc-phase-out/" target="_blank" rel="noopener noreferrer" class="k-resource-link" style="margin-left:0.75rem;">EIA HFC phase-out campaign <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
        </div>
        <div class="k-card k-resource-card">
          <strong class="k-card-title">US EPA HFC Data Hub</strong>
          <p class="k-card-body">Official US data on HFC production, imports, allowance allocations and emissions reported under the AIM Act, with downloadable datasets.</p>
          <a href="https://www.epa.gov/hfcs/hfc-data-hub" target="_blank" rel="noopener noreferrer" class="k-resource-link">EPA HFC Data Hub <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
        </div>
        <div class="k-card k-resource-card">
          <strong class="k-card-title">Elsewhere: California and New York state rules</strong>
          <p class="k-card-body">US states add their own HFC limits on top of federal rules.</p>
        <a href="https://ww2.arb.ca.gov/our-work/programs/sb-1206-and-ab-663/about" target="_blank" rel="noopener noreferrer" class="k-resource-link">California CARB <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
        <a href="https://dec.ny.gov/regulatory/regulations/proposed-emergency-recently-adopted-regulations/climate-change" target="_blank" rel="noopener noreferrer" class="k-resource-link" style="margin-left:0.75rem;">New York DEC <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
        </div>
        <div class="k-card k-resource-card">
          <strong class="k-card-title">Multilateral Fund: Country Programme Data</strong>
          <p class="k-card-body">Country Programme data reported by developing countries to the Multilateral Fund, covering consumption of HCFCs and HFCs by substance and sector, plus prices.</p>
          <a href="https://www.multilateralfund.org/our-work/cp-data-center" target="_blank" rel="noopener noreferrer" class="k-resource-link">MLF CP data centre <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
        </div>
        <div class="k-card k-resource-card">
          <strong class="k-card-title">Ozone Secretariat Data Centre</strong>
          <p class="k-card-body">Generate reports on each party's reported production and consumption of controlled substances, including HFCs under the Kigali Amendment.</p>
          <a href="https://ozone.unep.org/countries/data-table" target="_blank" rel="noopener noreferrer" class="k-resource-link">Ozone Secretariat data <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
        </div>
        <div class="k-card k-resource-card">
          <strong class="k-card-title">KigaliSim (UC Berkeley)</strong>
          <p class="k-card-body">Open interactive tool from UC Berkeley's Schmidt Center for Data Science and Environment for simulating Montreal Protocol and Kigali Amendment policies, and their impacts on emissions, consumption and equipment.</p>
          <a href="https://kigalisim.org/" target="_blank" rel="noopener noreferrer" class="k-resource-link">KigaliSim <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
        </div>
        <div class="k-card k-resource-card">
          <strong class="k-card-title">Cool Technologies</strong>
          <p class="k-card-body">Searchable database of manufacturers and users of HFC-free cooling equipment that runs on natural refrigerants and other sustainable technologies.</p>
          <a href="https://cooltechnologies.org/" target="_blank" rel="noopener noreferrer" class="k-resource-link">Cool Technologies <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
        </div>
        <div class="k-card k-resource-card">
          <strong class="k-card-title">Climate-Friendly Supermarkets</strong>
          <p class="k-card-body">Tracks supermarket refrigeration, one of the largest sources of HFC leaks, with a scorecard ranking retailers on their transition to climate-friendly refrigerants.</p>
          <a href="https://www.climatefriendlysupermarkets.org/" target="_blank" rel="noopener noreferrer" class="k-resource-link">Website and scorecard <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
        </div>
        <div class="k-card k-resource-card">
          <strong class="k-card-title">Green Cooling Initiative (GCI)</strong>
          <p class="k-card-body">Global platform on natural refrigerants with a worldwide database of projects and country-specific data on the transition to climate-friendly cooling.</p>
          <a href="https://www.green-cooling-initiative.org/" target="_blank" rel="noopener noreferrer" class="k-resource-link">GCI platform <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
        </div>
        <div class="k-card k-resource-card">
          <strong class="k-card-title">IIR: New Parties to Kigali in 2025</strong>
          <p class="k-card-body">Review of the 9 parties that ratified the Kigali Amendment in 2025, and the steps several of them have taken on energy-efficiency standards for cooling appliances.</p>
          <a href="https://iifiir.org/en/news/looking-back-on-2025-focus-on-the-new-parties-to-the-kigali-amendment" target="_blank" rel="noopener noreferrer" class="k-resource-link">IIR article <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
        </div>
        <div class="k-card k-resource-card">
          <strong class="k-card-title">CCAC: LRM Resource Hub</strong>
          <p class="k-card-body">Detailed guidance on Recovery, Recycling, and Reclamation of refrigerants and environmentally sound disposal of end-of-life equipment.</p>
          <a href="https://www.ccacoalition.org/content/lifecycle-refrigerant-management-lrm" target="_blank" rel="noopener noreferrer" class="k-resource-link">CCAC LRM resource hub <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
        </div>
        <div class="k-card k-resource-card">
          <strong class="k-card-title">UNEP Guide on National Certification Schemes</strong>
          <p class="k-card-body">For policymakers establishing mandatory QCR schemes, linking technician certification to environmental goals and safe refrigerant handling.</p>
          <a href="https://wedocs.unep.org/20.500.11822/26717" target="_blank" rel="noopener noreferrer" class="k-resource-link">UNEP OzonAction guide <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
          <a href="https://united4efficiency.org/resources/publications/" target="_blank" rel="noopener noreferrer" class="k-resource-link" style="margin-left:0.75rem;">U4E publications <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
        </div>
        <div class="k-card k-resource-card">
          <strong class="k-card-title">GIZ Proklima: Fit for Green Cooling</strong>
          <p class="k-card-body">Modular training structure covering safe handling of natural refrigerants (CO₂, Ammonia, Hydrocarbons) for technicians and trainers worldwide.</p>
          <a href="https://www.green-cooling-initiative.org/green-cooling/fit-for-green-cooling" target="_blank" rel="noopener noreferrer" class="k-resource-link">Fit for Green Cooling <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
        </div>
        <div class="k-card k-resource-card">
          <strong class="k-card-title">ASEAN Centre for Energy &amp; ASEAN SHINE</strong>
          <p class="k-card-body">Regional cooling efficiency and refrigerant transition coordination across Southeast Asian member states, linking MEPS harmonisation with climate-friendly cooling.</p>
          <a href="https://aseanenergy.org/" target="_blank" rel="noopener noreferrer" class="k-resource-link">ASEAN Centre for Energy <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
          <a href="https://aseanshine.org/" target="_blank" rel="noopener noreferrer" class="k-resource-link" style="margin-left:0.75rem;">ASEAN SHINE <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
        </div>
        <div class="k-card k-resource-card">
          <strong class="k-card-title">India: Ozone Cell and Cooling Action Plan (ICAP)</strong>
          <p class="k-card-body">India's national framework linking cooling demand growth, appliance efficiency standards, servicing capacity and the Kigali HFC phase-down schedule. India is in Article 5 Group 2: its HFC freeze is in 2028, with a first 10% step in 2032 and an 85% cut by 2047, from a 2024 to 2026 baseline.</p>
        <a href="https://ozonecell.nic.in/wp-content/uploads/2024/09/1-26th-edition-of-The-Montreal-Protocol-India%E2%80%99s-Success-Story.pdf" target="_blank" rel="noopener noreferrer" class="k-resource-link">The Montreal Protocol: India's Success Story, 26th edition (2024) <i class="fa-solid fa-file-pdf"></i></a>
        <a href="https://ozonecell.nic.in/" target="_blank" rel="noopener noreferrer" class="k-resource-link" style="margin-left:0.75rem;">Ozone Cell (MoEFCC) <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
        </div>
        <div class="k-card k-resource-card">
          <strong class="k-card-title">Multilateral Fund: Kigali Implementation Plans (KIPs)</strong>
          <p class="k-card-body">Approved national HFC phase-down plans and project funding across Article 5 developing countries, supporting sector conversions and servicing.</p>
          <a href="https://www.multilateralfund.org/" target="_blank" rel="noopener noreferrer" class="k-resource-link">Multilateral Fund <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
        </div>
      </div>

      <!-- Partner logos -->
      <div class="kigali-partner-bar">
        <div class="kigali-partner-header">
          <i class="fa-solid fa-database"></i>
          <span class="kigali-partner-title">Data Sources</span>
        </div>
        <div class="kigali-partner-logos">
          {#each kigaliPartners as partner (partner.id)}
            <a href={partner.coolingUrl} target="_blank" rel="noopener noreferrer" class="kigali-partner-logo" title={partner.fullName}>
              <img src={partner.logoPath} alt={partner.name} />
            </a>
          {/each}
        </div>
      </div>
    </div>

    <!-- Source Attribution -->
    <div style="text-align: center; padding: 0.75rem; font-size: 0.7rem; color: #94a3b8;">
      Sources:
      <a href="https://ozone.unep.org/treaties/montreal-protocol/amendments/kigali-amendment-2016-amendment-montreal-protocol-agreed" target="_blank" rel="noopener noreferrer" style="color: #64748b;">UNEP Ozone Secretariat</a>
      &middot;
      <a href="https://iifiir.org" target="_blank" rel="noopener noreferrer" style="color: #64748b;">IIR</a>
      &middot;
      <a href="https://www.heat-international.de/" target="_blank" rel="noopener noreferrer" style="color: #64748b;">HEAT GmbH</a>
      &middot;
      <a href="https://www.multilateralfund.org/about" target="_blank" rel="noopener noreferrer" style="color: #64748b;">MLF</a>
      &middot;
      <a href="/methodology" style="color: #0369a1; font-weight: 600;">Methodology</a>
    </div>
  </div>
</section>

<style>
  /* ═══════════════════════════════════════════════════════
     DESIGN SYSTEM — narrative section cards
     ═══════════════════════════════════════════════════════ */

  /* Fluid section wrapper */
  .k-section {
    background: transparent;
    border: none;
    border-radius: 0;
    border-top: 1px solid rgba(0, 0, 0, 0.06);
    padding: 28px 64px;
    opacity: 0;
    transition: opacity 0.4s ease;
  }


  .k-section.revealed {
    opacity: 1;
  }

  /* All revealed-dependent children inside k-section become visible */
  .k-section.revealed .kigali-counter-wrapper,
  .k-section.revealed .kigali-pledge-badge,
  .k-section.revealed .kigali-partner-bar {
    opacity: 1;
    transform: none;
  }

  /* Eyebrow label */
  .k-eyebrow {
    font-size: 0.85rem;
    font-weight: 800;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #0369a1;
    display: inline-block;
    margin-bottom: 8px;
  }

  /* Larger eyebrow for main chapter headings */
  .k-eyebrow-xl {
    font-size: 0.85rem;
    letter-spacing: 0.14em;
    margin-bottom: 6px;
  }

  .k-scope-badge {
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

  .k-scope-badge i {
    font-size: 0.6rem;
    color: #64748b;
  }

  /* Section title — subsections */
  .k-title {
    font-size: 1.8rem;
    font-weight: 900;
    color: #0f172a;
    letter-spacing: -0.02em;
    margin: 0 0 12px;
    line-height: 1.15;
  }

  /* Chapter-level title — The Challenge / Global Progress / The Way Forward */
  .k-title-xl {
    font-size: 2.2rem;
    letter-spacing: -0.025em;
  }

  /* Body text */
  .k-body {
    font-size: 1rem;
    font-weight: 500;
    color: #1e293b;
    line-height: 1.7;
    margin: 0 0 10px;
    max-width: 900px;
  }

  /* Sub-heading inside section */
  .k-sub-heading {
    font-size: 1rem;
    font-weight: 700;
    color: #334155;
    margin: 1.25rem 0 0.75rem;
    letter-spacing: 0.01em;
  }

  /* Market momentum callout */
  .k-callout-strong {
    background: #ecf6f0;
    border-left-color: #2d7d5a;
    border-radius: 0 8px 8px 0;
    padding: 1rem 1.25rem;
    font-size: 1rem;
  }

  /* Kigali map key: plain-language meaning of each category */
  .k-map-key { padding: 0.6rem 1rem; background: #f8fafb; border-top: 1px solid #f1f5f9; text-align: center; }
  .k-map-key-btn {
    display: inline-flex; align-items: center; gap: 0.45rem; cursor: pointer; list-style: none;
    font-size: 0.8rem; font-weight: 700; color: #2D7D5A; background: #fff;
    border: 1px solid #b8d4c4; border-radius: 999px; padding: 0.35rem 0.9rem;
  }
  .k-map-key-btn::-webkit-details-marker { display: none; }
  .k-map-key-btn:hover { background: #eef6f1; }
  .k-map-key-btn:focus-visible { outline: 2px solid #2D7D5A; outline-offset: 2px; }
  .k-map-key-chev { font-size: 0.7rem; transition: transform 0.2s ease; }
  .k-map-key[open] .k-map-key-chev { transform: rotate(180deg); }
  .k-map-key-body { text-align: left; padding-top: 0.85rem; }
  .k-map-key-intro { font-size: 0.82rem; color: #334155; line-height: 1.55; margin: 0 0 0.75rem; }
  .k-map-key-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.6rem 1.5rem; margin: 0; }
  .k-map-key-grid dt { font-size: 0.8rem; font-weight: 800; color: #0f172a; display: flex; align-items: center; gap: 0.45rem; }
  .k-map-key-grid dd { font-size: 0.78rem; color: #475569; line-height: 1.5; margin: 0.15rem 0 0 1.3rem; }
  .k-key-sw { width: 12px; height: 12px; border-radius: 3px; flex-shrink: 0; display: inline-block; }
  @media (max-width: 720px) { .k-map-key-grid { grid-template-columns: 1fr; } }

  /* KI-15 GWP vocabulary ladder */
  .k-gwp-wrap {
    display: grid;
    grid-template-columns: 4.5rem 1fr;
    gap: 0.75rem;
    margin-top: 1.25rem;
  }
  /* One arrow from red (today) to green (target) instead of per-row phase labels */
  .k-gwp-axis {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 0.4rem 0 0;
  }
  .k-gwp-line {
    position: relative;
    flex: 1;
    width: 5px;
    border-radius: 3px;
    background: linear-gradient(to bottom, #b42318, #d9622b, #f2c14e, #a9d18e, #2d7d5a);
    margin-bottom: 10px;
  }
  .k-gwp-line::after {
    content: '';
    position: absolute;
    left: 50%;
    bottom: -10px;
    transform: translateX(-50%);
    border-left: 8px solid transparent;
    border-right: 8px solid transparent;
    border-top: 11px solid #2d7d5a;
  }
  .k-gwp-target {
    margin-top: 0.35rem;
    font-size: 0.78rem;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #2d7d5a;
  }
  .k-gwp-ladder {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
  }
  .k-gwp-band {
    background: var(--band);
    color: var(--band-text);
    border-radius: 8px;
    padding: 0.6rem 0.9rem;
    margin: 0 auto;
    display: grid;
    grid-template-columns: 6rem 7.5rem 1fr;
    gap: 0.6rem;
    align-items: baseline;
    box-sizing: border-box;
  }
  .k-gwp-name { font-weight: 800; font-size: 0.95rem; }
  .k-gwp-range { font-weight: 700; font-size: 0.85rem; }
  .k-gwp-eg { font-size: 0.8rem; }
  @media (max-width: 720px) {
    .k-gwp-wrap { grid-template-columns: 2.5rem 1fr; gap: 0.5rem; }
    .k-gwp-band { width: 100% !important; grid-template-columns: 1fr; gap: 0.15rem; }
  }

  .k-callout {
    background: transparent;
    border: none;
    border-left: 4px solid #0369a1;
    border-radius: 0;
    padding: 0.85rem 0 0.85rem 1.1rem;
    font-size: 0.9rem;
    color: #1e293b;
    line-height: 1.65;
    margin-top: 1.25rem;
  }

  /* 2-column card grid */
  .k-card-grid-2 {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 0.85rem;
    margin-top: 0.5rem;
  }

  /* Generic card */
  .k-card {
    background: transparent;
    border: none;
    border-top: 1px solid rgba(0,0,0,0.06);
    border-radius: 0;
    padding: 12px 0;
  }

  .k-card-title {
    display: block;
    font-size: 0.95rem;
    font-weight: 700;
    color: #0f172a;
    margin-bottom: 0.5rem;
  }

  .k-card-body {
    font-size: 0.9rem;
    color: #475569;
    line-height: 1.65;
    margin: 0 0 0.75rem;
  }

  /* Resource card link */
  .k-resource-link {
    font-size: 0.78rem;
    font-weight: 600;
    color: #0369a1;
    text-decoration: none;
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    border-bottom: 1px solid rgba(3, 105, 161, 0.25);
    transition: color 0.2s, border-color 0.2s;
  }

  .k-resource-link:hover {
    color: #075985;
    border-bottom-color: #075985;
  }

  /* Problem stats strip */
  .kigali-problem-stats {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 0.75rem;
    margin-top: 1rem;
  }

  .kigali-problem-stat {
    border: none;
    border-top: 1px solid rgba(0,0,0,0.06);
    border-radius: 0;
    padding: 0.6rem 0;
    background: transparent;
  }

  .kigali-problem-stat.kps-highlight {
    background: transparent;
  }

  .kps-value {
    font-size: 1.2rem;
    font-weight: 800;
    color: #0f172a;
    margin-bottom: 0.1rem;
  }

  .kps-gwp {
    font-size: 0.8rem;
    font-weight: 700;
    color: #C25B33;
    margin-bottom: 0.35rem;
  }

  .kps-label {
    font-size: 0.8rem;
    color: #64748b;
    line-height: 1.5;
  }

  /* Story bridge — chart within narrative flow */
  .kigali-story-bridge {
    background: transparent;
    border: none;
    border-top: 1px solid rgba(0,0,0,0.06);
    border-radius: 0;
    padding: 28px 64px;
    overflow: hidden;
  }

  .kigali-bridge-label {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.85rem;
    font-weight: 700;
    color: #334155;
    background: transparent;
    padding: 0.65rem 0;
  }

  .bridge-num {
    font-size: 0.62rem;
    font-weight: 900;
    letter-spacing: 0.08em;
    background: #5A8FC2;
    color: #fff;
    border-radius: 4px;
    padding: 0.1rem 0.4rem;
  }

  .kigali-chart-caption {
    font-size: 0.82rem;
    color: #64748b;
    font-style: italic;
    line-height: 1.6;
    margin: 0.35rem 1.25rem 0;
    padding-top: 0.45rem;
    border-top: 1px solid #f1f5f9;
  }

  /* Stages inside chapter 2 */
  .kigali-stages-inner {
    margin-top: 1.25rem;
    padding-top: 1.25rem;
    border-top: 1px solid #f1f5f9;
  }

  .kigali-stages-inner-title {
    font-size: 0.85rem;
    font-weight: 700;
    color: #334155;
    margin: 0 0 0.5rem;
    display: flex;
    align-items: center;
    gap: 0.4rem;
  }

  @media (max-width: 768px) {
    .kigali-problem-stats { grid-template-columns: 1fr; }
  }

  /* ===========================
     KIGALI STORY CARD (legacy, kept for safety)
     =========================== */
  .kigali-story-card {
    border-left: 4px solid #0369a1;
    padding: 1.75rem;
    position: relative;
    overflow: visible;
  }

  .kigali-story-card::before {
    content: '';
    position: absolute;
    top: 0;
    right: 0;
    width: 300px;
    height: 300px;
    background: radial-gradient(circle, rgba(45, 125, 90, 0.06) 0%, transparent 70%);
    pointer-events: none;
  }

  /* ===========================
     HEADER
     =========================== */
  .kigali-story-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 1rem;
    margin-bottom: 1rem;
  }

  .kigali-story-text {
    flex: 1;
    min-width: 0;
  }

  .kigali-headline {
    font-size: 1.25rem;
    font-weight: 800;
    color: #0f172a;
    line-height: 1.3;
    margin: 0 0 0.4rem;
    letter-spacing: -0.01em;
  }

  .kigali-subhead {
    color: #64748b;
    font-size: 0.85rem;
    line-height: 1.5;
    margin: 0;
  }

  /* ===========================
     STORY HOOK
     =========================== */
  /* --- Non-specialist intro --- */
  .kigali-intro-explainer {
    background: transparent;
    border: none;
    border-left: 3px solid #5A8FC2;
    border-radius: 0;
    padding: 0.9rem 0 0.9rem 1.1rem;
    margin: 0 0 1rem;
    font-size: 0.82rem;
    color: #334155;
    line-height: 1.65;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .kigali-intro-explainer p { margin: 0; }

  /* --- Transition stepper --- */
  .kigali-stepper {
    display: flex;
    align-items: flex-start;
    gap: 0.5rem;
    margin: 0 0 1rem;
    flex-wrap: wrap;
  }

  .kigali-step {
    display: flex;
    align-items: flex-start;
    gap: 0.6rem;
    flex: 1;
    min-width: 140px;
    background: transparent;
    border: none;
    border-top: 1px solid rgba(0,0,0,0.06);
    border-radius: 0;
    padding: 0.75rem 0;
  }

  .kigali-step-dot {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    flex-shrink: 0;
    margin-top: 3px;
  }
  .kigali-step-dot.current    { background: #C25B33; }
  .kigali-step-dot.transition { background: #D4A843; }
  .kigali-step-dot.target     { background: #0369a1; }

  .kigali-step-label { display: flex; flex-direction: column; gap: 0.2rem; }
  .kigali-step-stage { font-size: 0.72rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #475569; }
  .kigali-step-desc  { font-size: 0.78rem; color: #334155; line-height: 1.4; }

  .kigali-step-arrow {
    color: #94a3b8;
    font-size: 0.7rem;
    margin-top: 1rem;
    flex-shrink: 0;
  }

  /* --- Two-stage phase-down explainer --- */
  .kigali-stages-card {
    background: transparent;
    border: none;
    border-top: 1px solid rgba(0,0,0,0.06);
    border-radius: 0;
    padding: 1.25rem 0;
    margin-bottom: 0.85rem;
  }

  .kigali-stages-header {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    margin-bottom: 0.5rem;
    color: #5A8FC2;
    font-size: 0.9rem;
  }

  .kigali-stages-header h3 {
    font-size: 0.9rem;
    font-weight: 700;
    color: #0f172a;
    margin: 0;
  }

  .kigali-stages-intro {
    font-size: 0.88rem;
    color: #475569;
    margin: 0 0 1rem;
    line-height: 1.6;
  }

  .kigali-stages-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 0.75rem;
  }

  .kigali-stage-item {
    border: none;
    border-top: 1px solid rgba(0,0,0,0.06);
    border-radius: 0;
    overflow: hidden;
  }

  .kigali-stage-label {
    font-size: 0.78rem;
    font-weight: 700;
    padding: 0.5rem 0.75rem;
    letter-spacing: 0.01em;
    line-height: 1.3;
  }

  .kgsl-sub {
    font-size: 0.62rem;
    font-weight: 500;
    opacity: 0.85;
    margin-top: 0.15rem;
    white-space: normal;
    line-height: 1.3;
  }

  .kigali-stage-baseline {
    font-size: 0.64rem;
    color: #64748b;
    padding: 0.3rem 0.75rem 0;
    font-style: italic;
    line-height: 1.4;
  }

  /* Redesigned milestone list — year on left, reduction badge on right */
  .kigali-stage-milestones {
    margin: 0;
    padding: 0.5rem 0.75rem 0.35rem;
    display: flex;
    flex-direction: column;
    gap: 0.18rem;
  }

  .kgs-step {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.15rem 0;
    border-bottom: 1px solid rgba(0,0,0,0.04);
  }

  .kgs-final { border-bottom: none; }

  .kgs-yr {
    font-size: 0.78rem;
    font-weight: 700;
    color: #0f172a;
  }

  .kgs-red {
    font-size: 0.72rem;
    font-weight: 700;
    color: var(--step-accent, #0369a1);
    background: color-mix(in srgb, var(--step-accent, #0369a1) 12%, white);
    border-radius: 4px;
    padding: 0.1rem 0.4rem;
  }

  .kgs-freeze-badge {
    font-size: 0.65rem;
    font-weight: 700;
    background: #fef9c3;
    color: #78350f;
    border-radius: 4px;
    padding: 0.1rem 0.45rem;
    border: 1px solid #fde68a;
  }

  /* Source bar at bottom of map card */
  .kigali-map-source-bar {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.5rem 1rem;
    background: #f8fafc;
    border-top: 1px solid #e2e8f0;
    border-radius: 0 0 12px 12px;
    font-size: 0.7rem;
    color: #64748b;
  }

  .kigali-map-source-bar i { color: #0369a1; font-size: 0.65rem; }
  .kigali-map-source-bar a { color: #0369a1; text-decoration: none; font-weight: 600; }
  .kigali-map-source-bar a:hover { text-decoration: underline; }

  .kigali-stage-note {
    font-size: 0.78rem;
    color: #64748b;
    font-style: italic;
    margin: 0;
    padding: 0.4rem 0.75rem 0.6rem;
    border-top: 1px solid #f1f5f9;
  }

  @media (max-width: 768px) {
    .kigali-stages-grid {
      grid-template-columns: 1fr;
    }
  }

  /* --- Lifecycle card --- */
  .kigali-lifecycle-card { padding: 1.4rem 1.6rem; }

  .kigali-lifecycle-header {
    display: flex;
    align-items: flex-start;
    gap: 1rem;
    margin-bottom: 1rem;
  }

  .kigali-lifecycle-icon {
    width: 40px;
    height: 40px;
    border-radius: 10px;
    background: rgba(3, 105, 161, 0.1);
    color: #0369a1;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1rem;
    flex-shrink: 0;
  }

  .kigali-lifecycle-title { font-size: 1rem; font-weight: 700; color: #0f172a; margin: 0 0 0.3rem; }
  .kigali-lifecycle-sub   { font-size: 0.82rem; color: #475569; margin: 0; line-height: 1.55; }

  .kigali-lifecycle-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 0.75rem;
    margin-bottom: 1rem;
  }

  .kigali-lifecycle-item {
    background: transparent;
    border: none;
    border-top: 1px solid rgba(0,0,0,0.06);
    border-radius: 0;
    padding: 0.85rem 0;
    font-size: 0.9rem;
    color: #334155;
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
    line-height: 1.55;
  }

  .kigali-lifecycle-item i { color: #0369a1; font-size: 1.8rem; margin-bottom: 0.5rem; }
  .kigali-lifecycle-item strong { font-size: 0.95rem; color: #1e293b; }
  .kigali-lifecycle-item span { font-size: 0.875rem; color: #64748b; }

  .kigali-lifecycle-note {
    font-size: 0.85rem;
    color: #64748b;
    line-height: 1.6;
    margin: 0;
    display: flex;
    align-items: flex-start;
    gap: 0.4rem;
  }

  .kigali-lifecycle-note i { color: #0369a1; flex-shrink: 0; margin-top: 0.15rem; }
  .kigali-lifecycle-note a { color: #0369a1; }

  /* --- Safety aside --- */
  .kigali-safety-card {
    padding: 1.25rem 0 1.25rem 1.5rem;
    border-left: 4px solid #D4A843;
    background: transparent;
  }

  .kigali-safety-header {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-bottom: 0.75rem;
    font-size: 0.9rem;
    color: #92400e;
  }

  .kigali-safety-header i { color: #D4A843; }

  .kigali-safety-card p {
    font-size: 0.82rem;
    color: #475569;
    line-height: 1.6;
    margin: 0 0 0.75rem;
  }

  .kigali-safety-list {
    margin: 0 0 0.75rem;
    padding-left: 1.2rem;
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
  }

  .kigali-safety-list li {
    font-size: 0.8rem;
    color: #475569;
    line-height: 1.55;
  }

  .kigali-safety-footer {
    font-size: 0.78rem;
    color: #64748b;
    font-style: italic;
    margin-bottom: 0 !important;
  }

  @media (max-width: 768px) {
    .kigali-lifecycle-grid { grid-template-columns: 1fr; }
    .kigali-stepper { flex-direction: column; }
    .kigali-step-arrow { transform: rotate(90deg); align-self: center; }
  }

  .kigali-story-hook {
    font-size: 0.9rem;
    color: #334155;
    line-height: 1.7;
    margin: 0.75rem 0 1rem;
    padding: 0.85rem 0 0.85rem 1.1rem;
    background: transparent;
    border-radius: 0;
    border-left: 3px solid #0369a1;
    opacity: 0;
    transform: translateY(8px);
    transition: opacity 0.6s ease 0.2s, transform 0.6s ease 0.2s;
  }

  .revealed .kigali-story-hook {
    opacity: 1;
    transform: translateY(0);
  }

  /* ===========================
     ANIMATED COUNTERS
     =========================== */
  .kigali-counters {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 0.75rem;
    margin: 0 0 1.25rem;
  }

  .kigali-counter-wrapper {
    opacity: 0;
    transform: translateY(12px);
    transition: opacity 0.5s ease, transform 0.5s ease;
  }

  .revealed .kigali-counter-wrapper {
    opacity: 1;
    transform: translateY(0);
  }

  .kigali-counters :global(.counter-card) {
    background: transparent;
    border: none;
    border-top: 1px solid rgba(0,0,0,0.06);
    border-radius: 0;
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
    min-height: unset;
    padding: 1rem 0;
  }

  .kigali-counters :global(.counter-card:hover) {
    background: transparent;
    transform: none;
    box-shadow: none;
  }

  .kigali-counters :global(.counter-display) {
    font-size: 1.8rem;
    color: #0369a1;
  }

  .kigali-counters :global(.counter-label) {
    font-size: 0.72rem;
    color: #0369a1;
  }

  .kigali-counters :global(.counter-tooltip) {
    background: #0f172a !important;
    color: #ffffff !important;
    z-index: 99999;
    box-shadow: 0 12px 40px rgba(0,0,0,0.7), 0 0 0 1px rgba(0,0,0,0.3);
    opacity: 1 !important;
    -webkit-backdrop-filter: none !important;
    backdrop-filter: none !important;
  }

  /* ===========================
     KEY NARRATIVE
     =========================== */
  .kigali-narrative {
    margin: 0 0 1.25rem;
    opacity: 0;
    transform: translateY(8px);
    transition: opacity 0.6s ease 0.5s, transform 0.6s ease 0.5s;
  }

  .revealed .kigali-narrative {
    opacity: 1;
    transform: translateY(0);
  }

  .kigali-narrative-title {
    font-size: 0.82rem;
    font-weight: 700;
    color: #0369a1;
    margin: 0 0 0.5rem;
    display: flex;
    align-items: center;
    gap: 0.4rem;
  }

  .kigali-narrative-title i {
    color: #52B788;
    font-size: 0.85rem;
  }

  .kigali-narrative p {
    font-size: 0.78rem;
    color: #475569;
    line-height: 1.7;
    margin: 0;
  }

  /* ===========================
     CHART HIGHLIGHTS
     =========================== */
  .kigali-chart-highlights {
    margin: 0 0 0.75rem;
    opacity: 0;
    transform: translateY(8px);
    transition: opacity 0.6s ease 0.7s, transform 0.6s ease 0.7s;
  }

  .revealed .kigali-chart-highlights {
    opacity: 1;
    transform: translateY(0);
  }

  .kigali-highlights-title {
    font-size: 0.82rem;
    font-weight: 700;
    color: #0369a1;
    margin: 0 0 0.6rem;
    display: flex;
    align-items: center;
    gap: 0.4rem;
  }

  .kigali-highlights-title i {
    color: #52B788;
    font-size: 0.85rem;
  }

  .kigali-highlights-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 0.75rem;
  }

  .kigali-highlight-card {
    display: flex;
    align-items: flex-start;
    gap: 0.6rem;
    padding: 0.5rem 0;
    background: transparent;
    border: none;
    border-top: 1px solid rgba(0,0,0,0.06);
    border-radius: 0;
  }

  .kigali-highlight-card:hover {
    opacity: 0.85;
  }

  .kigali-highlight-icon {
    font-size: 2rem;
    flex-shrink: 0;
    margin-top: 0.1rem;
  }

  .kigali-highlight-text {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
  }

  .kigali-highlight-text strong {
    font-size: 0.78rem;
    font-weight: 700;
    color: #0f172a;
  }

  .kigali-highlight-text span {
    font-size: 0.72rem;
    color: #64748b;
    line-height: 1.4;
  }

  /* ===========================
     COOLING PLEDGE BADGE
     =========================== */
  .kigali-pledge-badge {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.75rem 0;
    background: transparent;
    border: none;
    border-top: 1px solid rgba(0,0,0,0.06);
    border-radius: 0;
    margin: 0 0 1rem;
    opacity: 0;
    transform: translateY(6px);
    transition: opacity 0.6s ease 0.8s, transform 0.6s ease 0.8s;
  }

  .revealed .kigali-pledge-badge {
    opacity: 1;
    transform: translateY(0);
  }

  .pledge-icon {
    font-size: 1.2rem;
    color: #0369a1;
    flex-shrink: 0;
  }

  .pledge-content {
    flex: 1;
    min-width: 0;
  }

  .pledge-content strong {
    display: block;
    font-size: 0.78rem;
    color: #0369a1;
    margin-bottom: 0.15rem;
  }

  .pledge-content span {
    font-size: 0.72rem;
    color: #0284c7;
  }

  .pledge-link {
    font-size: 0.72rem;
    font-weight: 600;
    color: #0369a1;
    text-decoration: none;
    white-space: nowrap;
    border-bottom: 1px dashed rgba(3, 105, 161, 0.4);
    transition: color 0.2s;
  }

  .pledge-link:hover {
    color: #075985;
  }

  /* ===========================
     PARTNER LOGOS BAR
     =========================== */
  .kigali-partner-bar {
    padding: 0.75rem 0;
    margin: 0 0 0.75rem;
    border-top: 1px solid #f1f5f9;
    opacity: 0;
    transform: translateY(6px);
    transition: opacity 0.6s ease 0.9s, transform 0.6s ease 0.9s;
  }

  .revealed .kigali-partner-bar {
    opacity: 1;
    transform: translateY(0);
  }

  .kigali-partner-header {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    margin-bottom: 0.6rem;
  }

  .kigali-partner-header > i {
    color: #0369a1;
    font-size: 0.8rem;
  }

  .kigali-partner-title {
    font-size: 0.78rem;
    font-weight: 700;
    color: #333;
  }

  .kigali-partner-logos {
    display: flex;
    align-items: center;
    gap: 1.5rem;
    flex-wrap: wrap;
  }

  .kigali-partner-logo {
    display: flex;
    align-items: center;
    justify-content: center;
    opacity: 0.55;
    transition: opacity 0.25s ease, transform 0.25s ease;
    flex-shrink: 0;
  }

  .kigali-partner-logo:hover {
    opacity: 1;
    transform: translateY(-2px);
  }

  .kigali-partner-logo img {
    max-width: 80px;
    max-height: 32px;
    object-fit: contain;
  }

  /* ===========================
     SOURCE FOOTER
     =========================== */
  .kigali-source-footer {
    text-align: center;
    font-size: 0.68rem;
    color: #94a3b8;
    padding-top: 0.5rem;
    border-top: 1px solid #f1f5f9;
    opacity: 0;
    transition: opacity 0.6s ease 1.1s;
  }

  .revealed .kigali-source-footer {
    opacity: 1;
  }

  .kigali-source-footer a {
    color: #64748b;
    text-decoration: none;
    border-bottom: 1px solid transparent;
    transition: color 0.2s ease, border-color 0.2s ease;
  }

  .kigali-source-footer a:hover {
    color: #0369a1;
    border-bottom-color: #0369a1;
  }

  .kigali-source-footer a:last-child {
    color: #0369a1;
    font-weight: 600;
  }



  /* ===========================
     RESPONSIVE
     =========================== */
  @media (max-width: 1024px) {
    .kigali-counters {
      grid-template-columns: repeat(2, 1fr);
    }

    .kigali-highlights-grid {
      grid-template-columns: repeat(2, 1fr);
    }

    .k-section {
      padding: 32px 36px;
    }
  }

  @media (max-width: 768px) {
    .k-section {
      padding: 28px 24px;
    }

    .k-title {
      font-size: 1.6rem;
    }

    .k-card-grid-2 {
      grid-template-columns: 1fr;
    }

    .kigali-story-card {
      padding: 1.25rem;
    }

    .kigali-headline {
      font-size: 1.1rem;
    }

    .kigali-story-header {
      flex-direction: column;
      gap: 0.5rem;
    }

    .kigali-counters {
      grid-template-columns: repeat(2, 1fr);
      gap: 0.5rem;
    }

    .kigali-counters :global(.counter-display) {
      font-size: 1.4rem;
    }

    .kigali-highlights-grid {
      grid-template-columns: 1fr;
    }

    .kigali-partner-logos {
      gap: 1rem;
    }

    .kigali-partner-logo img {
      max-width: 60px;
      max-height: 26px;
    }

    .kigali-pledge-badge {
      flex-direction: column;
      text-align: center;
      gap: 0.5rem;
    }
  }

  @media (max-width: 600px) {
    .kigali-counters {
      grid-template-columns: 1fr 1fr;
    }

    .kigali-counters :global(.counter-card) {
      min-height: 85px;
      padding: 0.75rem 0.5rem;
    }

    .kigali-counters :global(.counter-display) {
      font-size: 1.2rem;
    }

    .kigali-counters :global(.counter-label) {
      font-size: 0.65rem;
    }
  }

  /* ===========================
     MAP CARD — override global negative-margin connection hack
     since country-card-inline is now inside the map card
     =========================== */
  :global(#view-kigali .pillar-stack) {
    gap: 0.85rem;
  }

  :global(#view-kigali .pillar-stack .map-card) {
    margin-bottom: 0;
    border-bottom-left-radius: 16px;
    border-bottom-right-radius: 16px;
    border-bottom: 1px solid #e2e8f0;
  }

  /* country-card-inline inside map card: remove its own outer card styling */
  :global(#view-kigali .pillar-stack .map-card .country-card-inline) {
    border: none;
    border-radius: 0;
    box-shadow: none;
    padding: 1rem 0 0;
    background: transparent;
    margin-top: 0;
  }

  /* ===========================
     MAP FILTERS (light section inside map card)
     =========================== */
  .kigali-filter-section {
    padding: 0.75rem 0 0.25rem;
    border-top: 1px solid #e2e8f0;
    margin-top: 0.5rem;
  }

  .kigali-filter-btn {
    background: #0369a1;
    color: white;
    border: 2px solid #0369a1;
    border-radius: 999px;
    padding: 0.3rem 0.9rem;
    font-size: 0.82rem;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.15s, color 0.15s;
  }

  .kigali-filter-btn--outline {
    background: transparent;
    color: #0369a1;
  }

  .kigali-filter-btn--outline:hover {
    background: rgba(3,105,161,0.08);
  }

  /* Override toggle-btn styles inside the group toggles to use blue outlined pills */
  :global(#kigali-group-toggles .toggle-btn) {
    background: transparent !important;
    border: 2px solid #0369a1 !important;
    color: #0369a1 !important;
    border-radius: 999px !important;
    padding: 0.3rem 0.9rem !important;
    font-size: 0.82rem !important;
    font-weight: 500 !important;
    cursor: pointer;
    transition: background 0.15s, color 0.15s;
  }

  :global(#kigali-group-toggles .toggle-btn.active) {
    background: #0369a1 !important;
    color: white !important;
    font-weight: 600 !important;
  }

  :global(#kigali-group-toggles .toggle-btn:hover:not(.active)) {
    background: rgba(3,105,161,0.1) !important;
  }

  /* ===========================
     CHART HINTS
     =========================== */
  .chart-hint {
    font-size: 0.78rem;
    color: #6b7280;
    margin: 0 0 8px 0;
    font-style: italic;
  }

  /* ===========================
     KEY REGULATORY FRAMEWORKS CARD
     =========================== */
  .kigali-regulatory-card {
    background: transparent;
    border: none;
    border-top: 1px solid rgba(0,0,0,0.06);
    border-radius: 0;
    padding: 1.5rem 0;
  }

  .kigali-regulatory-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 0.85rem;
    margin-top: 1rem;
  }

  .kigali-regulatory-item {
    background: transparent;
    border: none;
    border-top: 1px solid rgba(0,0,0,0.06);
    border-radius: 0;
    padding: 1rem 0;
  }

  .kigali-regulatory-item-title {
    font-size: 0.82rem;
    font-weight: 700;
    color: #0f172a;
    margin: 0 0 0.4rem;
  }

  .kigali-regulatory-item p {
    font-size: 0.78rem;
    color: #475569;
    line-height: 1.55;
    margin: 0;
  }

  @media (max-width: 768px) {
    .kigali-regulatory-grid {
      grid-template-columns: 1fr;
    }
  }

  /* ── Bank chart toggle buttons ── */
  .k-bank-toggle-row {
    display: flex;
    gap: 0.4rem;
    flex-wrap: wrap;
    margin: 0.5rem 0 0.35rem;
  }
  .k-bank-toggle-btn {
    font-size: 0.72rem;
    font-weight: 600;
    padding: 0.25rem 0.75rem;
    border-radius: 999px;
    border: 1px solid #cbd5e1;
    background: white;
    color: #666;
    cursor: pointer;
    transition: all 0.2s;
    font-family: inherit;
  }
  .k-bank-toggle-btn:hover { border-color: #3D6B6B; color: #3D6B6B; }
  .k-bank-toggle-btn.active { background: #3D6B6B; color: white; border-color: #3D6B6B; }

  /* ── 6-step lifecycle infographic ── */
  .k-lifecycle-steps {
    display: flex;
    align-items: stretch;
    flex-wrap: wrap;
    gap: 0;
    margin: 1rem 0 0;
  }
  .k-lifecycle-step {
    flex: 1 1 120px;
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    padding: 0.75rem;
    border-top: 3px solid var(--step-color);
    background: transparent;
    min-width: 100px;
  }
  .k-lifecycle-step-num {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: var(--step-color);
    color: white;
    font-size: 0.82rem;
    font-weight: 800;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .k-lifecycle-step-body {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
  }
  .k-lifecycle-step-body strong {
    font-size: 0.78rem;
    font-weight: 700;
    color: #1e293b;
  }
  .k-lifecycle-step-body span {
    font-size: 0.72rem;
    color: #475569;
    line-height: 1.4;
  }
  .k-lifecycle-arrow {
    display: flex;
    align-items: center;
    padding: 0 0.1rem;
    color: #cbd5e1;
    font-size: 1.1rem;
    padding-top: 1rem;
    flex-shrink: 0;
  }
  .k-safeguards-bar {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.4rem;
    padding: 0.5rem 0.75rem;
    background: #f8fafc;
    border-radius: 8px;
    border: 1px solid #e2e8f0;
    margin-top: 0.85rem;
    margin-bottom: 0.75rem;
  }
  .k-safeguards-label {
    font-size: 0.68rem;
    font-weight: 700;
    color: #64748b;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    margin-right: 0.25rem;
  }
  .k-safeguard-tag {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    font-size: 0.7rem;
    font-weight: 600;
    color: var(--tag-color);
    background: white;
    border: 1px solid var(--tag-color);
    border-radius: 999px;
    padding: 0.2rem 0.55rem;
  }
  /* ── Step linked: subtle highlight on steps with detail sections below ── */
  .k-step-linked {
    background: rgba(0, 0, 0, 0.015);
    border-radius: 0 0 6px 6px;
  }
  .k-step-more-indicator {
    font-size: 0.62rem;
    font-weight: 700;
    letter-spacing: 0.03em;
    margin-top: 0.35rem;
    display: flex;
    align-items: center;
    gap: 0.25rem;
  }

  /* ── Connected headings: left-border connector from step → section ── */
  .k-connected-heading {
    border-left: none;
    padding-left: 0;
    margin-top: 1.75rem;
  }
  .k-ch-badge {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    flex-wrap: wrap;
    background: color-mix(in srgb, var(--ch-color) 10%, white);
    border: 1px solid color-mix(in srgb, var(--ch-color) 35%, white);
    border-radius: 999px;
    padding: 0.25rem 0.65rem 0.25rem 0.25rem;
    font-size: 0.72rem;
    font-weight: 600;
    color: #1e293b;
    margin-bottom: 0.5rem;
  }
  .k-ch-stepnum {
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: var(--ch-color, #0284c7);
    color: white;
    font-size: 0.72rem;
    font-weight: 800;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  /* ── Card variants for connected sections ── */
  .k-step-card {
    border-top: 1px solid rgba(0,0,0,0.08);
  }
  .k-safeguard-card {
    border-top: 1px solid rgba(0,0,0,0.08);
  }
  .k-card-tag {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    font-size: 0.65rem;
    font-weight: 700;
    border: 1px solid;
    border-radius: 999px;
    padding: 0.15rem 0.5rem;
    margin-bottom: 0.4rem;
  }

  @media (max-width: 768px) {
    .k-lifecycle-steps { flex-direction: column; }
    .k-lifecycle-arrow { transform: rotate(90deg); align-self: center; }
    .k-ch-badge { font-size: 0.65rem; }
  }
</style>
