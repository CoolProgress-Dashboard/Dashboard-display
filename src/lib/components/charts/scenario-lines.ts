/**
 * Shared look for scenario line charts, in the style of the Strategic Summary chart:
 * a shaded area between neighbouring lines, and value and name at the end of each line instead of a legend.
 * Lines are straight between the data years. Used by the Emissions and Refrigerant Transition pages.
 */
import { get } from 'svelte/store';
import { newDesign } from '$lib/stores/design';
import { rgba } from '$lib/components/shared/colors';
import { mt } from '$lib/components/shared/config';

export const CHART_FONT = get(newDesign) ? "'Hanken Grotesk', system-ui, sans-serif" : "'IBM Plex Sans', system-ui, sans-serif";
const INK = '#0f172a';
const TEXT = '#334155';

export type ScenarioLine = { name: string; color: string; data: [number, number][] };

const axisFmt = (v: number) => v.toLocaleString('en-GB', { maximumFractionDigits: 0 });

/** Small line under the name at the end of a line: the first series against its start, the others against the first */
export function endNote(lines: ScenarioLine[], i: number, startYear: number): string {
  const last = (l: ScenarioLine) => l.data[l.data.length - 1]?.[1];
  const ref = i === 0 ? lines[0].data.find(d => d[0] === startYear)?.[1] : last(lines[0]);
  const end = last(lines[i]);
  if (!ref || end == null) return '';
  if (i === 0) return `${(end / ref).toFixed(1)} times ${startYear}`;
  const pct = Math.round((1 - end / ref) * 100);
  return pct >= 0 ? `${pct}% below` : `${-pct}% above`;
}

