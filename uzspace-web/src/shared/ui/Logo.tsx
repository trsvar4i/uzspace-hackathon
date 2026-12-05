import { cn } from '@/shared/lib/cn';

/**
 * Знак UZSPACE: плоский диск с линиями рельефа и орбитой, на орбите акцентная точка: спутник.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn('size-7 shrink-0', className)} aria-hidden>
      <g transform="rotate(-28 16 16)"><path d="M1 16A15 5.6 0 0 1 31 16" fill="none" stroke="var(--color-extra)" strokeWidth="1.4" /></g>
      <circle cx="16" cy="16" r="11.5" fill="var(--color-extra)" />
      <g fill="none" stroke="var(--color-bg)" strokeOpacity=".45" strokeWidth="1.2"><path d="M5 21c6-4 12-4 22 1" /><path d="M5 15c7-4 14-4 22 0" /></g>
      <g transform="rotate(-28 16 16)"><path d="M1 16A15 5.6 0 0 0 31 16" fill="none" stroke="var(--color-text)" strokeWidth="1.6" /></g>
      <circle cx="29.1" cy="11.7" r="2.6" fill="var(--color-accent)" />
    </svg>
  );
}

/** Знак и слово: «UZ» плотнее, «SPACE» легче. */
export function Logo({ className, markClassName }: { className?: string; markClassName?: string }) {
  return (
    <span translate="no" className={cn('inline-flex items-center gap-2 text-[15px] leading-none tracking-tight', className)}>
      <LogoMark className={markClassName} />
      <span><b className="font-bold">UZ</b><span className="font-medium">SPACE</span></span>
    </span>
  );
}
