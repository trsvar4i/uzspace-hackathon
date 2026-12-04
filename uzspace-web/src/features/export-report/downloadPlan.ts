import type { Assessment, BudgetPlan } from '@/entities/plot/analytics';
import { actionLabel, causeShort, confLabel } from '@/widgets/plot-detail/labels';

const cell = (v: string | number) => { const s = typeof v === 'number' ? String(v).replace('.', ',') : v; return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

/** План вложений в CSV: разделитель «;» и BOM, чтобы файл корректно открывался в Excel с кириллицей. */
export function downloadPlanCsv(list: Assessment[], plan: BudgetPlan, year: number, budget: number) {
  const head = ['Очередь', 'Участок', 'Площадь, га', 'Решение', 'В бюджете', 'Причина', 'Уверенность', 'Индекс приоритета', 'Мера', 'Стоимость, у.е.'];
  const rows = list.map((a, i) => [i + 1, a.plot.name, a.plot.areaHa, actionLabel[a.action], plan.fundedIds.has(a.plot.id) ? 'да' : 'нет',
    a.attribution ? causeShort[a.attribution.cause] : '', a.attribution ? confLabel[a.attribution.confidence] : '', a.action === 'invest' ? a.index : '', a.action === 'invest' ? a.measureLabel : '', Math.round(a.cost)]);
  const note = [`Год;${year}`, `Бюджет, у.е.;${Math.round(budget)}`, `Вложено, у.е.;${Math.round(plan.spent)}`, 'Демонстрационные данные и допущения;'];
  const text = [...note, '', head.join(';'), ...rows.map((r) => r.map(cell).join(';'))].join('\r\n');
  const url = URL.createObjectURL(new Blob(['\ufeff' + text], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a'); a.href = url; a.download = `uzspace-plan-${year}.csv`; a.click(); URL.revokeObjectURL(url);
}
