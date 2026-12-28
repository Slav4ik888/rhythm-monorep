# Реестр сессий разработки

> Одна запись — одна сессия: что сделано, какой коммит, что осталось. Нужен, чтобы
> `.planning/prompt-for-next.md` оставался коротким (~150 строк), а история не терялась.
> Живые задачи — `.planning/plan-todo.md`, этапы — `PLAN.md`.

Формат записи:

```
## Сессия NN · ДД.ММ.ГГГГ · <тема>
- Сделано: …
- Коммит: <тип>: <описание>
- Осталось / заметки: …
```

---

## Сессия 61 · 28.11.2026 · Перенос правил оркестрации из `samvaro-shop`

- Сделано: добавлены `.clinerules/orchestrator.md` (5 ролей, режимы, гейты, финализация) и
  `.clinerules/report.md` (форма отчёта + механический гейт); скрипты
  `.planning/scripts/report-gate.sh` и `format-changed.sh`; реестры `.planning/plan-todo.md`,
  `.planning/SESSIONS.md`, `.planning/archive/`; `npm run typecheck` во всех пакетах;
  `format:check` → только изменённые файлы; `format:check:all` — полный (долг);
  `.prettierignore`; `config.test.ts` переписан на инварианты + сверку версии с бэкендом;
  `VERSION` → 2.60.0 в двух конфигах, `ASSEMBLY_DATE` → 2026-11-28.
- Коммит: `config: правила оркестрации и отчётов, typecheck-гейт, format:check по изменённым файлам`
- Осталось / заметки: выкат в прод (60.6); долг `format:check:all` (~1485 файлов);
  фронтенд `npm test` обрывается на первом упавшем конфиге.

## Сессия 62 · 28.11.2026 · Профиль компании не сохранялся (400 `invalid body required field`)

- Сделано: найден рассинхрон контракта `POST /api/company/update` — бэкенд читает `body.companyData`,
  фронт с коммита `6edf3b4` слал плоское тело. Исправлено в `shared/api/features/company/index.ts`
  (`updateCompany`) и `shared/api/hooks/use-company-queries.ts` (`useUpdateCompanyMutation`);
  тесты ожидают конверт, добавлен контрактный `describe`, читающий исходник NestJS-контроллера
  (по образцу `app/config/config.test.ts`); `README.dev.md` — раздел «Конверты тел запросов»;
  `PLAN.md` этап 62; `VERSION` → `2.61.0` (`ASSEMBLY_DATE` — 2026-11-28) в двух конфигах.
- Коммит: `fix: сохранение профиля компании — конверт companyData в POST /company/update`
- Осталось / заметки: выкат в прод (прод на 2.58.0); `firebase deploy --only firestore:rules` сделан
  с мака (правила уже совпадали, `already up to date`), на VPS Firebase CLI нет — задокументировано
  в `README.dev.md`; E2E-сценарий сохранения профиля компании — новый пункт `plan-todo.md`;
  остальные эндпоинты проверять на конверт при следующей правке API.

## Сессия 63 · 28.11.2026 · Копирование шаблонов в свой дашборд без прав на их редактирование

- Задача владельца: сотрудник с доступом к редактированию дашборда должен уметь копировать
  шаблоны-примеры в свой дашборд, но не должен иметь возможности их редактировать (шаблоны общие,
  менять их может только владелец).
- Разбор: бэкенд уже был устроен правильно — чтение шаблонов публичное, изменение/удаление под
  `assertCanEditTemplates` (владелец/Super admin/Developer), копирование в дашборд идёт через
  `dashboard/view/createGroupItems` с `assertCanEditDashboard`. Проблема была в UI: диалог
  «Шаблоны» не отличался для ролей, сотрудник видел редакторские кнопки и не понимал, что
  копирование ему разрешено.
- Сделано: хук `useCanEditTemplates` (фронтовое зеркало `assertCanEditTemplates`, экспорт `Role`
  из `entities/user`); self-guard в `delete-btn`, `unsaved`, `copy-to-template-btn`; новая плашка
  `widgets/dashboard-templates/ui/configurator/read-only-note`; `add-to-dashboard-btn` проверяет
  `useAccess().isDashboardAccessEdit` и без права показывает предупреждение; `CopyToTemplatesBtn`
  в `widgets/view-configurator/ui/control/movement-row` только для владельца/привилегированных.
- Тесты: unit хука `useCanEditTemplates`; `widgets/dashboard-templates/tests/dashboard-templates.test.tsx`
  (DeleteBtn у владельца есть / у сотрудника нет, CopyToTemplatesBtn не рендерится); новый
  `widgets/dashboard-templates/tests/add-to-dashboard-btn.test.tsx`.
- Документация: `README.dev.md` → «Права на шаблоны (`templates`)»; `.planning/codebase/DASHBOARD-ACCESS.md`
  → раздел «Права на шаблоны (примеры дашбордов)» с таблицей прав и тестами; `PLAN.md` этап 63;
  `.planning/plan-todo.md` (закрытый пункт).
- Коммит: `feat: копирование шаблонов в свой дашборд без прав на их редактирование`
- Осталось / заметки: выкат в прод (прод на 2.58.0); `VERSION` → `2.62.0`; фронтовый гейт — только
  зеркало, источник истины по-прежнему бэкенд (403).

## Сессия 64 · 28.11.2026 · Окно «Шаблоны» на новом клиенте: список не пустой

