<script lang="ts">
  import { CHART_FONT } from '$lib/components/charts/scenario-lines';
  import { onMount } from 'svelte';
  import waterfall from '$lib/data/gcp_waterfall.json';

  // Reproduction of the Cool Coalition GCP Progress Dashboard waterfall
  // (feedback PO-08). Data: src/lib/data/gcp_waterfall.json, extracted from
  // the origin page and dated there.

  let chartContainer: HTMLElement;
  let chartInstance: any;

  const COLORS: Record<string, string> = {
    Direct: '#8FBBD9',
    Indirect: '#3B6B9E',
    'Growth': '#7B5269',
    'BAU Cooling Measures': '#D4A843',
    'Best Cooling Measures': '#C27050',
    'Best Cooling Measures + Zero-Carbon Electricity': '#2D7D5A',
  };

  type Column =
    | { kind: 'pillar'; label: string; direct: number; indirect: number; total: number }
    | { kind: 'bridge'; group: string; value: number; from: number; to: number };

  // Build the column sequence: pillar, its following bridge steps, next pillar...
  function buildColumns(): Column[] {
    const cols: Column[] = [];
    let running = 0;
    waterfall.scenarios.forEach((s: any, i: number) => {
      const total = Math.round((s.direct + s.indirect) * 10) / 10;
      cols.push({ kind: 'pillar', label: SCENARIO_NAMES[i], direct: s.direct, indirect: s.indirect, total });
      running = total;
      const group = waterfall.changes[i];
      if (group) {
        for (const step of group.steps) {
          const next = Math.round((running + step) * 10) / 10;
          cols.push({ kind: 'bridge', group: group.name, value: step, from: running, to: next });
          running = next;
        }
      }
    });
    return cols;
  }

  const retrievedOn = new Date(waterfall.retrieved).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

  // Plain names for the scenarios and steps of the source
  const SCENARIO_NAMES = ['2022', '2050 without\nmeasures', '2050 with\ntoday\'s policies', '2050 with best\ncooling measures', '2050 with clean\nelectricity too'];
  const STEP_NAMES: Record<string, string> = {
    Direct: 'Refrigerant emissions',
    Indirect: 'Electricity emissions',
    'BAU Cooling Measures': "Today's policies",
    'Best Cooling Measures': 'Best cooling measures',
    'Best Cooling Measures + Zero-Carbon Electricity': 'Clean electricity and further refrigerant cuts',
  };
  const stepName = (n: string) => STEP_NAMES[n] ?? n;

  // Pledge target: at least 68% below 2022
  const PLEDGE_GT = Math.round((waterfall.scenarios[0].direct + waterfall.scenarios[0].indirect) * 0.32 * 10) / 10;

  function buildOption() {
    const cols = buildColumns();
    const narrow = (chartContainer?.clientWidth ?? 999) < 480;
    const categories = cols.map((c) => (c.kind === 'pillar' ? c.label : ''));

    const seriesNames = ['Direct', 'Indirect', ...waterfall.changes.map((g: any) => g.name)];
    const data: Record<string, (number | null)[]> = { __base: [] };
    seriesNames.forEach((n) => (data[n] = []));

    cols.forEach((c) => {
      if (c.kind === 'pillar') {
        data.__base.push(0);
        data.Direct.push(c.direct);
        data.Indirect.push(c.indirect);
        waterfall.changes.forEach((g: any) => data[g.name].push(null));
      } else {
        data.__base.push(Math.min(c.from, c.to));
        data.Direct.push(null);
        data.Indirect.push(null);
        waterfall.changes.forEach((g: any) =>
          data[g.name].push(g.name === c.group ? Math.abs(c.value) : null)
        );
      }
    });

    const series: any[] = [
      {
        name: '__base',
        type: 'bar',
        stack: 'wf',
        itemStyle: { color: 'transparent' },
        emphasis: { itemStyle: { color: 'transparent' } },
        tooltip: { show: false },
        data: data.__base,
        barWidth: '58%',
        silent: true,
        markLine: {
          silent: true,
          symbol: 'none',
          data: [{ yAxis: PLEDGE_GT }],
          lineStyle: { type: 'solid', color: '#0f172a', width: 1.5 },
          label: { position: 'end', formatter: `Pledge\ntarget ${PLEDGE_GT.toFixed(1)}`, fontSize: 12, fontWeight: 700, lineHeight: 15, color: '#0f172a' },
        },
      },
      ...seriesNames.map((name) => ({
        name,
        type: 'bar',
        stack: 'wf',
        itemStyle: { color: COLORS[name], borderRadius: 2 },
        data: data[name],
        // Total label on top of each pillar bar (rendered on the Indirect
        // segment, which is the top of the stack; near-zero bar has 0
        // indirect, so the Direct segment carries it there)
        label:
          name === 'Indirect' || name === 'Direct'
            ? {
                show: true,
                position: 'top',
                fontSize: 12,
                fontWeight: 700 as const,
                color: '#334155',
                formatter: (p: any) => {
                  const col = cols[p.dataIndex];
                  if (col.kind !== 'pillar') return '';
                  if (name === 'Indirect' && col.indirect > 0) return col.total.toFixed(1);
                  if (name === 'Direct' && col.indirect === 0) return col.total.toFixed(1);
                  return '';
                },
              }
            : {
                show: !narrow, position: 'top', fontSize: 11, color: '#475569',
                formatter: (p: any) => {
                  const col = cols[p.dataIndex];
                  return col.kind === 'bridge' ? `${col.value > 0 ? '+' : '−'}${Math.abs(col.value).toFixed(1)}` : '';
                },
              },
      })),
    ];

    return {
      textStyle: { fontFamily: CHART_FONT },
      tooltip: {
        trigger: 'item',
        confine: true,
        formatter: (params: any) => {
          const col = cols[params.dataIndex];
          if (!col) return '';
          if (col.kind === 'pillar') {
            return (
              `<strong>${col.label.replace(/\n/g, ' ')}</strong><br/>` +
              `Refrigerant emissions: <strong>${col.direct.toFixed(1)}</strong> Gt CO₂e<br/>` +
              `Electricity emissions: <strong>${col.indirect.toFixed(1)}</strong> Gt CO₂e<br/>` +
              `Total: <strong>${col.total.toFixed(1)}</strong> Gt CO₂e`
            );
          }
          const sign = col.value > 0 ? '+' : '−';
          return (
            `<strong>${stepName(col.group)}</strong><br/>` +
            `${sign}${Math.abs(col.value).toFixed(1)} Gt CO₂e ` +
            `<span style="color: #64748b">(${col.from.toFixed(1)} → ${col.to.toFixed(1)})</span>`
          );
        },
      },
      legend: {
        show: true,
        bottom: 0,
        left: 0,
        itemWidth: 12,
        itemHeight: 12,
        selectedMode: false,
        textStyle: { fontSize: 12, color: '#475569' },
        data: seriesNames,
        formatter: stepName,
      },
      grid: { left: 0, right: narrow ? 62 : 84, top: '10%', bottom: narrow ? 84 : '22%', containLabel: true },
      xAxis: {
        type: 'category',
        data: categories,
        axisTick: { show: false },
        axisLine: { lineStyle: { color: '#e2e8f0' } },
        axisLabel: {
          interval: 0,
          fontSize: narrow ? 9 : 11,
          // Phones: one word per line, so that the five labels do not run into each other
          ...(narrow ? { formatter: (v: string) => v.replace(/[ -]/g, '\n') } : {}),
          fontWeight: 700,
          color: '#334155',
          lineHeight: narrow ? 11 : 15,
        },
      },
      yAxis: {
        type: 'value',
        name: 'Emissions (Gt CO₂e)',
        nameTextStyle: { fontSize: 12, color: '#334155', fontWeight: 600, align: 'left' },
        max: 10,
        axisLabel: { fontSize: 12, color: '#334155' },
        splitLine: { lineStyle: { color: '#f1f5f9' } },
      },
      series,
    };
  }

  // Synchronous onMount so Svelte receives the cleanup (an async onMount returns a
  // Promise and its cleanup never runs, leaking the ECharts instance and observer).
  onMount(() => {
    let destroyed = false;
    let resizeObserver: ResizeObserver | null = null;

    import('echarts').then((echarts) => {
      if (destroyed || !chartContainer) return;
      chartInstance = echarts.init(chartContainer);
      chartInstance.setOption(buildOption());
      resizeObserver = new ResizeObserver(() => chartInstance?.resize());
      resizeObserver.observe(chartContainer);
    });

    return () => {
      destroyed = true;
      resizeObserver?.disconnect();
      resizeObserver = null;
      chartInstance?.dispose();
      chartInstance = null;
    };
  });
