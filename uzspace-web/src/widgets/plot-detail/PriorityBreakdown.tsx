import type { Assessment } from '@/entities/plot/analytics';
import { fmtNdvi } from '@/shared/lib/format';
import { fmtCost } from './labels';

/** Прозрачный расчёт приоритета: из чего сложилась польза и стоимость. */
export function PriorityBreakdown({ a }: { a: Assessment }) {
  if (!a.status) return null;
  const rows: [string, string, string][] = [
    ['Тяжесть', fmtNdvi(a.severity), `отклонение лета от своей нормы ${fmtNdvi(a.status.anomaly)}, шкала до 0,25`],
    ['Устойчивость', `${a.status.belowDates} из 3`, 'сколько летних дат ниже коридора нормы'],
    ['Возвращаемость', fmtNdvi(a.recoverability), 'зависит от причины: человек выше, засуха ниже'],
    ['Площадь', `${a.plot.areaHa} га`, ''],
    ['Польза', fmtNdvi(a.benefit), 'тяжесть × (0,6 + 0,4 × устойчивость) × площадь × возвращаемость'],
    ['Стоимость', a.action === 'invest' ? fmtCost(a.cost) : '—', a.action === 'invest' ? a.measureLabel : 'вложения не требуются'],
  ];
  return (
    <details className="mt-4 text-sm">
      <summary className="cursor-pointer text-fg-2 transition-colors duration-150 hover:text-fg-1">Расчёт приоритета</summary>
      <table className="mt-2 w-full"><tbody>{rows.map(([k, v, hint]) => (
        <tr key={k} className="border-t border-line first:border-0 align-top"><th className="w-32 py-1.5 pr-3 text-left font-medium">{k}</th><td className="w-24 py-1.5 text-fg-1">{v}</td><td className="py-1.5 text-xs text-fg-3">{hint}</td></tr>
      ))}</tbody></table>
    </details>
  );
}