- Задача владельца: сотрудник с правом редактирования дашборда открыл «Шаблоны» — там пусто
  («аккаунт новый»); на `/demo` («Примеры дашбордов») лежат дашборды компании `korzan.va@mail.ru`,
  редактировать их нельзя. Нужно было скопировать пример к себе.
- Разбор: шаблоны в БД **есть** и публичный API их отдаёт — проверено по прод-проекту `rhythm-g2d7`
  (9 бандлов в `bunchesUpdated`, 3 непустых: `box` на 48 элементов — целый пример дашборда, `box`
  на 1 элемент и `period`) и запросами к `https://rhy.thm.su/api/templates/getBunchesUpdated` /
  `templates/getTemplates`. Пусто было из-за бага в `ui/templates/dialog.tsx`: при открытии окно
  вызывало `setInitial(getInitialStateTemplates())`, где `opened: false` и `bunchesUpdated: undefined`,
  поэтому окно закрывалось сразу, а на клиенте с пустым `LocalStorage` бандлы не загружались
  (у владельца список брался из кеша LS). Воспроизведено диагностическим тестом (`opened === false`).
- Сделано: `setInitial` при открытии сохраняет `opened: true` и текущий `bunchesUpdated`; добавлен
  регрессионный тест `widgets/dashboard-templates/tests/templates-dialog-load.test.tsx`
  (пустой LS + мок API → окно не закрывается, шаблон загружается и рендерится).
- Документация: `README.dev.md` («Права на шаблоны») и `.planning/codebase/DASHBOARD-ACCESS.md`
  (новый раздел «Первое открытие „Шаблонов“ на новом клиенте» + строка в таблице тестов);
  `PLAN.md` этап 64; `.planning/plan-todo.md` (закрытый пункт, выкат в прод — `2.63.0`).
- Коммит: `fix: окно «Шаблоны» — шаблоны грузятся на новом клиенте (пустой кеш)`
- Осталось / заметки: выкатить `2.63.0` в прод; `/demo` остаётся витриной read-only — копирование
  примера делается из окна «Шаблоны» внутри своего дашборда («1»/«All»).

## Сессия 65 · 28.11.2026 · Копирование примера из «Примеров дашбордов» в свой дашборд

- Задача владельца: «надо сделать чтобы любой у кого есть доступ на редактирование, мог скопировать
  шаблон из „Примеры дашбордов“». Сессия 64 закрыла витрину как read-only, но забрать пример было
  нечем: `/demo` — реальные демо-компании, у чужого сотрудника там только `'v'`.
- Решение: копировать в **свою** компанию, а не в демо. Бэкенд это уже умеет
  (`POST /api/dashboard/view/createGroupItems` → `assertCanEditDashboard` = любой редактор дашборда),
  поэтому правки только во фронте; права демо-компаний не расширялись.
- Сделано: `DEMO_PAGES`/`DemoPageType` переехали в `widgets/demo/model/constants` (pages → widgets
  разрешено, обратное — нет); новый `isDemoCompanyId()`/`getDemoCompanyIds()` выводит id из маршрутов;
  `getCopySheetViewItems` копирует весь лист (корни + вложения любой глубины) с новыми `id`, картой
  `parentId`, `sheetId` = целевой, пустым `bunchId` и автором копии; `useAccess().isOwnDashboardAccessEdit`
  (право `'e'` на `NO_SHEET_ID` своей компании); виджет `widgets/demo/copy-example-btn` — пояснение,
  кнопка «Скопировать в мой дашборд» с loading/disabled, пачки по `MAX_COUNT_BUNCH_VIEWITEMS`
  последовательно (рекурсией, не `Promise.all` — иначе `bunchUpdatedMs` и порядок бандлов плывут),
  success + ссылка «Открыть мой дашборд», warning при ошибке, пояснение без права, ничего для гостя;
  панель встроена в `pages/dashboard/ui/body`.
- Тесты: `get-copy-sheet-view-items` (5 кейсов: только нужный лист, вложения 3 уровней, новые `id`,
  `sheetId`/`bunchId`/автор, отсутствие мутаций, пустой лист), `copy-example-btn` (5 кейсов),
  `is-demo-company-id` (3 кейса); в smoke-тесте страницы дашборда добавлен мок
  `useCreateGroupViewItemsMutation`.
- Документация: `README.dev.md` → «Копирование примера из „Примеров дашбордов“»;
  `.planning/codebase/DASHBOARD-ACCESS.md` → флаг `isOwnDashboardAccessEdit` в таблице + раздел
  «Копирование примера из „Примеров дашбордов“» с таблицей шагов и тестами; `PLAN.md` этап 65;
  `.planning/plan-todo.md` (закрытый пункт).
- Коммит: `feat: копирование примера из «Примеров дашбордов» в свой дашборд`
- Осталось / заметки: выкат в прод (прод на `2.58.0`, в git — `2.64.0`); копия добавляется к
  существующим элементам, `order` переносится из примера (возможны наложения), цифры пустые до
  настройки своих Google-ключей — это ожидаемо и вынесено в ограничения.

## Сессия 66 · 12.12.2026 · Все коды статистик из таблицы видны в «Общих настройках»

- Задача владельца: в режиме редактирования в «Общих настройках» при выборе кода видны не все коды
  статистик, которые есть во вкладке «Statistics»: часть есть, части нет.
