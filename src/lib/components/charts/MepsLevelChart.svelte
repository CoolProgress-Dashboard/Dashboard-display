<script lang="ts">
  import { CHART_FONT } from '$lib/components/charts/scenario-lines';
  import { onMount } from 'svelte';
  import mepsTimelineJson from '$lib/data/meps_timeline_v2.json';
  import mepsLevelsJson from '$lib/data/meps_levels.json';
  import { COUNTRY_LINES, CHROME } from '$lib/components/shared/colors';
  import type { MepsTimelineRecord, MepsLevelRecord } from '$lib/services/dashboard-types';

  export let mepsTimeline: MepsTimelineRecord[] = [];
  export let mepsLevels: MepsLevelRecord[] = [];

  // Use Supabase data if provided, otherwise fall back to JSON
  $: effectiveTimeline = mepsTimeline.length > 0 ? mepsTimeline : (mepsTimelineJson as any[]);
  $: effectiveLevels = mepsLevels.length > 0 ? mepsLevels : (mepsLevelsJson as any[]);

  let chartContainer: HTMLElement;
  let chartInstance: any;

  type ApplianceTab = 'AC' | 'Refrigerator' | 'Fan';
  let selectedAppliance: ApplianceTab = 'AC';

  // Country config: color, default visibility
  interface CountryConfig {
    code: string;
    name: string;
    color: string;
    defaultOn: boolean;
  }

  const countryConfigs: CountryConfig[] = [
    { code: 'IN', name: 'India', color: COUNTRY_LINES['India'], defaultOn: true },
    { code: 'CN', name: 'China', color: COUNTRY_LINES['China'], defaultOn: true },
    { code: 'EU', name: 'EU', color: COUNTRY_LINES['EU'], defaultOn: true },
    { code: 'UK', name: 'UK', color: COUNTRY_LINES['UK'], defaultOn: false },
    { code: 'TR', name: 'Turkey', color: COUNTRY_LINES['Turkey'], defaultOn: false },
    { code: 'CH', name: 'Switzerland', color: COUNTRY_LINES['Switzerland'], defaultOn: true },
    { code: 'US', name: 'USA (South)', color: COUNTRY_LINES['USA (South)'], defaultOn: true },
    { code: 'US_N', name: 'USA (North)', color: COUNTRY_LINES['USA (North)'], defaultOn: false },
    { code: 'BR', name: 'Brazil', color: COUNTRY_LINES['Brazil'], defaultOn: true },
    { code: 'JP', name: 'Japan', color: COUNTRY_LINES['Japan'], defaultOn: true },
    { code: 'KR', name: 'South Korea', color: COUNTRY_LINES['South Korea'], defaultOn: false },
    { code: 'SA', name: 'Saudi Arabia', color: COUNTRY_LINES['Saudi Arabia'], defaultOn: false },
    { code: 'ZA', name: 'South Africa', color: COUNTRY_LINES['South Africa'], defaultOn: false },
    { code: 'SG', name: 'Singapore', color: COUNTRY_LINES['Singapore'], defaultOn: true },
    { code: 'NG', name: 'Nigeria', color: COUNTRY_LINES['Nigeria'], defaultOn: false },
    { code: 'SADC', name: 'SADC Region', color: COUNTRY_LINES['SADC'], defaultOn: false },
    { code: 'EAC', name: 'EAC Region', color: COUNTRY_LINES['EAC'], defaultOn: false },
    { code: 'ECOWAS', name: 'ECOWAS Region', color: COUNTRY_LINES['ECOWAS'], defaultOn: false },
    { code: 'ASEAN', name: 'ASEAN Region', color: COUNTRY_LINES['ASEAN'], defaultOn: false },
  ];

  // Track enabled countries
  let enabledCountries: Set<string> = new Set(
    countryConfigs.filter(c => c.defaultOn).map(c => c.code)
  );

  let showAllCountries = false;

  function toggleCountry(code: string) {
    if (enabledCountries.has(code)) {
      enabledCountries.delete(code);
    } else {
      enabledCountries.add(code);
    }
    enabledCountries = new Set(enabledCountries);
    updateChart();
  }

  // U4E AC reference tiers by climate group, <=4.5 kW capacity band.
  // MEPS floor: Model Regulation Table 5. Intermediate and High Efficiency:
  // label tier floors from Annex 2 Tables 13 (Group 1), 14 (Group 2), 15 (Group 3).
  // Note: U4E assigns climate groups to developing and emerging economies only
  // (Annex 3 Table 19); industrialized countries are not covered by the model
  // regulation.
  type ClimateGroup = 'G1' | 'G2' | 'G3';
  const U4E_AC_TIERS: Record<ClimateGroup, { meps: number; intermediate: number; high: number; short: string }> = {
    G1: { meps: 6.1, intermediate: 7.1, high: 8.0, short: 'hot and humid climate' },
    G2: { meps: 5.0, intermediate: 5.8, high: 6.5, short: 'very hot and dry climate' },
    G3: { meps: 5.3, intermediate: 6.0, high: 6.7, short: 'mixed or cool climate' },
  };
  let u4eClimateGroup: ClimateGroup = 'G1';

  const climateGroupOptions: { key: ClimateGroup; label: string }[] = [
    { key: 'G1', label: 'Hot and humid' },
    { key: 'G2', label: 'Very hot and dry' },
    { key: 'G3', label: 'Mixed or cool' },
  ];

  // Refrigerator reference tiers: Index = 100/R (Model Reg Eq. 5 / SADC HT 111),
  // R >= 1.0 / 1.25 / 1.50 (Annex 3 Table 8). No climate dependency.
  const U4E_FRIDGE_TIERS = { meps: 100, intermediate: 80, high: 67 };

  // Appliance tab options.
  // Fans tab removed July 2026: fan MEPS use incomparable national metrics
  // (max W vs CFM/W) and the underlying values were never source-verified.
  // Reinstate only with verified data (feedback ME-15).
  const applianceTabs: { key: ApplianceTab; label: string }[] = [
    { key: 'AC', label: 'Household air conditioners' },
    { key: 'Refrigerator', label: 'Household refrigerators' },
  ];

  // Show methodology
  let showMethodology = false;

  // Get timeline data for a specific appliance and country
  function getTimelineData(appliance: ApplianceTab, countryCode: string) {
    return effectiveTimeline.filter(
      (d: any) => d.appliance_type === appliance && d.country_code === countryCode
    ).sort((a: any, b: any) => a.year - b.year);
  }

  // Get level data for a specific appliance and country
  function getLevelData(appliance: ApplianceTab, countryCode: string) {
    return effectiveLevels.filter(
      (d: any) => d.appliance_type === appliance && d.country_code === countryCode
    );
  }

  // Get available countries for the selected appliance from timeline data
  function getAvailableCountries(appliance: ApplianceTab): string[] {
    const codes = new Set<string>();
    for (const d of effectiveTimeline) {
      if ((d as any).appliance_type === appliance) {
        codes.add((d as any).country_code);
      }
    }
    return Array.from(codes);
  }

  // Get display name for country code
  function getCountryName(code: string): string {
    // First check countryConfigs
    const cfg = countryConfigs.find(c => c.code === code);
    if (cfg) return cfg.name;
    // Then check timeline data
    const entry = effectiveTimeline.find((d: any) => d.country_code === code);
    return entry ? (entry as any).country_name : code;
  }

  // Get color for country
  function getCountryColor(code: string): string {
    const cfg = countryConfigs.find(c => c.code === code);
    return cfg ? cfg.color : '#888888';
  }

  function buildChartOption() {
    const appliance = selectedAppliance;

    if (appliance === 'AC') {
      return buildTimelineChart('AC', 'Seasonal efficiency (CSPF)', true);
    }

    if (appliance === 'Refrigerator') {
      return buildTimelineChart('Refrigerator', 'Index (100 = reference)', false);
    }

    // For Fans, show a simpler comparison (no universal metric exists)
    return buildNonAcChart(appliance);
  }

  function buildTimelineChart(appliance: ApplianceTab, yAxisLabel: string, higherIsBetter: boolean) {
    const excludeCodes = appliance === 'AC'
      ? ['U4E', 'U4E_HE', 'GCP']
      : ['U4E_FRIDGE', 'U4E_FRIDGE_HE'];
    const availableCodes = getAvailableCountries(appliance);
    const activeCodes = availableCodes.filter(c =>
      enabledCountries.has(c) && !excludeCodes.includes(c)
    );

    let minYear = appliance === 'AC' ? 2006 : 2018;
    let maxYear = appliance === 'AC' ? 2033 : 2029;

    const series: any[] = [];
    // Each line carries its name at the end instead of a legend
    // ponytail: USA (South) ends on India's line, so its name sits above its own line
    const isNarrow = () => (chartContainer?.clientWidth ?? 999) < 480;
    const nameAtEnd = (text: string, bold = 600, dot = '') => ({
      endLabel: { show: true, formatter: () => (dot ? `{d|●} ${isNarrow() ? text.replace(' (South)', '') : text}` : text), rich: { d: { color: dot || '#334155', fontSize: 12 } }, fontSize: 12, fontWeight: bold, color: '#334155', distance: 4, ...(dot ? { offset: text === 'USA (South)' ? (isNarrow() ? [-24, -14] : [-92, -19]) : [0, -11] } : {}), textBorderColor: '#f8fafc', textBorderWidth: 3 },
      labelLayout: { moveOverlap: 'shiftY' as const },
    });

    for (const code of activeCodes) {
      const data = getTimelineData(appliance, code);
      if (data.length === 0) continue;

      const color = getCountryColor(code);
      const name = getCountryName(code);

      // Regionally approved standards (SADC, EAC) are not national law yet
      // (only Mauritius enforces nationally), so draw them thin and pale like other
      // not-yet-effective points (ME-38).
      const isRegionalOnly = (d: any) => String(d.status ?? '').includes('regional_approved');
      const historicalPoints = data.filter((d: any) => !d.is_projected && !isRegionalOnly(d));
      const projectedPoints = data.filter((d: any) => d.is_projected || isRegionalOnly(d));

      // Points converted from a full-load metric (fixed-speed EER approximation)
      // or estimated from an unpublished baseline get a hollow marker so they
      // are never mistaken for measured seasonal (CSPF-family) values.
      // (Filled triangles read as directional arrows at line ends, so hollow
      // circles are used instead.)
      const isApproxConversion = (d: any) => {
        const c = String(d.conversion ?? '');
        return c.includes('fixed-speed') || c.includes('approximation') || c.includes('ESTIMATED');
      };
      const toPoint = (d: any, baseSymbol: string, baseSize: number) => ({
        value: [d.year, d.meps_level_cspf_equiv],
        symbol: isApproxConversion(d) ? 'emptyCircle' : baseSymbol,
        symbolSize: isApproxConversion(d) ? baseSize + 1 : baseSize,
      });

      if (historicalPoints.length > 0) {
        series.push({
          name: name,
          type: 'line',
          data: historicalPoints.map((d: any) => toPoint(d, 'circle', 6)),
          lineStyle: { width: 2.5, color },
          itemStyle: { color },
          symbol: 'circle',
          symbolSize: 6,
          connectNulls: false,
          emphasis: { focus: 'series' },
          ...(projectedPoints.length ? {} : nameAtEnd(name, 600, color)),
        });
      }

      if (projectedPoints.length > 0) {
        const bridgeData: any[] = [];
        if (historicalPoints.length > 0) {
          const lastHist = historicalPoints[historicalPoints.length - 1];
          bridgeData.push(toPoint(lastHist, 'circle', 5));
        }
        for (const d of projectedPoints) {
          bridgeData.push(toPoint(d, 'diamond', 5));
        }

        series.push({
          name: name + ' (projected)',
          type: 'line',
          data: bridgeData,
          lineStyle: { width: 1.5, color, opacity: 0.5 },
          itemStyle: { color, opacity: 0.7 },
          symbol: 'diamond',
          symbolSize: 5,
          connectNulls: false,
          emphasis: { focus: 'series' },
          ...nameAtEnd(name, 600, color),
        });
      }
    }

    // China sets two limits for inverter units. The line shows units that also heat;
    // this point is the 2020 limit for units that only cool (SEER 5.00 = CSPF 6.09, U4E 2022, p. 9)
    if (appliance === 'AC' && enabledCountries.has('CN')) {
      const color = getCountryColor('CN');
      series.push({
        name: 'China, cooling only', type: 'line', data: [[2020, 6.09]],
        itemStyle: { color }, symbol: 'circle', symbolSize: 8,
        label: { show: true, position: 'bottom', align: isNarrow() ? 'right' : 'center', formatter: 'China, cooling only', fontSize: 12, fontWeight: 600, color: '#334155', textBorderColor: '#f8fafc', textBorderWidth: 3 },
      });
    }

    // U4E reference lines: for AC the tier values follow the selected climate
    // group; for refrigerators they are climate-independent.
    const t = appliance === 'AC' ? U4E_AC_TIERS[u4eClimateGroup] : U4E_FRIDGE_TIERS;
    const groupTag = appliance === 'AC' ? `, ${U4E_AC_TIERS[u4eClimateGroup].short}` : '';
    const fmt = (v: number) => (appliance === 'AC' ? `CSPF ${v.toFixed(2)}` : `Index ${v}`);
    const refLines = [
      {
        value: t.meps,
        label: appliance === 'AC'
          ? `U4E Minimum MEPS${groupTag}, ≤4.5 kW (${fmt(t.meps)})`
          : `U4E/SADC Reference Line, R≥1.0 (${fmt(t.meps)})`,
        short: `U4E MEPS\n${appliance === 'AC' ? t.meps.toFixed(1) : t.meps}`, color: '#94a3b8', width: 1.5,
      },
      {
        value: t.intermediate,
        label: appliance === 'AC'
          ? `U4E Intermediate Label${groupTag} (${fmt(t.intermediate)})`
          : `U4E Intermediate, R≥1.25 (${fmt(t.intermediate)})`,
        short: `U4E label,\nmedium ${appliance === 'AC' ? t.intermediate.toFixed(1) : t.intermediate}`, color: '#94a3b8', width: 1.5,
      },
      {
        value: t.high,
        label: appliance === 'AC'
          ? `U4E High Efficiency Label${groupTag} (${fmt(t.high)})`
          : `U4E High Efficiency, R≥1.50 (${fmt(t.high)})`,
        short: `U4E label,\nhigh ${appliance === 'AC' ? t.high.toFixed(1) : t.high}`, color: '#94a3b8', width: 1.5,
      },
    ];
    for (const line of refLines) {
      series.push({
        name: line.label,
        type: 'line',
        data: [[2019, line.value], [maxYear, line.value]], // U4E published its model regulations in 2019
        lineStyle: { width: line.width, color: line.color },
        itemStyle: { color: line.color },
        symbol: 'none',
        ...nameAtEnd(line.short, 700),
      });
    }

    const metricLabel = appliance === 'AC' ? 'Seasonal efficiency (CSPF)' : 'Index';
    // Direction is explained in the subtitle; keep the axis name short so it
    // does not collide with the plot area.
    const directionNote = higherIsBetter ? '' : ', lower = stricter';

    const narrow = isNarrow();
    return {
      textStyle: { fontFamily: CHART_FONT },
      tooltip: {
        trigger: 'item',
        // Long standard/conversion strings otherwise blow the tooltip up into
        // an oversized box that escapes the canvas.
        confine: true,
        extraCssText: 'max-width: 340px; white-space: normal; word-break: break-word;',
        formatter: (params: any) => {
          const point = Array.isArray(params.data) ? params.data : params.data?.value;
          if (!point || !Array.isArray(point)) return '';
          const [year, val] = point;
          // Reference lines are flat two-point series spanning the axis; their
          // tooltip must not show the axis start year as if it were a date.
          if (refLines.some(l => l.label === params.seriesName)) {
            return `<strong>${params.seriesName}</strong><br/>Reference level, not a national standard`;
          }
          const seriesName = params.seriesName.replace(' (projected)', '');
          const isProjected = params.seriesName.includes('projected');

          const code = countryConfigs.find(c => c.name === seriesName)?.code;
          const entry = code
            ? effectiveTimeline.find(
                (d: any) => d.country_code === code && d.year === year && d.appliance_type === appliance
              )
            : undefined;
          const e = entry as any;

          const statusTag = e?.status?.includes('regional_approved')
            ? 'regionally approved, not yet national law (only Mauritius enforces nationally)'
            : e?.status?.includes('endorsed')
            ? 'endorsed regional target, not in-force MEPS'
            : e?.status?.includes('estimated')
              ? 'estimated, thresholds not yet published'
              : 'adopted, future effective date';
          let html = `<strong>${seriesName}</strong> (${year})${isProjected ? ` <em style="color: #64748b">${statusTag}</em>` : ''}<br/>`;
          html += `<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${params.color};margin-right:4px;"></span>`;
          html += `${metricLabel}: <strong>${val.toFixed(appliance === 'AC' ? 2 : 0)}</strong>`;
          if (e?.meps_level_national != null && e?.metric_name && e.metric_name !== 'ISO CSPF') {
            html += ` <span style="color: #64748b;font-size:0.85em">(national: ${e.meps_level_national} ${e.metric_name})</span>`;
          }
          html += `<br/>`;

          if (e) {
            if (e.standard_version) {
              html += `<span style="color: #64748b;font-size:0.85em">${e.standard_version}</span><br/>`;
            }
            if (e.conversion && !String(e.conversion).startsWith('1:1')) {
              html += `<span style="color: #64748b;font-size:0.8em">Conversion: ${e.conversion}</span><br/>`;
            }
            html += `<span style="color: #64748b;font-size:0.8em">Source: ${e.source}</span>`;
          }

          return html;
        }
      },
      grid: { left: 0, right: 96, bottom: 8, top: 40, containLabel: true },
      xAxis: {
        type: 'value',
        name: '',
        nameLocation: 'end',
        nameGap: 8,
        min: minYear,
        max: maxYear,
        interval: narrow ? 10 : 5,
        nameTextStyle: { fontSize: 13, color: '#334155', fontWeight: 600 },
        axisLabel: { fontSize: 13, color: '#334155', fontWeight: 500, formatter: (v: number) => String(v) },
        axisLine: { lineStyle: { color: '#e2e8f0' } },
        splitLine: { show: false },
      },
      yAxis: {
        type: 'value',
        name: yAxisLabel + directionNote,
        // On the inverted refrigerator axis 'end' renders at the bottom and
        // collides with the year labels; 'start' is the top there.
        nameLocation: higherIsBetter ? 'end' : 'start',
        nameGap: 10,
        // Fixed ranges on both charts so the scale never shifts when toggling
        // countries or the U4E climate group; comparisons stay stable.
        // AC: data spans ~2.9-7.4 plus reference lines up to 8.0.
        min: appliance === 'AC' ? 2 : 50,
        max: appliance === 'AC' ? 8.5 : 140,
        nameTextStyle: { fontSize: 13, color: '#334155', fontWeight: 600, align: 'left' },
        axisLabel: { fontSize: 13, color: '#334155', fontWeight: 500, formatter: (v: number) => appliance === 'AC' ? v.toFixed(1) : String(Math.round(v)) },
        splitLine: { lineStyle: { color: '#f1f5f9' } },
        axisLine: { show: false },
        inverse: !higherIsBetter,
      },
      series,
      legend: { show: false },
    };
  }

  function buildNonAcChart(appliance: ApplianceTab) {
    // For refrigerators/fans, show a bar chart of current MEPS levels by country
    const entries = effectiveLevels.filter((d: any) =>
      d.appliance_type === appliance &&
      enabledCountries.has(d.country_code)
    );

    const countries = entries.map((d: any) => d.country_name);
    const values = entries.map((d: any) => d.metric_value || 0);
    const colors = entries.map((d: any) => getCountryColor(d.country_code));
    const metrics = entries.map((d: any) => d.metric_name);
    const notes = entries.map((d: any) => d.notes);
    const standards = entries.map((d: any) => d.standard_name);

    const yAxisName = appliance === 'Refrigerator'
      ? 'National Metric Value'
      : 'National Metric Value';

    return {
      textStyle: { fontFamily: CHART_FONT },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params: any[]) => {
          const idx = params[0].dataIndex;
          const entry = entries[idx] as any;
          let html = `<strong>${entry.country_name}</strong><br/>`;
          html += `Metric: ${entry.metric_name}<br/>`;
          if (entry.metric_value) {
            html += `Value: <strong>${entry.metric_value}</strong><br/>`;
          }
          html += `Standard: ${entry.standard_name}<br/>`;
          html += `Year adopted: ${entry.year_adopted || 'N/A'}<br/>`;
          if (entry.notes) {
            html += `<span style="color: #64748b;font-size:0.85em;max-width:280px;display:inline-block;word-wrap:break-word;">${entry.notes}</span>`;
          }
          return html;
        }
      },
      grid: { left: '3%', right: '4%', bottom: '15%', top: '10%', containLabel: true },
      xAxis: {
        type: 'category',
        data: countries,
        axisLabel: { fontSize: 13, color: '#666', rotate: 25, interval: 0 },
        axisLine: { lineStyle: { color: '#e2e8f0' } },
      },
      yAxis: {
        type: 'value',
        name: yAxisName,
        nameTextStyle: { fontSize: 12, color: '#475569' },
        axisLabel: { fontSize: 13, color: '#475569' },
        splitLine: { lineStyle: { color: '#f1f5f9' } },
        axisLine: { show: false },
      },
      series: [{
        name: 'MEPS Level',
        type: 'bar',
        data: values.map((v: number, i: number) => ({
          value: v,
          itemStyle: {
            color: {
              type: 'linear',
              x: 0, y: 0, x2: 0, y2: 1,
              colorStops: [
                { offset: 0, color: colors[i] + 'CC' },
                { offset: 1, color: colors[i] }
              ]
            },
            borderRadius: [4, 4, 0, 0]
          }
        })),
        barWidth: '50%',
        label: {
          show: true,
          position: 'top',
          fontSize: 12,
          color: '#555',
          formatter: (p: any) => {
            const idx = p.dataIndex;
            return metrics[idx];
          }
        }
      }],
      legend: { show: false },
    };
  }

  function updateChart() {
    if (!chartInstance) return;
    chartInstance.setOption(buildChartOption(), true);
  }

  $: selectedAppliance, u4eClimateGroup, updateChart();

  onMount(async () => {
    const echarts = await import('echarts');
    chartInstance = echarts.init(chartContainer);
    chartInstance.setOption(buildChartOption());

    const resizeObserver = new ResizeObserver(() => chartInstance?.resize());
    resizeObserver.observe(chartContainer);

    return () => {
      resizeObserver.disconnect();
      chartInstance?.dispose();
    };
  });
