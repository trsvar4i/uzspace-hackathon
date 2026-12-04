import { cn } from '@/shared/lib/cn';

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn('animate-shimmer rounded-md bg-[linear-gradient(90deg,var(--color-bg-2)_25%,var(--color-line)_50%,var(--color-bg-2)_75%)] bg-[length:200%_100%]', className)} />;
}