/** lines: highest scenario first. startYear carries the start label. */
export function scenarioLinesOption(lines: ScenarioLine[], o: { min: number; max: number; startYear: number; unit: string; caption: string; startLabelBelow?: boolean }) {
  const start = lines[0].data.find(d => d[0] === o.startYear);
  // Area between line i and the next one, over the years that both have
  const band = (i: number) => {
    const lower = lines[i + 1].data;
    const upper = lines[i].data.filter(d => lower.some(l => l[0] === d[0]));
    const edge = [...upper, ...lower.filter(l => upper.some(u => u[0] === l[0])).reverse()];
    return {
      type: 'custom', silent: true, tooltip: { show: false }, z: 1, data: [[o.max, 0]],
      renderItem: (_: unknown, api: any) => ({
        type: 'polygon', shape: { points: edge.map(d => api.coord(d)) }, style: { fill: rgba(lines[i + 1].color, 0.15) },
      }),
    };
  };
  const label = (i: number, narrow: boolean) => {
    const end = lines[i].data[lines[i].data.length - 1]?.[1] ?? 0;
    return narrow ? `{v|${mt(end)}}` : `{v|${mt(end)}}  {n|${lines[i].name}}\n{t|${endNote(lines, i, o.startYear)}}`;
  };

  return {
    baseOption: {
      textStyle: { fontFamily: CHART_FONT },
      animationDuration: 1200,
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'line', lineStyle: { type: 'solid', color: '#94a3b8' } },
        backgroundColor: '#fff', borderColor: '#e2e8f0', padding: [10, 14],
        textStyle: { color: TEXT, fontSize: 13, fontFamily: CHART_FONT },
        formatter: (params: any[]) => {
          const rows = params.filter(p => p.seriesType === 'line' && p.value?.[1] != null);
          if (!rows.length) return '';
          const top = rows.find(p => p.seriesName === lines[0].name)?.value[1];
          return `<strong style="color:${INK}">${rows[0].value[0]}</strong><br/>` + rows.map(p => {
            const pct = top && p.seriesName !== lines[0].name ? Math.round((1 - p.value[1] / top) * 100) : 0;
            return `${p.marker}${p.seriesName}: <strong style="color:${INK}">${mt(p.value[1])} ${o.unit}</strong>${pct > 0 ? ` (${pct}% below)` : ''}`;
          }).join('<br/>');
        },
      },
      title: { show: !!o.caption, text: o.caption, left: 0, top: 0, textStyle: { fontSize: 13, fontWeight: 700, color: TEXT, fontFamily: CHART_FONT } },
      legend: { show: false, data: lines.map(l => l.name), bottom: 0, icon: 'circle', itemWidth: 10, itemHeight: 10, textStyle: { fontSize: 12, color: TEXT } },
      grid: { left: 44, right: 230, top: 44, bottom: 30 },
      xAxis: {
        type: 'value', min: o.min, max: o.max, interval: 5,
        splitLine: { show: false }, axisTick: { show: false }, axisLine: { lineStyle: { color: '#94a3b8' } },
        axisLabel: { show: false },
      },
      yAxis: {
        type: 'value', splitNumber: 4,
        axisLabel: { fontSize: 12, color: '#64748b', formatter: axisFmt },
        axisLine: { show: false }, axisTick: { show: false },
        splitLine: { lineStyle: { color: '#e2e8f0' } },
      },
      series: [
        ...lines.map((l, i) => ({
          name: l.name, type: 'line', data: l.data, clip: false, z: 5 + i,
          lineStyle: { width: 3.5, color: l.color, cap: 'round', join: 'round' },
          itemStyle: { color: l.color, borderColor: '#fff', borderWidth: 2 },
          symbol: 'circle', showAllSymbol: true,
          // Dots only where they mean something: at the start and at the end
          symbolSize: (_: unknown, p: any) => {
            const x = l.data[p.dataIndex]?.[0];
            return x === o.max || (i === 0 && x === o.startYear) ? 13 : 0;
          },
          emphasis: { disabled: true },
          endLabel: {
            show: true, distance: 14, minMargin: 8, valueAnimation: false, formatter: () => label(i, false), lineHeight: 20,
            rich: {
              v: { fontSize: 24, fontWeight: 800, color: INK, lineHeight: 26 },
              n: { fontSize: 13, fontWeight: 700, color: INK },
              t: { fontSize: 12, color: TEXT, lineHeight: 16 },
            },
          },
          labelLayout: { moveOverlap: 'shiftY' },
          ...(i === 0 && start ? {
            markPoint: {
              silent: true, symbol: 'circle', symbolSize: 1, itemStyle: { color: 'transparent' },
              data: [{ coord: start }],
              label: {
                show: true, position: o.startLabelBelow ? 'bottom' : 'top', align: 'left', offset: o.startLabelBelow ? [4, 12] : [4, -20], formatter: `{v|${mt(start[1])}} {t|in ${o.startYear}}`,
                rich: { v: { fontSize: 18, fontWeight: 800, color: INK }, t: { fontSize: 13, fontWeight: 600, color: TEXT } },
              },
            },
          } : {}),
        })),
        ...lines.slice(1).map((_, i) => band(i)),
        // Year labels: only the five-year marks, also when the axis starts in between
        {
          type: 'custom', silent: true, tooltip: { show: false }, clip: false,
          data: Array.from({ length: Math.floor(o.max / 5) - Math.ceil(o.min / 5) + 1 }, (_, k) => [(Math.ceil(o.min / 5) + k) * 5, 0]),
          renderItem: (_: unknown, api: any) => {
            const year = api.value(0);
            const [x, y] = api.coord([year, 0]);
            // Phones: only the start and the last year fit
            if (api.getWidth() <= 620 && year !== o.startYear && year !== o.max) return;
            return { type: 'text', style: { text: String(year), x: year === o.max ? x + 8 : x, y: y + 10, align: year === o.max ? 'right' : 'center', fill: TEXT, font: `600 13px ${CHART_FONT}` } };
          },
        },
      ],
    },
    // Phones: names move into a legend, only the values stay at the line ends
    media: [{
      query: { maxWidth: 620 },
      option: {
        legend: { show: true },
        title: { textStyle: { fontSize: 12, width: 190, overflow: 'break' } },
        grid: { right: 92, top: 62, bottom: 104 },
        series: lines.map((_, i) => ({ endLabel: { formatter: () => label(i, true), rich: { v: { fontSize: 18 } } }, ...(i === 0 && start ? { markPoint: { label: { show: false } } } : {}) })),
      },
    }, { option: {
        legend: { show: false }, grid: { right: 230, top: 44, bottom: 30 },
        series: lines.map((_, i) => ({ endLabel: { formatter: () => label(i, false), rich: { v: { fontSize: 24 } } }, ...(i === 0 && start ? { markPoint: { label: { show: true } } } : {}) })),
    } }],
  };
}