- Разбор по реальному ответу Google Apps Script (скачан локально, 67 КБ: вкладки `weekData` /
  `monthData`, 157 колонок): в таблице **70 кодов**, из них 7 с пустым `#periodType` — `4-1-1`,
  `4-1-1-C`, `4-1-2`, `4-1-2-C`, `5-1`, `6-5-C`, `6-7-C`. `getEntities` брал колонку только при
  `#periodType === B1 вкладки`, поэтому эти 7 кодов не попадали ни в одну вкладку и исчезали из
  списка (в UI было 63). Попутно нашлись: строгое сравнение типов (`Month`/` month ` выпадали),
  «замороженный» список в `SelectKod` (`useState(kods)` — данные приходят позже монтирования) и
  поиск только по названию, а не по номеру кода.
- Сделано: `transform-gs-data` — `toStr`/`normalizePeriodType`, пустой `#periodType` относится к
  типу вкладки, `#kod`/`#title` через `String().trim()`, `dataRow` через `Number`, дубль кода
  между вкладками больше не перезаписывается; новая утилита
  `entities/dashboard-data/utils/filter-kods-by-search` (поиск по коду и названию) + `SelectKod`
  на `useMemo` от актуальных `kods`.
- Тесты: `transform-gs-data` (+4 кейса), `filter-kods-by-search` (5), smoke `SelectKod` (6,
  включая «данные догрузились после монтирования» — на старом коде падал бы).
- Проверка на реальных данных: старая логика — 63 кода, новая — 70, ни один прежний код не потерян.
- Документация: `README.dev.md` → «Формат Google-таблицы (данные дашборда)» (B1/B2, якоря, правила
  `#periodType`); `PLAN.md` этап 66; `.planning/plan-todo.md`.
- Коммит: `fix: все коды статистик из Google-таблицы видны в «Общих настройках»`
- Осталось / заметки: выкат в прод (прод на `2.58.0`, в git — `2.65.0`); у части «возвращённых»
  кодов (`4-1-1`, `4-1-2`) в таблице нет значений — код выбирается, цифр не будет до заполнения
  таблицы; владельцу таблицы стоит заполнить `#periodType` у всех кодов.

## Сессия 67 · 14.12.2026 · Потеря сессии (401): сообщение и возврат на `/login`

- Задача владельца: при потере сессии (API вернул 401) показывать сообщение о том, что сессия
  истекла, сбрасывать авторизованное состояние и возвращать пользователя на страницу входа;
  после повторного входа — возвращать его туда, где он работал.
- Сделано: `entities/ui` — `MessageCode.SESSION_EXPIRED`, `Message.timeout?: number | null`
  (`null` = закрывает только пользователь), `Message.code`, сеттеры принимают `timeout`;
  `widgets/message-bar` — `lib/get-auto-hide-duration` (передаёт `null` в `autoHideDuration` MUI,
  виджет больше не тянет `app/config`); `shared/api/api.ts` — `setUnauthorizedHandler` + ветка
  `status === 401` в интерсепторе ответа (зависимость `shared → entities/app` не заведена);
  `app/providers/session-expired` — `handleSessionExpired` (для гостя no-op, иначе `clearUser`,
  `setCompany({})`, warning с `timeout: null`, `replacePath`, `navigate('/login', { replace: true })`)
  и `SessionExpiredHandler` (регистрация обработчика, снятие сообщения при `auth === true`),
  смонтирован в `app/index.tsx` рядом с `AppRouter`.
- Тесты: `entities/ui/model/store.spec.ts` (+5), `widgets/message-bar/tests/get-auto-hide-duration` (4),
  `shared/api/api.test.ts` (+5, describe «обработка 401»), `handle-session-expired` (4),
  `session-expired-handler` (5). Фронтенд: 476 suites / 3305 тестов.
- Документация: `README.dev.md` → «Потеря сессии (401): сообщение и переход на `/login`»;
  `.clinerules/test-policy.md` (счётчики фронтенда); `PLAN.md` этап 67; `.planning/plan-todo.md`.
- Коммит: `feat: сообщение «Сессия истекла» и переход на вход при 401 от API`
- Осталось / заметки: осознанный выход кнопкой «Выйти» сообщения по-прежнему не показывает (вопрос
  владельцу); выкат в прод (прод на `2.58.0`, в git — `2.66.0`).

## Сессия 68 · 14.12.2026 · Горизонтальная прокрутка в конфигураторе (Settings графика)

- Задача владельца: в панели настроек элемента дашборда (конфигураторе) появился горизонтальный
  скролл ~5px — заметнее всего на вкладке Settings у графика; прокрутки быть не должно.
- Разбор: `InputByScheme` рисует `ClearIcon` абсолютно на `right: -16px` от поля, а блоки уровня
  графика (Chart label / Position, Tension, Cutout) лежали прямо в панели вкладки без правого
  отступа — иконка выходила за край контента: `scrollWidth` вкладки Settings на 16px больше `clientWidth`.
- Сделано: в `widgets/view-configurator/ui/settings/settings-chart/index.tsx` эти блоки обёрнуты в
  `Box` с `{ ...f('c'), width: '100%', pr: 2 }` (как `ConfiguratorSubHeader`/`ConfiguratorSubBoxWrapper`).
