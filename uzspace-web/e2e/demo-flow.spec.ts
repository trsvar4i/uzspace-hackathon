import { expect, test } from '@playwright/test';

const shots = process.env.E2E_SHOTS;

test('основной сценарий: даты → сравнение → слой изменений → участок', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/workspace');
  await expect(page.getByText('Демонстрационные данные').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Показать изменения' })).toBeEnabled();
  if (shots) await page.screenshot({ path: `${shots}/1-start.png` });

  await page.getByRole('button', { name: 'Показать изменения' }).click();
  await expect(page.getByRole('status')).toContainText('Загружаем результат');
  await expect(page.getByText('Вывод', { exact: true })).toBeVisible();
  await expect(page.getByText('вырос с 0,52 до 0,60 (+0,08)')).toBeVisible();
  await expect(page.getByText('снизился на 0,15')).toBeVisible();
  await page.waitForTimeout(1500);
  if (shots) await page.screenshot({ path: `${shots}/2-result.png` });

  const slider = page.getByRole('slider', { name: /Шторка/ });
  await slider.focus();
  await slider.press('ArrowLeft');
  await expect(slider).toHaveAttribute('aria-valuenow', '47');

  await page.getByRole('switch', { name: 'Слой изменений' }).click();
  await page.getByRole('button', { name: 'Показать участок на карте' }).click();
  await expect(page.getByText('Участок 1: NDVI на участке')).toBeVisible();
  await expect(page.getByText('0,34', { exact: true })).toBeVisible({ timeout: 6000 });
  await page.waitForTimeout(800);
  if (shots) await page.screenshot({ path: `${shots}/3-zone.png` });
  expect(errors).toEqual([]);
});

test('режим мигания: кадры «До» и «После» сменяют друг друга', async ({ page }) => {
  await page.goto('/workspace');
  await page.getByRole('button', { name: 'Показать изменения' }).click();
  await page.getByText('Вывод', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Мигание' }).click();
  const seen = new Set<string>();
  for (let i = 0; i < 6; i++) { seen.add((await page.locator('span.bg-ink.px-3').innerText()).slice(0, 5)); await page.waitForTimeout(450); }
  expect(seen.size).toBe(2);
});

test('пара дат без зон: сообщение вместо карточки участка', async ({ page }) => {
  await page.goto('/workspace');
  await page.getByLabel('Дата «После»').selectOption('2025-07-12');
  await page.getByRole('button', { name: 'Показать изменения' }).click();
  await expect(page.getByText('не выделил зон для проверки')).toBeVisible();
});

test('ошибка загрузки: можно повторить и открыть резервное сравнение', async ({ page }) => {
  await page.goto('/workspace');
  await page.getByRole('button', { name: 'Настройки показа' }).click();
  await page.getByRole('switch', { name: 'Симулировать ошибку' }).click();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Показать изменения' }).click();
  await expect(page.getByText('Не удалось загрузить результат')).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole('button', { name: 'Повторить' })).toBeVisible();
  await page.getByRole('button', { name: 'Открыть резервное сравнение' }).click();
  await expect(page.getByText('Резервное сравнение (без карты)')).toBeVisible();
});

test('главная: кнопка ведёт на рабочий экран', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Спутниковый контроль растительности');
  await page.getByRole('button', { name: 'Открыть рабочий экран' }).click();
  await expect(page).toHaveURL(/\/workspace(\?.*)?$/, { timeout: 15_000 });
});

test('работает без интернета: все запросы идут только на локальный сервер', async ({ page, baseURL }) => {
  const external: string[] = [];
  const origin = new URL(baseURL!).origin;
  page.on('request', (r) => { const u = r.url(); if (!u.startsWith(origin) && !u.startsWith('data:') && !u.startsWith('blob:')) external.push(u); });
  await page.goto('/workspace');
  await page.getByRole('button', { name: 'Показать изменения' }).click();
  await expect(page.getByText('Вывод', { exact: true })).toBeVisible();
  await page.goto('/');
  await page.waitForTimeout(1500);
  expect(external).toEqual([]);
});

test('ссылка хранит сценарий: перезагрузка возвращает тот же результат', async ({ page }) => {
  await page.goto('/workspace?from=2025-06-10&to=2025-08-05&run=1');
  await expect(page.getByText('вырос с 0,52 до 0,60 (+0,08)')).toBeVisible({ timeout: 10_000 });
  await page.getByRole('button', { name: '3D-рельеф' }).click();
  await expect(page).toHaveURL(/view=3d/);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Показать смену' })).toBeVisible({ timeout: 15_000 });
});

test('3D-рельеф: холст отрисован и есть управление сезоном', async ({ page }) => {
  await page.goto('/workspace?from=2025-06-10&to=2025-08-05&run=1&view=3d');
  await expect(page.getByRole('slider', { name: /Сезон/ })).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('canvas[data-engine*="three"]')).toBeVisible();
  await page.getByRole('button', { name: /К участку/ }).click();
});

test('главная: демо можно поставить на паузу', async ({ page }) => {
  await page.goto('/');
  const btn = page.getByRole('button', { name: 'Поставить анимацию на паузу' });
  await btn.click();
  await expect(page.getByRole('button', { name: 'Продолжить анимацию' })).toHaveAttribute('aria-pressed', 'true');
});

test('нет страницы без заголовка и ссылка «к содержимому» работает с клавиатуры', async ({ page }) => {
  for (const url of ['/', '/workspace', '/report', '/about']) {
    await page.goto(url);
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeAttached();
  }
  await page.goto('/about');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Перейти к содержимому' })).toBeFocused();
});

test('главная: нет выбора секторов, старт подлетает к цели и открывает рабочий экран', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Самарканд' })).toHaveCount(0);
  await expect(page.getByText('Активный сектор')).toHaveCount(0);
  await page.getByRole('button', { name: /Открыть рабочий экран/ }).click();
  await expect(page).toHaveURL(/\/workspace(\?.*)?$/, { timeout: 15_000 });
});

test('главная: запасной вариант без 3D работает и ведёт в приложение', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('uzspace-settings', JSON.stringify({ state: { quality: '2d' }, version: 0 })));
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('canvas[data-engine*="three"]')).toHaveCount(0);
  await page.getByRole('button', { name: /Открыть рабочий экран/ }).click();
  await expect(page).toHaveURL(/\/workspace(\?.*)?$/, { timeout: 8000 });
});

test('главная: 3D-сцена отрисована, спутник перетаскивается', async ({ page }) => {
  await page.goto('/');
  const canvas = page.locator('canvas[data-engine*="three"]');
  await expect(canvas).toBeVisible({ timeout: 15_000 });
  const box = (await canvas.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.72, box.y + box.height * 0.28);
  await page.mouse.down(); await page.mouse.move(box.x + box.width * 0.55, box.y + box.height * 0.2, { steps: 8 }); await page.mouse.up();
});
