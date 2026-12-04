import { expect, test } from '@playwright/test';

test.describe('Участки: четыре идеи', () => {
  test('Space Priority + Forest Proof: участок 1 первый, причина — человек, есть доказательства', async ({ page }) => {
    await page.goto('/plots');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Куда направить деньги');
    await expect(page.getByRole('heading', { level: 2, name: 'Участок 1' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Человек: выпас и хозяйственная нагрузка' })).toBeVisible();
    await expect(page.getByText('высокая', { exact: true })).toBeVisible();
    expect(await page.getByRole('heading', { level: 4, name: 'Доказательства' }).locator('xpath=following-sibling::ul[1]/li').count()).toBeGreaterThanOrEqual(5);
    await expect(page.getByRole('list', { name: 'Очередь вложений' }).getByRole('listitem').first()).toContainText('Участок 1');
  });

  test('2021 — засуха: вкладывать не во что', async ({ page }) => {
    await page.goto('/plots?year=2021');
    await expect(page.getByRole('heading', { name: 'Засуха', exact: true })).toBeVisible();
    await expect(page.getByText('вкладывать не во что')).toBeVisible();
    await expect(page.getByRole('list', { name: 'Очередь вложений' }).getByText('Вложить', { exact: true })).toHaveCount(0);
  });

  test('Forest Recovery: три меры — три разных вердикта', async ({ page }) => {
    for (const [plot, verdict] of [['plot-5', 'Получилось'], ['plot-7', 'Частично'], ['plot-6', 'Не получилось']]) {
      await page.goto(`/plots?plot=${plot}&tab=recovery`);
      await expect(page.getByRole('heading', { level: 3, name: verdict, exact: true })).toBeVisible();
    }
    await page.goto('/plots?plot=plot-2&tab=recovery');
    await expect(page.getByRole('heading', { level: 3, name: 'Мер не зафиксировано' })).toBeVisible();
  });

  test('Terra Signature: два статуса — по своей норме и по средней территории', async ({ page }) => {
    await page.goto('/plots?plot=plot-6&tab=norm');
    await expect(page.getByText('По собственной норме участок')).toBeVisible();
    await expect(page.getByText('Оценки расходятся')).toBeVisible();
  });

  test('бюджет двигает вложения; выбор участка по карте; адрес хранит состояние', async ({ page }) => {
    await page.goto('/plots?budget=0');
    await expect(page.getByText('охвачено 0 га')).toBeVisible();
    const slider = page.getByRole('slider', { name: /Бюджет/ });
    await slider.focus();
    await page.keyboard.press('End');
    await expect(page.getByText('(3 из 3 участков)')).toBeVisible();
    await expect(page).toHaveURL(/budget=\d+/);
    await page.getByRole('button', { name: /^Участок 4:/ }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Участок 4' })).toBeVisible();
    await expect(page).toHaveURL(/plot=plot-4/);
  });

  test('ошибка загрузки участков показывает повтор и после отключения ошибки данные приходят', async ({ page }) => {
    await page.goto('/workspace');
    await page.getByRole('button', { name: 'Настройки показа' }).click();
    await page.getByRole('switch', { name: 'Симулировать ошибку' }).click();
    await page.keyboard.press('Escape');
    await page.getByRole('link', { name: 'Участки' }).click();
    await expect(page.getByText('Не удалось загрузить участки')).toBeVisible({ timeout: 15_000 });
    await page.getByRole('button', { name: 'Настройки показа' }).click();
    await page.getByRole('switch', { name: 'Симулировать ошибку' }).click();
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Повторить' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Куда направить деньги', { timeout: 15_000 });
  });
});

test.describe('Связность и выгрузка', () => {
  test('с рабочего экрана можно перейти к разбору причины на странице участков', async ({ page }) => {
    await page.goto('/workspace?from=2025-06-10&to=2025-08-05&run=1');
    await page.getByRole('link', { name: /разобрать на странице участков/ }).click();
    await expect(page).toHaveURL(/\/plots\?plot=plot-1&tab=cause/);
    await expect(page.getByRole('heading', { level: 2, name: 'Участок 1' })).toBeVisible();
  });

  test('план вложений скачивается в CSV с заголовком, BOM и участком 1', async ({ page }) => {
    await page.goto('/plots');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Скачать план/ }).click()]);
    expect(dl.suggestedFilename()).toBe('uzspace-plan-2025.csv');
    const text = (await (await import('node:fs/promises')).readFile((await dl.path())!, 'utf8'));
    expect(text.charCodeAt(0)).toBe(0xfeff);
    expect(text).toContain('Очередь;Участок;Площадь, га');
    expect(text).toContain('Участок 1');
    expect(text).toContain('Демонстрационные данные');
  });

  test('карточки главной ведут в нужный раздел', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 3 })).toHaveCount(6);
    await page.getByRole('link', { name: /Сработала ли мера/ }).click();
    await expect(page).toHaveURL(/\/plots\?plot=plot-5&tab=recovery/);
    await expect(page.getByRole('heading', { level: 3, name: 'Получилось', exact: true })).toBeVisible();
  });

  test('у каждой страницы свой заголовок вкладки', async ({ page }) => {
    for (const [url, title] of [['/workspace', 'Рабочий экран'], ['/plots', 'Участки'], ['/about', 'О проекте'], ['/report', 'Отчёт']]) {
      await page.goto(url);
      await expect(page).toHaveTitle(new RegExp(`^${title}`));
    }
  });

  test('расчёт приоритета раскрывается и называет составляющие', async ({ page }) => {
    await page.goto('/plots');
    await page.getByText('Расчёт приоритета').click();
    for (const k of ['Тяжесть', 'Устойчивость', 'Возвращаемость', 'Польза', 'Стоимость']) await expect(page.getByRole('rowheader', { name: k })).toBeVisible();
  });

  test('подсказки «что проверить на месте» зависят от причины', async ({ page }) => {
    await page.goto('/plots?plot=plot-1&tab=cause');
    await expect(page.getByText('Что проверить на месте')).toBeVisible();
    await expect(page.getByText('Поголовье и график выпаса')).toBeVisible();
    await page.goto('/plots?year=2021&plot=plot-2&tab=cause');
    await expect(page.getByText('Осадки и влажность почвы')).toBeVisible();
  });
});
