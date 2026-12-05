/**
 * Мок-бэкенд хранит фикстуры на русском. Настоящий бэкенд отдавал бы текст по заголовку Accept-Language;
 * здесь то же самое делает этот словарь: для `en` русские строки ответа заменяются английскими.
 * Числа, идентификаторы, геометрия и ссылки на изображения не затрагиваются.
 */
const EN: Record<string, string> = {
  'Вся демонстрационная территория, 800×800 пикселей': 'The whole demo area, 800×800 pixels',
  'Данные придуманы для прототипа и не являются результатом обработки реальных снимков.': 'The data is invented for the prototype and is not the result of processing real imagery.',
  'Демонстрационная территория': 'Demo area of interest',
  'Демонстрационные участки (синтетические данные)': 'Demo plots (synthetic data)',
  'Демонстрационный набор (синтетические данные)': 'Demo dataset (synthetic data)',
  'Значения 2025 года взяты из демонстрационных растров.': 'The 2025 values come from the demo rasters.',
  'История 2019–2024, погода, выпас и меры придуманы для прототипа.': 'The 2019–2024 history, weather, grazing and measures are invented for the prototype.',
  'Наблюдение без вложений': 'Monitoring without investment',
  'Ограждение и водопой': 'Fencing and a watering point',
  'Ограничение выпаса и подсев трав': 'Grazing limits and reseeding',
  'Подсев трав': 'Reseeding',
  'Порог выделения зон (ΔNDVI ≤ −0,10) выбран для демонстрации и не утверждён ответственным за данные.': 'The zone threshold (ΔNDVI ≤ −0.10) was chosen for the demo and has not been approved by the data owner.',
  'Пороги и стоимости мер — демонстрационные допущения.': 'Thresholds and measure costs are demo assumptions.',
  'Синтетический растр NDVI': 'Synthetic NDVI raster',
};

const localizeString = (s: string) => EN[s] ?? s.replace(/^Участок (\d+)$/, 'Plot $1');

export function localizeBody(body: unknown, lang: string | null): unknown {
  if (lang !== 'en') return body;
  const walk = (v: unknown): unknown => {
    if (typeof v === 'string') return localizeString(v);
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
    return v;
  };
  return walk(body);
}

export const EN_ERRORS = {
  plots: 'Plot data is temporarily unavailable',
  analysis: 'The prepared result is temporarily unavailable',
  pair: 'There is no prepared result for the selected pair of dates',
};
