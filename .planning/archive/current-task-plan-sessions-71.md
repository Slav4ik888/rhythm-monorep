# Сессия 71 — чекбокс «Не показывать label» линии тренда в конфигураторе графика

> Файл **закрытой сессии**, перенесён в архив 18.12.2026 (сессия 71),
> см. PLAN.md этап 71 и .planning/SESSIONS.md.

## Понимание задачи (владелец)

На графике есть общий чекбокс «Chart label» (`settings.chartOptions.plugins.legend.display`):
когда он включён, в легенде показываются подписи всех графиков и линий тренда («Тренд»).
Нужно в настройках графика (конфигуратор → вкладка Settings → блок «Линия тренда») добавить
чекбокс «Не показывать label»: когда он включён, подпись линии тренда исключается из легенды
(«из списка всех, которые показываются»). Сама линия тренда и остальные подписи остаются как были.

Допущения:

- Настройка хранится рядом с остальными настройками тренда: `settings.charts[i].trendDataSets.hideLabel`
  (boolean). По умолчанию не задано = label показывается (обратная совместимость).
- Касается только линии тренда; `datasets.label` самих графиков не трогаем.
- Чекбокс виден всегда (как «Trend width» / «Trend color»), действует когда линия тренда включена.
- В Firestore функции не сохранить, поэтому фильтр легенды (`plugins.legend.labels.filter`,
  Chart.js 4.5.1) добавляется в опции в коде (`getLineOptions` / `getBarOptions`), а признак
  скрытия — поле `hideLabel` на dataset тренда, которое проставляет `getData` / `getTemplateData`.

## План

1. Типы: `entities/charts/types/chart-config.ts` — `ChartConfigDatasets.hideLabel`,
   `ChartConfigTrendDatasets.hideLabel`, `ChartConfigOptions.plugins.legend.labels.filter`;
   бэкенд: `models/dashboard-view/types/charts.ts` + `dto/view-item.dto.ts` (`hideLabel`).
2. Рендер: `get-data` и `get-template-data` проставляют `hideLabel` на dataset тренда.
3. Опции: `chartjs/lib/get-options/get-legend-filter` (фильтр легенды по `hideLabel`) +
   подключение в `get-line-options` и `get-bar-options`.
4. Конфигуратор: `chart-settings/trend/hide-label` (RowFlagByScheme) + подключение в
   `chart-list/index.tsx` в раздел «Линия тренда».
5. Тесты: фильтр легенды (unit), опции (`getOptions` сохраняет position и скрывает тренд),
   smoke конфигуратора (клик по чекбоксу пишет `trendDataSets.hideLabel`).
6. Гейты: `typecheck`, `lint`, `format:check`, тесты затронутых конфигов фронтенда.
7. Документация: `README.dev.md` (легенда и «Не показывать label»), счётчики тестов,
   `PLAN.md` этап 71, `SESSIONS.md`, `prompt-for-next.md`, версия `2.70.0` (два конфига).

## Что теперь работает иначе (было → стало)

- **Конфигуратор графика → вкладка Settings → блок «Линия тренда»** — было: подпись линии тренда
  («Тренд») нельзя было убрать из легенды, она висела там всякий раз, когда включён «Chart label»
  → стало: чекбокс «Hide label» (`settings.charts[i].trendDataSets.hideLabel`); включён — метка
  тренда исчезает из легенды, сама линия тренда и метки остальных графиков остаются.
- **Легенда графика (Chart.js, line/bar)** — было: `plugins.legend.labels` не фильтровалась →
  стало: в опции добавлен `labels.filter` (`chartjs/lib/get-options/get-legend-filter`), скрывающий
  элементы легенды у datasets с `hideLabel`; флаг из настроек переносится в dataset тренда в
  `getData` и `getTemplateData` (шаблоны/демо). В БД функция не сохраняется — строится в коде.

## Итог сессии

- Код: `entities/charts/types/chart-config.ts`, `chartjs/lib/get-data`, `get-template-data`,
  `get-options/{get-legend-filter,get-line-options,get-bar-options}`, `chart-settings/trend/hide-label`,
  `chart-list/index.tsx`; бэкенд — `models/dashboard-view/types/charts.ts`, `dto/view-item.dto.ts`.
- Тесты: `get-legend-filter` (4), `get-options` (4), `widgets/view-configurator/tests/trend-hide-label.test.tsx` (3).
- Гейты: `typecheck` 0, `lint` 0, `format:check` 0; frontend 486 suites / 3363 теста,
  backend 181 suite / 1179 тестов.
- Версия: `2.70.0` (`ASSEMBLY_DATE` = `2026-12-18`).