- Тесты: E2E `e2e/admin/dashboard.spec.ts` → «Во вкладках конфигуратора графика нет горизонтальной
  прокрутки» (моки `getAuth` с `bunchesUpdated`, `dashboard/bunch/get`, `templates/getBunchesUpdated`,
  выбор графика в режиме редактирования, три вкладки — `scrollWidth - clientWidth === 0`).
  Проверено, что без фикса тест падает (Settings: 16px). E2E admin: 3/3; widgets: 22 suites / 126 тестов.
- Документация: `README.dev.md` → «Иконка очистки поля вынесена за инпут» и «Элемент дашборда в E2E»;
  `.clinerules/test-policy.md` (E2E: 22 → 23 теста); `PLAN.md` этап 68.
- Коммит: `fix: убрана горизонтальная прокрутка в конфигураторе (вкладка Settings графика)`
- Осталось / заметки: выкат в прод (прод на `2.58.0`, в git — `2.67.0`); новый `InputByScheme` в
  конфигураторе у правого края требует `pr: 2` на контейнере.

## Сессия 69 · 14.12.2026 · Шрифт и размер шрифта для чипа (ChipType) в конфигураторе

- Задача владельца: добавить возможность менять шрифт и размер шрифта у элемента-чипа
  (`ChipType`) в режиме редактирования (конфигуратор элемента, вкладка Styles, блок «Текст»).
- Сделано: `entities/dashboard-view/consts/styles.ts` — `arrayFontFamilies` (шрифты из `@font-face`
  в `app/styles/index.scss` + системные) и экспорт из `entities/dashboard-view`;
  `ChipContainer` принимает `fontSize`/`fontFamily` (по умолчанию `0.75rem`, шрифт темы),
  `utils/get-chip-min-height` поднимает минимальную высоту чипа (`fontSize * 1.25`, 12px → 15px);
  `ItemChip` прокидывает `styles.fontSize`/`styles.fontFamily` через `stylesToSx`;
  конфигуратор — `ui/styles/text/font-family-row` и `ui/styles/chip-text` (блок «Текст» для чипа),
  подключены в `ui/styles/index.tsx` для `selectedItem.type === 'chip'`; в `ui/styles/text/index.tsx`
  заглушка `font-family` заменена на `FontFamilyRow`; бэкенд — `item-styles.ts` и
  `view-item.dto.ts`: `fontFamily?: string`, `fontSize?: number | string`.
- Тесты: `get-chip-min-height` (6), `ChipContainer` (4), `ItemChip` (3), `ChipTextBox` +
  `ViewItemStylesConfigurator` (6). Фронтенд: 481 suites / 3330 тестов; бэкенд (dashboard):
  8 suites / 22 теста.
- Документация: `README.dev.md` → «Типографика чипа»; `.clinerules/test-policy.md` (счётчики
  фронтенда); `PLAN.md` этап 69; `.planning/plan-todo.md`.
- Коммит: `feat: шрифт и размер шрифта для чипа в конфигураторе (вкладка Styles)`
- Осталось / заметки: выкат в прод (прод на `2.58.0`, в git — `2.68.0`); коммит сессии 68 ушёл
  отдельно (`9bcbcb6`), т.к. его изменения были только в индексе; диапазон размера шрифта не
  ограничивался (поле числовое, как у текстовых элементов).

## Сессия 70 · 14.12.2026 · Бейдж «есть несохранённые изменения» (копия из Демо + правка размеров)

- Задача владельца: скопировал элемент (график) из Демо в свой дашборд, подвинул, изменил ширину
  на `100%` и высоту — бейдж «есть несохранённые изменения» не появился, после перезагрузки правки
  пропали.
- Разбор: `changeOneStyleField` / `changeOneSettingsField` / `changeOneChartsItem` /
  `changeOneDatasetsItem` в `entities/dashboard-view/model/store.ts` меняли `styles`/`settings`
  элемента на месте. Эталон `newStoredViewItem` — ссылка на тот же объект элемента, поэтому
  `getChanges(newStoredViewItem, entities[selectedId])` возвращал `{}`, `setIsUnsaved(true)` не
  вызывался, `serviceUpdateViewItems` не запускался. Перемещение сохранялось сразу (другой путь),
  поэтому терялись только правки размеров/стилей/настроек.
- Сделано: все `changeOne*` и `setSelectedStyles` обновляют `entities` иммутабельно (новые объекты
  `styles`/`settings`/`charts`/`datasets` через spread); эталон намеренно остаётся ссылкой на
  исходный элемент — JSON-клон `cloneObj` теряет `undefined`-поля и даёт ложные срабатывания.
- Тесты: `store.test.ts` → блок «изменения элемента видны в getChanges» (7 тестов): пустой diff
  сразу после выбора элемента; `changeOneStyleField` width → height (сценарий владельца),
  `setSelectedStyles`, `changeOneSettingsField`, `changeOneChartsItem`, `changeOneDatasetsItem` —
  непустой diff, эталон не мутирован. Фронтенд: 481 suite / 3344 теста (unit 262/1724, entities
  56/439, features 17/55, shared 124/1000, widgets 22/126).
- Документация: `README.dev.md` → «Несохранённые изменения view: `entities` обновляются только
  иммутабельно»; `.clinerules/test-policy.md` (счётчики фронтенда); `PLAN.md` этап 70.
- Коммит: `fix: бейдж несохранённых изменений после копирования элемента из Демо и правки размеров`
- Осталось / заметки: выкат в прод (прод на `2.58.0`, в git — `2.69.0`); при добавлении новых
  экшенов стора `dashboard-view` — только иммутабельные обновления `entities`, иначе `getChanges`
  снова перестанет видеть разницу.

