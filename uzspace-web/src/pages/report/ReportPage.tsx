import { usePageTitle } from '@/shared/hooks/usePageTitle';
import { lazy, Suspense } from 'react';
import { Link } from 'react-router';
import { Download, Printer } from 'lucide-react';
import { useAnalysis } from '@/entities/analysis/hooks';
import { useWorkspace } from '@/features/workspace/store';
import { downloadAnalysisJson } from '@/features/export-report/download';
import { fmtDate, fmtDelta, fmtNdvi } from '@/shared/lib/format';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { Panel } from '@/shared/ui/Panel';
import { Skeleton } from '@/shared/ui/Skeleton';
import { Header } from '@/widgets/header/Header';

const ResultChart = lazy(() => import('@/widgets/result-panel/ResultChart'));
const SeasonChart = lazy(() => import('@/widgets/result-panel/SeasonChart'));

export default function ReportPage() {
  usePageTitle('Отчёт');
  const run = useWorkspace((s) => s.run);
  const q = useAnalysis(run);
  const a = q.data;

  return (
    <div className="min-h-dvh">
      <Header demo={a?.isDemo ?? true} />
      <main id="main" className="mx-auto max-w-3xl space-y-2 p-6 pb-16">
        {!run && (
          <div className="py-10 text-center">
            <h1 className="text-2xl font-medium">Отчёт пока пуст</h1>
            <p className="mx-auto mt-2 max-w-md text-fg-2">Отчёт строится по результату сравнения. Откройте рабочий экран, выберите даты и нажмите «Показать изменения».</p>
            <Link to="/workspace"><Button className="mt-5">Открыть рабочий экран</Button></Link>
          </div>
        )}
        {run && q.isPending && <Skeleton className="h-64" />}
        {run && q.isError && <Panel role="alert" className="border-alert/50"><p>Не удалось загрузить отчёт: {q.error.message}</p><Button className="mt-3" size="sm" onClick={() => q.refetch()}>Повторить</Button></Panel>}
        {a && (
          <>
            <header className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="text-4xl font-medium tracking-tight">Изменение растительности</h1>
                <p className="mt-1 text-fg-2">{fmtDate(a.from)} → {fmtDate(a.to)}</p>
              </div>
              <div className="no-print flex items-center gap-2">
                {a.isDemo && <Badge tone="demo">Демонстрационные данные</Badge>}
                <Button variant="outline" size="sm" onClick={() => downloadAnalysisJson(a)}><Download className="size-3.5" />JSON</Button>
                <Button variant="outline" size="sm" onClick={() => window.print()}><Printer className="size-3.5" />Печать / PDF</Button>
              </div>
            </header>

            <dl className="grid grid-cols-3 gap-4 border-y border-line py-5">
              {[['NDVI «До»', fmtNdvi(a.metrics.before), ''], ['NDVI «После»', fmtNdvi(a.metrics.after), ''], ['Разница', fmtDelta(a.metrics.delta), a.metrics.delta >= 0 ? 'text-leaf' : 'text-alert']].map(([l, v, c]) => (
                <div key={l}><dt className="text-xs text-fg-2">{l}</dt><dd className={`text-4xl font-medium ${c}`}>{v}</dd></div>
              ))}
            </dl>

            <Panel title="Вывод"><p className="text-lg leading-relaxed">{a.explanation}</p></Panel>

            <Panel title="Участки для проверки">
              {a.zones.length === 0 ? <p className="text-fg-2">Подготовленный анализ не выделил зон для проверки.</p> : (
                <table className="w-full text-sm">
                  <thead><tr className="text-left text-xs text-fg-3"><th className="pb-2 font-normal">Участок</th><th className="pb-2 font-normal">Центр (широта, долгота)</th><th className="pb-2 text-right font-normal">Δ NDVI</th></tr></thead>
                  <tbody>{a.zones.map((z) => <tr key={z.id} className="border-t border-line"><td className="py-2">{z.label}</td><td className="py-2 ">{z.center[1].toFixed(4)}, {z.center[0].toFixed(4)}</td><td className="py-2 text-right text-alert">{fmtDelta(z.delta)}</td></tr>)}</tbody>
                </table>
              )}
            </Panel>

            <Panel title="Изменение NDVI">
              <Suspense fallback={<Skeleton className="h-[112px]" />}><ResultChart items={[{ name: 'Территория (среднее)', value: a.metrics.delta }, ...a.zones.map((z) => ({ name: z.label, value: z.delta }))]} /></Suspense>
            </Panel>

            <Panel title="Сезон: среднее и участок">
              <Suspense fallback={<Skeleton className="h-[150px]" />}><SeasonChart analysis={a} /></Suspense>
            </Panel>

            <Panel title="Источник и ограничения">
              <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[140px_1fr]">
                <dt className="text-fg-3">Источник</dt><dd>{a.source.name}</dd>
                <dt className="text-fg-3">Тип данных</dt><dd>{a.source.type}</dd>
                <dt className="text-fg-3">Покрытие</dt><dd>{a.source.coverage}</dd>
              </dl>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-fg-2">{a.source.limitations.map((l) => <li key={l}>{l}</li>)}</ul>
            </Panel>
          </>
        )}
      </main>
    </div>
  );
}
