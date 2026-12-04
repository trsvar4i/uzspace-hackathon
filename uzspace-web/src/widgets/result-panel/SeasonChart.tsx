import { useEffect, useRef } from 'react';
import * as echarts from 'echarts/core';
import { LineChart } from 'echarts/charts';
import { GridComponent, TooltipComponent, MarkLineComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import type { Analysis } from '@/entities/analysis/model';
import { fmtDateShort, fmtNdvi } from '@/shared/lib/format';

echarts.use([LineChart, GridComponent, TooltipComponent, MarkLineComponent, CanvasRenderer]);
const FONT = 'Onest Variable, system-ui, sans-serif';

/** Сезон: средний NDVI территории и участка по всем датам набора. Выбранные даты отмечены линиями. */
export default function SeasonChart({ analysis }: { analysis: Analysis }) {
  const el = useRef<HTMLDivElement>(null);
  const { series, from, to, zones } = analysis;
  useEffect(() => {
    const chart = echarts.init(el.current!, undefined, { renderer: 'canvas' });
    const dates = series.map((s) => fmtDateShort(s.date).slice(0, 5));
    const mark = (d: string, name: string) => ({ xAxis: dates[series.findIndex((s) => s.date === d)], label: { formatter: name, color: '#e8eee6', fontSize: 11, position: 'insideEndTop' }, lineStyle: { color: '#66746a', type: 'dashed' } });
    chart.setOption({
      textStyle: { fontFamily: FONT },
      animationDuration: 700, animationEasing: 'cubicOut',
      grid: { left: 6, right: 18, top: 18, bottom: 4, containLabel: true },
      tooltip: { trigger: 'axis', backgroundColor: '#ecf2e8', borderWidth: 0, textStyle: { color: '#0d130f', fontSize: 12, fontFamily: FONT }, valueFormatter: (v: number) => fmtNdvi(v) },
      xAxis: { type: 'category', data: dates, boundaryGap: false, axisLine: { lineStyle: { color: '#36453b' } }, axisTick: { show: false }, axisLabel: { color: '#9aa89d', fontSize: 11 } },
      yAxis: { type: 'value', min: 0, max: 0.8, splitNumber: 4, axisLabel: { color: '#9aa89d', fontSize: 11, formatter: (v: number) => fmtNdvi(v) }, splitLine: { lineStyle: { color: '#26322a' } } },
      series: [
        { name: 'Территория', type: 'line', data: series.map((s) => s.territory), smooth: 0.25, symbolSize: 6, lineStyle: { color: '#7cc055', width: 2.5 }, itemStyle: { color: '#7cc055' }, markLine: { silent: true, symbol: 'none', data: [mark(from, 'До'), mark(to, 'После')] } },
        ...(zones.length ? [{ name: zones[0].label, type: 'line', data: series.map((s) => s.zone), smooth: 0.25, symbolSize: 6, lineStyle: { color: '#ff6b57', width: 2.5 }, itemStyle: { color: '#ff6b57' } }] : []),
      ],
    });
    const ro = new ResizeObserver(() => chart.resize());
    ro.observe(el.current!);
    return () => { ro.disconnect(); chart.dispose(); };
  }, [series, from, to, zones]);
  const alt = series.map((s) => `${fmtDateShort(s.date)}: территория ${fmtNdvi(s.territory)}, участок ${fmtNdvi(s.zone)}`).join('; ');
  return <div ref={el} role="img" aria-label={`Средний NDVI по датам. ${alt}`} className="h-[150px] w-full" />;
}
