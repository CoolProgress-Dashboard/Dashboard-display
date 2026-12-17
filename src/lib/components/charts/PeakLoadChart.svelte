<script lang="ts">
  import { onMount } from 'svelte';
  import { peakLoadByProjected as hardcodedByProjected, globalBaselineAvg as hardcodedAvg } from '$lib/data/peak-load-data';
  import { DIV, CHROME, rgba } from '$lib/components/shared/colors';
  import type { PeakLoadRecord } from '$lib/services/dashboard-types';

  export let peakLoadData: PeakLoadRecord[] = [];

  // Rows that do not appear in the IEA Future of Cooling peak-load figures
  // (Fig 1.12 / 3.10). Shown as estimates, not IEA values (ME-39, NU-25, B45, B51, B52).
  const NON_IEA = new Set(['Saudi Arabia', 'Nigeria', 'Japan']);
  const displayName = (c: string) => (NON_IEA.has(c) ? `${c} (est.)` : c);

  let chartContainer: HTMLElement;
  let chartInstance: any;

  onMount(async () => {
    const echarts = await import('echarts');

    chartInstance = echarts.init(chartContainer);

    // Use Supabase data if provided, otherwise fall back to hardcoded
    const sorted = peakLoadData.length > 0
      ? [...peakLoadData]
          .filter(d => !d.is_global_avg && d.projected_percent != null)
          .sort((a, b) => (b.projected_percent ?? 0) - (a.projected_percent ?? 0))
      : hardcodedByProjected;

    const avgRecord = peakLoadData.find(d => d.is_global_avg);
    const avgPercent = avgRecord ? avgRecord.baseline_percent : hardcodedAvg.percent;

    const countries = sorted.map((d: any) => displayName(d.country));
    const baseline = peakLoadData.length > 0
      ? sorted.map((d: any) => d.baseline_percent)
      : sorted.map((d: any) => d.baselinePercent);
    const projected = peakLoadData.length > 0
      ? sorted.map((d: any) => d.projected_percent)
      : sorted.map((d: any) => d.projectedPercent);

    const option = {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params: any[]) => {
          const country = params[0].name;
          const entry = (sorted as any[]).find((d: any) => displayName(d.country) === country);
          let html = `<strong>${country}</strong><br/>`;
          for (const p of params) {
            html += `${p.marker} ${p.seriesName}: <strong>${p.value}%</strong><br/>`;
          }
          if (entry) {
            const bp = entry.baseline_percent ?? entry.baselinePercent ?? 0;
            const pp = entry.projected_percent ?? entry.projectedPercent ?? 0;
            const growth = pp - bp;
            html += `<span style="color:#52B788">Growth: +${growth} pp</span><br/>`;
            if (NON_IEA.has(entry.country)) {
              html += `<span style="color:#b45309;font-size:11px">Estimate, not IEA: not shown in the IEA Future of Cooling peak-load figures</span>`;
            } else if (entry.source) {
              html += `<span style="color:#999;font-size:11px">${entry.source}</span>`;
            }
          }
          return html;
        }
      },
      legend: {
        data: ['Baseline (2016; China 2017)', 'Projected 2050 (IEA Baseline Scenario)'],
        bottom: 0,
        textStyle: { fontSize: 11, color: CHROME.AXIS_LABEL }
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '15%',
        top: '10%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: countries,
        axisLabel: {
          fontSize: 10,
          color: CHROME.AXIS_LABEL,
          rotate: 30,
          interval: 0
        },
        axisLine: { lineStyle: { color: '#e2e8f0' } }
      },
      yAxis: {
        type: 'value',
        name: '% of peak load',
        nameTextStyle: { fontSize: 10, color: CHROME.AXIS_LABEL },
        max: 70,
        axisLabel: {
          fontSize: 10,
          color: CHROME.AXIS_LABEL,
          formatter: '{value}%'
        },
        splitLine: { lineStyle: { color: CHROME.SPLIT_LINE } },
        axisLine: { show: false }
      },
      series: [
        {
          name: 'Baseline (2016; China 2017)',
          type: 'bar',
          data: baseline,
          barWidth: '30%',
          itemStyle: {
            color: {
              type: 'linear',
              x: 0, y: 0, x2: 0, y2: 1,
              colorStops: [
                { offset: 0, color: DIV.COOL_DARK },
                { offset: 1, color: '#1A5E56' }
              ]
            },
            borderRadius: [4, 4, 0, 0]
          },
          markLine: {
            silent: true,
            data: [
              {
                yAxis: avgPercent,
                label: {
                  formatter: `Global avg ${avgPercent}%`,
                  position: 'end',
                  fontSize: 10,
                  color: CHROME.AXIS_LABEL
                },
                lineStyle: { type: 'dashed', color: CHROME.DEMARCATION }
              }
            ]
          }
        },
        {
          name: 'Projected 2050 (IEA Baseline Scenario)',
          type: 'bar',
          data: projected,
          barWidth: '30%',
          itemStyle: {
            color: {
              type: 'linear',
              x: 0, y: 0, x2: 0, y2: 1,
              colorStops: [
                { offset: 0, color: DIV.WARM_LIGHT },
                { offset: 1, color: DIV.WARM_MID }
              ]
            },
            borderRadius: [4, 4, 0, 0]
          }
        }
      ]
    };

    chartInstance.setOption(option);

    const resizeObserver = new ResizeObserver(() => chartInstance?.resize());
    resizeObserver.observe(chartContainer);

    return () => {
      resizeObserver.disconnect();
      chartInstance?.dispose();
    };
  });
</script>

<div class="peak-load-chart card-panel">
  <div class="chart-header">
    <div class="chart-title">
      <i class="fa-solid fa-bolt"></i>
      Share of Cooling in Peak Electricity Load
    </div>
    <span class="chart-subtitle">
      2016 vs 2050 under current and announced policies (IEA, 2018). "(est.)" marks estimates that are not IEA values
    </span>
  </div>
  <div class="chart-container" bind:this={chartContainer}></div>
  <div class="chart-source">
    Sources: <a href="https://www.iea.org/reports/the-future-of-cooling" target="_blank" rel="noopener noreferrer">IEA Future of Cooling (2018)</a>; <a href="https://www.heat-international.de/" target="_blank" rel="noopener noreferrer">HEAT GmbH</a> | <a href="/methodology/peak-load" style="font-weight: 600;">Methodology</a>
  </div>
</div>

<style>
  .peak-load-chart {
    padding: 1rem 1.25rem;
  }

  .chart-header {
    margin-bottom: 0.75rem;
  }

  .chart-title {
    font-size: 0.95rem;
    font-weight: 700;
    color: #333;
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .chart-title i {
    color: #2D7D5A;
  }

  .chart-subtitle {
    font-size: 0.78rem;
    color: #888;
    display: block;
    margin-top: 0.15rem;
  }

  .chart-container {
    width: 100%;
    height: 360px;
  }

  .chart-source {
    font-size: 0.65rem;
    color: #aaa;
    text-align: right;
    margin-top: 0.5rem;
    font-style: italic;
  }

  .chart-source a {
    color: #2D7D5A;
    text-decoration: none;
    border-bottom: 1px dotted rgba(61, 107, 107, 0.3);
    transition: color 0.2s ease;
  }

  .chart-source a:hover {
    color: #1A5E56;
    border-bottom-color: #1A5E56;
  }
</style>
