# План текущей сессии (68)

> Файл **одной сессии**. Закрытая сессия: план перенесён в архив 14.12.2026 (сессия 68),
> см. PLAN.md этап 68 и .planning/SESSIONS.md.
> Шаг 4.0 — записать «что теперь работает иначе» ДО правок документации, версии и коммита.

## Задача владельца

В конфигураторе (панель настроек элемента дашборда) есть горизонтальная прокрутка ~5px —
сильнее всего заметна на вкладке Settings у графика. Нужно найти причину и убрать прокрутку.

## Что теперь работает иначе (было → стало)

- **Вкладка Settings конфигуратора графика** — было: `scrollWidth` вкладки на 16px больше
  `clientWidth` (на экране — горизонтальный скролл ~5px) → стало: блоки Chart label / Position /
  Tension / Cutout обёрнуты в контейнер с `pr: 2` (как `ConfiguratorSubHeader`/`ConfiguratorSubBoxWrapper`),
  во всех вкладках (Control / Styles / Settings) `scrollWidth === clientWidth` — горизонтальной
  прокрутки нет.
- **Причина (для будущих правок):** `InputByScheme` рисует иконку очистки абсолютно на
  `right: -16px` от поля; контейнер конфигуратора обязан резервировать эти 16px (`pr: 2`).
- **Регресс-тест E2E** `e2e/admin/dashboard.spec.ts` → «Во вкладках конфигуратора графика нет
  горизонтальной прокрутки»: моки `getAuth` (с непустым `bunchesUpdated`) + `dashboard/bunch/get`
  + `templates/getBunchesUpdated`, выбор графика, три вкладки. Проверено: без фикса падает
  (Settings: 16px), с фиксом — зелёный.

## Файлы

- `packages/frontend/src/widgets/view-configurator/ui/settings/settings-chart/index.tsx`
- `e2e/admin/dashboard.spec.ts`

## Проверки

- `typecheck` 0, `lint` 0, `format:check` 0.
- `jest.config-widgets` 22 suites / 126 тестов; `playwright --project=admin` 3/3.
- `VERSION` → `2.67.0` (оба конфига).
