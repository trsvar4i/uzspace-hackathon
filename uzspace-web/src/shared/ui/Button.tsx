import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { Link, type LinkProps } from 'react-router';
import { Loader2 } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

type Variant = 'solid' | 'outline' | 'ghost' | 'danger';
interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  loading?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const variants: Record<Variant, string> = {
  solid: 'bg-accent text-bg font-medium hover:bg-accent/85',
  outline: 'border border-extra bg-transparent text-text hover:bg-extra/15',
  ghost: 'text-text-muted hover:text-text hover:bg-extra/15',
  danger: 'bg-alert text-bg font-medium hover:bg-alert/85',
};
const sizes = { sm: 'h-8 px-3 text-[13px]', md: 'h-10 px-4 text-sm', lg: 'h-12 px-6 text-[15px]' };

const base = 'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg transition-[background-color,border-color,transform] duration-150 ease-out active:scale-[0.97]';

/** Ссылка с видом кнопки: один интерактивный элемент вместо вложенных <a><button>. */
export function ButtonLink({ variant = 'solid', size = 'md', className, ...rest }: LinkProps & { variant?: Variant; size?: 'sm' | 'md' | 'lg' }) {
  return <Link className={cn(base, variants[variant], sizes[size], className)} {...rest} />;
}

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant = 'solid', size = 'md', loading, disabled, className, children, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg transition-[background-color,border-color,transform] duration-150 ease-out active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100',
        variants[variant], sizes[size], className,
      )}
      {...rest}
    >
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
});
