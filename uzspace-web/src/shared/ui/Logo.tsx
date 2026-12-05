import { cn } from '@/shared/lib/cn';

/**
 * Знак Terraxis: планета, пересечённая наклонной осью (северный полюс акцентный), и орбита с точкой-спутником.
 * Ось и орбита образуют букву X: terra + axis.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn('size-7 shrink-0', className)} aria-hidden>
      <g transform="rotate(24 16 16)"><path d="M1 16A15 5.2 0 0 1 31 16" fill="none" stroke="var(--color-extra)" strokeWidth="1.4"/></g>
      <circle cx="16" cy="16" r="10.5" fill="var(--color-extra)"/>
      <g fill="none" stroke="var(--color-bg)" strokeOpacity=".45" strokeWidth="1.1"><path d="M16 5.5C9.5 11 9.5 21 16 26.5"/><path d="M6.4 12.6c6 3 13.2 3 19.2 0"/><path d="M5.5 16.4c7 3 14 3 21 0"/></g>
      <g transform="rotate(-22 16 16)"><line x1="16" y1="1.6" x2="16" y2="30.4" stroke="var(--color-text)" strokeWidth="1.6" strokeLinecap="round"/><circle cx="16" cy="1.9" r="1.9" fill="var(--color-accent)"/></g>
      <g transform="rotate(24 16 16)"><path d="M1 16A15 5.2 0 0 0 31 16" fill="none" stroke="var(--color-text)" strokeWidth="1.6"/><circle cx="27.4" cy="12.7" r="2.3" fill="var(--color-accent)" stroke="var(--color-bg)" strokeWidth="1"/></g>
    </svg>
  );
}

/** Знак и слово: «TERRA» плотнее, «X» акцентом, «IS» легче. */
export function Logo({ className, markClassName }: { className?: string; markClassName?: string }) {
  return (
    <span translate="no" className={cn('inline-flex items-center gap-2 text-[15px] leading-none tracking-tight', className)}>
      <LogoMark className={markClassName} />
      <span><b className="font-bold">TERRA</b><b className="font-bold text-accent">X</b><span className="font-medium">IS</span></span>
    </span>
  );
}
