import { fmtDelta, fmtNdvi } from '@/shared/lib/format';
import type { Analysis } from './model';

/** Пояснение простым языком (формулировка из MVP). Знак — «после минус до». */
export function explain(m: Analysis['metrics'], zones: Analysis['zones']): string {
  const dir = m.delta > 0 ? 'вырос' : m.delta < 0 ? 'снизился' : 'не изменился';
  const head =
    m.delta === 0
      ? `Средний NDVI по территории не изменился и составляет ${fmtNdvi(m.after)}.`
      : `Средний NDVI по территории ${dir} с ${fmtNdvi(m.before)} до ${fmtNdvi(m.after)} (${fmtDelta(m.delta)}).`;
  if (zones.length === 0) return `${head} Подготовленный анализ не выделил участков для дополнительной проверки.`;
  const z = zones[0];
  const zd = z.delta < 0 ? `снизился на ${fmtNdvi(Math.abs(z.delta))}` : `вырос на ${fmtNdvi(z.delta)}`;
  return `${head} На выделенном участке индекс ${zd}. Начните дополнительную проверку с этого участка.`;
}
