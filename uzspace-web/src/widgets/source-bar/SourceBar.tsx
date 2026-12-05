import { Link } from 'react-router';
import type { DataSource } from '@/entities/territory/model';
import { fmtDateShort } from '@/shared/lib/format';
import { useT } from '@/shared/i18n';

export function SourceBar({ source, from, to }: { source: DataSource; from: string; to: string }) {
  const { t } = useT();
  return (
    <footer className="no-print flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-line bg-bg-0 px-4 py-2 text-xs text-fg-2">
      <span>{t('workspace.source')} <span className="text-fg-1">{source.name}</span></span>
      <span>{source.type}</span>
      <span>{t('workspace.imagesFor', { from: fmtDateShort(from), to: fmtDateShort(to) })}</span>
      <Link to="/about" className="ml-auto underline decoration-line-2 underline-offset-4 hover:text-fg-1">{t('workspace.datasetLink')}</Link>
    </footer>
  );
}