</script>

<div class="gcp-waterfall card-panel chart-card">
  <div class="chart-header">
    <div class="chart-title">
      The pledge target needs clean electricity as well as better cooling
    </div>
    <span class="chart-subtitle">
      Emissions from cooling worldwide in billion tonnes of CO&#8322;e (Gt), 2022 and four scenarios for 2050. The dark line is the pledge target, at least 68% below 2022.
    </span>
  </div>

  <div class="chart-container" bind:this={chartContainer}></div>

  <p class="chart-note">
    <strong>Why does this chart say 6.1 and other pages 7.2?</strong> The chart shows the values of the Cool Coalition dashboard. Its 6.1 Gt for 2050 with today's policies is also the figure in UNEP's Global Cooling Watch 2023.
    Progress and the Strategic Summary use the <a href="https://www.unep.org/resources/global-cooling-watch-2025" target="_blank" rel="noopener noreferrer">2025 edition</a>, in which Business as usual (UNEP) reaches 7.2 Gt. UNEP updated its model in between, for example for the effect of extreme heat. The starting point (4.1 Gt) and the pledge target (1.3 Gt) are the same in both. The best cooling measures reach 2.4 Gt here and 2.6 Gt there.
  </p>

  <div class="chart-source">
    Source:
    <a href={waterfall.source_url} target="_blank" rel="noopener noreferrer">Cool Coalition, GCP Progress Dashboard</a>, read on {retrievedOn}
  </div>
</div>

<style>
  .gcp-waterfall {
    padding: 1rem 0;
    margin-top: 1rem;
  }

  .chart-note { font-size: 0.85rem; color: #334155; line-height: 1.55; margin: 0.5rem 0; }

  .chart-header {
    margin-bottom: 0.5rem;
  }

  .chart-title {
    font-size: 1.05rem;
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

  .chart-container {
    width: 100%;
    height: 420px;
  }

  .chart-source {
    font-size: 0.75rem;
    color: #64748b;
    text-align: right;
    margin-top: 0.4rem;
    font-style: italic;
  }

  .chart-source a {
    color: #2D7D5A;
    text-decoration: none;
    border-bottom: 1px solid rgba(45, 125, 90, 0.3);
  }

  @media (max-width: 768px) {
    .chart-container {
      height: 400px;
    }
  }
</style>
