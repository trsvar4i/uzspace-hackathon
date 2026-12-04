import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

/** Секция без карточки: заголовок обычным регистром, отделяется линией. */
export function Panel({ title, action, className, children, ...rest }: { title?: ReactNode; action?: ReactNode } & HTMLAttributes<HTMLElement>) {
  return (
    <section className={cn('border-t border-line py-4 first:border-t-0', className)} {...rest}>
      {(title || action) && (
        <header className="mb-2.5 flex items-center justify-between gap-2">
          {title && <h2 className="text-[13px] font-medium text-fg-2">{title}</h2>}
          {action}
        </header>
      )}
      {children}
    </section>
  );
}
