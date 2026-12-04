import { NavLink, Link } from 'react-router';
import { cn } from '@/shared/lib/cn';
import { Badge } from '@/shared/ui/Badge';
import { Logo } from '@/shared/ui/Logo';
import { SettingsMenu } from '@/features/quality-switch/SettingsMenu';

const links = [{ to: '/workspace', label: 'Рабочий экран' }, { to: '/plots', label: 'Участки' }, { to: '/report', label: 'Отчёт' }, { to: '/about', label: 'О проекте' }];

export function Header({ demo = true }: { demo?: boolean }) {
  return (
    <header className="no-print z-20 flex min-h-13 shrink-0 flex-wrap items-center gap-x-6 gap-y-0 border-b border-line bg-bg-0 px-4 md:px-6">
      <Link to="/" aria-label="UZSPACE — на главную" className="rounded-md"><Logo /></Link>
      <nav aria-label="Основная навигация" className="order-last flex basis-full items-center gap-5 sm:order-none sm:basis-auto sm:self-stretch">
        {links.map((l) => (
          <NavLink key={l.to} to={l.to} className={({ isActive }) => cn('flex items-center border-b-2 py-2 text-sm whitespace-nowrap transition-colors duration-150 sm:py-0', isActive ? 'border-straw text-fg-1' : 'border-transparent text-fg-2 hover:text-fg-1')}>{l.label}</NavLink>
        ))}
      </nav>
      <div className="ml-auto flex items-center gap-3 py-2 sm:py-0">
        {demo && <Badge tone="demo">Демонстрационные данные</Badge>}
        <SettingsMenu />
      </div>
    </header>
  );
}