</script>

<div class="meps-level-chart card-panel chart-card">
  <div class="chart-header">
    <div class="chart-title">
      {selectedAppliance === 'Refrigerator' ? 'The EU has tightened its limit for refrigerators' : 'Minimum efficiency for new air conditioners is rising'}
    </div>
    <span class="chart-subtitle">
      {#if selectedAppliance === 'AC'}
        Minimum seasonal efficiency (CSPF) each country allows; higher is stricter. National values are converted to one scale. Hollow points are estimates or rough conversions, and pale lines are not yet in force. The grey lines are recommendations of United for Efficiency (U4E), not law: its minimum standard (MEPS) and two grades for the energy label.
      {:else if selectedAppliance === 'Refrigerator'}
        Electricity use allowed compared with a reference refrigerator (100); lower is stricter. Only countries that set their limits this way are shown. The grey lines are recommendations of United for Efficiency (U4E), not law: its minimum standard (MEPS) and two grades for the energy label.
      {:else}
        National metrics shown (no universal fan metric exists)
      {/if}
    </span>
  </div>

  <!-- Appliance tabs -->
  <div class="meps-tab-row">
    {#each applianceTabs as tab}
      <button
        class="chart-pill"
        class:active={selectedAppliance === tab.key}
        on:click={() => { selectedAppliance = tab.key; }}
      >
        {tab.label}
      </button>
    {/each}
  </div>

  <!-- Country toggles: only countries with data for the selected appliance -->
  <div class="meps-country-toggles">
    {#each countryConfigs as cfg}
      {#if getAvailableCountries(selectedAppliance).includes(cfg.code) && (showAllCountries || cfg.defaultOn || enabledCountries.has(cfg.code))}
        <button type="button" class="chart-pill" class:active={enabledCountries.has(cfg.code)} aria-pressed={enabledCountries.has(cfg.code)} on:click={() => toggleCountry(cfg.code)}>
          <span class="meps-country-dot" style="background: {cfg.color};"></span>{cfg.name}
        </button>
      {/if}
    {/each}
    {#if selectedAppliance === 'AC'}<button type="button" class="chart-pill" aria-expanded={showAllCountries} on:click={() => (showAllCountries = !showAllCountries)}>{showAllCountries ? 'Fewer countries' : 'More countries'}</button>{/if}
  </div>

  <!-- U4E climate group selector (AC only): the U4E reference tiers depend on climate group -->
  {#if selectedAppliance === 'AC'}
    <div class="meps-climate-row">
      <span class="meps-climate-label">U4E recommendation for a climate that is:</span>
      {#each climateGroupOptions as opt}
        <button
          class="chart-pill"
          class:active={u4eClimateGroup === opt.key}
          on:click={() => { u4eClimateGroup = opt.key; }}
        >
          {opt.label}
        </button>
      {/each}
    </div>
  {/if}

  <!-- Chart -->
  <div class="chart-container" bind:this={chartContainer}></div>

  <!-- Methodology toggle -->
  <div class="meps-methodology-toggle">
    <button class="chart-pill" on:click={() => showMethodology = !showMethodology}>
      {showMethodology ? 'Hide' : 'Show'} how the values are compared
    </button>
  </div>

  {#if showMethodology}
    <div class="meps-methodology-card">
      {#if selectedAppliance === 'AC'}
        <h4><i class="fa-solid fa-flask"></i> How to read the lines</h4>
        <p>
          Thin pale lines are standards adopted with a future effective date, regional targets that national law has
          not yet confirmed, or estimated phase-in values. Hollow markers are converted from a full-load metric (EER)
          or start from an estimated baseline; they are not measured seasonal values.
        </p>
        <p>
          The U4E reference lines depend on the climate group (Model Regulation, 2019 edition, Table 5 and Annex 2 Tables 13–15,
          units up to 4.5 kW). U4E assigns climate groups to developing and emerging economies only (Annex 3 Table 19).
        </p>
        <h4><i class="fa-solid fa-flask"></i> CSPF Harmonization Note</h4>
        <p>
          Countries use different seasonal performance metrics for air conditioners. National MEPS values are
          converted to an approximate ISO 16358-1 CSPF equivalent using the peer-reviewed regression equations of
          Park et al. (2020), Energy for Sustainable Development 55:56-68, Table B1, plus published unit identities.
        </p>
        <div class="meps-conversion-table">
          <div class="meps-conv-row header"><span>National Metric</span><span>Used for</span><span>To ISO CSPF</span></div>
          <div class="meps-conv-row"><span>CSPF / IDRS / NSEER (ISO 16358-1 family)</span><span>ASEAN, SADC, EAC, Brazil (2023+), Nigeria</span><span>1:1</span></div>
          <div class="meps-conv-row"><span>APF (GB 21455)</span><span>China</span><span>1.798 x APF - 2.027</span></div>
          <div class="meps-conv-row"><span>ISEER (IS 1391)</span><span>India</span><span>7.726 x ln(ISEER) - 5.318</span></div>
          <div class="meps-conv-row"><span>APF (JIS C 9612)</span><span>Japan</span><span>1.735 x e^(0.220 x APF)</span></div>
          <div class="meps-conv-row"><span>CSPF (KS C 9306)</span><span>South Korea</span><span>0.970 x X + 0.048</span></div>
          <div class="meps-conv-row"><span>SEER / SEER2 (Btu/Wh)</span><span>USA</span><span>(/0.957 for SEER2) /3.412, then 0.962 x X + 0.087</span></div>
          <div class="meps-conv-row"><span>SASO SEER (Btu/Wh)</span><span>Saudi Arabia from December 2026</span><span>/3.412</span></div>
          <div class="meps-conv-row"><span>EU SEER (EN 14825)</span><span>EU</span><span>1.113 x X - 0.639</span></div>
          <div class="meps-conv-row"><span>EER, fixed-speed (W/W)</span><span>Saudi Arabia 2018 (/3.412 first), South Africa, Nigeria 2017, ECOWAS, Brazil 2019, China 2010</span><span>x 1.062</span></div>
          <div class="meps-conv-row"><span>Weighted COP</span><span>Singapore</span><span>1.1917 x X + 0.3111 (NEA)</span></div>
        </div>
        <p>
          Australia is not shown: its AEER metric embeds inactive power and no published conversion to ISO CSPF
          exists (IEA 4E, 2020). For Nigeria, 3.10 for 2026 is the one-star level of the national standards
          organisation; the 2029 and 2031 values are estimates scaled from it. EER-derived and estimated points are drawn
          with hollow markers.
        </p>
      {:else if selectedAppliance === 'Refrigerator'}
        <h4><i class="fa-solid fa-flask"></i> Refrigerator Index Note</h4>
        <p>
          Only jurisdictions that regulate refrigerators on an index metric are plotted: the EU (EEI, Regulation
          2019/2019) and its legal mirrors UK, Turkey and Switzerland (Switzerland reached EEI 100 three years
          ahead of the EU), plus SADC and EAC (R = AECMax / AEC per IEC 62552 at 24°C) and the U4E Model
          Regulation (same R metric). The chart shows <strong>Index = 100 / R</strong>, where 100 marks the
          reference line. Lower = more stringent.
        </p>
        <p>
          EU EEI (new 2021 scale) is a sister metric plotted on the same axis: for a typical 400L combi the EU
          reference line sits roughly 5 to 12% below the U4E/SADC line, so small cross-scheme differences are not
          meaningful. Countries regulating in absolute kWh/yr on their own test methods (USA, China, India, Japan,
          Korea, Brazil, Singapore, Australia) cannot be placed on this axis without unpublished conversions and
          are therefore not shown.
        </p>
      {:else}
        <h4><i class="fa-solid fa-flask"></i> Fan Metric Note</h4>
        <p>
          No universal fan efficiency metric exists. India and China use max wattage (W, lower = better),
          while the USA uses CFM/W (higher = better). Values are shown in national metrics.
        </p>
      {/if}
      <p class="meps-caveat">
        Per Park et al. (2020), these conversions are suitable for initial cross-country comparison but not for
        compliance purposes. Test conditions, product scope, and climate assumptions affect real-world equivalence.
        Full derivations and references: MEPS Review 2026 calculation workbook.
      </p>
    </div>
  {/if}

  <div class="chart-source">
    {#if selectedAppliance === 'AC'}Brazil's small drop in 2023 comes from a new way of measuring. The EU limit has not changed since 2014. China has two limits for inverter units: the line shows units that also heat, the single point units that only cool. Japan's value is an average that each manufacturer must reach, not a limit for every unit. The U4E lines start in 2019, when the <a href="https://united4efficiency.org/wp-content/uploads/2021/11/U4E_AC_Model-Regulation_EN_2021-11-08.pdf" target="_blank" rel="noopener noreferrer">model regulation</a> was published, and show the values of that edition (Table 5). U4E published an <a href="https://united4efficiency.org/resource/model-regulation-guidelines-for-energy-efficient-and-climate-friendly-air-conditioners-and-air-to-air-heat-pumps/" target="_blank" rel="noopener noreferrer">updated edition</a> in 2026, which the chart does not use yet. The lines are for developing and emerging countries and for units up to 4.5 kW that only cool. Larger units have lower values, and units that also heat are measured differently, so China's line is only a rough comparison. {/if}Values checked against legal texts where available (July 2026, Brazil and Saudi Arabia December 2026). Sources: national regulations (point at a marker);
    <a href="https://escholarship.org/uc/item/5jh2g8v5" target="_blank" rel="noopener noreferrer">Park et al. 2020 (conversions)</a>;
    <a href="https://united4efficiency.org" target="_blank" rel="noopener noreferrer">UNEP U4E</a>;
    <a href="https://cprc-clasp.ngo/" target="_blank" rel="noopener noreferrer">CLASP CPRC</a>;
    <a href="https://www.iea.org/policies" target="_blank" rel="noopener noreferrer">IEA Policies DB</a>
    &middot;
    <a href="/methodology/meps-stringency" style="font-weight: 700;">Methodology</a>
  </div>
</div>

<style>
  .meps-level-chart {
    padding: 1rem 0;
  }

  .chart-header {
    margin-bottom: 0.5rem;
  }

  .chart-title {
    font-size: 1.1rem;
    font-weight: 700;
    color: #333;
    display: flex;
    align-items: center;
  }

  .chart-subtitle {
    font-size: 0.78rem;
    color: #475569;
    display: block;
    margin-top: 0.15rem;
  }

  .meps-tab-row {
    display: flex;
    gap: 0.4rem;
    margin: 0.5rem 0;
    flex-wrap: wrap;
  }

  .chart-pill {
    font-size: 0.75rem;
    font-weight: 600;
    padding: 0.25rem 0.75rem;
    border-radius: 999px;
    border: 1px solid #e2e8f0;
    background: white;
    color: #666;
    cursor: pointer;
    transition: all 0.2s ease;
    font-family: inherit;
  }

  .chart-pill:hover {
    border-color: #3D6B6B;
    color: #3D6B6B;
  }

  .chart-pill.active {
    background: #3D6B6B;
    color: white;
    border-color: #3D6B6B;
  }

  /* Country toggles */
  .meps-country-toggles {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem 0.6rem;
    margin: 0.4rem 0 0.6rem;
  }

  .meps-country-dot {
    display: inline-block;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    border: 1px solid #fff;
    margin-right: 0.4rem;
  }

  /* U4E climate group selector */
  .meps-climate-row {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    flex-wrap: wrap;
    margin: 0.2rem 0 0.4rem;
  }

  .meps-climate-label {
    font-size: 0.75rem;
    font-weight: 600;
    color: #64748b;
    white-space: nowrap;
  }

  .chart-container {
    width: 100%;
    height: 400px;
  }

  /* Legend note */









  /* Methodology */
  .meps-methodology-toggle {
    margin: 0.5rem 0;
  }



  .meps-methodology-card {
    background: linear-gradient(135deg, #f8fafb, #f0f7f0);
    border: 1px solid #e2e8f0;
    border-left: 3px solid #52B788;
    border-radius: 12px;
    padding: 0.75rem 1rem;
    margin: 0.5rem 0;
  }

  .meps-methodology-card h4 {
    font-size: 0.82rem;
    font-weight: 700;
    color: #2D7D5A;
    margin: 0 0 0.5rem;
    display: flex;
    align-items: center;
    gap: 0.4rem;
  }

  .meps-methodology-card h4 i {
    color: #52B788;
  }

  .meps-methodology-card p {
    font-size: 0.75rem;
    color: #555;
    line-height: 1.6;
    margin: 0 0 0.5rem;
  }

  .meps-conversion-table {
    display: flex;
    flex-direction: column;
    gap: 0;
    margin: 0.5rem 0;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    overflow: hidden;
  }

  .meps-conv-row {
    display: grid;
    grid-template-columns: 1.2fr 1.5fr 0.8fr;
    gap: 0.5rem;
    padding: 0.35rem 0.6rem;
    font-size: 0.75rem;
    color: #555;
    border-bottom: 1px solid #f1f5f9;
  }

  .meps-conv-row:last-child {
    border-bottom: none;
  }

  .meps-conv-row.header {
    background: #f0f4f0;
    font-weight: 700;
    color: #333;
    font-size: 0.75rem;
  }

  .meps-conv-row:not(.header):nth-child(even) {
    background: #fafbfc;
  }

  .meps-caveat {
    font-size: 0.75rem;
    color: #64748b;
    font-style: italic;
    margin: 0.4rem 0 0;
  }

  .chart-source {
    font-size: 0.75rem;
    color: #64748b;
    text-align: right;
    margin-top: 0.5rem;
    font-style: italic;
  }

  .chart-source a {
    color: #2D7D5A;
    text-decoration: none;
    border-bottom: 1px solid rgba(45, 125, 90, 0.3);
    transition: color 0.2s ease;
  }

  .chart-source a:hover {
    color: #1A5E40;
    border-bottom-color: #1A5E40;
  }

  @media (max-width: 768px) {
    .meps-country-toggles {
      gap: 0.2rem 0.4rem;
    }

    .chart-container {
      height: 320px;
    }

    .meps-conv-row {
      grid-template-columns: 1fr;
      gap: 0.1rem;
    }
  }
</style>