## Сессия 71 · 18.12.2026 · Чекбокс «Не показывать label» линии тренда в конфигураторе графика

- Задача владельца: в настройках графика (конфигуратор → вкладка Settings → блок «Линия тренда»)
  добавить чекбокс «Не показывать label», чтобы подпись линии тренда не показывалась в легенде
  («в списке всех, которые показываются»).
- Разбор: линия тренда добавляется в `getData` / `getTemplateData` как отдельный dataset с
  `label: 'Тренд'`; легенда включается общим чекбоксом «Chart label»
  (`settings.chartOptions.plugins.legend.display`). Функцию фильтра в Firestore сохранить нельзя,
  поэтому признак — поле на dataset тренда, а сам фильтр строится в коде опций.
- Сделано: `ChartConfigDatasets.hideLabel` + `ChartConfigTrendDatasets.hideLabel` +
  `ChartConfigOptions.plugins.legend.labels.filter` (`entities/charts/types/chart-config.ts`,
  зеркально в бэкенде — `models/dashboard-view/types/charts.ts`, `dto/view-item.dto.ts`);
  `getData` / `getTemplateData` переносят `trendDataSets.hideLabel` в dataset тренда;
  `chartjs/lib/get-options/get-legend-filter` (фильтр скрывает элементы легенды у datasets с
  `hideLabel`) подключён в `getLineOptions` и `getBarOptions`; конфигуратор —
  `chart-settings/trend/hide-label` (`RowFlagByScheme`, «Hide label»,
  схема `settings.charts.[index].trendDataSets.hideLabel`) в `chart-list/index.tsx`.
- Тесты: `get-legend-filter` (4), `get-options` (4 — фильтр скрывает тренд, `display`/`position`
  сохраняются), `widgets/view-configurator/tests/trend-hide-label.test.tsx` (3 — чекбокс в блоке
  «Линия тренда», клик пишет `trendDataSets.hideLabel`). Фронтенд: 486 suites / 3363 теста
  (unit 265/1735, entities 56/439, features 17/55, shared 124/1000, widgets 24/134); бэкенд:
  181 suite / 1179 тестов.
- Документация: `README.dev.md` → «Легенда графика и «Не показывать label» линии тренда»;
  `.clinerules/test-policy.md` (счётчики); `PLAN.md` этап 71; план сессии в
  `.planning/archive/current-task-plan-sessions-71.md`.
- Коммит: `feat: чекбокс «Не показывать label» для линии тренда в конфигураторе графика`
- Осталось / заметки: выкат в прод (прод на `2.58.0`, в git — `2.70.0`); `chart-config.ts` и
  `chart-list/index.tsx` причесаны prettier целиком (были с долгом форматирования — иначе
  `format:check` по изменённым файлам красный).

## Сессия 72 · 25.12.2026 · «Сессия истекла» после холодного старта с протухшей cookie

- Задача владельца: зашёл на `/osqgNlwk1qf0lyswtMq6/dashboard`, где раньше был залогинен, —
  данных нет, и система не сообщила, что сессия закончилась и нужно переподключиться
  («в том числе если долго не входил»).
- Разбор: cookie сессии Firebase живёт 1 день (`cfg.SESSION_EXP`), поэтому холодный старт идёт с
  протухшей cookie → `getAuth` 401 → `handleSessionExpired` выходил по `auth === false` (как для
  гостя) → `failGetAuth` клал 401 в `userErrors` → `pages/company/ui/index.tsx` выходил по
  `isNotEmpty(userErrors) && !isDashboardAccessView` → `CompanyPage` возвращал `null` (пустой экран).
- Сделано: метка активной сессии в LS (`setSessionActive / getSessionActive / clearSessionActive`,
  `shared/lib/local-storage/model/helpers.ts`; сохраняется при очистке LS по квоте и в
  `LS.clearStorage()`; фолбэк-миграция по `userState-<companyId>` с `auth: true`); метка ставится в
  `entities/user` (`setUser`, `finishGetAuth`) и снимается в `features/user` (`serviceLogout`);
  `handleSessionExpired` реагирует при `auth === true` **или** при метке на непубличном маршруте
  (`isPublicPath`: `/login`, `/signup`, `/policy`, `/demo`).
- Тесты: `handle-session-expired.test.ts` (8), `session-expired-handler.test.tsx` (6),
  `entities/user/model/store.test.ts` (14), `features/user/model/store.test.ts` (5), новый
  `shared/lib/local-storage/model/helpers.test.ts` (6). Фронтенд: 488 suites / 3388 тестов
  (unit 266/1750, entities 56/441, features 17/57, shared 125/1006, widgets 24/134); бэкенд:
  181 suite / 1179 тестов.
- Документация: `README.dev.md` → «Потеря сессии (401): сообщение и переход на `/login`»
  (правила реакции + метка `sessionActive`); `.clinerules/test-policy.md` (счётчики);
  `PLAN.md` этап 72; план сессии в `.planning/archive/current-task-plan-sessions-72.md`.
- Коммит: `fix: сообщение «Сессия истекла» и переход на /login после холодного старта с протухшей cookie`
- Осталось / заметки: выкат в прод (прод на `2.69.0`, в git — `2.71.0`);
  гость, который никогда не входил (или чистил LS), на приватном дашборде по-прежнему видит пустой
  экран — пункт в `plan-todo.md`. Метка `sessionActive` = `false` после «Выйти», поэтому
  осознанный выход сообщения не показывает.

