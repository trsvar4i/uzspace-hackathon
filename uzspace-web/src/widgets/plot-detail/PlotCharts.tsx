import { useEffect, useRef } from 'react';
import * as echarts from 'echarts/core';
import { BarChart, LineChart } from 'echarts/charts';
import { GridComponent, MarkAreaComponent, MarkLineComponent, TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import type { Recovery, YearStatus } from '@/entities/plot/analytics';
import type { Weather } from '@/entities/plot/model';
import { fmtNdvi } from '@/shared/lib/format';
import { fmtDM } from './labels';

echarts.use([LineChart, BarChart, GridComponent, TooltipComponent, MarkLineComponent, MarkAreaComponent, CanvasRenderer]);
const FONT = 'Onest Variable, system-ui, sans-serif';
const tip = { backgroundColor: '#ecf2e8', borderWidth: 0, textStyle: { color: '#0d130f', fontSize: 12, fontFamily: FONT } };
const axis = { color: '#9aa89d', fontSize: 11 };

function useChart(build: (c: echarts.ECharts) => void, deps: unknown[]) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const chart = echarts.init(el.current!, undefined, { renderer: 'canvas' });
    build(chart);
    const ro = new ResizeObserver(() => chart.resize());
    ro.observe(el.current!);
    return () => { ro.disconnect(); chart.dispose(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return el;
}

/** Сезон участка: коридор собственной нормы, линия нормы и факт выбранного года. */
export function SignatureChart({ status, dates, label, others = [] }: { status: YearStatus; dates: string[]; label: string; others?: number[][] }) {
  const { signature: s, observed } = status;
  const el = useChart((c) => c.setOption({
    textStyle: { fontFamily: FONT }, animationDuration: 500, animationEasing: 'cubicOut',
    grid: { left: 6, right: 14, top: 14, bottom: 4, containLabel: true },
    tooltip: { trigger: 'axis', ...tip, formatter: (p: { dataIndex: number }[]) => { const i = p[0].dataIndex; return `${fmtDM(dates[i])}<br/>Факт: <b>${fmtNdvi(observed[i])}</b><br/>Норма: ${fmtNdvi(s.norm[i])}<br/>Коридор: ${fmtNdvi(s.low[i])}–${fmtNdvi(s.high[i])}`; } },
    xAxis: { type: 'category', data: dates.map(fmtDM), boundaryGap: false, axisLine: { lineStyle: { color: '#36453b' } }, axisTick: { show: false }, axisLabel: axis },
    yAxis: { type: 'value', min: 0, max: 0.9, splitNumber: 3, axisLabel: { ...axis, formatter: (v: number) => fmtNdvi(v) }, splitLine: { lineStyle: { color: '#26322a' } } },
    series: [
      ...others.map((v) => ({ type: 'line', data: v, symbol: 'none', silent: true, lineStyle: { color: '#7f8d83', width: 1, opacity: 0.35 } })),
      { type: 'line', stack: 'band', data: s.low, symbol: 'none', lineStyle: { opacity: 0 }, silent: true },
      { type: 'line', stack: 'band', data: s.high.map((h, i) => h - s.low[i]), symbol: 'none', lineStyle: { opacity: 0 }, areaStyle: { color: 'rgba(124,192,85,0.2)' }, silent: true },
      { type: 'line', data: s.norm, symbol: 'none', lineStyle: { color: '#9aa89d', type: 'dashed', width: 1.5 }, silent: true },
      { type: 'line', data: observed, symbolSize: 7, lineStyle: { color: status.status === 'below' ? '#ff6b57' : '#e8eee6', width: 2.5 }, itemStyle: { color: status.status === 'below' ? '#ff6b57' : '#e8eee6' } },
    ],
  }), [status, dates, others]);
  return <div ref={el} role="img" aria-label={`${label}: NDVI по датам. ${observed.map((v, i) => `${fmtDM(dates[i])}: факт ${fmtNdvi(v)}, норма ${fmtNdvi(s.norm[i])}`).join('; ')}`} className="h-[190px] w-full" />;
}

/** Осадки по годам (% нормы); выбранный год выделен. */
export function WeatherChart({ weather, year }: { weather: Weather[]; year: number }) {
  const el = useChart((c) => c.setOption({
    textStyle: { fontFamily: FONT }, animationDuration: 400,
    grid: { left: 6, right: 6, top: 18, bottom: 4, containLabel: true },
    tooltip: { trigger: 'item', ...tip, formatter: (p: { name: string; value: number }) => `${p.name}: осадки ${p.value > 0 ? '+' : '−'}${Math.abs(p.value)}% от нормы` },
    xAxis: { type: 'category', data: weather.map((w) => String(w.year)), axisTick: { show: false }, axisLine: { lineStyle: { color: '#36453b' } }, axisLabel: axis },
    yAxis: { type: 'value', min: -60, max: 30, splitNumber: 3, axisLabel: { ...axis, formatter: (v: number) => `${v}%` }, splitLine: { lineStyle: { color: '#26322a' } } },
    series: [{ type: 'bar', barWidth: 16, data: weather.map((w) => ({ value: w.precipIndex, itemStyle: { color: w.year === year ? (w.precipIndex < 0 ? '#ff6b57' : '#7cc055') : '#36453b', borderRadius: 2 } })) }],
  }), [weather, year]);
  return <div ref={el} role="img" aria-label={`Осадки по годам, % от нормы. ${weather.map((w) => `${w.year}: ${w.precipIndex}%`).join('; ')}`} className="h-[120px] w-full" />;
}

/** Лето по годам: участок против контроля (участки без мер); отмечена дата меры. */
export function RecoveryChart({ r }: { r: Recovery }) {
  const el = useChart((c) => c.setOption({
    textStyle: { fontFamily: FONT }, animationDuration: 500, animationEasing: 'cubicOut',
    grid: { left: 6, right: 14, top: 18, bottom: 4, containLabel: true },
    tooltip: { trigger: 'axis', ...tip, valueFormatter: (v: number) => fmtNdvi(v) },
    xAxis: { type: 'category', data: r.years.map((y) => String(y.year)), boundaryGap: false, axisTick: { show: false }, axisLine: { lineStyle: { color: '#36453b' } }, axisLabel: axis },
    yAxis: { type: 'value', min: 0.2, max: 0.8, splitNumber: 3, axisLabel: { ...axis, formatter: (v: number) => fmtNdvi(v) }, splitLine: { lineStyle: { color: '#26322a' } } },
    series: [
      { name: 'Участок', type: 'line', data: r.years.map((y) => y.plot), symbolSize: 7, lineStyle: { color: '#e6d25a', width: 2.5 }, itemStyle: { color: '#e6d25a' },
        markLine: { silent: true, symbol: 'none', label: { formatter: 'Мера', color: '#e8eee6', fontSize: 11 }, lineStyle: { color: '#9aa89d', type: 'dashed' }, data: [{ xAxis: String(r.interventionYear) }] },
        markArea: { silent: true, data: [
          ...(r.beforeYears.length ? [[{ xAxis: String(r.beforeYears[0]), itemStyle: { color: 'rgba(154,168,157,0.09)' }, name: 'до' }, { xAxis: String(r.beforeYears.at(-1)) }]] : []),
          ...(r.afterYears.length ? [[{ xAxis: String(r.afterYears[0]), itemStyle: { color: 'rgba(124,192,85,0.10)' }, name: 'после' }, { xAxis: String(r.afterYears.at(-1)) }]] : []),
        ] } },
      { name: 'Контроль', type: 'line', data: r.years.map((y) => y.control), symbolSize: 5, lineStyle: { color: '#9aa89d', width: 2 }, itemStyle: { color: '#9aa89d' } },
    ],
  }), [r]);
  return <div ref={el} role="img" aria-label={`Лето по годам: участок против контроля. ${r.years.map((y) => `${y.year}: участок ${fmtNdvi(y.plot)}, контроль ${fmtNdvi(y.control)}`).join('; ')}`} className="h-[190px] w-full" />;
}
