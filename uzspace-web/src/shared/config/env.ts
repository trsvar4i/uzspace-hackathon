export const env = {
  apiMode: (import.meta.env.VITE_API_MODE ?? 'mock') as 'mock' | 'real',
  apiUrl: (import.meta.env.VITE_API_URL ?? '/api/v1') as string,
};
/** Флаги, которыми демо-режим подсовывает ошибки в запросы (для QA и репетиции питча). */
export const demoFlags = { failAnalysis: false };