## Сессия 73 · 26.12.2026 · Настройки точки у линейного графика в смешанном элементе (`bar` + `line`)

- Задача владельца: в одном элементе два графика — «График 1» столбцы, «График 2» линия; у
  «График 2» нет полей «Point radius» и «Point radius background», хотя точки на графике рисуются
  (чёрные и крупные). Ошибка это или задумано.
- Разбор: ошибка конфигуратора. `settings-chart/chart-list/index.tsx` решал, показывать ли блок
  «Точки» и индивидуальный `Tension`, через `isLine(selectedItem)` без индекса — а `isLine` по
  умолчанию смотрит `charts[0]`. При `charts[0] = bar` настройки точки скрывались у всех графиков
  элемента (настройки столбцов уже были индексными). Точки видны, потому что рендер
  `chartjs/lib/get-data` подставляет дефолты `pointRadius: fixPointRadius(dates)` (12 месяцев → 4)
  и `pointBackgroundColor: 'rgb(1, 1, 1)'`, пока настройка не сохранена.
- Сделано: `isLine(selectedItem, index)` в блоке «Точки» и у индивидуального `Tension`;
  новый `isAnyLine(selectedItem)` в `entities/charts/model/utils/is-line` (экспорт через
  `model/utils` и `entities/charts`), глобальный `ViewItemChartTension` в `settings-chart/index.tsx`
  показывается по `isAnyLine`.
- Тесты: новый `widgets/view-configurator/tests/chart-settings-per-index.test.tsx` (7) —
  `[bar, line]` / `[line, bar]`, индивидуальный и общий `Tension`, запись `pointRadius` и
  `pointBackgroundColor` в `settings.charts[1].datasets`; `is-line.test.ts` +6 (`isAnyLine`).
  Фронтенд: 489 suites / 3407 тестов (unit 267/1763, entities 56/447, features 17/57,
  shared 125/1006, widgets 24/134); бэкенд: 181 suite / 1179 тестов.
- Документация: `README.dev.md` → «Настройки графика в конфигураторе — по индексу графика»;
  `.clinerules/test-policy.md` (счётчики); `PLAN.md` этап 73; план сессии в
  `.planning/archive/current-task-plan-sessions-73.md`.
- Коммит: `fix: настройки точки (Point radius) у линейного графика в смешанном элементе bar + line`
- Осталось / заметки: выкат в прод (прод на `2.69.0`, в git — `2.72.0`); `isPie` остаётся по
  нулевому графику — смешанные `pie + line` не поддерживаются рендером (`getDataDoughnut` берёт все
  datasets); дефолтный цвет точки `rgb(1, 1, 1)` не меняли.

## Сессия 74 · 26.12.2026 · Пропавшие графики после деплоя: серверная метка версии bunch и кэш при удалении

- Задача владельца: после выката в прод обновил страницу — исчезли графики, созданные 25–26.12
  (компания `osqgNlwk1qf0lyswtMq6`). Данные в Firestore оказались целы: 329 элементов, 4 bunch
  (`3422e124`=100, `a46f2027`=100, `0cedec20`=90, `bfd7dba1`=39), 29 графиков, все `parentId` валидны.
- Разбор: клиентский кэш (`bunches-*` / `viewBunchesUpdated-*` в IndexedDB). 1) Метку версии bunch
  сервер сохранял из тела запроса (клиентское `Date.now()`), то есть то же число, что клиент писал
  в свой кэш — условие «сервер новее» (`getBunchesToUpdate`) не срабатывало никогда, неполный кэш
  считался свежим. 2) При удалении кэш перезаписывался набором из стора
  (`getBunchesFromViewItems(Object.values(entities))`) — элементы, которых в сторе в этот момент не
  было, терялись. Восстановление владельца: «подтолкнули» `companies/{id}.bunchesUpdated`
  (4 bunch → `1798267489921`), после перезагрузки данные вернулись.
- Сделано: бэкенд — сервисы `create-group-items`, `update`, `delete-group` пишут серверное
  `Date.now()` в `bunchesUpdated` и возвращают его в ответе (`bunchUpdatedMs`; `viewDelete` теперь
  отдаёт `{ bunchUpdatedMs }` вместо `{}`); фронт — новая утилита
  `entities/dashboard-view/model/utils/remove-view-items-from-bunches`, удаление в кэше точечное,
  метка в `viewBunchesUpdated` — серверная из ответа (`store.saveUpdateViewItems`,
  `store.saveDeleteViewItem`, `useUpdateViewItemsMutation`, `useDeleteViewItemMutation`), клиентская
  — fallback.
- Тесты: `create-group-items.test.ts`, `update.test.ts`, `delete-group.test.ts`,
  `dashboard.controller.spec.ts` (серверная метка, `jest.spyOn(Date, 'now')`); новый
  `remove-view-items-from-bunches.test.ts` (6); `store.test.ts` (+3 — кэш и метка);
  `use-dashboard-view-queries.test.ts` (+3 — метка из ответа, fallback, кэш при удалении).
  Фронтенд: 491 suite / 3431 тест (unit 268/1775, entities 57/456, features 17/57, shared 125/1009,
  widgets 24/134); бэкенд: 181 suite / 1179 тестов.
