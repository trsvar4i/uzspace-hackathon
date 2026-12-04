import * as Popover from '@radix-ui/react-popover';
import { Settings2 } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { cn } from '@/shared/lib/cn';
import { Switch } from '@/shared/ui/Switch';
import { Tooltip } from '@/shared/ui/Tooltip';
import { useWorkspace, type Quality } from '@/features/workspace/store';

const qualities: { id: Quality; label: string }[] = [{ id: 'auto', label: 'Авто' }, { id: 'high', label: 'Высокое' }, { id: '2d', label: 'Без 3D' }];

export function SettingsMenu() {
  const { quality, setQuality, simulateError, setSimulateError, fallbackCompare, setFallbackCompare } = useWorkspace();
  const qc = useQueryClient();
  return (
    <Popover.Root>
      <Tooltip label="Настройки показа"><Popover.Trigger asChild>
        <button aria-label="Настройки показа" className="grid size-8 cursor-pointer place-items-center rounded-md text-fg-2 transition-colors duration-150 hover:bg-white/5 hover:text-fg-1"><Settings2 className="size-4" /></button>
      </Popover.Trigger></Tooltip>
      <Popover.Portal>
        <Popover.Content align="end" sideOffset={8} className="z-50 w-72 rounded-lg border border-line-2 bg-bg-1 p-4 text-sm shadow-float">
          <div className="mb-1 font-medium">Качество графики</div>
          <div role="group" aria-label="Качество графики" className="mb-1 grid grid-cols-3 gap-0.5 rounded-md bg-bg-0 p-0.5">
            {qualities.map((q) => (
              <button key={q.id} aria-pressed={quality === q.id} onClick={() => setQuality(q.id)}
                className={cn('cursor-pointer rounded px-2 py-1 text-xs transition-colors duration-150', quality === q.id ? 'bg-bg-2 text-fg-1' : 'text-fg-2 hover:text-fg-1')}>{q.label}</button>
            ))}
          </div>
          <p className="mb-4 text-xs text-fg-3">«Авто» отключает 3D-рельеф на слабом устройстве.</p>
          <label className="mb-3 flex cursor-pointer items-start justify-between gap-3">
            <span><span className="block">Резервное сравнение</span><span className="text-xs text-fg-3">Картинки без карты — если не работает WebGL</span></span>
            <Switch checked={fallbackCompare} onCheckedChange={setFallbackCompare} aria-label="Резервное сравнение" />
          </label>
          <label className="flex cursor-pointer items-start justify-between gap-3">
            <span><span className="block">Симулировать ошибку</span><span className="text-xs text-fg-3">Для репетиции: следующая загрузка результата или участков не удастся</span></span>
            <Switch checked={simulateError} onCheckedChange={(v) => { setSimulateError(v); qc.removeQueries({ queryKey: ['analysis'] }); qc.removeQueries({ queryKey: ['plots'] }); }} aria-label="Симулировать ошибку" />
          </label>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
