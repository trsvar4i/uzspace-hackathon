import { lazy, Suspense } from 'react';
import type { YearStatus } from '@/entities/plot/analytics';
import type { Plot } from '@/entities/plot/model';
import { fmtDelta, fmtNdvi } from '@/shared/lib/format';
import { Skeleton } from '@/shared/ui/Skeleton';
import { bandLabel, fmtDM } from './labels';

const Charts = lazy(() => import('./PlotCharts').then((m) => ({ default: m.SignatureChart })));

export function NormView({ st, dates, name, plot }: { st: YearStatus; dates: string[]; name: string; plot: Plot }) {
  if (!st.signature.enough) return <p role="status" className="border-l-2 border-straw pl-3 text-sm text-fg-2">Мало истории: для нормы нужно не меньше трёх лет. Статус не выводится.</p>;
  const tone = (b: string) => (b === 'below' ? 'text-alert' : b === 'above' ? 'text-leaf' : 'text-fg-1');
  return (
    <div>
      <p className="text-[17px] leading-relaxed text-fg-1/90">
        По собственной норме участок <b className={tone(st.status)}>{bandLabel[st.status]}</b> (лето {fmtDelta(st.anomaly)} к норме {fmtNdvi(st.summerNorm)}). По средней территории он <b className={tone(st.regionStatus)}>{bandLabel[st.regionStatus]}</b>.
      </p>
      {st.diverges && (
        <p className="mt-3 border-l-2 border-straw pl-3 text-sm text-fg-2">
          Оценки расходятся: {st.regionStatus === 'below' && st.status !== 'below' ? 'по среднему участок выглядит слабым, но для себя это обычный уровень.' : st.regionStatus === 'above' && st.status === 'below' ? 'по среднему участок выглядит хорошим, но он ниже собственной нормы: тихая деградация.' : 'сравнение со средним и с собственной историей даёт разный ответ.'}
        </p>
      )}
      <div className="mt-4"><Suspense fallback={<Skeleton className="h-[190px]" />}><Charts status={st} dates={dates} label={name} others={plot.history.filter((h) => h.year !== st.year).map((h) => h.values)} /></Suspense></div>
      <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-xs text-fg-2">
        <span className="flex items-center gap-1.5"><i className="h-0.5 w-4 bg-fg-1" />факт {st.year}</span>
        <span className="flex items-center gap-1.5"><i className="h-px w-4 bg-fg-3" />прошлые годы</span>
        <span className="flex items-center gap-1.5"><i className="h-0.5 w-4 border-t border-dashed border-fg-2" />норма по {st.signature.years.length} годам</span>
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-4 rounded-sm bg-leaf/20" />коридор нормы</span>
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-3 border-y border-line py-3 text-sm">
        <div><dt className="text-xs text-fg-2">Лето {st.year}</dt><dd className="text-xl font-medium">{fmtNdvi(st.summerObserved)}</dd></div>
        <div><dt className="text-xs text-fg-2">Норма участка</dt><dd className="text-xl font-medium">{fmtNdvi(st.summerNorm)}</dd></div>
        <div><dt className="text-xs text-fg-2">К средней территории</dt><dd className="text-xl font-medium">{fmtDelta(st.regionGap)}</dd></div>
      </dl>
      <p className="mt-2 text-xs text-fg-3">Даты сезона: {dates.map(fmtDM).join(', ')}. Лето — три даты июля–августа.</p>
    </div>
  );
}
