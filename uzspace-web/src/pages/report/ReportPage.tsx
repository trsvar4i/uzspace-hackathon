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
import { useT } from '@/shared/i18n';

const ResultChart = lazy(() => import('@/widgets/result-panel/ResultChart'));
const SeasonChart = lazy(() => import('@/widgets/result-panel/SeasonChart'));

export default function ReportPage() {
  const { t } = useT();
  usePageTitle(t('pages.reportTitle'));
  const run = useWorkspace((s) => s.run);
  const q = useAnalysis(run);
  const a = q.data;

  return (
    <div className="min-h-dvh">
      <Header demo={a?.isDemo ?? true} />
      <main id="main" className="mx-auto max-w-3xl space-y-2 p-6 pb-16">
        {!run && (
          <div className="py-10 text-center">
            <h1 className="text-2xl font-medium">{t('pages.reportEmpty')}</h1>
            <p className="mx-auto mt-2 max-w-md text-fg-2">{t('pages.reportEmptyText')}</p>
            <Link to="/workspace"><Button className="mt-5">{t('common.openWorkspace')}</Button></Link>
          </div>
        )}
        {run && q.isPending && <Skeleton className="h-64" />}
        {run && q.isError && <Panel role="alert" className="border-alert/50"><p>{t('pages.reportFailed', { message: q.error.message })}</p><Button className="mt-3" size="sm" onClick={() => q.refetch()}>{t('workspace.retry')}</Button></Panel>}
        {a && (
          <>
            <header className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="text-4xl font-medium tracking-tight">{t('pages.reportH1')}</h1>
                <p className="mt-1 text-fg-2">{fmtDate(a.from)} → {fmtDate(a.to)}</p>
              </div>
              <div className="no-print flex items-center gap-2">
                {a.isDemo && <Badge tone="demo">{t('common.demoData')}</Badge>}
                <Button variant="outline" size="sm" onClick={() => downloadAnalysisJson(a)}><Download className="size-3.5" />JSON</Button>
                <Button variant="outline" size="sm" onClick={() => window.print()}><Printer className="size-3.5" />{t('pages.print')}</Button>
              </div>
            </header>

            <dl className="grid grid-cols-3 gap-4 border-y border-line py-5">
              {[[t('pages.ndviBefore'), fmtNdvi(a.metrics.before), ''], [t('pages.ndviAfter'), fmtNdvi(a.metrics.after), ''], [t('workspace.difference'), fmtDelta(a.metrics.delta), a.metrics.delta >= 0 ? 'text-leaf' : 'text-alert']].map(([l, v, c]) => (
                <div key={l}><dt className="text-xs text-fg-2">{l}</dt><dd className={`text-4xl font-medium ${c}`}>{v}</dd></div>
              ))}
            </dl>

            <Panel title={t('pages.conclusion')}><p className="text-lg leading-relaxed">{a.explanation}</p></Panel>

            <Panel title={t('pages.zonesTitle')}>
              {a.zones.length === 0 ? <p className="text-fg-2">{t('pages.noZones')}</p> : (
                <table className="w-full text-sm">
                  <thead><tr className="text-left text-xs text-fg-3"><th className="pb-2 font-normal">{t('pages.colPlot')}</th><th className="pb-2 font-normal">{t('pages.colCenter')}</th><th className="pb-2 text-right font-normal">{t('pages.colDelta')}</th></tr></thead>
                  <tbody>{a.zones.map((z) => <tr key={z.id} className="border-t border-line"><td className="py-2">{z.label}</td><td className="py-2 ">{z.center[1].toFixed(4)}, {z.center[0].toFixed(4)}</td><td className="py-2 text-right text-alert">{fmtDelta(z.delta)}</td></tr>)}</tbody>
                </table>
              )}
            </Panel>

            <Panel title={t('workspace.ndviChange')}>
              <Suspense fallback={<Skeleton className="h-[112px]" />}><ResultChart items={[{ name: t('workspace.avgTerritory'), value: a.metrics.delta }, ...a.zones.map((z) => ({ name: z.label, value: z.delta }))]} /></Suspense>
            </Panel>

            <Panel title={t('workspace.season')}>
              <Suspense fallback={<Skeleton className="h-[150px]" />}><SeasonChart analysis={a} /></Suspense>
            </Panel>

            <Panel title={t('pages.srcTitle')}>
              <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[140px_1fr]">
                <dt className="text-fg-3">{t('pages.srcName')}</dt><dd>{a.source.name}</dd>
                <dt className="text-fg-3">{t('pages.srcType')}</dt><dd>{a.source.type}</dd>
                <dt className="text-fg-3">{t('pages.srcCoverage')}</dt><dd>{a.source.coverage}</dd>
              </dl>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-fg-2">{a.source.limitations.map((l) => <li key={l}>{l}</li>)}</ul>
            </Panel>
          </>
        )}
      </main>
    </div>
  );
}
