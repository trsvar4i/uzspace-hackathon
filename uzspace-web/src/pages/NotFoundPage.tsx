import { usePageTitle } from '@/shared/hooks/usePageTitle';
import { Link } from 'react-router';
import { Button } from '@/shared/ui/Button';
import { Header } from '@/widgets/header/Header';

export default function NotFoundPage() {
  usePageTitle('Страница не найдена');
  return (
    <div className="min-h-dvh"><Header demo={false} />
      <main id="main" className="mx-auto max-w-md p-16 text-center">
        <h1 className="text-4xl font-medium">Страница не найдена</h1>
        <p className="mt-2 text-fg-2">Такого адреса в приложении нет.</p>
        <Link to="/workspace"><Button className="mt-6">Открыть рабочий экран</Button></Link>
      </main>
    </div>
  );
}
