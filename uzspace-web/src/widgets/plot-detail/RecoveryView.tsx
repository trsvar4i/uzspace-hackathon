import { lazy, Suspense } from 'react';
import type { Recovery } from '@/entities/plot/analytics';
import type { Measure, Plot } from '@/entities/plot/model';
import { fmtDate, fmtDelta, fmtNdvi } from '@/shared/lib/format';
import { Skeleton } from '@/shared/ui/Skeleton';
import { cn } from '@/shared/lib/cn';
import { verdictLabel } from './labels';

const Chart = lazy(() => import('./PlotCharts').then((m) => ({ default: m.RecoveryChart })));

export function RecoveryView({ plot, r, measure }: { plot: Plot; r: Recovery; measure?: Measure }) {
  if (r.verdict === 'no_intervention') return (
    <div className="border-l-2 border-line-2 pl-4">
      <h3 className="text-2xl font-medium">Мер не зафиксировано</h3>
      <p className="mt-1 text-sm text-fg-2">На участке нет записи о восстановлении. Если решите вкладываться, после меры здесь появится вердикт: сравнение с участками без мер за два года до и после.</p>
    </div>
  );
  const tone = r.verdict === 'recovered' ? 'border-leaf' : r.verdict === 'partial' ? 'border-straw' : r.verdict === 'failed' ? 'border-alert' : 'border-line-2';
  const when = fmtDate(plot.intervention!.date.slice(0, 10));
  return (
    <div>
      <div className={cn('border-l-2 pl-4', tone)}>
        <p className="text-xs text-fg-2">{measure?.label ?? 'Мера'} · {when}</p>
        <h3 className="mt-0.5 text-2xl font-medium">{verdictLabel[r.verdict]}</h3>
        {r.verdict === 'too_early' && <p className="mt-1 text-sm text-fg-2">С момента меры не прошло ни одного вегетационного сезона.</p>}
        {r.verdict === 'nothing_to_restore' && <p className="mt-1 text-sm text-fg-2">До меры участок почти не отставал от остальных.</p>}
        {r.ratio !== null && <p className="mt-1 text-sm text-fg-2">Закрыто <b className="text-fg-1">{Math.round(r.ratio * 100)}%</b> отставания от участков без мер. Эффект меры: <b className="text-fg-1">{fmtDelta(r.effect)}</b> NDVI.</p>}
      </div>
      {r.years.length > 0 && r.verdict !== 'too_early' && (
        <>
          <div className="mt-4"><Suspense fallback={<Skeleton className="h-[190px]" />}><Chart r={r} /></Suspense></div>
          <div className="mt-1 flex gap-5 text-xs text-fg-2"><span className="flex items-center gap-1.5"><i className="h-0.5 w-4 bg-straw" />участок</span><span className="flex items-center gap-1.5"><i className="h-0.5 w-4 bg-fg-2" />контроль (участки без мер, медиана)</span><span className="flex items-center gap-1.5"><i className="h-2.5 w-4 rounded-sm bg-fg-3/30" />до</span><span className="flex items-center gap-1.5"><i className="h-2.5 w-4 rounded-sm bg-leaf/30" />после</span></div>
          <dl className="mt-4 grid grid-cols-2 gap-3 border-y border-line py-3 text-sm sm:grid-cols-4">
            <div><dt className="text-xs text-fg-2">Участок до меры</dt><dd className="text-xl font-medium">{fmtNdvi(r.before)}</dd></div>
            <div><dt className="text-xs text-fg-2">Участок после</dt><dd className="text-xl font-medium">{fmtNdvi(r.after)}</dd></div>
            <div><dt className="text-xs text-fg-2">Контроль до</dt><dd className="text-xl font-medium">{fmtNdvi(r.controlBefore)}</dd></div>
            <div><dt className="text-xs text-fg-2">Контроль после</dt><dd className="text-xl font-medium">{fmtNdvi(r.controlAfter)}</dd></div>
          </dl>
          <p className="mt-2 text-xs text-fg-3">До: {r.beforeYears.join(', ')}. После: {r.afterYears.join(', ')}. Эффект = (после − до) участка − (после − до) контроля: так отделяем меру от погоды и сезона.</p>
        </>
      )}
    </div>
  );
}
