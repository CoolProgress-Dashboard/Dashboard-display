<!--
  JraiaProgress.svelte
  Progress in new household split ACs from public JRAIA data. One calculation, three places (Dietram, 22 Dec 2026):
    section="cards"       - the five pillar cards on the Progress landing page
    section="inverter"    - inverter share, on the Product Efficiency page
    section="refrigerant" - average GWP and refrigerant mix, on the Refrigerant Transition page
-->
<script lang="ts">
  import PillarProgressStrip from '$lib/components/shared/PillarProgressStrip.svelte';
  import { onMount } from 'svelte';
  import { loadJraiaRegionalData } from '$lib/services/dashboard-data';
  import { SUPABASE_URL, SUPABASE_KEY } from '$lib/components/shared/config';
  import { CAT, SEQ, CHROME, GWP_BAND, gwpBandAr6 } from '$lib/components/shared/colors';
  import { topicSlug } from '$lib/data/site-map';
  import type { JraiaRegionalRecord } from '$lib/services/dashboard-types';

  export let section: 'cards' | 'inverter' | 'refrigerant';

  // JRAIA regions grouped by geography, Asia first (display order is never a ranking)
  const REGIONS: { code: string; label: string; note?: string }[] = [
    { code: 'AFR',          label: 'Africa' },
    { code: 'CHN',          label: 'China',
      note: "Context: China's room AC efficiency standard (MEPS) GB 21455-2019 (SAMR) took effect on 1 July 2020. The timing coincides with the rise; this chart alone does not show that the MEPS caused it." },
    { code: 'JPN',          label: 'Japan' },
    { code: 'ASIA_EX_JPCN', label: 'Rest of Asia',
      note: 'JRAIA reports this region as "Asia (excl. Japan/China)": the Asian markets other than Japan and China, combined. JRAIA does not list the countries. Japan and China have their own cards.' },
    { code: 'EUR',          label: 'Europe' },
    { code: 'LAC',          label: 'Latin America' },
    { code: 'MEA',          label: 'Middle East' },
    { code: 'NAM',          label: 'North America',
      note: 'Context: JRAIA North America residential AC demand is about 84% window-type in 2024, while these shares cover split-type units only. The US AIM Act 700 GWP limit took effect in January 2025, after the 2024 data shown here; CLASP also notes some fixed-speed reversion in Mexico.' },
    { code: 'OCE',          label: 'Oceania' },
  ];

  // Refrigerant classes as JRAIA reports them; "≈" names follow the average GWP mapping.
  // Colours = GWP ladder band of the representative gas; R-22 and R-410A are both "high", so R-22 gets a lighter tint.
  const CLASSES = [
    { key: 'hcfc_pct',   name: 'HCFC ≈ R-22 · 1,960',  color: '#eda27f', text: '#3d1a08' },
    { key: 'hfc_pct',    name: 'HFC ≈ R-410A · 2,256', color: GWP_BAND.HIGH.color, text: GWP_BAND.HIGH.text },
    { key: 'a2l_pct',    name: 'A2L ≈ R-32 · 771',     color: GWP_BAND.MEDIUM.color, text: GWP_BAND.MEDIUM.text },
    { key: 'others_pct', name: 'Others',               color: CHROME.TEXT_MUTED, text: '#fff' },
  ] as const;
  type ClassKey = (typeof CLASSES)[number]['key'];
  type Shares = Record<ClassKey, number>;

  const INVERTER = CAT[0];
  const FIXED = SEQ[2];

  // ── CHINA CROSS-CHECK (peer validation call, 1 Dec 2026: LBNL, EF China, CLASP) ──
  // Objective: stop the JRAIA 2024 China dip (94% to 88%) being read as fixed-speed units returning.
  // Misread: these are other market universes (ChinaIOL counts about twice the units JRAIA does), not corrections of JRAIA.
  // Proof: free ChinaIOL headline figures (cited as 来源：产业在线), CLASP June 2023 (CC BY-SA 4.0), MEE 30 Apr 2025.
  const CHINA_INV_CHECK = [
    { src: 'CLASP, from a ChinaIOL survey', scope: 'domestic sales', vals: '53% (2017), 95% (2021)',
      url: 'https://www.clasp.ngo/wp-content/uploads/2023/06/Chinas-MEPS-Lead-to-Major-AC-Market-Transformation-2.pdf' },
    { src: 'ChinaIOL unit counts, quoted in a Beijing Stock Exchange filing (Changrong Electrical, May 2024, p. 15)', scope: 'domestic sales', vals: '94.5% (2021), 93.7% (2022), 94.8% (2023)',
      url: 'https://www.bseinfo.net/disclosure/2024/2024-05-17/1715931059_576459.pdf' },
    { src: 'ChinaIOL article, May 2023', scope: 'domestic shipments', vals: 'above 97% (end 2022), no unit count given',
      url: 'https://www.chinaiol.com/News/Content/202305/60_44434.html' },
    { src: 'China National Institute of Standardization, May 2024', scope: 'air conditioners in China', vals: 'above 97%, no unit count given',
      url: 'https://news.cheaa.com/2024/0520/635886.shtml' },
    { src: 'ChinaIOL', scope: 'export shipments', vals: 'just over 30% (2022)',
      url: 'https://www.chinaiol.com/News/Content/202305/60_44434.html' },
  ];
  const CHINA_GWP_CHECK = [
    { src: 'CHEAA (China Household Electrical Appliances Association)', scope: 'room AC market, by refrigerant', vals: 'R-32 70.9%, R-410A 27.1% (2024); more than 10 million R-290 units produced and sold by end 2024',
      url: 'https://en.cheaa.org/contents/483/12579.html' },
    { src: 'ChinaIOL', scope: 'household AC, R-32 share', vals: '70.4% (2023), 76.9% (2024)',
      url: 'http://www.chinaiol.com/News/Content/202503/46_57721.html' },
    { src: 'Ministry of Ecology and Environment', scope: 'R-290 (GWP near 0) ACs', vals: 'more than 10 million produced and sold by end 2024',
      url: 'https://www.mee.gov.cn/zcwj/zcjd/202504/t20250430_1118737.shtml' },
  ];
  const CHINA_FURTHER = {
    label: 'Peking University team, "Cooling China without warming the planet: climate and co-benefits of HFC phase-down", npj Climate and Atmospheric Science (2025); refrigerant shares in the supplement',
    url: 'https://doi.org/10.1038/s41612-025-01289-1',
  };

  let rows: JraiaRegionalRecord[] = [];
  let loading = true;
  let revealed = false;

  // 2025 is a JRAIA estimate and lacks North America; held back until the actual values are published.
  const LAST_YEAR = 2024;
  $: inScope = rows.filter(r => r.year <= LAST_YEAR);
  $: published = inScope.filter(r => r.is_published);
  const row = (code: string, year: number) => published.find(r => r.region_code === code && r.year === year);
  const num = (v: number | null | undefined) => (v == null ? null : Number(v));
  const isEst = (r: { units_value_kind: string | null }) => r.units_value_kind === 'estimate';
  const yearLabel = (r: JraiaRegionalRecord) => (isEst(r) ? `${r.year}\n(estimate)` : String(r.year));
  const fmt = (n: number | null | undefined, d = 0) =>
    n == null ? 'n/a' : n.toLocaleString('en-GB', { maximumFractionDigits: d, minimumFractionDigits: d });
  // A blank class share in a published row means 0 (e.g. Japan HFC)
  const sharesOf = (r: JraiaRegionalRecord): Shares =>
    Object.fromEntries(CLASSES.map(c => [c.key, Number(r[c.key] ?? 0)])) as Shares;
  const hasDemand = (r: JraiaRegionalRecord | undefined) => !!r && r.split_demand_thousand_units != null;
  const hasInv = (r: JraiaRegionalRecord | undefined) => !!r && r.inverter_pct != null;
  const hasGwp = (r: JraiaRegionalRecord | undefined) => !!r && r.avg_gwp_ar6 != null;

  // ── YEARS PER CHART ────────────────────────────────────────────────────
  // Agreed with ClimateWorks on 22 Dec 2026. Average GWP starts in 2021: the 2017 edition does not split A2L from HFC.
  const SHOWN_YEARS = [2017, 2021, 2024];
  const shownYears = (avail: number[]) => SHOWN_YEARS.filter(y => avail.includes(y));

  // ── GLOBAL: same regions every year, weighted by JRAIA demand for single split units ─────
  // Objective: a funder sees at a glance how the published JRAIA market moved, on a like for like basis.
  // Misread: not world coverage (Africa and Latin America are not published); class to gas mapping is approximate.
  // Proof: JRAIA RAC split-type shares, weights = JRAIA demand for single split units; IPCC AR6 GWP100.
  // Regions = those complete in the first refrigerant year; each chart uses the years in which all of them have data and demand.
  $: gwpYears = [...new Set(published.filter(hasGwp).map(r => r.year))].sort((a, b) => a - b);
  $: gRegions = gwpYears.length
    ? published.filter(r => r.year === gwpYears[0] && hasGwp(r) && hasInv(r) && hasDemand(r)).map(r => r.region_code)
    : [];
  $: allYears = [...new Set(published.map(r => r.year))].sort((a, b) => a - b);
  const yearsWhere = (regions: string[], years: number[], ok: (r: JraiaRegionalRecord | undefined) => boolean) =>
    regions.length ? years.filter(y => regions.every(c => ok(row(c, y)) && hasDemand(row(c, y)))) : [];

  function weighted(regions: string[], year: number, key: ClassKey | 'avg_gwp_ar6' | 'inverter_pct'): number {
    const rs = regions.map(c => row(c, year)!);
    const w = rs.reduce((s, r) => s + Number(r.split_demand_thousand_units), 0);
    const val = (r: JraiaRegionalRecord) => (key === 'avg_gwp_ar6' || key === 'inverter_pct' ? Number(r[key] ?? 0) : sharesOf(r)[key]);
    return rs.reduce((s, r) => s + val(r) * Number(r.split_demand_thousand_units), 0) / w;
  }
  const weightedDemandK = (regions: string[], year: number): number =>
    regions.reduce((s, c) => s + Number(row(c, year)?.split_demand_thousand_units ?? 0), 0);
  $: gInvAvail = yearsWhere(gRegions, allYears, hasInv);
  $: gGwpAvail = yearsWhere(gRegions, allYears, hasGwp);
  $: gInvYears = shownYears(gInvAvail);
  $: gGwpYears = shownYears(gGwpAvail);
  $: gInvEst = inverterEstimate(gRegions, gInvYears);
  $: gInv = gInvYears.filter(y => y !== gInvEst?.year).map(y => ({
    year: y,
    inverter: weighted(gRegions, y, 'inverter_pct'),
    demandK: weightedDemandK(gRegions, y),
  }));
  // HEAT estimate for 2017: JRAIA gives HFC and HCFC shares but does not split R-32 from R-410A in that year.
  // We take every unit in Japan as R-32 (LBNL, Oct 2017: R-32 dominates there; JRAIA shows 100% in 2021) and assume R-32 units elsewhere.
  // Bound: JARN (via IIR, 13 Mar 2017) puts all R-32 units ever sold outside Japan at 4 to 5 million, so 0 to 5 million a year gives
  // a global GWP of about 2,025 to 1,920. We use the middle, 2.5 million, and round to 50. Thailand, Indonesia, India, Vietnam and
  // Taiwan lead those markets, so 2 million of them are counted in Asia (assumption).
  // ponytail: one assumed number for R-32 outside Japan; replace it if JRAIA or JARN gives a 2017 split.
  type GwpPoint = { year: number; shares: Shares; gwp: number; est: boolean };
  function gwpEstimate2017(regions: string[], r32OutsideJapanK: number): GwpPoint[] {
    if (!regions.length || !regions.every(c => row(c, 2017)?.hfc_pct != null && hasDemand(row(c, 2017)))) return [];
    const a2l = ((Number(row('JPN', 2017)!.split_demand_thousand_units) + r32OutsideJapanK) / weightedDemandK(regions, 2017)) * 100;
    const hcfc = weighted(regions, 2017, 'hcfc_pct');
    const hfc = weighted(regions, 2017, 'hfc_pct') - a2l;
    const shares = { ...Object.fromEntries(CLASSES.map(c => [c.key, 0])), a2l_pct: a2l, hfc_pct: hfc, hcfc_pct: hcfc } as Shares;
    return [{ year: 2017, shares, gwp: Math.round((a2l * 771 + hfc * 2256 + hcfc * 1960) / (a2l + hfc + hcfc) / 50) * 50, est: true }];
  }
  const gwpPublished = (regions: string[], years: number[]): GwpPoint[] => years.map(y => ({
    year: y, est: false,
    shares: Object.fromEntries(CLASSES.map(c => [c.key, weighted(regions, y, c.key)])) as Shares,
    gwp: weighted(regions, y, 'avg_gwp_ar6'),
  }));
  $: gGwpPub = gwpPublished(gRegions, gGwpYears);
  $: gGwp = [...gwpEstimate2017(gRegions, 2500), ...gGwpPub];
  // HEAT estimate for 2024: JRAIA's shares, with China's replaced by its home-market share.
  // ChinaIOL unit counts: fixed-speed units were 5.55%, 6.35% and 5.21% of home-market sales in 2021 to 2023.
  // Years after 2023 are held at the 2023 value because no later open figure exists (assumption).
  const CHINA_HOME_INVERTER: Record<number, number> = { 2021: 94.45, 2022: 93.65, 2023: 94.79 };
  const chinaHome = (y: number) => CHINA_HOME_INVERTER[Math.min(y, 2023)];
  const withChinaHome = (y: number, regions: string[] = gRegions) => {
    const chn = row('CHN', y);
    return weighted(regions, y, 'inverter_pct')
      + (chinaHome(y) - Number(chn?.inverter_pct)) * Number(chn?.split_demand_thousand_units) / weightedDemandK(regions, y);
  };
  const inverterEstimate = (regions: string[], years: number[]) => {
    const y = years[years.length - 1];
    return y > 2023 && regions.includes('CHN')
      ? { year: y, value: withChinaHome(y, regions), jraia: weighted(regions, y, 'inverter_pct') }
      : null;
  };

  // ── ASIA: China, Japan and the rest of Asia, same method as the global section ─────
  // Objective: the page leads with Asia, where about 7 in 10 room ACs are sold.
  // Misread: Asia here is only the three JRAIA Asian regions, not every Asian country; no country level data.
  // Proof: same JRAIA rows, same demand weights, same years, same China home-market HEAT estimate as the global chart.
  // Live check (JRAIA rows as loaded in Dec 2026, split-unit weights): JRAIA inverter about 80% (2021), 84% (2023), 83% (2024);
  // 2024 HEAT estimate with China at 95% about 87%. Average GWP about 1,198 (2021)
  // to about 1,051 (2024), about -12%. Asia is about 69.5% of world room AC demand in 2024 (78.9M of 113.5M units).
  const ASIA = ['CHN', 'JPN', 'ASIA_EX_JPCN'];
  $: aInvAvail = yearsWhere(ASIA, allYears, hasInv);
  $: aGwpAvail = yearsWhere(ASIA, allYears, hasGwp);
  $: aInvYears = shownYears(aInvAvail);
  $: aGwpYears = shownYears(aGwpAvail);
  $: aInvEst = inverterEstimate(ASIA, aInvYears);
  $: aInv = aInvYears.filter(y => y !== aInvEst?.year).map(y => ({ year: y, inverter: weighted(ASIA, y, 'inverter_pct'), demandK: weightedDemandK(ASIA, y) }));
  $: aGwp = [...gwpEstimate2017(ASIA, 2000), ...gwpPublished(ASIA, aGwpYears)];
  // Asia's share of world room AC demand in the latest year (denominator: every region JRAIA reports that year)
  $: asiaShareYear = aInvYears[aInvYears.length - 1];
  $: asiaShare = (() => {
    if (asiaShareYear == null) return null;
    const yr = inScope.filter(r => r.year === asiaShareYear && r.region_ac_demand_thousand_units != null);
    const all = yr.reduce((s, r) => s + Number(r.region_ac_demand_thousand_units), 0);
    const asia = yr.filter(r => ASIA.includes(r.region_code)).reduce((s, r) => s + Number(r.region_ac_demand_thousand_units), 0);
    return all ? { pct: (asia / all) * 100, asiaM: asia / 1000, allM: all / 1000 } : null;
  })();
  const pctChange = (a: number, b: number) => ((Math.round(b) - Math.round(a)) / Math.round(a)) * 100;
  // The landing card uses published values only, so it starts in 2021
  $: gGwpFirst = gGwpPub[0];
  $: gGwpLast = gGwpPub[gGwpPub.length - 1];
  $: gGwpChange = gGwp.length > 1 ? pctChange(gGwp[0].gwp, gGwp[gGwp.length - 1].gwp) : null;
  $: gInvFirst = gInv[0];
  $: gInvLast = gInv[gInv.length - 1];
  // Share of JRAIA world demand for split units covered by the global regions (partners asked for the gap to be stated)
  $: coverageYear = gInvYears[gInvYears.length - 1];
  $: coveragePct = (() => {
    if (coverageYear == null) return null;
    const yr = inScope.filter(r => r.year === coverageYear && r.split_demand_thousand_units != null);
    const all = yr.reduce((s, r) => s + Number(r.split_demand_thousand_units), 0);
    const mine = yr.filter(r => gRegions.includes(r.region_code)).reduce((s, r) => s + Number(r.split_demand_thousand_units), 0);
    return all ? (mine / all) * 100 : null;
  })();
  // JRAIA China volume in the latest year, set against ChinaIOL 2024 domestic shipments (104.448 million)
  $: chnLatest = published.filter(r => r.region_code === 'CHN' && !isEst(r) && hasDemand(r)).sort((a, b) => b.year - a.year)[0];

  // ── REGION BY REGION: each region on its own, both topics ─────────────────
  // Objective: show how each region moved, up to three years per chart, without comparing regions in one chart.
  // Misread: regions are not ranked (grouped by geography); gaps are not zeros; 2025 (JRAIA estimate) is held back.
  // Proof: JRAIA RAC split-type shares for that region only.
  $: regionData = REGIONS.map(r => {
    const mine = published.filter(x => x.region_code === r.code && !isEst(x)).sort((a, b) => a.year - b.year);
    const at = (y: number) => mine.find(x => x.year === y)!;
    const invAll = mine.filter(hasInv);
    const gwpAll = mine.filter(hasGwp);
    // Mix uses the GWP years: only years with the A2L split (and so an average GWP) are shown
    const inv = shownYears(invAll.map(x => x.year)).map(at);
    const mix = shownYears(gwpAll.map(x => x.year)).map(at);
    // Unchanged in every year (e.g. Japan: always fully inverter and A2L): a short statement replaces the charts
    const same = (xs: JraiaRegionalRecord[], f: (x: JraiaRegionalRecord) => number | null) => new Set(xs.map(f)).size === 1;
    const flat = invAll.length > 0 && gwpAll.length > 0 && same(invAll, x => num(x.inverter_pct))
      && CLASSES.every(c => same(gwpAll, x => sharesOf(x)[c.key])) && same(gwpAll, x => num(x.avg_gwp_ar6));
    const lead = gwpAll[0] ? sharesOf(gwpAll[0]) : null;
    const mainClass = lead ? CLASSES.reduce((a, c) => (lead[c.key] > lead[a.key] ? c : a)) : null;
    const alreadySwitched = r.code !== 'CHN' && inv.length > 0 && Number(inv[inv.length - 1].inverter_pct) >= 95;
    return {
      ...r, inv, mix, flat, alreadySwitched,
      flatInv: flat ? `${fmt(num(invAll[0].inverter_pct))}% inverter in every year from ${invAll[0].year} to ${invAll[invAll.length - 1].year}.` : '',
      flatGwp: flat && mainClass && lead
        ? `${fmt(lead[mainClass.key])}% ${mainClass.name.split(' ')[0]} refrigerant, average GWP ${fmt(num(gwpAll[0].avg_gwp_ar6))}, in every year from ${gwpAll[0].year} to ${gwpAll[gwpAll.length - 1].year}.`
        : '',
    };
  });
  type RegionData = (typeof regionData)[number];
  $: withData = regionData.filter(r => r.inv.length || r.mix.length);
  $: shown = [...withData.filter(r => !r.flat), ...withData.filter(r => r.flat)];

  // ── ECharts: one instance per chart element via a Svelte action ─────────
  let echartsMod: Promise<any> | null = null;
  function chart(node: HTMLElement, option: any) {
    let inst: any = null;
    let latest = option;
    let ro: ResizeObserver | null = null;
    let gone = false;
    echartsMod ??= import('echarts');
    echartsMod.then(echarts => {
      if (gone) return;
      inst = echarts.init(node);
      inst.setOption(latest);
      ro = new ResizeObserver(() => inst?.resize());
      ro.observe(node);
    });
    return {
      update(o: any) { latest = o; inst?.setOption(o, true); },
      destroy() { gone = true; ro?.disconnect(); inst?.dispose(); },
    };
  }

  const tooltipBase = {
    confine: true, backgroundColor: CHROME.TOOLTIP_BG, borderWidth: 0, textStyle: { color: '#fff', fontSize: 12 },
  };
  const axisCat = (data: string[]) => ({
    type: 'category', data,
    axisLine: { lineStyle: { color: '#cbd5e1' } }, axisTick: { show: false },
    axisLabel: { color: '#334155', fontSize: 12, fontWeight: 700, interval: 0, margin: 10 },
  });
  const axisPct = {
    type: 'value', min: 0, max: 100, interval: 25,
    splitLine: { lineStyle: { color: '#eef2f6', type: 'dashed' } },
    axisLabel: { color: '#94a3b8', fontSize: 11, formatter: (v: number) => v + '%' },
  };
  const segLabel = (prefix = '', color = '#fff') => ({
    show: true, color, fontSize: 11, fontWeight: 700,
    formatter: (p: any) => (p.value >= 7 ? `${prefix ? prefix + ' ' : ''}${Math.round(p.value)}%` : ''),
  });
  const legend = (names: string[]) => ({
    top: 0, left: 0, data: names, icon: 'circle', itemWidth: 8, itemHeight: 8, itemGap: 12,
    textStyle: { color: '#475569', fontSize: 11 },
  });
  const dashed = { borderColor: '#0f172a', borderWidth: 1.5, borderType: 'dashed', opacity: 0.85 };
  const swatch = (c: string) => `<span style="display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:6px;background:${c}"></span>`;

  // Inverter vs fixed speed, stacked to 100%; estimates get a dashed outline
  function inverterOption(points: { label: string; inv: number; est: boolean; demandK?: number | null; note?: string }[], headline = false) {
    // headline (global chart): wide bars and an arrow with the change from the first to the last year
    const end = points.length - 1;
    const barMaxWidth = headline ? 130 : 52;
    const rise = headline && points.length > 1 ? Math.round(points[end].inv) - Math.round(points[0].inv) : null;
    return {
      tooltip: {
        ...tooltipBase, trigger: 'axis', axisPointer: { type: 'shadow' },
        formatter: (ps: any[]) => {
          const p = points[ps[0].dataIndex];
          return `<b>${p.label.replace('\n', ' ')}</b><br/>${swatch(INVERTER)}Inverter: <b>${fmt(p.inv)}%</b><br/>${swatch(FIXED)}Fixed speed: <b>${fmt(100 - p.inv)}%</b>`
            + (p.demandK != null ? `<br/>JRAIA demand for split units: <b>${fmt(p.demandK / 1000, 1)}M units</b> (weighting basis only)` : '')
            + (p.note ? `<br/><span style="color:#94a3b8">${p.note}</span>` : '');
        },
      },
      legend: legend(['Inverter', 'Fixed speed']),
      grid: { left: 4, right: 4, top: 56, bottom: 4, containLabel: true },
      xAxis: axisCat(points.map(p => p.label)),
      yAxis: axisPct,
      series: [
        { name: 'Inverter', type: 'bar', stack: 'inv', barWidth: '46%', barMaxWidth, itemStyle: { color: INVERTER, borderRadius: [0, 0, 4, 4] },
          label: headline ? { ...segLabel(), fontSize: 17, fontWeight: 900 } : segLabel(),
          data: points.map(p => ({ value: p.inv, itemStyle: p.est ? dashed : undefined, label: headline && p.est ? { formatter: `${fmt(p.inv)}%*` } : undefined })),
          markLine: rise == null ? undefined : {
            silent: true, symbol: ['circle', 'arrow'], symbolSize: 9, lineStyle: { type: 'solid', color: '#0f172a', width: 2 },
            label: { position: 'middle', distance: 20, formatter: `${rise > 0 ? '+' : ''}${rise} points`, color: '#fff', fontWeight: 800, fontSize: 13, backgroundColor: '#0f172a', borderRadius: 999, padding: [5, 12] },
            data: [[{ coord: [0, points[0].inv] }, { coord: [end, points[end].inv] }]],
          } },
        { name: 'Fixed speed', type: 'bar', stack: 'inv', barWidth: '46%', barMaxWidth, itemStyle: { color: FIXED, borderRadius: [4, 4, 0, 0] }, label: { show: false },
          data: points.map(p => ({ value: 100 - p.inv, itemStyle: p.est ? dashed : undefined })) },
      ],
    };
  }

  // Refrigerant class mix, stacked to 100%
  function mixOption(points: { label: string; shares: Shares; est: boolean; gwp?: number | null }[]) {
    // Only classes present in the years shown
    const used = CLASSES.filter(c => points.some(p => p.shares[c.key] > 0));
    return {
      tooltip: {
        ...tooltipBase, trigger: 'axis', axisPointer: { type: 'shadow' },
        formatter: (ps: any[]) => {
          const p = points[ps[0].dataIndex];
          return `<b>${p.label.replace('\n', ' ')}</b>` + [...used].reverse().map(c => `<br/>${swatch(c.color)}${c.name}: <b>${fmt(p.shares[c.key])}%</b>`).join('')
            + (p.gwp != null ? `<br/>Average GWP: <b>${fmt(p.gwp)}</b>` : '');
        },
      },
      legend: legend(used.map(c => c.name)),
      grid: { left: 4, right: 4, top: 56, bottom: 4, containLabel: true },
      xAxis: axisCat(points.map(p => p.label)),
      yAxis: axisPct,
      series: used.map(c => ({
        name: c.name, type: 'bar', stack: 'mix', barWidth: '46%', barMaxWidth: 52,
        itemStyle: { color: c.color },
        label: c.key === 'a2l_pct' || c.key === 'hfc_pct' || c.key === 'hcfc_pct' ? segLabel('', c.text) : { show: false },
        data: points.map(p => ({ value: p.shares[c.key], itemStyle: p.est ? dashed : undefined })),
      })),
    };
  }

  function gwpOption(points: GwpPoint[], change: number | null) {
    const end = points.length - 1;
    const vals = points.map(p => Math.round(p.gwp));
    return {
      tooltip: {
        ...tooltipBase, trigger: 'axis', axisPointer: { type: 'shadow' },
        formatter: (ps: any[]) => `<b>${points[ps[0].dataIndex].year}</b><br/>Average GWP100 (AR6): <b>${fmt(ps[0].value)}</b> (${gwpBandAr6(ps[0].value).name.toLowerCase()})`,
      },
      grid: { left: 4, right: 4, top: 56, bottom: 4, containLabel: true },
      xAxis: axisCat(points.map(gwpLabel)),
      yAxis: {
        type: 'value', min: 0, max: Math.max(...vals) > 1500 ? 2500 : 1500, interval: 500,
        splitLine: { lineStyle: { color: '#eef2f6', type: 'dashed' } }, axisLabel: { color: '#94a3b8', fontSize: 11, formatter: (v: number) => fmt(v) },
      },
      series: [{
        type: 'bar', barWidth: '46%', barMaxWidth: 52, itemStyle: { borderRadius: [4, 4, 0, 0] },
        label: { show: true, position: 'insideTop', fontSize: 12, fontWeight: 800, formatter: (p: any) => fmt(p.value) + (points[p.dataIndex].est ? '*' : '') },
        data: points.map((p, i) => ({ value: vals[i], itemStyle: { ...(p.est ? dashed : {}), color: gwpBandAr6(p.gwp).color }, label: { color: gwpBandAr6(p.gwp).text } })),
        markLine: change == null ? undefined : {
          silent: true, symbol: ['none', 'arrow'], symbolSize: 7, lineStyle: { type: 'dashed', color: '#475569', width: 1.2 },
          label: { position: 'middle', formatter: `${change > 0 ? '+' : ''}${fmt(change, points[0].est ? 0 : 1)}%`, color: '#fff', fontWeight: 800, fontSize: 11, backgroundColor: '#334155', borderRadius: 999, padding: [3, 8] },
          data: [[{ coord: [0, vals[0]] }, { coord: [end, vals[end]] }]],
        },
      }],
    };
  }

  $: gInvOpt = inverterOption([
    ...gInv.map(g => ({ label: String(g.year), inv: g.inverter, est: false, demandK: g.demandK })),
    ...(gInvEst ? [{ label: `${gInvEst.year}*\nHEAT estimate`, inv: gInvEst.value, est: true, note: `JRAIA publishes ${fmt(gInvEst.jraia)}%` }] : []),
  ], true);
  const gwpLabel = (g: GwpPoint) => (g.est ? `${g.year}*\nHEAT estimate` : String(g.year));
  $: gMixOpt = mixOption(gGwp.map(g => ({ ...g, label: gwpLabel(g) })));
  $: gGwpOpt = gwpOption(gGwp, gGwpChange);

  $: aGwpChange = aGwp.length > 1 ? pctChange(aGwp[0].gwp, aGwp[aGwp.length - 1].gwp) : null;
  $: aInvOpt = inverterOption([
    ...aInv.map(g => ({ label: String(g.year), inv: g.inverter, est: false, demandK: g.demandK })),
    ...(aInvEst ? [{ label: `${aInvEst.year}*\nHEAT estimate`, inv: aInvEst.value, est: true, note: `JRAIA publishes ${fmt(aInvEst.jraia)}%` }] : []),
  ], true);
  $: aMixOpt = mixOption(aGwp.map(g => ({ ...g, label: gwpLabel(g) })));
  $: aGwpOpt = gwpOption(aGwp, aGwpChange);

  const regionInvOpt = (r: RegionData) =>
    // China 2024: the same home-market value as in the global estimate, dashed; JRAIA's figure is in the tooltip and the caption
    inverterOption(r.inv.map(x => r.code === 'CHN' && x.year > 2023 ? {
      label: `${x.year}*\nHEAT estimate`, inv: chinaHome(x.year), est: true, demandK: num(x.split_demand_thousand_units),
      note: `JRAIA publishes ${fmt(num(x.inverter_pct))}%`,
    } : ({
      label: yearLabel(x),
      inv: Number(x.inverter_pct),
      est: isEst(x),
      demandK: num(x.split_demand_thousand_units),
      note: x.source_edition ?? '',
    })));
  const regionMixOpt = (r: RegionData) =>
    mixOption(r.mix.map(x => ({ label: yearLabel(x), shares: sharesOf(x), est: isEst(x), gwp: num(x.avg_gwp_ar6) })));

  // Live JRAIA figures for the Efficiency and Refrigerant cards of the landing strip
  $: stripInverter = !loading && gInvFirst && gInvLast ? {
    from: `${fmt(gInvFirst.inverter)}%`, fromYear: gInvFirst.year,
    to: `${fmt(gInvEst?.value ?? gInvLast.inverter)}%`, toYear: gInvEst?.year ?? gInvLast.year, est: !!gInvEst,
  } : null;
  $: stripGwp = !loading && gGwpFirst && gGwpLast ? {
    from: fmt(gGwpFirst.gwp), fromYear: gGwpFirst.year, to: fmt(gGwpLast.gwp), toYear: gGwpLast.year,
  } : null;

  onMount(() => {
    const t = setTimeout(() => (revealed = true), 150);
    loadJraiaRegionalData(SUPABASE_URL, SUPABASE_KEY).then(r => {
      rows = r;
      loading = false;
    });
    return () => clearTimeout(t);
  });
