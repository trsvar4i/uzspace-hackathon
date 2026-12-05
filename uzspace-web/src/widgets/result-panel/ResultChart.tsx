import { useEffect, useRef } from 'react';
import * as echarts from 'echarts/core';
import { BarChart } from 'echarts/charts';
import { GridComponent, TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import { fmtDelta } from '@/shared/lib/format';
import { useT } from '@/shared/i18n';

echarts.use([BarChart, GridComponent, TooltipComponent, CanvasRenderer]);

export interface ChartItem { name: string; value: number }
const FONT = 'Poppins, Onest Variable, system-ui, sans-serif';

/** Изменение NDVI: территория в среднем и выделенный участок. Показывает, что среднее скрывает локальное снижение. */
export default function ResultChart({ items }: { items: ChartItem[] }) {
  const { t, locale } = useT();
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const chart = echarts.init(el.current!, undefined, { renderer: 'canvas' });
    const bound = Math.max(0.1, Math.ceil((Math.max(...items.map((i) => Math.abs(i.value))) + 0.04) * 20) / 20);
    chart.setOption({
      textStyle: { fontFamily: FONT },
      animationDuration: 600, animationEasing: 'cubicOut',
      grid: { left: 8, right: 56, top: 6, bottom: 22, containLabel: true },
      tooltip: { trigger: 'item', backgroundColor: '#F4EFE9', borderWidth: 0, textStyle: { color: '#2F4454', fontSize: 12, fontFamily: FONT }, formatter: (p: { name: string; value: number }) => `${p.name}: <b>${fmtDelta(p.value)}</b>` },
      xAxis: { type: 'value', min: -bound, max: bound, splitNumber: 2, axisLabel: { color: '#C9D3D2', fontSize: 11, formatter: (v: number) => fmtDelta(v) }, splitLine: { lineStyle: { color: '#35535A' } } },
      yAxis: { type: 'category', inverse: true, data: items.map((i) => i.name), axisLine: { lineStyle: { color: '#4F6F78' } }, axisTick: { show: false }, axisLabel: { color: '#F4EFE9', fontSize: 12 } },
      series: [{
        type: 'bar', barWidth: 16, data: items.map((i) => ({ value: i.value, itemStyle: { color: i.value < 0 ? '#E5675C' : '#7cc055', borderRadius: 2 } })),
        label: { show: true, position: 'right', color: '#F4EFE9', fontSize: 12, formatter: (p: { value: number }) => fmtDelta(p.value) },
        markLine: { silent: true, symbol: 'none', label: { show: false }, lineStyle: { color: '#C9D3D2', type: 'solid', width: 1 }, data: [{ xAxis: 0 }] },
      }],
    });
    const ro = new ResizeObserver(() => chart.resize());
    ro.observe(el.current!);
    return () => { ro.disconnect(); chart.dispose(); };
  }, [items, locale]);
  const alt = items.map((i) => `${i.name}: ${fmtDelta(i.value)}`).join('; ');
  return <div ref={el} role="img" aria-label={t('workspace.chartAlt', { items: alt })} className="h-[112px] w-full" />;
}