- Документация: `README.dev.md` → «Версии bunch дашборда и клиентский кэш (`viewBunchesUpdated`)»;
  `.clinerules/test-policy.md` (счётчики); `PLAN.md` этап 74; план сессии в
  `.planning/archive/current-task-plan-sessions-74.md`.
- Коммит: `fix: пропавшие графики — метку версии bunch ставит сервер, удаление не затирает кэш`
- Осталось / заметки: выкат в прод (прод на `2.72.0`, в git — `2.73.0`); после деплоя клиенты,
  у которых кэш уже «неполный», сами перезапросят bunch, потому что серверная метка станет новее
  локальной; `lastChange.date` в `update` остался на клиентском времени.

## Сессия 75 · 26.12.2026 · Поиск кода в конфигураторе вводил только один символ

- Задача владельца: в конфигураторе (режим редактирования) в выпадающем списке выбора кода поле
  поиска принимало только первый символ — набрать код целиком нельзя.
- Разбор: причина в MUI-меню, две части. 1) `MenuList` перехватывает одиночные печатные символы
  своим typeahead-поиском по пунктам (`preventDefault`) — символ не доходит до поля поиска.
  2) `Menu.autoFocus` (через `FocusTrap`) при открытии уводит фокус из поля поиска на корень меню
  или первый пункт списка. Попытка гасить `onKeyDown` целиком ломала закрытие по `Escape`:
  его обрабатывает корень `Modal` (`Modal/useModal.js`, `createHandleKeyDown`).
- Сделано: `shared/ui/configurators-components/select/index.tsx` — меню получает
  `MenuProps={SearchBox ? { autoFocus: false } : undefined}` (селекты без поиска — прежнее
  поведение MUI), поле поиска обёрнуто в `Box` с ref-callback (фокус в `input` в момент
  монтирования меню; в `useEffect` содержимое меню ещё не смонтировано) и `onKeyDown`, который
  делает `stopPropagation` только для печатных одиночных символов без `ctrl/meta/alt` — `Escape`,
  `Tab` и стрелки остаются рабочими.
- Тесты: новые `shared/ui/configurators-components/select/tests/select-value-search.test.tsx` (4) и
  `widgets/view-configurator/tests/select-kod-search.test.tsx` (5, связка `SelectKod`: фокус,
  многосимвольный ввод, поиск по названию, `ArrowDown`, `Escape` закрывает меню). Без фикса падали
  4 из 9. Фронтенд: 493 suite / 3440 тестов (unit 270/1784, entities 57/456, features 17/57,
  shared 125/1009, widgets 24/134); бэкенд не менялся (181/1179).
- Документация: `README.dev.md` → «Селект с полем поиска внутри меню (`SelectValue` + `SearchBox`)»;
  `.clinerules/test-policy.md` (счётчики); `PLAN.md` этап 75; план сессии в
  `.planning/archive/current-task-plan-sessions-75.md`.
- Коммит: `fix: поиск кода в конфигураторе — печатать можно любое количество символов`
- Осталось / заметки: выкат в прод (прод на `2.72.0`, в git — `2.74.0`); `select/index.tsx`
  причёсан prettier целиком (был долг форматирования) — в диффе много перестановок без логики.

## Сессия 76 · 26.12.2026 · Элемент пропадал после «Создать новый Box и перенести в него этот элемент»

- Задача владельца: в конфигураторе (режим редактирования) `digitIndicator` исчезал с дашборда
  после действия «Создать новый Box и перенести в него этот элемент» — до перезагрузки страницы.
- Разбор: бэкенд и прод-БД здоровы (элемент и новый Box в Firestore есть, осиротевших записей нет).
  Причина на клиенте: `useDashboardViewStore.createGroupViewItems` дожидался ответа API, но
  **выбрасывал результат** — созданные элементы не писались ни в `entities`, ни в кэш LS.
  Новый Box на клиенте не существовал, перенесённый элемент получал `parentId` на несуществующего
  в `entities` родителя, `getParents` не мог его привязать — элемент не рендерился.
- Сделано: `store.createGroupViewItems(data: CreateGroupViewItems) → Promise<boolean>` пишет
  созданное в `entities` и в кэш (`updateBunches` + `getBunchesTimestamps`, метка — серверная из
  ответа, клиентская — fallback), при ошибке возвращает `false` и ничего не трогает;
  `serviceCreateGroupViewItems` возвращает `Promise<boolean>`; `MoveToNewItem` ждёт создания Box
  и прерывает перенос при ошибке; `useCreateGroupViewItemsMutation` возвращает `{ bunchUpdatedMs }`
  и в `onSuccess` повторяет ту же запись в кэш/entities. Побочный эффект: любой создаваемый
  элемент (`AddNewViewItem`, копирование) теперь виден сразу, без перезагрузки.
- Тесты: `store.test.ts` (раздел 23, +3), `use-dashboard-view-queries.test.ts` (ожидания
  `onSuccess` обновлены), новый `move-to-new-item.test.tsx` (2 — перенос только после успешного
  создания Box; при отказе переноса нет). Фронтенд: 494 suite / 3448 тестов (unit 271/1789,
  entities 57/459, features 17/57, shared 125/1009, widgets 24/134); бэкенд не менялся (181/1179).