</script>

{#if section === 'cards'}
  <PillarProgressStrip inverter={stripInverter} gwp={stripGwp} note={loading ? 'Loading the latest figures…' : 'Draft for internal review.'} />
{:else if loading}
  <p class="pg-loading"><i class="fa-solid fa-spinner fa-spin"></i> Loading the latest figures…</p>
{:else if section === 'inverter'}
      <!-- ═══ TOPIC 1: INVERTER PENETRATION, global then every region ═══ -->
      <div class="chapter-card" id="topic-inverter" class:revealed style="--topic: #b45309">
        <h2 data-topic="Inverter share" class="pg-col-head">Most new air conditioners are now inverter units.</h2>
        <p class="pg-topic-intro"><span class="pg-scope"><i class="fa-solid fa-house"></i> Household (domestic) split ACs</span> Share of new household split room AC units sold that are inverter units. Global first, then each region on its own.</p>
        {#if asiaShare}
          <p class="pg-asia-line"><strong>Asia buys about {Math.round(asiaShare.pct / 10)} in 10 of the world's room ACs.</strong> In {asiaShareYear}, JRAIA counts {fmt(asiaShare.asiaM, 1)}M of {fmt(asiaShare.allM, 1)}M units ({fmt(asiaShare.pct, 1)}%) in China, Japan and the rest of Asia.</p>
        {/if}
        <div class="pg-explain">
          <div class="pg-explain-text">
            <p><strong>Why inverters matter.</strong> A fixed-speed air conditioner works like a light switch: the compressor runs at full power, stops, and starts again. An inverter works like a dimmer: a variable-speed drive slows the compressor down once the room is cool and keeps it running gently, avoiding the wasteful start-stop cycle.</p>
            <p>For a household in a hot climate this cuts electricity bills and eases the peak load on the power grid. Efficiency standards (see the sections below) are one of the main drivers of the shift.</p>
          </div>
        </div>
        <div class="pg-grid">
          <div class="pg-cell">
            <h3 class="pg-chart-title">Global</h3>
            <p class="pg-chart-sub">Household split ACs, {gRegions.length} regions, weighted by demand for split units</p>
            <div class="pg-chart pg-chart-headline" use:chart={gInvOpt}></div>
            {#if gInvEst}<p class="pg-est"><strong>* {gInvEst.year} is a HEAT estimate.</strong> JRAIA publishes {fmt(gInvEst.jraia)}%, because its share for China falls from 94% to 88%, which is under review. The estimate uses {fmt(chinaHome(gInvEst.year))}% for China: ChinaIOL counted this share for units sold in China in 2023, and we assume no change since. Other Chinese sources say above 97%, which would give 86%. The earlier values are JRAIA's.</p>{/if}
          </div>
          <div class="pg-cell">
            <h3 class="pg-chart-title">Asia</h3>
            <p class="pg-chart-sub">China, Japan and rest of Asia, weighted by demand for split units</p>
            <div class="pg-chart pg-chart-headline" use:chart={aInvOpt}></div>
            {#if aInvEst}<p class="pg-est"><strong>* {aInvEst.year} is a HEAT estimate,</strong> built the same way as the global one, with {fmt(chinaHome(aInvEst.year))}% for China. JRAIA publishes {fmt(aInvEst.jraia)}% for Asia.</p>{/if}
          </div>
        </div>
        <details class="pg-regions">
          <summary><i class="fa-solid fa-earth-americas"></i> <span>By region: {shown.map(r => r.label).join(', ')}</span> <i class="fa-solid fa-chevron-down pg-regions-caret"></i></summary>
          <div class="pg-grid">
          {#each shown as r (r.code)}
            <div class="pg-cell">
              <div class="pg-title-row">
                <h3 class="pg-chart-title">{r.label}</h3>
                {#if r.alreadySwitched}
                  <span class="pg-switched-badge">Already switched (95%+)</span>
                {/if}
              </div>
              {#if r.flat}
                <p class="pg-flat"><i class="fa-solid fa-circle-check"></i> <span><strong>No change to show.</strong> {r.flatInv}</span></p>
              {:else}
                <p class="pg-chart-sub">Household split ACs, share of new units sold</p>
                <div class="pg-chart" use:chart={regionInvOpt(r)}></div>
                {#if r.code === 'CHN'}<p class="pg-est">* HEAT estimate. JRAIA publishes {fmt(num(chnLatest?.inverter_pct))}% for 2024, which is under review.</p>{/if}
              {/if}
            </div>
          {/each}
          </div>
        </details>
        <details class="pg-notes-panel">
          <summary><i class="fa-solid fa-circle-info"></i> China and North America: more detail and other sources</summary>
          <div class="pg-notes-body">
            <div>
              <h4>China and North America context</h4>
              <p>{REGIONS.find(r => r.code === 'CHN')?.note}</p>
              <p>{REGIONS.find(r => r.code === 'NAM')?.note}</p>
            </div>
            <div>
              <h4>China: what other sources say</h4>
              <ul>
                {#each CHINA_INV_CHECK as c}
                  <li><a href={c.url} target="_blank" rel="noopener">{c.src}</a>, {c.scope}: <b>{c.vals}</b></li>
                {/each}
              </ul>
              <p>About 95% of domestic sales were inverter units in 2023, which is close to JRAIA's 94% for that year{#if chnLatest && chnLatest.inverter_pct != null}, so JRAIA's {fmt(num(chnLatest.inverter_pct))}% for {chnLatest.year} should not be read as fixed-speed units returning to China's home market{/if}.
                In 2024, AVC retail monitoring also reported Grade 1 efficiency shares rising to 91.6% offline and 86.5% online under GB 21455-2019, making a domestic fixed-speed rebound unlikely.
                {#if chnLatest}For 2024 market size, JRAIA counts {fmt(Number(chnLatest.region_ac_demand_thousand_units) / 1000, 1)} million residential units in China, compared with 59.8 million in AVC all-channel retail and 104.4 million domestic shipments in ChinaIOL.{/if}
                We have asked JRAIA whether its China figures include exports.</p>
            </div>
            <div>
              <h4>How we count</h4>
              <p><strong>Global and Asia.</strong> Each region counts by JRAIA's demand for split units in that year (Japan: total demand). Window units are left out; they make up about 84% of North America's household demand. The same {gRegions.length} regions are used in every year.</p>
              <p><strong>Years.</strong> JRAIA published nothing for 2018 to 2020. Its 2025 values are provisional and are held back. The arrow runs from JRAIA's 2017 value to the HEAT estimate for 2024; with JRAIA values alone the global share reaches {fmt(gInvEst?.jraia)}%.</p>
            </div>
          </div>
        </details>
        <ol class="pg-footnotes">
          <li><strong>Source.</strong> JRAIA, <em>Estimates of World Air Conditioner Demand: Inverter rate and Refrigerant use by type</em> (editions 2017, July 2024 and August 2026), split room ACs. These are industry estimates, not government statistics.</li>
          <li><strong>Not world coverage.</strong> {#if coveragePct != null}The {gRegions.length} regions make up about {fmt(coveragePct)}% of JRAIA's world demand for split units. {/if}JRAIA publishes no shares for Africa and Latin America. For Africa, <a href="https://ozone.unep.org/system/files/documents/TEAP-EETF-report-may2021.pdf" target="_blank" rel="noopener noreferrer">UNEP TEAP and CLASP</a> point to many fixed-speed units (10 countries, 2018). For Latin America, see <a href="https://www.clasp.ngo/research/all/environmental-dumping-room-air-conditioners-latin-america-caribbean/" target="_blank" rel="noopener noreferrer">CLASP's 2026 study</a> of 11 countries.</li>
          <li><strong>Method.</strong> <a href="/methodology/progress">How the numbers are built, with all sources</a>.</li>
        </ol>
        <p class="pg-disclaimer"><i class="fa-solid fa-lock"></i> Internal draft. JRAIA republication terms have not been confirmed; do not publish.</p>
      </div>
{:else}
      <!-- ═══ TOPIC 2: REFRIGERANT GWP, global then every region ═══ -->
      <div class="chapter-card" id="topic-gwp" class:revealed style="--topic: #0e7490">
        <h2 data-topic="Refrigerant GWP" class="pg-col-head">Refrigerants in new air conditioners warm the planet less than in 2017.</h2>
        <p class="pg-topic-intro"><span class="pg-scope"><i class="fa-solid fa-house"></i> Household (domestic) split ACs</span> Average global warming potential of the refrigerant in new household split room AC units, and the refrigerant class mix behind it. Global first, then each region on its own.</p>
        <div class="pg-gwp-key">
          <strong>GWP colours</strong>
          {#each Object.values(GWP_BAND) as b}<span><i style="background:{b.color}"></i>{b.name} ({b.range})</span>{/each}
          <span>R-32 counts as medium: its GWP is 675 in IPCC AR4, the basis of these bands, and 771 in AR6, used in the charts.</span>
          <a href="/dashboard/kigali#topic={topicSlug('What low GWP means')}">What the bands mean</a>
        </div>
        <div class="pg-grid">
          <div class="pg-cell">
            <h3 class="pg-chart-title">Global: average GWP</h3>
            <p class="pg-chart-sub">Household split ACs, weighted by demand for split units, GWP100 (IPCC AR6)</p>
            <div class="pg-chart" use:chart={gGwpOpt}></div>
            {#if gGwp[0]?.est}<p class="pg-est"><strong>* 2017 is a HEAT estimate.</strong> JRAIA does not separate R-32 from R-410A in that year. We count all units in Japan as R-32 (<a href="https://eta-publications.lbl.gov/sites/default/files/presentation_lbnl-2001047_0.pdf" target="_blank" rel="noopener noreferrer">LBNL</a>: it dominated there) and assume 2.5 million R-32 units elsewhere, because <a href="https://iifiir.org/en/news/latest-trends-in-the-global-r32-market" target="_blank" rel="noopener noreferrer">JARN</a> put all such units ever sold outside Japan at 4 to 5 million. The plausible range is about 1,920 to 2,025; we round to 50.</p>{/if}
          </div>
          <div class="pg-cell">
            <h3 class="pg-chart-title">Global: refrigerant class mix</h3>
            <p class="pg-chart-sub">Household split ACs, share of units by class; legend shows the GWP used</p>
            <div class="pg-chart" use:chart={gMixOpt}></div>
          </div>
          <div class="pg-cell">
            <h3 class="pg-chart-title">Asia: average GWP</h3>
            <p class="pg-chart-sub">China, Japan and rest of Asia, weighted by demand, GWP100 (AR6)</p>
            <div class="pg-chart" use:chart={aGwpOpt}></div>
            {#if aGwp[0]?.est}<p class="pg-est"><strong>* 2017 is a HEAT estimate,</strong> built the same way, with 2 million R-32 units in Asia outside Japan.</p>{/if}
          </div>
          <div class="pg-cell">
            <h3 class="pg-chart-title">Asia: refrigerant class mix</h3>
            <p class="pg-chart-sub">Household split ACs, share of units by class; legend shows the GWP used</p>
            <div class="pg-chart" use:chart={aMixOpt}></div>
          </div>
        </div>
        <details class="pg-regions">
          <summary><i class="fa-solid fa-earth-americas"></i> <span>By region: {shown.map(r => r.label).join(', ')}</span> <i class="fa-solid fa-chevron-down pg-regions-caret"></i></summary>
          <div class="pg-grid">
          {#each shown as r (r.code)}
            <div class="pg-cell">
              <h3 class="pg-chart-title">{r.label}</h3>
              {#if r.flat}
                <p class="pg-flat"><i class="fa-solid fa-circle-check"></i> <span><strong>No change to show.</strong> {r.flatGwp}</span></p>
              {:else}
                <p class="pg-chart-sub">Household split ACs, refrigerant class mix; legend shows the GWP used</p>
                <div class="pg-chart" use:chart={regionMixOpt(r)}></div>
                {#if r.mix.some(x => x.avg_gwp_ar6 != null)}
                  <dl class="pg-gwp-strip">
                    <dt>Average GWP</dt>
                    {#each r.mix as x (x.year)}
                      <dd><span>{x.year}</span>{#if x.avg_gwp_ar6 != null}<i style="background:{gwpBandAr6(Number(x.avg_gwp_ar6)).color}" title="{gwpBandAr6(Number(x.avg_gwp_ar6)).name} GWP"></i>{/if}<b>{fmt(num(x.avg_gwp_ar6))}</b></dd>
                    {/each}
                  </dl>
                {/if}
              {/if}
            </div>
          {/each}
          </div>
        </details>
        <details class="pg-notes-panel">
          <summary><i class="fa-solid fa-circle-info"></i> Colours, and what other sources say about China</summary>
          <div class="pg-notes-body">
            <div>
              <h4>Colours</h4>
              <p>The colours follow the GWP bands explained further down this page, which use the older AR4 values. R-32 is 675 there and counts as medium, so it is shown as medium here too, although its AR6 value is 771.</p>
            </div>
            <div>
              <h4>China: what other sources say</h4>
              <ul>
                {#each CHINA_GWP_CHECK as c}
                  <li><a href={c.url} target="_blank" rel="noopener">{c.src}</a>, {c.scope}: <b>{c.vals}</b></li>
                {/each}
              </ul>
              <p>ChinaIOL may include exports; JRAIA reports the A2L class, not R-32 alone. Further reading: <a href={CHINA_FURTHER.url} target="_blank" rel="noopener">{CHINA_FURTHER.label}</a>.</p>
            </div>
            <div>
              <h4>How we count</h4>
              <p><strong>Global and Asia.</strong> Each region counts by JRAIA's demand for split units in that year (Japan: total demand). Window units are left out; they make up about 84% of North America's household demand. The same {gRegions.length} regions are used in every year.</p>
              <p><strong>Years.</strong> JRAIA published nothing for 2018 to 2020, and its 2025 values are held back. The charts by region start in 2021, because there is no 2017 split by region.</p>
            </div>
          </div>
        </details>
        <ol class="pg-footnotes">
          <li><strong>Source.</strong> JRAIA, <em>Estimates of World Air Conditioner Demand: Inverter rate and Refrigerant use by type</em> (editions 2017, July 2024 and August 2026), split room ACs. These are industry estimates, not government statistics.</li>
          <li><strong>Not world coverage.</strong> {#if coveragePct != null}The {gRegions.length} regions make up about {fmt(coveragePct)}% of JRAIA's world demand for split units. {/if}JRAIA publishes no shares for Africa and Latin America. For Africa, <a href="https://ozone.unep.org/system/files/documents/TEAP-EETF-report-may2021.pdf" target="_blank" rel="noopener noreferrer">UNEP TEAP and CLASP</a> point to a high remaining share of R-22 (10 countries, 2018). For Latin America, see <a href="https://www.clasp.ngo/research/all/environmental-dumping-room-air-conditioners-latin-america-caribbean/" target="_blank" rel="noopener noreferrer">CLASP's 2026 study</a> of 11 countries.</li>
          <li><strong>Average GWP.</strong> JRAIA reports refrigerant classes, not gases. We count A2L as R-32 (771), other HFCs as R-410A (2,256) and HCFCs as R-22 (1,960), using IPCC AR6 GWP100. "Others" (2% or less) are left out.</li>
          <li><strong>Method.</strong> <a href="/methodology/progress">How the numbers are built, with all sources</a>.</li>
        </ol>
        <p class="pg-disclaimer"><i class="fa-solid fa-lock"></i> Internal draft. JRAIA republication terms have not been confirmed; do not publish.</p>
      </div>
{/if}

<style>
  .pg-loading { padding: 40px 64px; color: #475569; }
  /* One topic per section; inside it, small multiples (Global first, then each region), separated by space and thin rules only */
  #topic-inverter, #topic-gwp { scroll-margin-top: 80px; }
  .pg-col-head {
    display: flex; align-items: center; gap: 0.6rem; margin: 0 0 0.75rem; padding-bottom: 0.6rem;
    font-size: clamp(1.6rem, 3vw, 2.2rem); font-weight: 700; letter-spacing: -0.02em; line-height: 1.15;
    color: #0f172a;
  }
  .pg-topic-intro { font-size: 0.95rem; color: #334155; line-height: 1.6; margin: 0 0 1.5rem; }
  /* Two charts per row (Manuel, 18 Dec) */
  .pg-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 2.25rem 0; }
  .pg-cell { min-width: 0; padding: 0 1.75rem; border-left: 1px solid #e2e8f0; }
  .pg-grid > .pg-cell:nth-child(2n + 1) { padding-left: 0; border-left: none; }
  .pg-grid > .pg-cell:nth-child(2n) { padding-right: 0; }
  .pg-chart-title { font-size: 1rem; font-weight: 800; color: #0f172a; margin: 0; letter-spacing: -0.01em; }
  .pg-chart-title::before {
    content: ''; display: block; width: 28px; height: 3px; border-radius: 2px; background: var(--topic, #15803d); margin-bottom: 0.5rem;
  }
  .pg-title-row { display: flex; align-items: flex-end; justify-content: space-between; gap: 0.5rem; flex-wrap: wrap; }
  .pg-switched-badge {
    display: inline-flex; align-items: center; padding: 0.12rem 0.55rem; border-radius: 999px;
    background: #dcfce7; color: #166534; font-size: 0.75rem; font-weight: 700; white-space: nowrap;
  }
  .pg-chart-sub { font-size: 0.75rem; color: #64748b; margin: 0.1rem 0 0.25rem; }
  .pg-scope { display: inline-flex; align-items: center; gap: 0.35rem; margin-right: 0.5rem; padding: 0.15rem 0.6rem; border-radius: 999px; background: color-mix(in srgb, var(--topic) 10%, #fff); color: var(--topic); font-size: 0.75rem; font-weight: 800; letter-spacing: 0.02em; vertical-align: 1px; }
  .pg-explain { display: grid;  align-items: center; margin: 0 0 2rem; padding: 0 0 1.75rem; border-bottom: 1px solid #e2e8f0; }
  .pg-explain-text p { font-size: 0.95rem; color: #1e293b; line-height: 1.65; margin: 0 0 0.6rem; }
  @media (max-width: 900px) { .pg-explain { grid-template-columns: 1fr; } }
  .pg-asia-line { font-size: 1.05rem; color: #1e293b; line-height: 1.55; margin: 0 0 1.5rem; }
  .pg-asia-line strong { color: var(--topic); }
  .pg-est { font-size: 0.85rem; color: #334155; line-height: 1.55; margin: 0.6rem 0 0; }
  .pg-chart { width: 100%; height: 290px; }
  /* The single global chart: taller than the regional charts */
  .pg-chart-headline { height: 360px; }
  .pg-flat { display: flex; gap: 0.6rem; align-items: baseline; font-size: 1rem; color: #1e293b; line-height: 1.6; margin: 0.25rem 0 0; }
  .pg-flat i { color: var(--topic, #15803d); }



  /* ── Region cards ───────────────────────────── */


  .pg-gwp-strip {
    display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.3rem 1rem;
    margin: 0.25rem 0 0; font-size: 0.8rem;
  }
  .pg-gwp-key { display: flex; flex-wrap: wrap; align-items: center; gap: 0.35rem 1.1rem; margin: -0.5rem 0 1.5rem; font-size: 0.8rem; color: #475569; }
  .pg-gwp-key span { display: inline-flex; align-items: center; gap: 0.4rem; }
  .pg-gwp-key a { color: #0369a1; font-weight: 700; text-decoration: none; }
  .pg-gwp-key a:hover { text-decoration: underline; }
  .pg-gwp-key i, .pg-gwp-strip dd i { flex: none; align-self: center; width: 10px; height: 10px; border-radius: 3px; }
  .pg-gwp-strip dt { font-weight: 800; color: #475569; }
  .pg-gwp-strip dd { margin: 0; display: inline-flex; gap: 0.3rem; }
  .pg-gwp-strip dd span { color: #64748b; }
  .pg-gwp-strip dd b { color: #0f172a; font-variant-numeric: tabular-nums; }
  /* Regional charts fold away behind the global ones (Dietram, 21 Dec 2026) */
  .pg-regions { margin-top: 1.5rem; }
  .pg-grid > .pg-cell:only-child { grid-column: 1 / -1; }
  .pg-regions > summary { cursor: pointer; list-style: none; display: flex; align-items: center; gap: 0.6rem; padding: 0.8rem 1rem; border: 1px solid #e2e8f0; border-radius: 10px; background: #f8fafc; font-size: 0.9rem; font-weight: 700; color: #334155; }
  .pg-regions > summary::-webkit-details-marker { display: none; }
  .pg-regions > summary > span { flex: 1; }
  .pg-regions > summary i:first-child { color: var(--topic); }
  .pg-regions > summary:hover { border-color: var(--topic); color: #0f172a; }
  .pg-regions-caret { transition: transform 0.2s ease; }
  .pg-regions[open] .pg-regions-caret { transform: rotate(180deg); }
  .pg-regions[open] > summary { margin-bottom: 1.5rem; }
  .pg-notes-panel { margin-top: 1.75rem; border-top: 1px solid #e2e8f0; padding-top: 0.75rem; }
  .pg-notes-panel summary { cursor: pointer; font-size: 0.85rem; font-weight: 700; color: #475569; list-style: none; }
  .pg-notes-panel summary::-webkit-details-marker { display: none; }
  .pg-notes-panel summary i { color: var(--topic); margin-right: 0.35rem; }
  .pg-notes-panel summary:hover { color: #0f172a; }
  .pg-notes-panel[open] summary { margin-bottom: 0.75rem; }
  .pg-notes-body { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.5rem 2.5rem; font-size: 0.85rem; color: #334155; line-height: 1.6; }
  .pg-notes-body h4 { font-size: 0.82rem; font-weight: 800; color: #0f172a; margin: 0 0 0.3rem; }
  .pg-notes-body p { margin: 0 0 0.9rem; }
  .pg-notes-body ul { margin: 0 0 0.6rem; padding-left: 1.1rem; }
  .pg-notes-body li { margin: 0 0 0.2rem; }
  .pg-notes-body b { color: #0f172a; font-variant-numeric: tabular-nums; }
  .pg-notes-body a { color: #0369a1; text-decoration: none; }
  .pg-notes-body a:hover { text-decoration: underline; }
  @media (max-width: 900px) {
    .pg-notes-body { grid-template-columns: 1fr; }
  }


  /* ── Footnotes: small, under the charts they belong to ── */
  .pg-footnotes { margin: 1.75rem 0 0; padding: 0.9rem 0 0 1.1rem; border-top: 1px solid #e2e8f0; font-size: 0.75rem; color: #475569; line-height: 1.55; }
  .pg-footnotes li { margin: 0 0 0.35rem; }
  .pg-footnotes strong { color: #334155; }
  .pg-footnotes a, .pg-est a { color: #0369a1; }

  .pg-disclaimer { display: flex; align-items: center; gap: 0.4rem; font-size: 0.75rem; color: #64748b; font-style: italic; margin: 0.75rem 0 0; }

  @media (max-width: 1250px) {
    .pg-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .pg-grid > .pg-cell { padding: 0 1.75rem; border-left: 1px solid #e2e8f0; }
    .pg-grid > .pg-cell:nth-child(2n + 1) { padding-left: 0; border-left: none; }
    .pg-grid > .pg-cell:nth-child(2n) { padding-right: 0; }
  }

  @media (max-width: 760px) {
    .pg-grid { grid-template-columns: 1fr; }
    .pg-grid > .pg-cell { padding: 0 !important; border-left: none !important; }
  }

</style>
