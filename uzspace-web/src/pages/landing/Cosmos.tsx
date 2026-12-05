import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

/** Рамка в стиле экрана управления полётом: угловые скобки и подпись. */
export function HudFrame({ label, meta, children, className }: { label: string; meta?: string; children: ReactNode; className?: string }) {
  const c = 'absolute size-3 border-accent';
  return (
    <div className={cn('relative p-3.5 sm:p-4', className)}>
      <span aria-hidden className={cn(c, 'top-0 left-0 border-t border-l')} />
      <span aria-hidden className={cn(c, 'top-0 right-0 border-t border-r')} />
      <span aria-hidden className={cn(c, 'bottom-0 left-0 border-b border-l')} />
      <span aria-hidden className={cn(c, 'right-0 bottom-0 border-r border-b')} />
      <div className="mb-3 flex items-center justify-between gap-3 text-[11px] font-medium tracking-[0.14em] text-fg-2 uppercase">
        <span>{label}</span>
        {meta && <span className="text-fg-3">{meta}</span>}
      </div>
      {children}
    </div>
  );
}

/** Подзаголовок секции: номер и название раздела. */
export function Eyebrow({ n, children, className }: { n: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn('mb-4 flex items-center gap-3 text-[11px] font-medium tracking-[0.18em] text-accent-lt uppercase', className)}>
      <span aria-hidden className="h-px w-8 bg-current" />
      <span>{n}</span><span aria-hidden>/</span><span>{children}</span>
    </div>
  );
}
