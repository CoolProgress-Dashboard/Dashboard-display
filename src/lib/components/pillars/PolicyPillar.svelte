<script lang="ts">
  import { CHART_FONT } from '$lib/components/charts/scenario-lines';
  import PageLanding from '$lib/components/shared/PageLanding.svelte';
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { globalCoolingPledge } from '$lib/data/partner-data';
  import CountryPledgeChart from '$lib/components/charts/CountryPledgeChart.svelte';
  import GcpEmissionsWaterfall from '$lib/components/charts/GcpEmissionsWaterfall.svelte';
  import NcapTable from '$lib/components/charts/NcapTable.svelte';
  import NcapLookup, { ncapCategoryOf, ncapFill, NCAP_COLORS, NCAP_LABELS, isHttpUrl } from '$lib/components/charts/NcapLookup.svelte';

  export let active: boolean = false;
  /** selected country, for the pledge example under the country panel */
  let pledgeCountry: { code: string; name: string; signed: boolean } | null = null;
  export let onPillarInfoClick: (() => void) | null = null;

  // Data props - passed from the parent dashboard page
  export let pledge: any[] = [];
  export let ndcTracker: any[] = [];
  export let ncap: any[] = [];
  export let countries: any[] = [];
  export let kigali: any[] = [];
  export let meps: any[] = [];

  // Counts derived live from the Supabase tables (PO-13); the fallbacks are
  // only shown before data loads. To re-verify against the source websites,
  // run scripts/check_gcp_signatories.mjs and scripts/check_kigali_ratifications.mjs.
  $: kigaliCount = kigali.filter((k: any) => k.kigali_party === 1).length;
  // PO-21: if a table fails to load, show "n/a" instead of a stale hard-coded number
  // Headline = official Cool Coalition total, the same constant as the other pages. The table behind the
  // map can lag behind it (74 of 76 in December 2026), which the regional chart states.
  const gcpDisplay = String(globalCoolingPledge.signatoryCountries);
  $: kigaliDisplay = kigaliCount > 0 ? String(kigaliCount) : 'n/a';
  // Date of the last signatory sync (scripts/check_gcp_signatories.mjs); update it with each re-sync.
  // Canonical (numbers audit fact 16): 76 countries and 291 cities as of 26 Oct 2026.
  const GCP_AS_OF = 'October 2026';
  const GCP_CITIES = 291;
  const GCP_PROGRESS_REPORT_URL = 'https://coolcoalition.org/download/file/0edaf9a8-4d39-4043-8a7d-58104a25bfdf%3Ffilename%3DGlobal%20Cooling%20Pledge%20Progress%20Report%202025_0.pdf';


  // NDC 3.0 figures derived from the CLASP tracker table (PO-15, PO-16, PO-25; facts 21 and 22)
  function ndcShare(rows: any[], type: string, category: string) {
    const sel = rows.filter((n: any) => n.ndc_type === type && n.category === category && n.mention_status !== 'No NDC submitted');
    const total = new Set(sel.map((n: any) => n.country_code).filter(Boolean)).size;
    const mentioned = new Set(sel.filter((n: any) => n.mention_value === 1).map((n: any) => n.country_code).filter(Boolean)).size;
    return { mentioned, total, pct: total ? Math.round((mentioned / total) * 100) : 0 };
  }
  $: ndc30Submitted = new Set(
    ndcTracker.filter((n: any) => n.ndc_type === 'NDC 3.0' && n.mention_status !== 'No NDC submitted').map((n: any) => n.country_code).filter(Boolean)
  ).size;
  $: ndc30Ac = ndcShare(ndcTracker, 'NDC 3.0', 'Air Conditioners');
  $: prevNdcAc = ndcShare(ndcTracker, 'Other', 'Air Conditioners');

  // NCAP counts from the ncap table (PO-26), same categories as the map
  $: ncapAdopted = ncap.filter((n: any) => ncapCategoryOf(n) === 'ncap').length;
  $: ncapDeveloping = ncap.filter((n: any) => ncapCategoryOf(n) === 'development').length;
  $: landingFacts = [
    { value: gcpDisplay, label: `countries have signed the Global Cooling Pledge (${GCP_AS_OF}), up from ${globalCoolingPledge.signatoryCountriesAtLaunch} at the launch in December 2023`, source: 'Cool Coalition', trend: { up: true, good: true } },
    { value: '134', label: 'countries mention cooling in their national climate or energy plans', source: 'UNEP Global Cooling Watch 2025' },
    { value: String(ncapAdopted), label: `countries have a National Cooling Action Plan, and ${ncapDeveloping} more are developing one`, source: 'CoolProgress register, December 2026' },
  ];
  $: ncapEquivalent = ncap.filter((n: any) => ncapCategoryOf(n) === 'equivalent').length;

  // Animated stat cards


  let revealed = false;

  // Exposed apply function, assigned after D3 init so reactive block can call it
  let _applyPolicyCountry: ((code: string | null) => void) | null = null;

  // React to URL country changes (sidebar selection)
  $: {
    const _code = $page?.url?.searchParams?.get('country') ?? null;
    if (_applyPolicyCountry) _applyPolicyCountry(_code);
  }

  onMount(() => {
    // ── Reveal animation ──────────────────────────────────────────────────
    const revealTimer = setTimeout(() => { revealed = true; }, 150);

    // ── Load D3 + TopoJSON from CDN, then boot policy logic ───────────────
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

    let cleanupDone = false;
    const cleanupFns: (() => void)[] = [];

    (async () => {
      await Promise.all(
        ['https://d3js.org/d3.v7.min.js', 'https://d3js.org/topojson.v3.min.js'].map(loadScript)
      );

      const d3 = (window as any).d3;
      const topojson = (window as any).topojson;
      const echarts = await import('echarts');

      if (cleanupDone) return;

      // ── ISO numeric → alpha-3 mapping (same as legacy) ──────────────────
      const countryIdToCode: Record<string, string> = {
        '4':'AFG','8':'ALB','10':'ATA','12':'DZA','16':'ASM','20':'AND','24':'AGO','28':'ATG','31':'AZE',
        '32':'ARG','36':'AUS','40':'AUT','44':'BHS','48':'BHR','50':'BGD','51':'ARM','52':'BRB',
        '56':'BEL','60':'BMU','64':'BTN','68':'BOL','70':'BIH','72':'BWA','76':'BRA','84':'BLZ',
        '90':'SLB','96':'BRN','100':'BGR','104':'MMR','108':'BDI','112':'BLR','116':'KHM',
        '120':'CMR','124':'CAN','132':'CPV','140':'CAF','144':'LKA','148':'TCD','152':'CHL',
        '156':'CHN','158':'TWN','170':'COL','174':'COM','178':'COG','180':'COD','184':'COK',
        '188':'CRI','191':'HRV','192':'CUB','196':'CYP','203':'CZE','204':'BEN','208':'DNK',
        '212':'DMA','214':'DOM','218':'ECU','222':'SLV','226':'GNQ','231':'ETH','232':'ERI',
        '233':'EST','238':'FLK','242':'FJI','246':'FIN','250':'FRA','260':'ATF','262':'DJI',
        '266':'GAB','268':'GEO','270':'GMB','275':'PSE','276':'DEU','288':'GHA','296':'KIR',
        '300':'GRC','304':'GRL','308':'GRD','320':'GTM','324':'GIN','328':'GUY','332':'HTI',
        '340':'HND','348':'HUN','352':'ISL','356':'IND','360':'IDN','364':'IRN','368':'IRQ',
        '372':'IRL','376':'ISR','380':'ITA','384':'CIV','388':'JAM','392':'JPN','398':'KAZ',
        '400':'JOR','404':'KEN','408':'PRK','410':'KOR','414':'KWT','417':'KGZ','418':'LAO',
        '422':'LBN','426':'LSO','428':'LVA','430':'LBR','434':'LBY','440':'LTU','442':'LUX',
        '450':'MDG','454':'MWI','458':'MYS','462':'MDV','466':'MLI','470':'MLT','478':'MRT',
        '480':'MUS','484':'MEX','496':'MNG','498':'MDA','499':'MNE','504':'MAR','508':'MOZ',
        '512':'OMN','516':'NAM','520':'NRU','524':'NPL','528':'NLD','540':'NCL','548':'VUT',
        '554':'NZL','558':'NIC','562':'NER','566':'NGA','570':'NIU','578':'NOR','583':'FSM',
        '584':'MHL','585':'PLW','586':'PAK','591':'PAN','598':'PNG','600':'PRY','604':'PER',
        '608':'PHL','616':'POL','620':'PRT','624':'GNB','626':'TLS','630':'USA','634':'QAT',
        '642':'ROU','643':'RUS','646':'RWA','659':'KNA','662':'LCA','670':'VCT','678':'STP',
        '682':'SAU','686':'SEN','688':'SRB','690':'SYC','694':'SLE','702':'SGP','703':'SVK',
        '704':'VNM','705':'SVN','706':'SOM','710':'ZAF','716':'ZWE','724':'ESP','728':'SSD',
        '729':'SDN','732':'ESH','740':'SUR','748':'SWZ','752':'SWE','756':'CHE','760':'SYR',
        '762':'TJK','764':'THA','768':'TGO','776':'TON','780':'TTO','784':'ARE','788':'TUN',
        '792':'TUR','795':'TKM','798':'TUV','800':'UGA','804':'UKR','807':'MKD','818':'EGY',
        '826':'GBR','834':'TZA','840':'USA','854':'BFA','858':'URY','860':'UZB','862':'VEN',
        '882':'WSM','887':'YEM','894':'ZMB'
      };

      function normalizeId(id: string | number | null | undefined): string {
        if (id === undefined || id === null) return '';
        const num = parseInt(String(id), 10);
        if (isNaN(num)) return String(id);
        return String(num);
      }

      // Territories that are not independent UNFCCC parties.
      // On GCP/NCAP/Kigali maps they inherit the parent country's data.
      const territoryParentForGcpNcap: Record<string, string> = { 'GRL': 'DNK' };

      // ── Filter state ─────────────────────────────────────────────────────
      let policyMapType = 'gcp';
      let selectedRegion = '';
      let selectedPolicyCountry: string | null = null;

      // ── Tooltip (scoped to policy section) ───────────────────────────────
      const tooltip = document.getElementById('tooltip') as HTMLElement;

      // ── ECharts registry ─────────────────────────────────────────────────
      const charts: Record<string, any> = {};
      const chartObservers: Map<string, ResizeObserver> = new Map();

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

        if (needsInit) {
          const section = el.closest('.view-section') as HTMLElement | null;
          const sectionActive = section?.classList.contains('active');
          if (sectionActive) {
            el.style.width = '';
            if (!el.style.height) el.style.height = el.style.minHeight || '280px';
            void el.offsetWidth;
            charts[id] = echarts.init(el);
          } else {
            let w = 0;
            let h = el.clientHeight || el.offsetHeight || 0;
            if (section) w = section.clientWidth - 80;
            if (w < 50) w = 600;
            if (h < 50) h = parseInt(el.style.minHeight) || 280;
            charts[id] = echarts.init(el, null, { width: Math.floor(w), height: Math.floor(h) });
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

      function forceResizePolicyCharts() {
        const section = document.getElementById('view-policy');
        if (!section) return;
        const surfaces = section.querySelectorAll<HTMLElement>('.chart-surface');
        surfaces.forEach(el => {
          const chartId = el.id;
          if (!chartId || !charts[chartId]) return;
          const w = el.clientWidth;
          const h = el.clientHeight || parseInt(el.style.minHeight) || 280;
          if (w > 10) charts[chartId].resize({ width: w, height: h });
        });
      }

      function disposeChartContainer(container: HTMLElement) {
        container.querySelectorAll<HTMLElement>('.chart-surface').forEach(el => {
          if (el.id && charts[el.id]) {
            const existingChart = echarts.getInstanceByDom(el);
            if (existingChart) existingChart.dispose();
            if (chartObservers.has(el.id)) {
              chartObservers.get(el.id)!.disconnect();
              chartObservers.delete(el.id);
            }
            delete charts[el.id];
          }
        });
      }

      // ── Helpers ──────────────────────────────────────────────────────────
      const escHtml = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, ch => (
        { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as Record<string, string>
      )[ch]);

      // ── Map SVG handle ───────────────────────────────────────────────────
      let ndcMapSvg: any;

      // ── D3 Mouse Handlers ────────────────────────────────────────────────
      function handleOut() {
        if (tooltip) tooltip.style.opacity = '0';
      }

      function handlePolicyHover(event: MouseEvent, d: any) {
        const rawCode = countryIdToCode[normalizeId(d.id)];
        if (!tooltip) return;
        if (!rawCode) { tooltip.style.opacity = '0'; return; }

        // Antarctica: no data on all maps
        if (rawCode === 'ATA') {
          tooltip.innerHTML = `<strong>Antarctica</strong><br><em>No data</em>`;
          tooltip.style.opacity = '1';
          tooltip.style.left = (event.pageX + 10) + 'px';
          tooltip.style.top = (event.pageY + 10) + 'px';
          return;
        }

        // Resolve territory to parent country for data lookups
        const code = territoryParentForGcpNcap[rawCode] ?? rawCode;
        const isTerritory = rawCode !== code;

        const country = countries.find((c: any) => c.country_code === code);
        const countryName = isTerritory ? `Greenland (Denmark)` : (country?.country_name || code);
        const region = country?.region || 'N/A';

        if (policyMapType === 'gcp') {
          const pledgeRec = pledge.find((p: any) => p.country_code === code);
          const statusColor = pledgeRec?.signatory === 1 ? '#6BADA0' : '#94a3b8';
          const statusText = pledgeRec?.signatory === 1 ? 'Signatory' : pledge.length ? 'Non-Signatory' : 'No data (pledge data failed to load)';
          tooltip.innerHTML = `
            <strong>${countryName}</strong><br>
            <span style="color: var(--text-secondary, #94a3b8)">Global Cooling Pledge</span><br>
            Status: <span style="color: ${statusColor}">${statusText}</span><br>
            Region: ${region}
          `;
        } else {
          // NCAP (PO-27: NCAP, in development, equivalent plan, or none)
          const ncapRecord = ncap.find((n: any) => n.country_code === code);
          const cat = ncapCategoryOf(ncapRecord);
          const fill = ncapFill(ncapRecord);
          const statusText = cat ? NCAP_LABELS[cat] : 'No NCAP or equivalent plan on record';
          const statusColor = fill === NCAP_COLORS.none ? '#94a3b8' : fill;
          tooltip.innerHTML = `
            <strong>${countryName}</strong><br>
            <span style="color: var(--text-secondary, #94a3b8)">National cooling plans</span><br>
            Status: <span style="color: ${statusColor}">${statusText}</span><br>
            ${ncapRecord?.plan_name ? 'Plan: ' + escHtml(ncapRecord.plan_name) + '<br>' : ''}
            ${ncapRecord?.year ? 'Year: ' + ncapRecord.year + '<br>' : ''}
            Region: ${region}
          `;
        }

        tooltip.style.opacity = '1';
        tooltip.style.left = (event.pageX + 10) + 'px';
        tooltip.style.top = (event.pageY + 10) + 'px';
      }

      function handlePolicyClick(_event: MouseEvent, d: any) {
        const rawCode = countryIdToCode[normalizeId(d.id)];
        // Antarctica is not clickable
        if (!rawCode || rawCode === 'ATA') return;
        // Resolve territory to parent (Greenland → Denmark on GCP/NCAP/Kigali)
        const code = territoryParentForGcpNcap[rawCode] ?? rawCode;
        const country = countries.find((c: any) => c.country_code === code);
        if (!country) return;
        selectedPolicyCountry = code;

        // Highlight the selected country on this map
        ndcMapSvg.selectAll('.ndc-path')
          .attr('stroke', function(this: any) {
            const pathCode = d3.select(this).attr('data-code');
            return pathCode === code ? '#0f172a' : '#cbd5e1';
          })
          .attr('stroke-width', function(this: any) {
            const pathCode = d3.select(this).attr('data-code');
            return pathCode === code ? 2 : 0.5;
          });

        // Update country detail panel
        updatePolicyCountryDetail(code);

        // Update the viewing badge
        const viewingEl = document.getElementById('policy-viewing');
        if (viewingEl) viewingEl.textContent = country.country_name || code;

        // Sync to URL so sidebar dropdown updates
        if (typeof (window as any).__dashboardSetCountry === 'function') {
          (window as any).__dashboardSetCountry(code);
        }
      }

      // ── Country detail panel ─────────────────────────────────────────────
      function showGlobalPolicyDetail() {
        pledgeCountry = null;
        const container = document.querySelector('#policy-country-detail .country-detail') as HTMLElement;
        if (!container) return;
        container.innerHTML = `
          <div class="country-placeholder" style="text-align: center; padding: 2rem; color: #64748b;">
            <i class="fa-solid fa-map-location-dot" style="font-size: 2rem; color: #0369a1; margin-bottom: 0.75rem; display: block;"></i>
            <h4 style="color: #0369a1; margin-bottom: 0.5rem;">Select a Country</h4>
            <p style="font-size: 0.85rem;">Click a country on the map, or choose it under "Country Selected" in the menu, to see whether it has signed the pledge, whether it has a cooling plan, and what the pledge's 68% would mean there.</p>
          </div>
        `;
      }

      function updatePolicyCountryDetail(code: string) {
        const container = document.querySelector('#policy-country-detail .country-detail') as HTMLElement;
        if (!container) return;

        const country = countries.find((c: any) => c.country_code === code);
        if (!country) {
          pledgeCountry = null;
          container.innerHTML = `<p style="color:#94a3b8; font-size:0.85rem;">No data available for ${code}</p>`;
          return;
        }

        const pledgeRec = pledge.find((p: any) => p.country_code === code);
        const ncapRec = ncap.find((n: any) => n.country_code === code);
        const ncapCat = ncapCategoryOf(ncapRec);
        const hasNcap = ncapCat === 'ncap' || ncapCat === 'development' || ncapCat === 'equivalent';
        const ncapIconColor = hasNcap ? ncapFill(ncapRec) : '#94a3b8';

        const hasGCP = pledgeRec && pledgeRec.signatory === 1;
        pledgeCountry = { code, name: country.country_name || code, signed: !!hasGCP };
        const ncapYear = ncapRec?.year ? ` (${ncapRec.year})` : '';
        const ncapText = ncapCat === 'ncap' ? 'Adopted' + ncapYear
          : ncapCat === 'development' ? 'In development'
          : ncapCat === 'equivalent' ? 'Equivalent plan' + ncapYear
          : ncapCat === 'integrated' ? 'Covered in broader strategies'
          : ncapCat === 'unconfirmed' ? 'Status to be confirmed'
          : 'No plan on record';
        const ncapDocLink = isHttpUrl(ncapRec?.document_url)
          ? `<a href="${escHtml(ncapRec.document_url)}" target="_blank" rel="noopener noreferrer" style="color:#5A8FC2;text-decoration:none;"><i class="fa-solid fa-file-pdf" style="font-size:0.75rem;"></i> Plan document</a>`
          : '';


        container.innerHTML = `
          <div style="background: #0369a1; color: #fff; border-radius: 0; padding: 0.5rem 0.75rem; margin-bottom: 0.5rem; display: flex; align-items: center; gap: 0.5rem; font-size: 0.8rem; font-weight: 700;">
            <i class="fa-solid fa-location-dot" style="font-size: 0.9rem;"></i>
            ${country.country_name || code}
          </div>
          <div class="pc-boxes" style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.75rem; margin-bottom: 0.6rem;">
            <div class="policy-status-box pc-gcp" style="display:flex;flex-direction:column;align-items:center;text-align:center;gap:0.25rem;padding:0.5rem 0;border:none;border-top:1px solid rgba(0,0,0,0.06);background:transparent;">
              <i class="fa-solid fa-handshake" style="color: ${hasGCP ? '#6BADA0' : '#94a3b8'}; font-size: 1.5rem;"></i>
              <div style="font-weight: 700; color: ${hasGCP ? '#4A9088' : '#64748b'};">GCP</div>
              <div style="font-size: 0.75rem; color: #64748b;">${hasGCP ? 'Signatory' : 'Not signed'}</div>
            </div>
            <div class="policy-status-box pc-ncap" style="display:flex;flex-direction:column;align-items:center;text-align:center;gap:0.25rem;padding:0.5rem 0;border:none;border-top:1px solid rgba(0,0,0,0.06);background:transparent;">
              <i class="fa-solid fa-file-shield" style="color: ${ncapIconColor}; font-size: 1.5rem;"></i>
              <div style="font-weight: 700; color: ${hasNcap ? '#3B5A8B' : '#94a3b8'};">${ncapCat === 'equivalent' ? 'Cooling plan' : 'NCAP'}</div>
              <div style="font-size: 0.75rem; color: #64748b;">${ncapText}</div>
            </div>
          </div>
          <div style="font-size: 0.75rem; color: #94a3b8; display: flex; justify-content: flex-end; gap: 0.75rem;">
            ${ncapDocLink}
            <a href="https://www.coolcoalition.org" target="_blank" rel="noopener noreferrer" style="color:#5A8FC2;text-decoration:none;"><i class="fa-solid fa-arrow-up-right-from-square" style="font-size:0.75rem;"></i> Cool Coalition</a>
          </div>
        `;
      }

      // ── Legend ────────────────────────────────────────────────────────────
      function updatePolicyLegend(mapType: string) {
        const legendEl = document.getElementById('ndc-legend');
        if (!legendEl) return;

        if (mapType === 'gcp') {
          legendEl.innerHTML = `
            <div class="legend-item"><div class="legend-color" style="background:#6BADA0"></div>Signatory</div>
            <div class="legend-item"><div class="legend-color" style="background:#e5e7eb;border:1px solid #cbd5e1;"></div>Non-Signatory</div>
            <div class="legend-item"><div class="legend-color" style="background:#E5E1D8"></div>No Data</div>
          `;
        } else if (mapType === 'NCAP') {
          // PO-27: counts are live from the `ncap` table; a count is shown only
          // when it is above zero (equivalent plans arrive with the PO-26 data).
          const countOf = (cat: string) => ncap.filter((n: any) => ncapCategoryOf(n) === cat).length;
          const withCount = (label: string, n: number) => n > 0 ? `${label} (${n})` : label;
          legendEl.innerHTML = `
            <div class="legend-item"><div class="legend-color" style="background:${NCAP_COLORS.ncap}"></div>${withCount('National Cooling Action Plan', countOf('ncap'))}</div>
            <div class="legend-item"><div class="legend-color" style="background:${NCAP_COLORS.development}"></div>${withCount('NCAP in development', countOf('development'))}</div>
            <div class="legend-item"><div class="legend-color" style="background:${NCAP_COLORS.equivalent}"></div>${withCount('Equivalent cooling plan', countOf('equivalent'))}</div>
            <div class="legend-item"><div class="legend-color" style="background:${NCAP_COLORS.none};border:1px solid #cbd5e1;"></div>No plan on record</div>
          `;
        }

        // Explanation of NCAP vs equivalent plan, shown only on the NCAP tab
        const ncapNote = document.getElementById('ncap-legend-note');
        if (ncapNote) ncapNote.style.display = mapType === 'NCAP' ? 'block' : 'none';
      }


      // ── Map update ────────────────────────────────────────────────────────
      function updatePolicyMap(mapType: string) {
        policyMapType = mapType;
        if (!ndcMapSvg) return;

        // Transition fill colors only; stroke is handled separately so highlights aren't lost
        ndcMapSvg.selectAll('.ndc-path')
          .transition()
          .duration(300)
          .attr('fill', function(this: any) {
            const rawCode = d3.select(this).attr('data-code');
            if (!rawCode || rawCode === 'ATA') return '#E5E1D8';
            // Greenland inherits Denmark
            const code = territoryParentForGcpNcap[rawCode] ?? rawCode;

            const country = countries.find((c: any) => c.country_code === code);
            if (selectedRegion && country?.region !== selectedRegion) return '#E5E1D8';

            if (mapType === 'gcp') {
              const pledgeRec = pledge.find((p: any) => p.country_code === code);
              if (!pledgeRec) return pledge.length ? '#e5e7eb' : '#E5E1D8';
              return pledgeRec.signatory === 1 ? '#6BADA0' : '#e5e7eb';
            } else if (mapType === 'NCAP') {
              // Colour by plan category (PO-27). Brazil no longer needs a
              // hard-coded override: its row says "Under development".
              return ncapFill(ncap.find((n: any) => n.country_code === code));
            }
            return '#E5E1D8';
          });

        // Apply stroke synchronously (not inside transition) so the selected-country
        // highlight is never interpolated away during a fill-colour tab switch
        const _sel = selectedPolicyCountry;
        ndcMapSvg.selectAll('.ndc-path')
          .attr('stroke', function(this: any) {
            return d3.select(this).attr('data-code') === _sel ? '#0f172a' : '#cbd5e1';
          })
          .attr('stroke-width', function(this: any) {
            return d3.select(this).attr('data-code') === _sel ? 2 : 0.5;
          });

        updatePolicyLegend(mapType);
      }

      function renderGCPProgressCharts() {
        // GCP Signatories by Region
        const gcpRegions = [...new Set(countries.map((c: any) => c.region).filter(Boolean))] as string[];
        const gcpByRegion = gcpRegions.map(region => {
          const regionCodes = countries.filter((c: any) => c.region === region).map((c: any) => c.country_code);
          const signatories = pledge.filter((p: any) => regionCodes.includes(p.country_code) && p.signatory === 1).length;
          return { region, signatories };
        }).filter(r => r.signatories > 0).sort((a, b) => b.signatories - a.signatories);

        setChart('chart-gcp-by-region', {
          textStyle: { fontFamily: CHART_FONT },
          tooltip: {
            trigger: 'axis',
            axisPointer: { type: 'shadow' },
            formatter: function(params: any) {
              const region = params[0].name;
              return `<strong>${region}</strong><br/>${params[0].marker} Signatories: <strong>${params[0].value}</strong>`;
            }
          },
          legend: { show: false },
          grid: { left: 0, right: 48, bottom: 4, top: 4, containLabel: true },
          xAxis: { type: 'value', show: false }, // each bar carries its number
          yAxis: {
            type: 'category',
            inverse: true, // largest region first
            data: gcpByRegion.map(r => r.region),
            axisLabel: { color: '#0f172a', fontSize: 14, fontWeight: 600 },
            axisLine: { show: false },
            axisTick: { show: false }
          },
          series: [
            {
              name: 'Signatories',
              type: 'bar',
              data: gcpByRegion.map(r => r.signatories),
              barWidth: '62%',
              itemStyle: { color: '#4A9088', borderRadius: [0, 6, 6, 0] },
              label: { show: true, position: 'right', color: '#0f172a', fontSize: 18, fontWeight: 800, formatter: (p: any) => String(p.value) }
            }
          ]
        });

      }

      // ── Dynamic chart container builder ───────────────────────────────────
      function updatePolicyChartsForMapType(mapType: string) {
        const container = document.getElementById('policy-charts-container');
        if (!container) return;

        // Dispose any existing ECharts instances in the container
        disposeChartContainer(container);
        container.innerHTML = '';

        if (mapType === 'gcp') {
          const gcpSignatoryCount = pledge.filter((p: any) => p.signatory === 1).length;
          container.innerHTML = `
            <div class="policy-charts-flat">
              <div class="policy-chart-item" style="grid-column: 1 / -1;">
                <p class="p-chart-eyebrow">By Region</p>
                <h3 class="p-chart-title">Global Cooling Pledge signatories by region</h3>
                <p class="p-chart-subtitle">${gcpDisplay} countries have signed the Global Cooling Pledge since its launch at COP28 (December 2023). Cool Coalition, ${GCP_AS_OF}.${gcpSignatoryCount > 0 && gcpSignatoryCount < globalCoolingPledge.signatoryCountries ? ` The map and this chart show the ${gcpSignatoryCount} countries in our country list so far.` : ''}</p>
                <div id="chart-gcp-by-region" class="chart-surface" style="width:100%;height:320px;min-height:320px;"></div>
              </div>
            </div>
          `;
          requestAnimationFrame(() => {
            renderGCPProgressCharts();
            requestAnimationFrame(forceResizePolicyCharts);
          });

        } else if (mapType === 'NCAP') {
          const ncapCprBox = `
            <div style="padding:1.1rem 1.4rem;background:#f0f7ff;border-top:3px solid #0369a1;border-bottom:1px solid #bae0ff;margin-bottom:0.5rem;">
              <a href="https://www.climatepolicyradar.org/" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-bottom:0.65rem;">
                <img src="/images/cpr-logo-dark.png" alt="Climate Policy Radar" style="height:16px;width:auto;object-fit:contain;" />
              </a>
              <div style="font-size:0.9rem;font-weight:800;color:#0f172a;margin-bottom:0.3rem;letter-spacing:-0.01em;">NCAP data: Climate Policy Radar</div>
              <p style="font-size:0.81rem;color:#334155;line-height:1.65;margin:0 0 0.6rem;">
                The National Cooling Action Plan data shown in the map above is tracked with the help of Climate Policy Radar, a tool that indexes national climate laws, policies, NDCs and sectoral action plans worldwide.
              </p>
              <div style="display:flex;flex-wrap:wrap;gap:0.6rem;align-items:center;">
                <a href="https://app.climatepolicyradar.org/search?q=national%20cooling%20action%20plan" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;gap:0.35rem;background:#0369a1;color:#fff;font-size:0.75rem;font-weight:700;padding:0.38rem 0.9rem;border-radius:3px;text-decoration:none;">
                  <i class="fa-solid fa-magnifying-glass" style="font-size:0.75rem;"></i> Search NCAPs
                </a>
                <a href="https://www.climatepolicyradar.org/" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;gap:0.3rem;color:#0369a1;font-size:0.75rem;font-weight:600;text-decoration:none;border-bottom:1px solid rgba(3,105,161,0.3);padding-bottom:1px;">
                  <i class="fa-solid fa-arrow-up-right-from-square" style="font-size:0.75rem;"></i> More about Climate Policy Radar
                </a>
              </div>
            </div>
          `;
          container.innerHTML = ncapCprBox + `
            <div class="policy-charts-flat" style="padding-top:0;">
              <div class="policy-chart-item" style="grid-column: 1 / -1;">
                <p class="p-chart-eyebrow">Global North</p>
                <h3 class="p-chart-title">Equivalent Policies in High-Income Countries</h3>
                <p class="p-chart-subtitle">High-income countries mostly address cooling through sector-specific regulations rather than dedicated NCAPs. National plans that explicitly cover cooling under another name are shown in blue on the map.</p>
                <div style="display:flex;flex-direction:column;gap:0;padding:0.25rem 0 0;">
                  <div style="padding:0.9rem 0;border-bottom:1px solid rgba(0,0,0,0.06);">
                    <div style="font-size:0.75rem;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:#64748b;margin-bottom:0.4rem;">United States</div>
                    <div style="font-size:0.8rem;color:#475569;line-height:1.65;">
                      <a href="https://www.epa.gov/hfcs/background-hfcs-and-aim-act" style="color:#1e293b;text-decoration:none;border-bottom:1px solid rgba(3,105,161,0.3);" target="_blank" rel="noopener noreferrer"><strong>AIM Act (2020)</strong></a>: 85% HFC phasedown by 2036, implementing Kigali commitments.<br>
                      <a href="https://www.energy.gov/cmei/buildings/appliance-and-equipment-standards-program" style="color:#1e293b;text-decoration:none;border-bottom:1px solid rgba(3,105,161,0.3);" target="_blank" rel="noopener noreferrer"><strong>DOE Appliance Standards</strong></a>: mandatory MEPS for AC and refrigeration.<br>
                      <a href="https://www.irs.gov/credits-deductions/energy-efficient-home-improvement-credit" style="color:#1e293b;text-decoration:none;border-bottom:1px solid rgba(3,105,161,0.3);" target="_blank" rel="noopener noreferrer"><strong>IRA (2022)</strong></a>: tax credits for efficient heat pumps and cooling appliances.
                    </div>
                  </div>
                  <div style="padding:0.9rem 0;border-bottom:1px solid rgba(0,0,0,0.06);">
                    <div style="font-size:0.75rem;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:#64748b;margin-bottom:0.4rem;">European Union</div>
                    <div style="font-size:0.8rem;color:#475569;line-height:1.65;">
                      <a href="https://eur-lex.europa.eu/eli/reg/2024/573/oj" style="color:#1e293b;text-decoration:none;border-bottom:1px solid rgba(3,105,161,0.3);" target="_blank" rel="noopener noreferrer"><strong>F-Gas Regulation (2024)</strong></a>: HFC phasedown ahead of Kigali schedule; ban on high-GWP refrigerants.<br>
                      <a href="https://energy-efficient-products.ec.europa.eu/ecodesign-and-energy-label_en" style="color:#1e293b;text-decoration:none;border-bottom:1px solid rgba(3,105,161,0.3);" target="_blank" rel="noopener noreferrer"><strong>Ecodesign Regulation</strong></a>: mandatory efficiency standards for cooling equipment.<br>
                      <a href="https://eur-lex.europa.eu/eli/dir/2024/1275/oj" style="color:#1e293b;text-decoration:none;border-bottom:1px solid rgba(3,105,161,0.3);" target="_blank" rel="noopener noreferrer"><strong>EPBD (2024)</strong></a>: near-zero energy requirements for buildings including cooling demand limits.
                    </div>
                  </div>
                  <div style="padding:0.9rem 0;">
                    <div style="font-size:0.75rem;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:#64748b;margin-bottom:0.4rem;">Japan</div>
                    <div style="font-size:0.8rem;color:#475569;line-height:1.65;">
                      <a href="https://www.eccj.or.jp/top_runner/" style="color:#1e293b;text-decoration:none;border-bottom:1px solid rgba(3,105,161,0.3);" target="_blank" rel="noopener noreferrer"><strong>Top Runner Program</strong></a>: among the world's most advanced MEPS; the best-performing products set the future standard.<br>
                      <strong style="color:#1e293b;">Fluorocarbon Emissions Control Act</strong>: mandatory refrigerant recovery and lifecycle management.<br>
                      <strong style="color:#1e293b;">Building Energy Efficiency Act</strong>: energy performance standards covering cooling systems.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          `;
          requestAnimationFrame(forceResizePolicyCharts);
        }
      }

      // ── initNDCMap ────────────────────────────────────────────────────────
      async function initNDCMap() {
        const container = document.getElementById('ndc-map-container');
        if (!container) return;

        // Clear any existing SVG to prevent duplicates on hot reload
        d3.select('#ndc-map-container').selectAll('svg').remove();

        const width = container.clientWidth || 800;
        const height = container.clientHeight || 400;

        ndcMapSvg = d3.select('#ndc-map-container')
          .append('svg')
          .attr('width', '100%')
          .attr('height', '100%')
          .attr('viewBox', `0 0 ${width} ${height}`)
          .attr('preserveAspectRatio', 'xMidYMid meet');

        const projection = d3.geoNaturalEarth1()
          .scale(width / 6)
          .translate([width / 2, height / 1.8]);

        const path = d3.geoPath().projection(projection);

        // Ocean click handler – deselect country and return to global view
        ndcMapSvg.append('rect')
          .attr('width', width)
          .attr('height', height)
          .attr('fill', 'transparent')
          .style('cursor', 'pointer')
          .on('click', () => {
            selectedPolicyCountry = null;
            ndcMapSvg.selectAll('.ndc-path')
              .attr('stroke', '#cbd5e1')
              .attr('stroke-width', 0.5);
            const viewingEl = document.getElementById('policy-viewing');
            if (viewingEl) viewingEl.textContent = 'Global';
            showGlobalPolicyDetail();
            if (typeof (window as any).__dashboardClearCountry === 'function') {
              (window as any).__dashboardClearCountry();
            }
          });

        try {
          const world = await d3.json('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json');
          const worldCountries = topojson.feature(world, world.objects.countries);

          ndcMapSvg.selectAll('path')
            .data(worldCountries.features)
            .enter()
            .append('path')
            .attr('d', path)
            .attr('class', 'country-path ndc-path')
            .attr('data-code', (d: any) => countryIdToCode[normalizeId(d.id)] || '')
            .attr('stroke', '#cbd5e1')
            .attr('stroke-width', 0.5)
            .attr('fill', (d: any) => {
              const rawCode = countryIdToCode[normalizeId(d.id)];
              if (!rawCode || rawCode === 'ATA') return '#E5E1D8';
              const code = territoryParentForGcpNcap[rawCode] ?? rawCode;
              const country = countries.find((c: any) => c.country_code === code);
              if (selectedRegion && country?.region !== selectedRegion) return '#E5E1D8';
              // Initialize with GCP view (first active tab)
              const pledgeRec = pledge.find((p: any) => p.country_code === code);
              if (!pledgeRec) return pledge.length ? '#e5e7eb' : '#E5E1D8';
              return pledgeRec.signatory === 1 ? '#6BADA0' : '#e5e7eb';
            })
            .on('mouseover', handlePolicyHover)
            .on('mouseout', handleOut)
            .on('click', handlePolicyClick);

          // Initialize with GCP legend and progress
          updatePolicyLegend('gcp');
        } catch (error) {
          console.error('Policy map error:', error);
          // PO-21: say so instead of leaving an empty box when the map CDN fails
          container.innerHTML = '<p class="chart-hint" style="padding:2rem;text-align:center;">The map could not be loaded. Please refresh the page to try again.</p>';
        }
      }

      // ── initNDCCharts (GCP charts by default) ──────────────────
      function initNDCCharts() {
        // Start with GCP charts (default active tab)
        updatePolicyChartsForMapType('gcp');
      }

      // ── Window resize handler ─────────────────────────────────────────────
      const onWindowResize = () => {
        requestAnimationFrame(forceResizePolicyCharts);
      };
      window.addEventListener('resize', onWindowResize);
      cleanupFns.push(() => window.removeEventListener('resize', onWindowResize));

      // ── ResizeObserver on the policy section ──────────────────────────────
      const policySection = document.getElementById('view-policy');
      let sectionObserver: ResizeObserver | null = null;
      if (policySection) {
        sectionObserver = new ResizeObserver(entries => {
          for (const entry of entries) {
            if (entry.contentRect.width > 0) {
              requestAnimationFrame(forceResizePolicyCharts);
            }
          }
        });
        sectionObserver.observe(policySection);
        cleanupFns.push(() => sectionObserver?.disconnect());
      }

      // ── Tab panels: each map tab shows only its own information under the map ──
      // Pledge tab: no NCAP search; NCAP tab: no pledge box or pledge chart.
      // Direct style changes, because these clicks run outside Svelte's reactivity.
      function setPolicyTabPanels(mapType: string) {
        const isNcap = mapType === 'NCAP';
        const lookup = document.getElementById('policy-ncap-lookup');
        const pledgeChart = document.getElementById('policy-pledge-chart');
        const detail = document.getElementById('policy-country-detail');
        if (lookup) lookup.style.display = isNcap ? '' : 'none';
        if (pledgeChart) pledgeChart.style.display = isNcap ? 'none' : '';
        if (detail) detail.dataset.mode = isNcap ? 'ncap' : 'gcp';
      }

      // ── Event handlers: policy map tabs ───────────────────────────────────
      const policyTabHandlers: Array<{ btn: HTMLButtonElement; handler: () => void }> = [];
      document.querySelectorAll<HTMLButtonElement>('.policy-map-tab').forEach(btn => {
        const handler = () => {
          document.querySelectorAll('.policy-map-tab').forEach(b => { b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
          btn.classList.add('active');
          btn.setAttribute('aria-pressed', 'true');
          const mapType = btn.dataset.map ?? 'gcp';
          updatePolicyMap(mapType);
          setPolicyTabPanels(mapType);

          updatePolicyChartsForMapType(mapType);
        };
        btn.addEventListener('click', handler);
        policyTabHandlers.push({ btn, handler });
      });
      cleanupFns.push(() => {
        policyTabHandlers.forEach(({ btn, handler }) => btn.removeEventListener('click', handler));
      });

      // ── Bootstrap ─────────────────────────────────────────────────────────
      try { await initNDCMap(); } catch (e) { console.error('PolicyPillar initNDCMap error:', e); }
      try { initNDCCharts(); } catch (e) { console.error('PolicyPillar initNDCCharts error:', e); }
      try { showGlobalPolicyDetail(); } catch (e) { console.error('PolicyPillar showGlobalPolicyDetail error:', e); }

      // Expose country-apply function for reactive URL sync
      function applyPolicyCountry(code: string | null) {
        if (!code) {
          selectedPolicyCountry = null;
          // Reset all map highlights
          if (ndcMapSvg) ndcMapSvg.selectAll('.ndc-path').attr('stroke', '#cbd5e1').attr('stroke-width', 0.5);
          const viewingEl = document.getElementById('policy-viewing');
          if (viewingEl) viewingEl.textContent = 'Global';
          showGlobalPolicyDetail();
          return;
        }
        const country = countries.find((c: any) => c.country_code === code);
        if (!country) return;
        selectedPolicyCountry = code;
        // Highlight on active map
        if (ndcMapSvg) {
          ndcMapSvg.selectAll('.ndc-path')
            .attr('stroke', function(this: any) { return d3.select(this).attr('data-code') === code ? '#0f172a' : '#cbd5e1'; })
            .attr('stroke-width', function(this: any) { return d3.select(this).attr('data-code') === code ? 2 : 0.5; });
        }
        updatePolicyCountryDetail(code);
        const viewingEl = document.getElementById('policy-viewing');
        if (viewingEl) viewingEl.textContent = country.country_name || code;
      }
      _applyPolicyCountry = applyPolicyCountry;

      // Apply country from URL on initial load
      const _initialPolicyCountry = new URLSearchParams(window.location.search).get('country');
      if (_initialPolicyCountry) applyPolicyCountry(_initialPolicyCountry);

    })();

    // ── Cleanup ──────────────────────────────────────────────────────────────
    return () => {
      cleanupDone = true;
      clearTimeout(revealTimer);
      cleanupFns.forEach(fn => fn());
    };
  });
</script>

<section id="view-policy" class="view-section" class:active>
  <div class="pillar-stack">
    <PageLanding view="policy" facts={landingFacts} />

    <!-- THE GOAL -->

    <div class="chapter-card" class:revealed>
      <h2 class="ns-title" data-topic="The goal">The Global Cooling Pledge asks for 68% lower emissions by 2050.</h2>
      <p class="ns-body">Cooling caused about 4.1 Gt CO₂e in 2022. Policies already in place would still let this grow to 6.1 Gt by 2050. The best cooling measures bring it down to 2.4 Gt. Clean electricity, together with a further cut in refrigerant emissions, brings it to 0.2 Gt. The pledge target is at most 1.3 Gt, so cooling measures alone are not enough.</p>
      <GcpEmissionsWaterfall />
      <details class="page-fold">
        <summary>What the signatories commit to</summary>
        <div>
      <div class="pledge-featured">
        <div class="pledge-featured-header">
          <div class="pledge-featured-icon"><i class="fa-solid fa-handshake-angle"></i></div>
          <div class="pledge-featured-meta">
            <strong>The Global Cooling Pledge</strong>
            <div class="pledge-featured-stats">
              <span><i class="fa-solid fa-flag" style="margin-right:0.35rem;opacity:0.7;"></i>{gcpDisplay} countries</span>
              <span class="pledge-stat-sep">·</span>
              <span><i class="fa-solid fa-city" style="margin-right:0.35rem;opacity:0.7;"></i>{GCP_CITIES} cities</span>
              <span class="pledge-stat-sep">·</span>
              <span>As of {GCP_AS_OF}</span>
              <span class="pledge-stat-sep">·</span>
              <span>Launched COP28, December 2023</span>
            </div>
          </div>
        </div>
        <p class="pledge-featured-body">Launched at COP28 in Dubai, the Global Cooling Pledge is a voluntary commitment by national governments to collectively reduce cooling-related greenhouse gas emissions by at least 68% by 2050 relative to 2022 levels. Signatories commit to a package of 14 interconnected actions spanning five themes:</p>
        <div class="pledge-themes">
          <div class="pledge-theme"><i class="fa-solid fa-bolt" style="color:#d97706;"></i><span><strong>Efficiency</strong>: Raise the global average efficiency of new air conditioners by 50% by 2030 (from 2022) and implement best-in-class MEPS and energy labels.</span></div>
          <div class="pledge-theme"><i class="fa-solid fa-snowflake" style="color:#0891b2;"></i><span><strong>Refrigerant transition</strong>: Accelerate the shift to low-GWP refrigerants, moving ahead of Kigali Amendment schedules where possible.</span></div>
          <div class="pledge-theme"><i class="fa-solid fa-leaf" style="color:#2D7D5A;"></i><span><strong>Passive cooling</strong>: Integrate nature-based solutions, building codes, and urban planning to reduce cooling demand at source.</span></div>
          <div class="pledge-theme"><i class="fa-solid fa-file-contract" style="color:#7c3aed;"></i><span><strong>Policy integration</strong>: Embed cooling in NDCs, NCAPs, and national budgets; support regional harmonisation of standards.</span></div>
          <div class="pledge-theme"><i class="fa-solid fa-coins" style="color:#b45309;"></i><span><strong>Finance & capacity</strong>: Mobilise public and private finance for sustainable cooling in developing economies; build technician and regulatory capacity.</span></div>
        </div>
        <div class="pledge-links-row">
          <a href="https://coolcoalition.org/global-cooling-pledge/commitments" target="_blank" rel="noopener noreferrer" class="pledge-commitments-link">
            <i class="fa-solid fa-arrow-up-right-from-square" style="font-size:0.75rem;"></i>
            View the full list of 14 commitments
          </a>
          <a href="https://coolcoalition.org/knowledge-hub/gcp-progress-dashboard" target="_blank" rel="noopener noreferrer" class="pledge-commitments-link">
            <i class="fa-solid fa-chart-line" style="font-size:0.75rem;"></i>
            Progress is tracked on the Cool Coalition's GCP Progress Dashboard
          </a>
        </div>
      </div>
        </div>
      </details>
    </div>


    <!-- WHERE COUNTRIES STAND -->

    <div class="chapter-card" class:revealed>
      <h2 class="ns-title" data-topic="Where countries stand">Many countries have signed. Far fewer have the policies in place.</h2>
      <p class="ns-body">Only 54 countries have policies in all three areas: passive cooling, efficiency standards and refrigerants (Global Cooling Watch 2025). Click a country on the map, or choose it under "Country Selected" in the menu, to see its pledge and its plan.</p>
    </div>

    <div class="card-panel map-card">
      <div class="card-header" style="border-bottom: none;">
        <div class="card-title" style="margin:0;font-size:inherit;line-height:inherit;">
          <i class="fa-solid fa-scale-balanced"></i>
          National Plans & Commitments Status by Country
        </div>
        <span class="viewing-pill">Viewing: <strong id="policy-viewing">Global</strong></span>
      </div>
      <!-- TABS: GCP → NCAP (Kigali is in Kigali pillar; NDC tab removed 6 Nov, see CLASP box) -->
      <div class="policy-tabs">
        <button class="tab-btn policy-map-tab active" data-map="gcp" type="button" aria-pressed="true">Global Cooling Pledge</button>
        <button class="tab-btn policy-map-tab" data-map="NCAP" type="button" aria-pressed="false">NCAP</button>
      </div>
      <p class="chart-hint">Click a country to see its pledge status and its plan.</p>
      <div id="ndc-map-container" class="map-surface"></div>
      <div class="legend legend-row">
        <span class="legend-label">Status:</span>
        <div id="ndc-legend" class="legend-items"></div>
      </div>
      <!-- PO-27: NCAP vs equivalent plan. Toggled by updatePolicyLegend (vanilla DOM), so style.display, not {#if} -->
      <div id="ncap-legend-note" class="ncap-legend-note" style="display:none;">
        <p><span class="ncap-swatch" style="background:{NCAP_COLORS.ncap};"></span><strong>National Cooling Action Plan (NCAP):</strong> a dedicated national roadmap for sustainable cooling, usually covering efficiency standards, refrigerants, passive cooling and access to cooling across sectors.</p>
        <p><span class="ncap-swatch" style="background:{NCAP_COLORS.equivalent};"></span><strong>Equivalent cooling plan:</strong> a national plan under another name, such as a cooling strategy, a heat action plan or an energy efficiency plan, that explicitly covers cooling. For most EU members it is the shared EU rules. Drafts are marked in the table. Most of these are in the Global North.</p>
        <p class="ncap-legend-foot">Grey does not mean a country has no cooling policy. Many regulate cooling through energy performance standards and refrigerant rules, covered on the MEPS and Refrigerant Transition pages.</p>
      </div>
    </div>

    <div class="chapter-card" class:revealed id="policy-ncap-lookup" style="display:none;">
      <h2 class="ns-title">Does a country have a national cooling plan?</h2>
      <p class="ns-body ncap-lookup-help">Search any country to see its plan, status and year. The register is updated as countries publish new plans.</p>
      <NcapLookup {ncap} {countries} />
    </div>

    <div class="country-card-inline" id="policy-country-detail" data-mode="gcp">
      <div class="country-detail">
        <div class="country-placeholder" style="text-align: center; padding: 2rem; color: #64748b;">
          <i class="fa-solid fa-map-location-dot" style="font-size: 2rem; color: #0369a1; margin-bottom: 0.75rem; display: block;"></i>
          <h4 style="color: #0369a1; margin-bottom: 0.5rem;">Select a Country</h4>
          <p style="font-size: 0.85rem;">Click a country on the map, or choose it under "Country Selected" in the menu, to see whether it has signed the pledge, whether it has a cooling plan, and what the pledge's 68% would mean there.</p>
        </div>
      </div>
    </div>

    <div id="policy-pledge-chart">
      {#if pledgeCountry}
        <CountryPledgeChart {...pledgeCountry} />
      {/if}
    </div>

    <div class="charts-section" style="padding-top: 1.25rem;">
      <div id="policy-charts-container"></div>
    </div>

    <div class="chapter-card" class:revealed>
      <details class="page-fold">
        <summary>All national cooling plans in one table</summary>
        <div>
      <p class="ns-body ncap-lookup-help">Every country we track, with its status, year and a link to the plan. Filter by status or sort by country, status or year.</p>
      <NcapTable {ncap} />
        </div>
      </details>
    </div>


    <!-- FROM PLEDGE TO ACTION -->

    <div class="chapter-card" class:revealed>
      <h2 class="ns-title" data-topic="From pledge to action">National plans turn promises into rules.</h2>
      <div class="policy-layers">
        <div class="policy-layer">
          <div class="policy-layer-badge commitment">Commitment</div>
          <div class="policy-layer-content">
            <strong>Pledge signatures · Kigali ratification · NDC mentions</strong>
            <p>Countries signal intent through international agreements and updated climate plans.</p>
          </div>
        </div>
        <div class="policy-layer-arrow"><i class="fa-solid fa-arrow-down"></i></div>
        <div class="policy-layer">
          <div class="policy-layer-badge planning">Planning</div>
          <div class="policy-layer-content">
            <strong>NCAPs · National strategies · Roadmaps</strong>
            <p>Dedicated national plans translate pledges into sector-specific targets and timelines.</p>
          </div>
        </div>
        <div class="policy-layer-arrow"><i class="fa-solid fa-arrow-down"></i></div>
        <div class="policy-layer">
          <div class="policy-layer-badge implementation">Implementation</div>
          <div class="policy-layer-content">
            <strong>Standards · Market transition · Finance · Refrigerant phase-down</strong>
            <p>On-the-ground enforcement and financing close the gap between plans and outcomes. Full implementation tracking lives in Pillars 2–3.</p>
          </div>
        </div>
      </div>
      <p class="ns-body">By October 2026, {ndc30Submitted} countries had submitted new climate plans (NDC 3.0). Of the {ndc30Ac.total} checked for air conditioners, {ndc30Ac.mentioned} ({ndc30Ac.pct}%) mention them, up from {prevNdcAc.pct}% of previous plans, but few set concrete efficiency requirements. For country-by-country detail on cooling and appliances in NDCs, see CLASP's <a href="https://www.clasp.ngo/tools/ndc-appliance-efficiency-toolkit/" target="_blank" rel="noopener noreferrer" style="color:#0369a1;font-weight:600;border-bottom:1px solid rgba(3,105,161,0.3);text-decoration:none;">Net Zero Appliances NDC Toolkit</a>.</p>
      <div class="policy-pledge-badge">
        <div class="pledge-icon"><i class="fa-solid fa-handshake-angle"></i></div>
        <div class="pledge-content">
          <strong>Global Cooling Pledge Alignment</strong>
          <span>
            72 signatories assessed (Nov 2025) &middot;
            50 reflect cooling in NDCs &middot;
            53 have room AC MEPS &middot;
            30 have building codes supporting passive cooling
          </span>
        </div>
        <a href={GCP_PROGRESS_REPORT_URL} target="_blank" rel="noopener noreferrer" class="pledge-link">Progress Report</a>
      </div>
      <details class="page-fold">
        <summary>NDCs, cooling plans and Kigali plans explained</summary>
        <div>
      <div class="policy-explainer-grid">
        <div class="policy-explainer-card">
          <div class="policy-explainer-icon"><i class="fa-solid fa-file-contract" style="color:#0369a1;"></i></div>
          <div>
            <strong>NDCs (Nationally Determined Contributions)</strong>
            <p>Under the Paris Agreement, countries submit NDCs outlining their climate targets and actions. Cooling-specific mentions in NDCs signal government recognition of the sector's importance. NDC 3.0s, the current submission round, are a key moment to embed concrete cooling efficiency requirements.</p>
          </div>
        </div>
        <div class="policy-explainer-card">
          <div class="policy-explainer-icon"><i class="fa-solid fa-map" style="color:#0369a1;"></i></div>
          <div>
            <strong>NCAPs (National Cooling Action Plans)</strong>
            <p>NCAPs are comprehensive national strategies addressing sustainable cooling across sectors, from energy efficiency standards and refrigerant management to access for vulnerable populations. They are the primary bridge between high-level pledges and on-the-ground implementation.</p>
          </div>
        </div>
        <div class="policy-explainer-card">
          <div class="policy-explainer-icon"><i class="fa-solid fa-clipboard-list" style="color:#0369a1;"></i></div>
          <div>
            <strong>KIPs (Kigali Implementation Plans)</strong>
            <p>KIPs are national plans detailing how Article 5 countries will implement their Kigali Amendment commitments to phase down HFC refrigerants, including timelines, financing, and technology transition pathways. Tracked in detail under Pillar 3.</p>
          </div>
        </div>
      </div>
      <div class="policy-registry-note">
        <i class="fa-solid fa-circle-info" style="color: #0369a1; margin-right: 0.4rem;"></i>
        To view a country's full NDC, visit the
        <a href="https://unfccc.int/NDCREG" target="_blank" rel="noopener noreferrer"><strong>UNFCCC NDC Registry</strong></a>.
        NCAPs are tracked with the help of
        <a href="https://app.climatepolicyradar.org/search?q=national%20cooling%20action%20plan" target="_blank" rel="noopener noreferrer"><strong>Climate Policy Radar</strong></a> ↗
        and can also be found on the
        <a href="https://coolcoalition.org/knowledge-hub/gcp-progress-dashboard" target="_blank" rel="noopener noreferrer"><strong>Cool Coalition GCP Progress Dashboard</strong></a>.
      </div>
        </div>
      </details>
      <details class="page-fold">
        <summary>Further reading</summary>
        <div>
      <div class="ns-resource-grid">
        <a href="https://www.unep.org/resources/global-cooling-watch-2025" target="_blank" rel="noopener noreferrer" class="ns-resource-card">
          <strong>UNEP Global Cooling Watch 2025</strong>
          <p>Outlines the "Sustainable Cooling Pathway" delivering emissions 64% below 2050 business-as-usual (7.2 to 2.6 Gt CO&#8322;e). Advocates for treating cooling as essential infrastructure.</p>
        </a>
        <a href="https://coolcoalition.org/toolkits/sustainable-cooling" target="_blank" rel="noopener noreferrer" class="ns-resource-card">
          <strong>UNEP Cool Coalition Sustainable Cooling Policy Toolkit</strong>
          <p>Maps interventions across refrigerant management, energy efficiency, passive cooling, and cross-cutting policies.</p>
        </a>
        <a href="https://www.iea.org/reports/energy-efficiency-policy-toolkit-2025" target="_blank" rel="noopener noreferrer" class="ns-resource-card">
          <strong>IEA Energy Efficiency Policy Toolkit 2025</strong>
          <p>How-to for implementing MEPS and labelling schemes, including quality infrastructure requirements.</p>
        </a>
        <a href="https://www.ccacoalition.org/sites/default/files/resources/files/Guidance%20on%20Sustainable%20Cooling%20Approaches%20for%20Enhanced%20NDCs_1_0.pdf" target="_blank" rel="noopener noreferrer" class="ns-resource-card">
          <strong>CCAC: Guidance on Sustainable Cooling for Enhanced NDCs</strong>
          <p>Roadmap for integrating Lifecycle Refrigerant Management into economy-wide climate targets for NDC 3.0.</p>
        </a>
        <a href="https://www.unep.org/resources/toolkits-manuals-and-guides/national-cooling-action-plan-methodology" target="_blank" rel="noopener noreferrer" class="ns-resource-card">
          <strong>National Cooling Action Plan Methodology</strong>
          <p>Framework for governments to move from pledges to implementation, adapted for High-Ambient-Temperature regions.</p>
        </a>
        <a href={GCP_PROGRESS_REPORT_URL} target="_blank" rel="noopener noreferrer" class="ns-resource-card">
          <strong>Global Cooling Pledge Progress Report 2025 <span style="font-size:0.75rem;font-weight:500;color:#64748b;">(November 2025)</span></strong>
          <p>Accountability document providing an overview of how signatory countries are translating promises into policy.</p>
        </a>
        <a href="https://www.undp.org/publications/summary-national-cooling-action-plans" target="_blank" rel="noopener noreferrer" class="ns-resource-card">
          <strong>UNDP: Summary of National Cooling Action Plans</strong>
          <p>Comparative analysis of how different nations structure cooling strategies and align NDCs into actionable roadmaps.</p>
        </a>
        <a href="https://www.green-cooling-initiative.org/green-cooling/ndc-helpdesk" target="_blank" rel="noopener noreferrer" class="ns-resource-card">
          <strong>Green Cooling Initiative: NDC Helpdesk</strong>
          <p>Modular toolkits and sectoral guides to help countries quantify the mitigation potential of their cooling sectors.</p>
        </a>
        <a href="https://wedocs.unep.org/handle/20.500.11822/42705" target="_blank" rel="noopener noreferrer" class="ns-resource-card">
          <strong>NDCs &amp; Cooling: A Guide for Practitioners</strong>
          <p>UNEP guide on integrating cooling into Nationally Determined Contributions, covering methodology and best practices.</p>
        </a>
        <a href="https://www.ifc.org/en/insights-reports/2024/mobilizing-investment-for-the-developing-world-s-sustainable-cooling-needs" target="_blank" rel="noopener noreferrer" class="ns-resource-card">
          <strong>Cooler Finance</strong>
          <p>IFC report on financing sustainable cooling, covering tools, mechanisms, and investment opportunities for the cooling sector.</p>
        </a>
        <a href="https://www.ccacoalition.org/resources/national-cooling-action-plan-methodology-mena-region-technical-report" target="_blank" rel="noopener noreferrer" class="ns-resource-card">
          <strong>NCAP Methodology for MENA</strong>
          <p>Methodological guidance for developing National Cooling Action Plans, with a focus on the MENA region.</p>
        </a>
        <a href="https://openknowledge.worldbank.org/handle/10986/37038" target="_blank" rel="noopener noreferrer" class="ns-resource-card">
          <strong>World Bank Urban Heat Handbook</strong>
          <p>Guidance for city planners on managing urban heat islands and integrating cooling into urban development strategies.</p>
        </a>
        <a href="https://ozonecell.nic.in/home-page/india-cooling-action-plan/" target="_blank" rel="noopener noreferrer" class="ns-resource-card">
          <strong>India Cooling Action Plan (2019)</strong>
          <p>India's 20 year cooling plan, covering demand, refrigerants and energy efficiency.</p>
        </a>
        <a href="https://ncsd.moe.gov.kh/sites/default/files/2023-05/Cambodia%20National%20Cooling%20Action%20Plan.pdf" target="_blank" rel="noopener noreferrer" class="ns-resource-card">
          <strong>Cambodia National Cooling Action Plan (2022)</strong>
          <p>Cambodia's plan for efficient, low emission cooling to 2040.</p>
        </a>
        <a href="https://www.unescap.org/news/indonesia-sets-path-climate-friendly-cooling-national-cooling-action-plan" target="_blank" rel="noopener noreferrer" class="ns-resource-card">
          <strong>Indonesia I-NCAP (2024)</strong>
          <p>UNESCAP summary of Indonesia's national cooling action plan.</p>
        </a>
        <a href="https://www.energytransitionpartnership.org/wp-content/uploads/2025/08/20250729_Final_National-Cooling-Action-Plan_rev_clean_EN.pdf" target="_blank" rel="noopener noreferrer" class="ns-resource-card">
          <strong>Viet Nam National Cooling Action Plan (2025)</strong>
          <p>Full plan text, with scenarios and measures to 2045 and 2050.</p>
        </a>
        <a href="https://iifiir.org/en/news/viet-nam-national-cooling-action-plan-targets-97-reduction-in-refrigeration-emissions-by-2045" target="_blank" rel="noopener noreferrer" class="ns-resource-card">
          <strong>IIR: Viet Nam plan targets a 97% cut in refrigeration emissions by 2045</strong>
          <p>International Institute of Refrigeration news item on the Viet Nam plan.</p>
        </a>
      </div>
        </div>
      </details>
      <div class="policy-source-footer">
        Sources:
        <a href="https://coolcoalition.org/global-cooling-pledge/" target="_blank" rel="noopener noreferrer">Cool Coalition</a>
        &middot;
        <a href="https://ozone.unep.org/treaties/montreal-protocol/amendments/kigali-amendment-2016-amendment-montreal-protocol-agreed" target="_blank" rel="noopener noreferrer">UNEP Ozone Secretariat</a>
        &middot;
        <a href="https://www.clasp.ngo/tools/ndc-appliance-efficiency-toolkit/" target="_blank" rel="noopener noreferrer">CLASP NDC Toolkit</a>
        &middot;
        <a href="https://app.climatepolicyradar.org/search?q=national%20cooling%20action%20plan" target="_blank" rel="noopener noreferrer">Climate Policy Radar</a>
        &middot;
        <a href="/methodology">Methodology</a>
      </div>
    </div>
  </div>
</section>

<style>
  /* Reduce chapter-card padding for the policy pillar to close large gaps */
  :global(#view-policy .chapter-card) {
    padding-top: 16px;
    padding-bottom: 16px;
  }

  /* Section title h2 */
  .ns-title {
    font-size: 2.2rem;
    font-weight: 900;
    color: #0f172a;
    letter-spacing: -0.025em;
    margin: 0 0 12px;
    line-height: 1.15;
  }

  /* Body paragraph */
  .ns-body {
    font-size: 1rem;
    font-weight: 500;
    color: #1e293b;
    line-height: 1.78;
    margin: 0 0 16px;
    max-width: 100%;
  }

  /* PO-28: short help lines above the NCAP lookup */
  .ncap-lookup-help {
    font-size: 0.9rem;
    color: #334155;
    line-height: 1.65;
    margin-bottom: 0;
  }

  /* PO-27: NCAP vs equivalent plan explanation under the map legend */
  .ncap-legend-note {
    margin-top: 0.6rem;
    padding: 0.7rem 0.9rem;
    border-left: 3px solid #5A8FC2;
    background: #f8fafc;
    font-size: 0.8rem;
    color: #334155;
    line-height: 1.55;
  }
  .ncap-legend-note p { margin: 0 0 0.35rem; }
  .ncap-legend-note p:last-child { margin-bottom: 0; }
  .ncap-swatch {
    display: inline-block;
    width: 0.7rem;
    height: 0.7rem;
    border-radius: 2px;
    margin-right: 0.4rem;
    vertical-align: -1px;
  }
  .ncap-legend-foot { color: #64748b; }

  /* Resource grid */
  .ns-resource-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 16px;
    margin: 0 0 32px;
  }

  .ns-resource-card {
    background: transparent;
    border: none;
    border-top: 1px solid rgba(0, 0, 0, 0.06);
    border-radius: 0;
    padding: 24px 0;
    text-decoration: none;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .ns-resource-card:hover strong {
    color: #0284c7;
  }

  .ns-resource-card strong {
    font-size: 0.9rem;
    font-weight: 700;
    color: #0f172a;
    line-height: 1.3;
  }

  .ns-resource-card p {
    font-size: 0.82rem;
    color: #475569;
    line-height: 1.6;
    margin: 0;
  }

  /* ===========================
     POLICY EXPLAINER CARDS
     =========================== */
  .policy-explainer-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 0.75rem;
    margin: 0 0 1.25rem;
  }

  .policy-explainer-card {
    display: flex;
    align-items: flex-start;
    gap: 0.75rem;
    padding: 24px 0;
    background: transparent;
    border: none;
    border-top: 1px solid rgba(0, 0, 0, 0.06);
    border-radius: 0;
  }

  .policy-explainer-card:hover {
    opacity: 0.85;
  }

  .policy-explainer-icon {
    font-size: 1.5rem;
    flex-shrink: 0;
    margin-top: 0.1rem;
  }

  .policy-explainer-card strong {
    display: block;
    font-size: 0.88rem;
    font-weight: 700;
    color: #0f172a;
    margin-bottom: 0.35rem;
  }

  .policy-explainer-card p {
    font-size: 0.82rem;
    color: #475569;
    line-height: 1.6;
    margin: 0;
  }

  /* ===========================
     PLEDGE FEATURED BLOCK
     =========================== */
  .pledge-featured {
    background: #f0f7ff;
    border: 1px solid #bae0ff;
    border-left: 4px solid #0369a1;
    border-radius: 8px;
    padding: 1.5rem 1.75rem;
    margin-bottom: 1.75rem;
  }

  .pledge-featured-header {
    display: flex;
    align-items: flex-start;
    gap: 1rem;
    margin-bottom: 0.9rem;
  }

  .pledge-featured-icon {
    font-size: 1.6rem;
    color: #0369a1;
    flex-shrink: 0;
    margin-top: 0.1rem;
  }

  .pledge-featured-meta strong {
    display: block;
    font-size: 1.05rem;
    font-weight: 800;
    color: #0f172a;
    margin-bottom: 0.3rem;
  }

  .pledge-featured-stats {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4rem;
    font-size: 0.82rem;
    color: #0369a1;
    font-weight: 600;
  }

  .pledge-stat-sep {
    color: #93c5fd;
  }

  .pledge-featured-body {
    font-size: 0.9rem;
    color: #1e293b;
    line-height: 1.7;
    margin: 0 0 1rem;
  }

  .pledge-themes {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 0.6rem;
    margin-bottom: 1.25rem;
  }

  .pledge-theme {
    display: flex;
    align-items: flex-start;
    gap: 0.6rem;
    font-size: 0.82rem;
    color: #334155;
    line-height: 1.5;
  }

  .pledge-theme i {
    flex-shrink: 0;
    margin-top: 0.15rem;
    width: 1rem;
    text-align: center;
  }

  .pledge-links-row {

    display: flex;

    flex-wrap: wrap;

    gap: 0.5rem 1.5rem;

  }

  

  .pledge-commitments-link {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    font-size: 0.82rem;
    font-weight: 700;
    color: #0369a1;
    text-decoration: none;
    border-bottom: 1px solid rgba(3,105,161,0.3);
    padding-bottom: 1px;
    transition: border-color 0.15s;
  }

  .pledge-commitments-link:hover {
    border-color: #0369a1;
  }

  /* ===========================
     PLEDGE BADGE
     =========================== */
  .policy-pledge-badge {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.85rem 0;
    background: transparent;
    border: none;
    border-top: 1px solid rgba(0, 0, 0, 0.06);
    border-radius: 0;
    margin: 1rem 0;
    opacity: 0;
    transform: translateY(6px);
    transition: opacity 0.6s ease 0.8s, transform 0.6s ease 0.8s;
  }

  .revealed .policy-pledge-badge { opacity: 1; transform: translateY(0); }

  .pledge-icon { font-size: 1.2rem; color: #0369a1; flex-shrink: 0; }
  .pledge-content { flex: 1; min-width: 0; }
  .pledge-content strong { display: block; font-size: 0.82rem; color: #0369a1; margin-bottom: 0.2rem; }
  .pledge-content span { font-size: 0.75rem; color: #475569; }

  .pledge-link {
    font-size: 0.75rem;
    font-weight: 600;
    color: #0369a1;
    text-decoration: none;
    white-space: nowrap;
    border-bottom: 1px dashed rgba(3, 105, 161, 0.4);
    transition: color 0.2s;
  }

  .pledge-link:hover { color: #0c4a6e; }

  /* ===========================
     COOLING WATCH / REGISTRY LINKS
     =========================== */

  .policy-registry-note {
    font-size: 0.85rem;
    color: #475569;
    line-height: 1.65;
    margin: 0.5rem 0 0;
    padding: 0.65rem 0 0.65rem 1rem;
    background: transparent;
    border-radius: 0;
    border-left: 3px solid rgba(0, 0, 0, 0.12);
  }

  .policy-registry-note a {
    color: #0369a1;
    text-decoration: none;
    border-bottom: 1px solid rgba(3, 105, 161, 0.25);
    transition: color 0.2s;
  }

  .policy-registry-note a:hover { color: #0c4a6e; }

  /* ===========================
     SOURCE FOOTER
     =========================== */
  .policy-source-footer {
    text-align: center;
    font-size: 0.75rem;
    color: #64748b;
    padding-top: 0.5rem;
    border-top: 1px solid rgba(0, 0, 0, 0.06);
    opacity: 0;
    transition: opacity 0.6s ease 1.1s;
  }

  .revealed .policy-source-footer { opacity: 1; }

  .policy-source-footer a {
    color: #64748b;
    text-decoration: none;
    border-bottom: 1px solid transparent;
    transition: color 0.2s ease, border-color 0.2s ease;
  }

  .policy-source-footer a:hover { color: #0369a1; border-bottom-color: #0369a1; }
  .policy-source-footer a:last-child { color: #0369a1; font-weight: 600; }

  /* ===========================
     CHART ELEMENTS
     =========================== */
  .chart-hint {
    font-size: 0.75rem;
    color: #6b7280;
    margin: 0 0 8px 0;
    font-style: italic;
  }

  /* Chart card design tokens (consistent with other pillars)
     These use :global because the elements are injected via innerHTML */
  :global(.p-chart-eyebrow) {
    font-size: 0.75rem;
    font-weight: 800;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #0369a1;
    margin: 0 0 6px;
    display: block;
  }

  :global(.p-chart-title) {
    font-size: 1rem;
    font-weight: 700;
    color: #0f172a;
    margin: 0 0 4px;
    line-height: 1.3;
  }

  :global(.p-chart-subtitle) {
    font-size: 0.75rem;
    color: #334155;
    font-weight: 600;
    margin: 0 0 0.6rem;
    line-height: 1.4;
  }

  /* Legacy h3 fallback */


  :global(.ncap-countries-grid) {
    margin-top: 0.75rem;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 0.75rem;
  }

  :global(.ncap-country-card) {
    background: #fff;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    padding: 0.85rem 1rem;
    min-height: 76px;
  }

  :global(.ncap-country-name) {
    font-weight: 600;
    color: #1e293b;
  }

  :global(.ncap-country-year) {
    font-size: 0.8rem;
    color: #64748b;
    margin-top: 0.25rem;
  }

  /* ===========================
     WIDTH ALIGNMENT (64px margin system)
     =========================== */
  .card-panel {
    padding-left: 64px;
    padding-right: 64px;
  }

  .country-card-inline {
    padding-left: 64px;
    padding-right: 64px;
  }

  .charts-section {
    padding-left: 64px;
    padding-right: 64px;
  }

  /* ===========================
     RESPONSIVE
     =========================== */
  @media (max-width: 1024px) {
    .policy-explainer-grid { grid-template-columns: 1fr; }
    .ns-resource-grid { grid-template-columns: 1fr; }
  }

  @media (max-width: 768px) {
    .card-panel { padding-left: 24px; padding-right: 24px; }
    .country-card-inline { padding-left: 24px; padding-right: 24px; }
    .charts-section { padding-left: 24px; padding-right: 24px; }
    .policy-pledge-badge { flex-direction: column; text-align: center; gap: 0.5rem; }
  }

  @media (max-width: 600px) {
    .ns-title { font-size: 1.6rem; }
    .ns-resource-grid { grid-template-columns: 1fr; }
    .ns-resource-card { padding: 20px; }
    .pledge-themes { grid-template-columns: 1fr; }
    .pledge-featured-stats { flex-direction: column; align-items: flex-start; gap: 0.2rem; }
    .pledge-stat-sep { display: none; }
  }
  /* Country box under the map shows only the active tab's status (set by setPolicyTabPanels) */
  :global(#policy-country-detail[data-mode="gcp"] .pc-ncap),
  :global(#policy-country-detail[data-mode="ncap"] .pc-gcp) { display: none !important; }
  :global(#policy-country-detail[data-mode] .pc-boxes) { grid-template-columns: 1fr !important; }
</style>
