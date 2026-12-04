import { useEffect } from 'react';

/** Заголовок вкладки для каждой страницы: нужен для навигации, закладок и скринридеров. */
export function usePageTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} — UZSPACE` : 'UZSPACE — мониторинг изменений растительности';
  }, [title]);
}
