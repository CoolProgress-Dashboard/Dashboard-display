<script lang="ts">
  import { CHART_FONT } from '$lib/components/charts/scenario-lines';
  import { onMount } from 'svelte';
  import { peakLoadByProjected as sorted, globalBaselineAvg } from '$lib/data/peak-load-data';
  import { DIV, CHROME, rgba } from '$lib/components/shared/colors';

  let chartContainer: HTMLElement;
  let chartInstance: any;

  onMount(async () => {
    const echarts = await import('echarts');

    chartInstance = echarts.init(chartContainer);

    const avgPercent = globalBaselineAvg.percent;
    const countries = sorted.map(d => d.country);
    const baseline = sorted.map(d => d.baselinePercent);
    const projected = sorted.map(d => d.projectedPercent);

    const narrow = chartContainer.clientWidth < 620;
    const option = {
      textStyle: { fontFamily: CHART_FONT },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params: any[]) => {
          const country = params[0].name;
          let html = `<strong>${country}</strong><br/>`;
          for (const p of params) {
            html += `${p.marker} ${p.seriesName}: <strong>${p.value}%</strong><br/>`;
          }
          return html + `Growth: +${params[1].value - params[0].value} points`;
        }
      },
      legend: {
        data: ['2016', '2050 (IEA Baseline Scenario)'],
        bottom: 0,
        left: narrow ? 0 : 'center',
        orient: narrow ? 'vertical' : 'horizontal',
        icon: 'circle', itemWidth: 10, itemHeight: 10,
        textStyle: { fontSize: narrow ? 11 : 13, color: '#334155' }
      },
      grid: {
        left: 0,
        right: narrow ? 8 : 92,
        bottom: narrow ? 64 : 44,
        top: 40,
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: countries,
        axisLabel: {
          fontSize: 12,
          fontWeight: 600,
          color: '#334155',
          rotate: narrow ? 90 : 0,
          width: narrow ? 110 : 84,
          overflow: 'break',
          interval: 0
        },
        axisLine: { lineStyle: { color: '#e2e8f0' } }
      },
      yAxis: {
        type: 'value',
        name: '% of peak load',
        nameTextStyle: { fontSize: 13, fontWeight: 700, color: '#334155', align: 'left' },
        max: 50,
        axisLabel: {
          fontSize: 12,
          color: CHROME.AXIS_LABEL,
          formatter: '{value}%'
        },
        splitLine: { lineStyle: { color: CHROME.SPLIT_LINE } },
        axisLine: { show: false }
      },
      series: [
        {
          name: '2016',
          type: 'bar',
          data: baseline,
          label: { show: !narrow, position: 'top', fontSize: 12, fontWeight: 600, color: '#334155', textBorderColor: '#fff', textBorderWidth: 3, formatter: '{c}%' },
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
            symbol: 'none',
            data: [
              {
                yAxis: avgPercent,
                label: {
                  show: !narrow, // the subtitle names it on phones
                  formatter: `World 2016\n${avgPercent}%`,
                  position: 'end',
                  lineHeight: 16,
                  fontSize: 12,
                  fontWeight: 700,
                  color: '#334155',
                  textBorderColor: '#fff',
                  textBorderWidth: 3
                },
                lineStyle: { type: 'solid', color: CHROME.DEMARCATION }
              }
            ]
          }
        },
        {
          name: '2050 (IEA Baseline Scenario)',
          type: 'bar',
          data: projected,
          label: { show: true, position: 'top', fontSize: narrow ? 12 : 13, fontWeight: 800, color: '#0f172a', formatter: '{c}%' },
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
      Cooling could reach 45% of India's peak electricity demand by 2050
    </div>
    <span class="chart-subtitle">
      Share of cooling in peak electricity load, 2016 and 2050, under current and announced policies, read from Figure 3.10 of the IEA report. The line marks the world average in 2016 ({globalBaselineAvg.percent}%).
    </span>
  </div>
  <div class="chart-container" bind:this={chartContainer}></div>
  <div class="chart-source">
    Source: <a href="https://www.iea.org/reports/the-future-of-cooling" target="_blank" rel="noopener noreferrer">IEA Future of Cooling (2018)</a> | <a href="/methodology/peak-load" style="font-weight: 600;">Methodology</a>
  </div>
</div>

<style>
  .peak-load-chart {
    padding: 1rem 0;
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
    color: #475569;
    display: block;
    margin-top: 0.15rem;
  }

  .chart-container {
    width: 100%;
    height: 360px;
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
    border-bottom: 1px solid rgba(61, 107, 107, 0.3);
    transition: color 0.2s ease;
  }

  .chart-source a:hover {
    color: #1A5E56;
    border-bottom-color: #1A5E56;
  }
</style>
