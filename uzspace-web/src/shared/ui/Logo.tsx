import { useId } from 'react';
import { cn } from '@/shared/lib/cn';

/**
 * Знак UZSPACE: диск, закрашенный шкалой NDVI (от почвы к зрелой растительности) с линиями рельефа;
 * вокруг орбита, на ней коралловая точка: спутник и участок, который нужно проверить.
 */
export function LogoMark({ className }: { className?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 32 32" className={cn('size-7 shrink-0', className)} aria-hidden>
      <defs>
        <linearGradient id={`r${id}`} x1="5" y1="27" x2="27" y2="5" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#8c5a32" /><stop offset=".3" stopColor="#c8aa5a" /><stop offset=".5" stopColor="#e6d25a" /><stop offset=".72" stopColor="#6fb34a" /><stop offset="1" stopColor="#0f7a3a" />
        </linearGradient>
        <clipPath id={`c${id}`}><circle cx="16" cy="16" r="11.5" /></clipPath>
      </defs>
      <g transform="rotate(-28 16 16)"><path d="M1 16A15 5.6 0 0 1 31 16" fill="none" stroke="#F4EFE9" strokeOpacity=".35" strokeWidth="1.4" /></g>
      <circle cx="16" cy="16" r="11.5" fill={`url(#r${id})`} />
      <g clipPath={`url(#c${id})`} fill="none" stroke="#2F4454" strokeOpacity=".3" strokeWidth="1.2"><path d="M3 21c6-4 12-4 26 1" /><path d="M3 15c7-4 14-4 26 0" /><path d="M5 9c6-3 12-3 22 1" /></g>
      <g transform="rotate(-28 16 16)"><path d="M1 16A15 5.6 0 0 0 31 16" fill="none" stroke="#F4EFE9" strokeWidth="1.6" /></g>
      <circle cx="29.1" cy="11.7" r="2.6" fill="#E5675C" />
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
