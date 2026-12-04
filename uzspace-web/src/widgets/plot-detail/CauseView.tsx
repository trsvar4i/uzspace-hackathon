import { lazy, Suspense } from 'react';
import { ArrowDownRight, Minus, User } from 'lucide-react';
import type { Attribution } from '@/entities/plot/analytics';
import type { Weather } from '@/entities/plot/model';
import { Skeleton } from '@/shared/ui/Skeleton';
import { cn } from '@/shared/lib/cn';
import { causeLabel, confLabel } from './labels';

const Weather_ = lazy(() => import('./PlotCharts').then((m) => ({ default: m.WeatherChart })));

const supportInfo = {
  human: { text: 'за человека', cls: 'text-alert', Icon: User },
  drought: { text: 'за засуху', cls: 'text-[#7cc4fa]', Icon: ArrowDownRight },
  neutral: { text: 'нейтрально', cls: 'text-fg-3', Icon: Minus },
} as const;

function fieldChecks(cause: Attribution['cause'], waterKm: number): string[] {
  const human = [`Поголовье и график выпаса на участке за сезон.`, `Состояние водопоя и троп скота (водопой в ${waterKm.toString().replace('.', ',')} км от участка).`, 'Ограждения, границы пастбищеоборота, недавние работы.'];
  const drought = ['Осадки и влажность почвы по ближайшему метеопосту.', 'Сравнить участок с соседями на одинаковых почвах.', 'Повторить наблюдение через 2–3 недели: восстановится ли индекс после осадков.'];
  return cause === 'human' ? human : cause === 'drought' ? drought : cause === 'mixed' ? [human[0], human[1], drought[0], drought[2]] : [];
}

export function CauseView({ a, year, weather, waterKm }: { a: Attribution; year: number; weather: Weather[]; waterKm: number }) {
  const checks = fieldChecks(a.cause, waterKm);
  const tone = a.cause === 'human' ? 'border-alert' : a.cause === 'drought' ? 'border-[#7cc4fa]' : a.cause === 'mixed' ? 'border-straw' : 'border-leaf';
  return (
    <div>
      <div className={cn('border-l-2 pl-4', tone)}>
        <p className="text-xs text-fg-2">Вероятная причина</p>
        <h3 className="mt-0.5 text-2xl font-medium">{causeLabel[a.cause]}</h3>
        {a.cause !== 'none' ? (
          <p className="mt-1 text-sm text-fg-2">Уверенность: <b className="text-fg-1">{confLabel[a.confidence]}</b>. Это оценка по признакам ниже, окончательно причину устанавливает специалист на месте.</p>
        ) : <p className="mt-1 text-sm text-fg-2">Лето {year} в пределах нормы участка, искать причину не нужно.</p>}
      </div>

      {a.cause !== 'none' && (
        <div className="mt-4 space-y-2" aria-label="Оценки гипотез">
          {([['human', 'Человек', a.scores.human, 'bg-alert'], ['drought', 'Засуха', a.scores.drought, 'bg-[#7cc4fa]']] as const).map(([k, l, v, c]) => (
            <div key={k} className="grid grid-cols-[4.5rem_1fr_2.5rem] items-center gap-3 text-sm"><span className="text-fg-2">{l}</span><span className="h-2 overflow-hidden rounded-full bg-line"><i className={cn('block h-full', c)} style={{ width: `${v * 100}%` }} /></span><span className="text-right">{Math.round(v * 100)}%</span></div>
          ))}
        </div>
      )}

      <h4 className="mt-6 text-[13px] font-medium text-fg-2">Доказательства</h4>
      <ul className="mt-2 divide-y divide-line border-y border-line">
        {a.evidence.map((e) => { const s = supportInfo[e.supports]; return (
          <li key={e.id} className="grid grid-cols-[1.4rem_1fr] gap-x-3 py-2.5">
            <s.Icon aria-hidden className={cn('mt-0.5 size-4', s.cls)} />
            <div>
              <p className="flex flex-wrap items-baseline gap-x-2 font-medium">{e.label}<span className={cn('text-xs font-normal', s.cls)}>{s.text}{e.supports !== 'neutral' ? `, сила ${Math.round(e.strength * 100)}%` : ''}</span></p>
              <p className="mt-0.5 text-sm text-fg-2">{e.detail}</p>
            </div>
          </li>
        ); })}
      </ul>

      {checks.length > 0 && (
        <>
          <h4 className="mt-6 text-[13px] font-medium text-fg-2">Что проверить на месте</h4>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-fg-1/90">{checks.map((c) => <li key={c}>{c}</li>)}</ul>
          <p className="mt-1.5 text-xs text-fg-3">Подсказки общего вида: они сужают поиск, но не заменяют осмотр участка.</p>
        </>
      )}

      <h4 className="mt-6 text-[13px] font-medium text-fg-2">Осадки по годам</h4>
      <Suspense fallback={<Skeleton className="h-[120px]" />}><Weather_ weather={weather} year={year} /></Suspense>
    </div>
  );
}
