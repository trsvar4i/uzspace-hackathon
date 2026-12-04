import { TriangleAlert } from 'lucide-react';
import type { AvailableDates, Territory } from '@/entities/territory/model';
import { hasPair } from '@/entities/territory/adapter';
import { cn } from '@/shared/lib/cn';
import { fmtDateShort } from '@/shared/lib/format';
import { Button } from '@/shared/ui/Button';
import { Panel } from '@/shared/ui/Panel';
import { Switch } from '@/shared/ui/Switch';

interface Props {
  territory: Territory;
  dates: AvailableDates;
  from: string;
  to: string;
  onDates: (from: string, to: string) => void;
  onRun: () => void;
  running: boolean;
  hasResult: boolean;
  showChange: boolean;
  onShowChange: (v: boolean) => void;
  zoneFocused: boolean;
}

const selectCls = 'mt-1 h-10 w-full cursor-pointer rounded-md border border-line-2 bg-bg-1 pl-2.5 pr-1 text-[13px] text-fg-1 transition-colors duration-150 hover:border-fg-3';

export function LayerPanel({ territory, dates, from, to, onDates, onRun, running, hasResult, showChange, onShowChange, zoneFocused }: Props) {
  const valid = hasPair(dates, from, to);
  const step = !hasResult ? 1 : !zoneFocused ? 2 : 3;
  return (
    <div>
      {/* Сценарий — действительно последовательность, поэтому нумерация здесь оправдана */}
      <ol aria-label="Шаги сценария" className="mb-4 grid grid-cols-3 gap-1.5 text-xs">
        {['Даты', 'Сравнение', 'Участок'].map((l, i) => (
          <li key={l} aria-current={i + 1 === step ? 'step' : undefined} className={cn(i + 1 <= step ? 'text-fg-1' : 'text-fg-3')}>
            <span className={cn('mb-1.5 block h-0.5 rounded-full transition-colors duration-200', i + 1 < step ? 'bg-leaf' : i + 1 === step ? 'bg-straw' : 'bg-line-2')} />{i + 1}. {l}
          </li>
        ))}
      </ol>

      <Panel title="Территория">
        <p className="font-medium">{territory.name}</p>
        <p className="mt-0.5 text-xs text-fg-3">Граница показана пунктиром на карте</p>
      </Panel>

      <Panel title="Даты съёмки">
        <div className="grid grid-cols-2 gap-3">
          {([['До', from, (v: string) => onDates(v, to)], ['После', to, (v: string) => onDates(from, v)]] as const).map(([label, value, set]) => (
            <label key={label} className="block text-xs text-fg-2">{label}
              <select name={label === 'До' ? 'date-before' : 'date-after'} autoComplete="off" className={selectCls} value={value} onChange={(e) => set(e.target.value)} aria-label={`Дата «${label}»`}>
                {dates.dates.map((d) => <option key={d.date} value={d.date}>{fmtDateShort(d.date)}</option>)}
              </select>
            </label>
          ))}
        </div>
        {!valid && (
          <div role="alert" className="mt-3 border-l-2 border-straw pl-3 text-xs">
            <p className="flex items-start gap-1.5 text-straw"><TriangleAlert className="mt-0.5 size-3.5 shrink-0" />Для этой пары нет подготовленного результата. Выберите одну из доступных:</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {dates.pairs.map((p) => <button key={p.from + p.to} onClick={() => onDates(p.from, p.to)} className="cursor-pointer rounded-md border border-line-2 px-2 py-1 text-fg-1 transition-colors duration-150 hover:border-fg-2">{fmtDateShort(p.from)} → {fmtDateShort(p.to)}</button>)}
            </div>
          </div>
        )}
        <Button className="mt-4 w-full" size="lg" disabled={!valid} loading={running} onClick={onRun}>
          {running ? 'Загрузка…' : 'Показать изменения'}
        </Button>
      </Panel>

      <Panel title="Слои">
        <label className="flex cursor-pointer items-center justify-between gap-3">
          <span><span className="block">Слой изменений</span><span className="text-xs text-fg-3">{hasResult ? 'Области, где NDVI снизился' : 'Появится после запуска'}</span></span>
          <Switch checked={showChange} onCheckedChange={onShowChange} disabled={!hasResult} aria-label="Слой изменений" />
        </label>
      </Panel>
    </div>
  );
}