- Документация: `README.dev.md` → «Версии bunch дашборда и клиентский кэш (`viewBunchesUpdated`)»;
  `.clinerules/test-policy.md` (счётчики); `PLAN.md` этап 76; план сессии в
  `.planning/archive/current-task-plan-sessions-76.md`.
- Коммит: `fix: элемент пропадал после переноса в новый Box — созданные элементы сразу в стор и кэш`
- Осталось / заметки: выкат в прод (прод на `2.72.0`, в git — `2.75.0`);
  `move-to-new-item/ui/index.tsx` причёсан prettier целиком (был долг форматирования).

## Сессия 77 · 26.12.2026 · Пропажа карточек из-за неполного кэша больше не повторяется

- Задача владельца: после разбора инцидента («Кол-во подписчиков в МАХ» пропала с дашборда,
  в Firestore карточка цела) — сделать так, чтобы подобное не повторялось.
- Причина: `writeViewItemsToCache` дописывал в `bunches-<companyId>` частичные элементы из
  `update` (`{ id, bunchId, parentId, order }` без `type/styles/settings`) и ставил группе
  серверную метку версии — группа считалась свежей и не перезапрашивалась; `getBunchesForLoad`
  считал группу полной, если в ней есть хоть один элемент.
- Сделано: в кэш пишутся только «безопасные» элементы (есть в кэше → merge; или полный, с
  `type`), для группы с огрызком метка версии снимается; `getBunchesForLoad` считает группу
  неполной, если в кэше есть элемент без `type` — испорченный кэш лечится сам при загрузке.
- Тесты: новый `write-view-items-to-cache.test.ts` (5), `get-bunches-for-load.test.ts` (+2),
  обновлены фикстуры `store.test.ts` и `use-dashboard-view-queries.test.ts`. Фронтенд: 496 suite
  / 3462 теста (unit 272/1796, entities 58/466, features 17/57, shared 125/1009, widgets 24/134);
  бэкенд не менялся (181/1179).
- Документация: `README.dev.md` → «Версии bunch дашборда и клиентский кэш» (пункт про огрызки и
  самолечение); `.clinerules/test-policy.md` (счётчики); `PLAN.md` этап 77; план сессии в
  `.planning/archive/current-task-plan-sessions-77.md`.
- Коммит: `fix: неполный кэш дашборда больше не теряет карточки — огрызки не пишутся, группа перезапрашивается`
- Осталось / заметки: выкат в прод (прод на `2.75.0` после деплоя сессии 76, в git — `2.76.0`);
  у владельца испорченный кэш вылечится сам после обновления фронта (или сразу по ♻ + F5).



## Сессия 78 · 28.12.2026 · Приглашённый редактор дашборда может менять «Настройку доступа»

- Задача владельца: приглашённый редактор дашборда (`korzan.va@mail.ru`) открывает диалог
  «Доступ», но не может добавить/удалить участника и переключить «Публичный доступ к просмотру»
  на `/jOiXJDIY0nJeiIuBMtI4` — 403, ошибка нигде не видна.
- Причина: `POST /api/company/update` всегда требовал `assertCanEditCompany` (владелец или
  привилегированная роль), хотя диалог показывался по праву редактирования дашборда; фронт читал
  из тела ошибки только `errors` (AJV) и терял `general` от NestJS; `Actions` при непустых
  ошибках не рендерился (кнопка «Сохранить» исчезала), вызовы без `catch` давали unhandled rejection.
- Сделано: бэкенд различает правки — только `id` + `dashboardMembers` / `dashboardPublicAccess`
  (`isDashboardAccessOnlyUpdate` в `models/company/utils/filter-company-data`) →
  `assertCanEditDashboard`, остальное → `assertCanEditCompany`; фильтр полей применяется ДО выбора
  проверки (mass-assignment закрыт). Фронт: `shared/lib/errors/get-response-errors` понимает
  `{ errors }` и `{ general }`, подключён в `shared/api/features/company` и
  `shared/api/hooks/use-company-queries`; `PublicAccess` и `DeleteMemberIconContainer` показывают
  текст отказа через `useUI().setWarningMessage` и блокируются на время запроса; `Actions` при
  ошибке остаётся на экране и ловит reject.
- Тесты: новый `models/company/handlers/update/tests/update.test.ts` (11) + 6 кейсов
  `isDashboardAccessOnlyUpdate`; фронт — `public-access.test.tsx` (4), `actions.test.tsx` (4),
  `delete-member-icon-container.test.tsx` (+2), `get-response-errors.test.ts` (8).
  Итог: бэкенд 182 suite / 1196 тестов, фронтенд 500 suites / 3488 тестов
  (unit 275/1814, entities 58/466, features 17/57, shared 126/1017, widgets 24/134).
- Документация: `README.dev.md` → «Права на `POST /api/company/update`»;
  `.planning/codebase/DASHBOARD-ACCESS.md` → «Диалог „Доступ“»; `.clinerules/test-policy.md`
  (счётчики); `PLAN.md` этап 78; план сессии в `.planning/archive/current-task-plan-sessions-78.md`.
- Коммит: `fix: приглашённый редактор дашборда снова может менять доступ — company/update различает права, ошибки 403 видны в UI`
- Осталось / заметки: выкат в прод (`./deploy.sh`, ожидаемая версия `2.77.0`); проверить руками
  на `/jOiXJDIY0nJeiIuBMtI4` под `korzan.va@mail.ru`. Прод на `2.76.0` (сессия 77 уже выкачена?
  проверить при деплое).
