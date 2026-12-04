import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'maplibre-gl/dist/maplibre-gl.css';
import '@/shared/styles/index.css';
import { App } from '@/app/App';
import { env } from '@/shared/config/env';

/** В режиме mock перехватываем запросы к /api/v1 через MSW — приложение не знает, что бэкенда нет. */
async function boot() {
  if (import.meta.env.VITE_STANDALONE) {
    const { installStandaloneApi } = await import('@/mocks/standalone');
    installStandaloneApi();
  } else if (env.apiMode === 'mock') {
    if (import.meta.env.DEV) {
      // В разработке запросы перехватывает MSW (видны в Network).
      const { worker } = await import('@/mocks/browser');
      await worker.start({ onUnhandledFrame: 'bypass', quiet: true, serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` } });
    } else {
      // В production мок работает внутри страницы: без регистрации service worker первый заход быстрее на ~2 с.
      const { installInPageApi } = await import('@/mocks/inpage');
      installInPageApi();
    }
  }
  createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
}
boot();
