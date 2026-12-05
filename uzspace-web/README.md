# UZSPACE — мониторинг изменений растительности (прототип)

Сравнение спутниковых снимков территории за две даты и подсказка, какой участок проверить первым.
Продукт — `../MVP.md`, план — `../FRONTEND_BLUEPRINT_RESULT.md`.

> Все данные **демонстрационные**: снимки и результаты придуманы скриптом `scripts/generate-demo-data.mjs`
> и везде помечены «Демонстрационные данные». Территория вымышленная.

## Запуск
| Команда | Что делает |
|---|---|
| `npm run dev` | dev-сервер, http://localhost:5173 (после установки новой зависимости перезапустите) |
| `npm run build` → `npm run preview` | production-сборка, http://localhost:4173 |
| `npm test` | юнит-тесты (Vitest) |
| `npm run test:e2e` | e2e (Playwright). Без скачивания браузеров: `$env:E2E_CHANNEL='msedge'`; против запущенного сервера: `$env:E2E_URL='http://localhost:5173'` |
| `npm run typecheck` | проверка типов |
| `npm run gen:demo` | пересоздать демо-данные и фикстуры |
| `npm run build:standalone` | один HTML-файл (`dist-standalone/index.html`), открывается двойным кликом без сервера |

## Что внутри
- **Главная** — 3D-сцена по мотивам референса (`arcanum-uzspacd.html`): Земля с контуром Узбекистана и маяками (Приаралье,
  Самарканд, Ташкент), восход Солнца за горизонтом, Луна, мерцающие звёзды, перетаскиваемый спутник с лучом на выбранный
  сектор. Кнопка «Открыть рабочий экран» запускает таймлайн GSAP: спутник обходит секторы → подлёт к Ташкенту → переход.
  Прокрутка (ScrollTrigger) наклоняет камеру к карте. Ниже живой пример (шторка по реальным данным) и карточки.
  Всё процедурное, без скачанных моделей и текстур. Запасной 2D-вариант: без WebGL, при «Без 3D» в настройках,
  при `prefers-reduced-motion` и при низком FPS.
- **Рабочий экран** — две синхронные карты MapLibre (без внешних тайлов), шторка «До / После» и режим мигания,
  слой изменений, момент с зоной (затемнение, подлёт, пересчёт NDVI «до → после»), 3D-рельеф NDVI
  (высота и цвет — реальные значения индекса), графики изменения и сезона.
- **Участки** (`/plots`) — четыре идеи по плану `../PLAN_4_IDEI.md`: Terra Signature (своя норма участка), Forest Proof (засуха или человек, с доказательствами), Forest Recovery (сработала ли мера), Space Priority (очередь и бюджет вложений). Анализ — чистые функции в `entities/plot/analytics`, пороги в `config.ts`. История, погода и меры демонстрационные.
- **Отчёт** — вывод, участки, графики, источник и ограничения; JSON и печать/PDF.
- Состояние сценария хранится в адресе: `/workspace?from=2025-06-10&to=2025-08-05&run=1&view=3d`.
- Шесть дат, 15 подготовленных пар; у части пар зон нет (проверка состояния «зон нет»).

## Архитектура (облегчённый FSD)
```
src/app        провайдеры, роутер
src/pages      экраны
src/widgets    header, layer-panel, map-view (+ZoneReadout, StaticCompare), result-panel, source-bar
src/features   workspace (Zustand), quality-switch, export-report
src/entities   territory, analysis: dto (Zod) → adapter → модель, api, hooks (TanStack Query)
src/shared     api-клиент, ui-кит, lib, hooks, стили (токены в Tailwind v4 @theme)
src/scenes     Relief — 3D-рельеф NDVI; orbit/ — сцена главной (Earth, Sky, Satellite, Beam; lazy, отдельные чанки)
src/mocks      MSW-обработчики и JSON-фикстуры
```
Данные: `fetch → Zod → адаптер → модель → UI`. UI не знает формат JSON.

## Дизайн
Фирменный цвет — сама шкала NDVI (коричневый → солома → листва → тёмный лес). Интерфейс нейтральный тёмно-зелёный,
цвет живёт в данных, один тревожный коралловый — для зоны. Шрифт Onest (локально). Заголовки обычным регистром,
панели без одинаковых карточек. Анимации: только по действию пользователя и один главный момент; без `ease-in`,
UI-переходы до 300 мс; `prefers-reduced-motion` уважается (мигание отключается, демо на главной статично).

## Данные: mock ↔ real
`VITE_API_MODE=mock` (по умолчанию) — запросы к `/api/v1/*` отвечают из `src/mocks/fixtures`: в разработке через MSW, в production и в автономном HTML — перехватчиком fetch внутри страницы (без service worker).
`VITE_API_MODE=real` — запросы идут на `VITE_API_URL`. Контракт: `GET /territory`, `GET /dates`,
`GET /analyses?from=&to=` (404 `PAIR_UNAVAILABLE` с `details.availablePairs`).
Для реальных данных приведите ответ к схемам `entities/*/dto.ts`. Для 3D нужна 8-битная карта NDVI на дату
(`dates[].data`: значение = (NDVI + 0,1) × 255).

## Подключение к бэкенду (UzSpace API)
Контракт — `openapi.yaml` (Go API + ML worker). Клиент: `src/shared/api/backend.ts` (единый разбор ошибок `{error:{code,message}}`),
сущность `src/entities/loss` (Zod-схемы, адаптеры, запросы, хуки TanStack Query).

```bash
VITE_PROXY_TARGET=http://localhost:8080 npm run dev   # /api и /layers проксируются на бэкенд, CORS не нужен
```
Хуки: `useHealth`, `useAois`/`useCreateAoi`, `useStartAnalysis` → `useJob` (опрос статуса, анализ идёт 10–25 минут) →
`useAnalysisResult`, `useMonitors`/`useCreateMonitor`, `useAlerts`/`useMarkAlertRead`, `useTimeseries`.
`POST /analyses` возвращает 200 (готовый результат из кэша) или 202 (задача в очереди) — это `StartedAnalysis`.
Растровые слои приходят путями `/layers/...`, их отдаёт тот же прокси.

Важно: экраны рабочей области и участков пока работают на прежнем демо-API `/api/v1` (территория, даты, NDVI-пары),
у бэкенда таких методов нет. Экраны под область интереса, анализ потерь леса, мониторинги и тревоги надо строить поверх хуков выше.

## Работа без интернета
Шрифты, снимки, данные и 3D собраны локально, внешних запросов нет (проверяет e2e-тест).
Запасной показ: «Настройки показа» → «Резервное сравнение» (картинки без карты и WebGL).
Репетиция ошибок: «Настройки показа» → «Симулировать ошибку».

## Скиллы для работы с проектом
В `.claude/skills`: find-skills, frontend-design, web-design-guidelines, emil-design-eng, threejs-*, gsap-core/timeline/scrolltrigger.
