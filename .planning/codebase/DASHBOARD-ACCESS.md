# Доступ к дашборду компании (`checkDashboardAccess` / `isOwner` / `canAccess`)

Подсистема проверки прав доступа к дашборду компании на фронтенде. Отвечает на вопрос:
«имеет ли пользователь право просматривать/редактировать дашборд (или конкретную вкладку) компании».

## Расположение

```
packages/frontend/src/entities/company/model/hooks/use-access/
├── use-access.ts                 # Хук useAccess() — публичный API подсистемы
├── consts/index.ts               # ACCESS_PRIORITY, ACCESS_TYPE, ACCESS_LABELS, ACCESS_LABEL_TYPE
├── types/
│   ├── base.ts                   # AccessLevel ('n' | 'v' | 'e')
│   ├── dashboard-access.ts       # CompanyDashboardAccess, CompanyDashboardMember, CompanyDashboardAccessScheme
│   ├── profile-access.ts         # CompanyProfileAccess, CompanyProfileMember
│   └── index.ts                  # реэкспорт типов
└── utils/
    ├── check-dashboard-access/   # главная функция (порядок проверок)
    ├── is-owner/                 # владелец ли пользователь
    ├── get-user-dashboard-access/# поиск участника по email
    └── can-access/               # сравнение уровней доступа

packages/frontend/src/entities/company/types/company.ts  # Company (owner, dashboardMembers, dashboardPublicAccess), ParamsCompany
packages/frontend/src/shared/helpers/objects/get-value-by-scheme/index.ts  # getValueByScheme — чтение поля по строковому пути
packages/frontend/src/entities/dashboard-view/consts/consts.ts             # NO_SHEET_ID = 'no_sheetId'
```

## Модель данных

### `AccessLevel` — уровень доступа (`types/base.ts`)

```ts
type AccessLevel = 'n' | 'v' | 'e';
```

| Значение | Смысл                     | Приоритет (`ACCESS_PRIORITY`) | Лейбл (`ACCESS_TYPE`) |
| -------- | ------------------------- | ----------------------------- | --------------------- |
| `'n'`    | нет доступа               | 0                             | «Закрыт»              |
| `'v'`    | просмотр (с авторизацией) | 10                            | «Просмотр»            |
| `'e'`    | редактирование            | 20                            | «Редактирование»      |

### Права участника (`types/dashboard-access.ts`)

```ts
interface CompanyDashboardAccess {
  f: AccessLevel;
} // full — ко всему в Дашборде
interface CompanyDashboardMember {
  e: string;
  a: CompanyDashboardAccess;
} // e = email, a = права
enum CompanyDashboardAccessScheme {
  AF = 'a.f',
} // путь: member.a.f
```

Есть и профильные типы-«близнецы» (`types/profile-access.ts`): `CompanyProfileAccess` /
`CompanyProfileMember` — для доступа к профилю компании (в дашборд-проверке не участвуют,
но `Company.companyMembers` — это `CompanyProfileMember[]`).

### Поля `Company` / `ParamsCompany`, участвующие в проверке

| Поле                    | Тип                        | Роль в проверке                                                                        |
| ----------------------- | -------------------------- | -------------------------------------------------------------------------------------- |
| `owner`                 | `Email`                    | владелец компании — получает доступ ко всему (`isOwner`)                               |
| `dashboardMembers`      | `CompanyDashboardMember[]` | права отдельных участников по email                                                    |
| `dashboardPublicAccess` | `Record<string, boolean>`  | публичный доступ по `dashboardPageId` (ключ `'main'`/`NO_SHEET_ID` — корневая вкладка) |

## Константы (`consts/index.ts`)

- **`ACCESS_PRIORITY: Record<AccessLevel, number>`** — `{ n: 0, v: 10, e: 20 }`. Используется в
  `canAccess` (сравнение уровней) и в `checkDashboardAccess` (публичная страница даёт доступ только
  если `requiredAccess < 'e'`, т.е. не редактирование).
- **`ACCESS_TYPE`** — `{ n: { label: 'Закрыт' }, v: { label: 'Просмотр' }, e: { label: 'Редактирование' } }`.
- **`ACCESS_LABELS`** — `['Закрыт', 'Просмотр', 'Редактирование']`.
- **`ACCESS_LABEL_TYPE`** — обратный маппинг лейбл → `AccessLevel`.

## Публичный API — хук `useAccess()`

Возвращает три флага (все — через `checkDashboardAccess` с scheme `AF = 'a.f'`):

| Флаг                            | `requiredAccess` | `dashboardPageId`          | Используется                                    |
| ------------------------------- | ---------------- | -------------------------- | ----------------------------------------------- |
| `isDashboardAccessView`         | `'v'`            | текущий `dashboardSheetId` | показывать/блокировать дашборд, сайдбар, navbar |
| `isDashboardAccessEdit`         | `'e'`            | текущий `dashboardSheetId` | режим редактирования                            |
| `isDashboardAccessViewById(id)` | `'v'`            | переданный `id` вкладки    | сайдбар — скрыть вкладки без доступа            |
| `isOwnDashboardAccessEdit`      | `'e'`            | `NO_SHEET_ID`              | действия в **своей** компании (`company`), а не в просматриваемой: копирование примера из `/demo` |

Источники данных хука: `paramsCompany` из `useCompany()` (просматриваемая компания), `email` из
`useUser()`, `dashboardSheetId` из `usePages()`. Флаг `isOwnDashboardAccessEdit` считается от
`company` (своя компания) — так действие уходит в собственный дашборд, даже когда пользователь
смотрит чужой/демо-дашборд.

## Алгоритм `checkDashboardAccess`

Порядок проверок (важен — ранний выход):

```
checkDashboardAccess(company, userEmail, scheme, requiredAccess, dashboardPageId = NO_SHEET_ID)
```

1. **`isOwner(company, userEmail)`** → `true`. Владелец проходит всегда, до любых других проверок.
2. **Публичная страница:** если `company.dashboardPublicAccess?.[dashboardPageId]` истинно **и**
   `ACCESS_PRIORITY[requiredAccess] < ACCESS_PRIORITY.e` (т.е. `requiredAccess !== 'e'`) → `true`.
   То есть публичный доступ даёт только просмотр, не редактирование.
3. **Неавторизован:** `if (!userEmail) return false`.
4. **`getUserDashboardAccess(company, userEmail)`** — ищет в `dashboardMembers` участника с `member.e === userEmail`.
5. **`getValueByScheme(allUserAccess, scheme)`** — достаёт уровень по строковому пути (для `'a.f'` → `member.a.f`).
6. **`canAccess(userAccess, requiredAccess)`** — `ACCESS_PRIORITY[userAccess] >= ACCESS_PRIORITY[requiredAccess]`.

## Хелперы

- **`isOwner(company, userEmail)`** — `company?.owner === userEmail`. Сравнение **регистрозависимое**
  (см. тест `is-owner.test.ts`).
- **`getUserDashboardAccess(company, userEmail)`** — `company.dashboardMembers.find(m => m.e === userEmail)`;
  возвращает `undefined`, если `company`/`dashboardMembers` отсутствуют или email не найден (тоже регистрозависимо).
- **`canAccess(userAccess, requiredAccess)`** — `false` при `!userAccess`; иначе сравнивает приоритеты.
- **`getValueByScheme(obj, scheme)`** — чтение вложенного поля по строке-пути через `.` (и индексы массивов
  `[N]`). Для scheme `'a.f'` извлекает `obj.a.f`.

## Потребители `useAccess`

- `pages/company/ui/index.tsx` — оборачивает дашборд (`:companyId` → `Outlet`): если
  `!isDashboardAccessView` → `null` + warning «У вас нет доступа к этой странице.». Если
  `!auth && !dashboardPublicAccess` — «…Возможно, необходимо авторизоваться».
- `pages/dashboard/ui/container.tsx` — гейтит загрузку данных (`getData`, `getBunches`) и кэша.
- `widgets/dashboard-view/body-content/index.tsx`, `widgets/navbar/index.tsx`,
  `shared/ui/wrappers/sidebar-regulator-wrapper/index.tsx` — отрисовка в зависимости от доступа.
- `widgets/sidebar/ui/render-routes/index.tsx` — скрывает вкладки через `isDashboardAccessViewById`.

## Практические нюансы

- **Владелец проходит всегда**, независимо от `dashboardMembers`/`dashboardPublicAccess`.
- **Публичный доступ** (`dashboardPublicAccess`) работает только для просмотра (`requiredAccess !== 'e'`),
  и только для конкретной `dashboardPageId` (ключ `NO_SHEET_ID`/`'main'` — корневая вкладка).
- **Email-сравнение регистрозависимое** и в `isOwner`, и в `getUserDashboardAccess`.
- **E2E-тесты:** чтобы защищённая страница/дашборд отрисовались без «У вас нет доступа», мокай
  владельца (`mockAuth` с `company.owner === user.email`, как в `e2e/admin/dashboard.spec.ts`).
  Дефолтный `createE2eUser()` (`Employee`) с пустым `dashboardMembers` даёт `isDashboardAccessView: false`.

## Диалог «Доступ» (`dashboardMembers` / `dashboardPublicAccess`)

Панель «Настройка доступа» — часть редактирования дашборда (как в Google Docs), поэтому
`POST /api/company/update` различает два вида правок (`models/company/handlers/update`):

| Что в запросе                                     | Кто может                                                     | Проверка                |
| ------------------------------------------------- | ------------------------------------------------------------- | ----------------------- |
| только `id` + `dashboardMembers` / `dashboardPublicAccess` | владелец и участник с `a.f = 'e'` в `dashboardMembers` | `assertCanEditDashboard` |
| любые другие поля компании (`companyName`, `logoUrl`, `sheets`, …) | `Owner`, `Super admin`, `Developer`                   | `assertCanEditCompany`  |

- Признак «правка только доступа» — `isDashboardAccessOnlyUpdate` в
  `models/company/utils/filter-company-data` (рядом `COMPANY_DASHBOARD_ACCESS_FIELDS`).
  **Фильтр полей (`filterCompanyData`) применяется ДО выбора проверки** — иначе клиент мог бы
  подмешать `ownerId`/`role` в «безобидный» запрос и обойти `assertCanEditCompany`.
- Смешанный запрос (доступ + профиль) трактуется строго: нужен `assertCanEditCompany`.
- Фронт зеркалит правило только для показа диалога (`useAccess().isDashboardAccessEdit`),
  источник истины — бэкенд (403).
- Отказы бэкенда приходят как `{ general: '…' }` и разбираются
  `shared/lib/errors/get-response-errors`: `PublicAccess` и `DeleteMemberIconContainer` показывают
  текст через `useUI().setWarningMessage`, `Actions` — в `ErrorBox` (блок с кнопкой «Сохранить»
  при ошибке не исчезает, чтобы можно было повторить).

## Права на шаблоны (примеры дашбордов)

Шаблоны (`templates`) — **глобальные** записи, к компании не привязаны, поэтому правила отличаются
от прав на дашборд: смотреть может любой, менять — только владелец и привилегированные роли,
а копировать в свой дашборд — любой, у кого есть право редактирования дашборда.

| Действие                                                    | Кто может                                                       | Где проверяется                                                                 |
| ----------------------------------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Смотреть шаблоны (`getBunchesUpdated`, `getTemplates`)      | все (эндпоинты публичные)                                       | —                                                                               |
| Копировать элемент шаблона в свой дашборд («1» / «All»)     | владелец компании + участник с `a.f = 'e'` в `dashboardMembers`  | `assertCanEditDashboard` в `models/dashboard-view/handlers-view/create-group-items` |
| Добавлять / менять / удалять шаблоны                        | `Owner`, `Super admin`, `Developer`                              | `assertCanEditTemplates` (`models/company/access/assert.ts`) в `templates/update` и `templates/delete` |

Путь копирования в дашборд: `widgets/dashboard-templates/model/features/add-to-dashboard-btn` →
`getCopyViewItem` (новые `id`, `parentId`, `createdAt`) → `POST /api/dashboard/view/createGroupItems`.
Права на шаблоны в этом пути не нужны — только право редактирования дашборда.

### Фронтовое зеркало: `useCanEditTemplates`

`entities/dashboard-templates/model/hooks/use-can-edit-templates` → `boolean`
(`Role.SUPER | Role.DEV | Role.OWNER`) дублирует `assertCanEditTemplates` **только для UI**:
источник истины — бэкенд (403). Без этих прав не рендерятся:

- `widgets/dashboard-templates/model/features/delete-btn` — удаление шаблона/элемента шаблона;
- `widgets/dashboard-templates/model/features/unsaved` — плашка несохранённых изменений шаблона;
- `features/dashboard-templates/ui/copy-to-template-btn` — копирование **из** дашборда **в** шаблоны
  (кнопка в `widgets/view-configurator/ui/control/movement-row`);
- вместо них в конфигураторе шаблонов показывается
  `widgets/dashboard-templates/ui/configurator/read-only-note` («примеры общие, менять их может
  только владелец; чтобы добавить в свой дашборд — выберите элемент и нажмите «1» или «All»»).

Обратное направление — `add-to-dashboard-btn` — гейтится `useAccess().isDashboardAccessEdit`
(а не правами на шаблоны) и без права редактирования дашборда показывает предупреждение
«Нет прав на редактирование дашборда — добавлять элементы нельзя».

### Первое открытие «Шаблонов» на новом клиенте

Список шаблонов **не зависит** от `LocalStorage`: кеш `templates` / `templatesBunchesUpdated`
только ускоряет повторные открытия. Порядок загрузки:

1. `widgets/dashboard-templates/ui/templates` (внутри дашборда при `isDashboardAccessEdit`) →
   `serviceGetBunchesUpdated` → `GET /api/templates/getBunchesUpdated`;
2. при открытии окна `ui/templates/dialog.tsx` сравнивает метки с LS (`getBunchesToUpdate`)
   и грузит устаревшие бандлы → `POST /api/templates/getTemplates`.

Важно: сброс состояния при открытии (`setInitial`) **не должен** затирать `opened` и
`bunchesUpdated`. В `getInitialStateTemplates()` они пустые (`false` / `undefined`), и если взять
его как есть, окно закрывается сразу после открытия, а на клиенте с пустым LS шаблоны вообще
не загружаются (симптом — «в Шаблонах пусто, потому что аккаунт новый»). Поэтому в `dialog.tsx`
`setInitial` вызывается как `{ ...getInitialStateTemplates(), opened: true, bunchesUpdated }`.
Регрессия закреплена тестом `templates-dialog-load.test.tsx`.

### Тесты шаблонных прав

| Файл                                                                                   | Покрытие                                                            |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `entities/dashboard-templates/model/hooks/use-can-edit-templates/tests/…test.ts`       | SUPER/DEV/OWNER → `true`, EMPLOYEE/пустая роль → `false`            |
| `widgets/dashboard-templates/tests/dashboard-templates.test.tsx`                       | `DeleteBtn` у владельца есть, у сотрудника не рендерится            |
| `widgets/dashboard-templates/tests/add-to-dashboard-btn.test.tsx`                      | сотрудник с правом на дашборд копирует шаблон; без права — warning  |
| `widgets/dashboard-templates/tests/templates-dialog-load.test.tsx`                     | пустой LS → окно не закрывается, шаблон грузится из БД и рендерится |

### Копирование примера из «Примеров дашбордов» (`/demo` → свой дашборд)

Витрина `/demo` (`DEMO_PAGES` → `demoPecarColor_JlY5D`, `demoPecarLight_sP4kL`) остаётся
**read-only для всех**, включая владельца демо-компании: там у чужого пользователя только `'v'`,
а у владельца демо `paramsCompanyId === companyId` — панель копирования не рендерится вовсе.
Расширять права на демо-компании не нужно: копия уходит в **свою** компанию.

| Шаг | Что происходит | Где |
| --- | --- | --- |
| Показ панели | `userId` есть + `isDemoCompanyId(paramsCompanyId)` + `paramsCompanyId !== companyId` | `widgets/demo/copy-example-btn` (рендерится в `pages/dashboard/ui/body`) |
| Гейт кнопки | `useAccess().isOwnDashboardAccessEdit` — `'e'` на `NO_SHEET_ID` своей `company` | `entities/company/model/hooks/use-access` |
| Трансформация | весь текущий лист: корни + вложения любой глубины; новые `id`, `parentId` по карте, `sheetId = NO_SHEET_ID`, `bunchId = ''`, `createdAt/lastChange` от пользователя | `entities/dashboard-view/model/utils/get-copy-sheet-view-items` |
| Запись | пачками по `MAX_COUNT_BUNCH_VIEWITEMS` (100), каждая пачка — свой `bunchId` и `bunchAction: 'create'`, пачки последовательно | `useCreateGroupViewItemsMutation` → `POST /api/dashboard/view/createGroupItems` |
| Сервер | `assertCanEditDashboard(user, company)` — источник истины; компания в теле — **своя** | `models/dashboard-view/handlers-view/create-group-items` |

UI-состояния панели: loading/disabled на кнопке во время записи; после успеха —
`setSuccessMessage` + ссылка «Открыть мой дашборд» (`/:ownCompanyId/dashboard`); ошибка API —
`setWarningMessage` («Не удалось скопировать пример — попробуйте ещё раз»); нет права — текст
пояснения вместо кнопки; гость — ничего.

Список демо-компаний — `widgets/demo/model/constants` (`DEMO_PAGES`), `isDemoCompanyId()`
в `widgets/demo/model/utils/is-demo-company-id` выводит id из маршрутов (`route.split('/')[0]`),
поэтому новый пример достаточно добавить в `DEMO_PAGES`.

Известные ограничения: `order` копируется как в примере (при непустом своём дашборде элементы могут
наложиться), а ключи Google-данных остаются демо-компании — цифры появятся после настройки своих.

| Тест | Покрытие |
| ---- | -------- |
| `entities/dashboard-view/model/utils/get-copy-sheet-view-items/tests/…test.ts` | только нужный лист, вложения 3 уровней, новые `id`, `sheetId`/`bunchId`, отсутствие мутаций, пустой лист |
| `widgets/demo/copy-example-btn/tests/copy-example-btn.test.tsx` | успешное копирование в свою компанию, нет права → пояснение, своя компания → пусто, гость → пусто, ошибка API |
| `widgets/demo/model/utils/is-demo-company-id/tests/…test.ts` | список из `DEMO_PAGES`, распознавание демо/обычной компании |

## Тесты

| Файл                                                                      | Покрытие                                                |
| ------------------------------------------------------------------------- | ------------------------------------------------------- |
| `utils/can-access/tests/can-access.test.ts`                               | exact/higher/lower/undefined уровни                     |
| `utils/is-owner/tests/is-owner.test.ts`                                   | owner/не owner/undefined/case-sensitive                 |
| `utils/get-user-dashboard-access/tests/get-user-dashboard-access.test.ts` | поиск по email, дубли, undefined                        |
| `utils/check-dashboard-access/tests/check-dashboard-access.test.ts`       | владелец, публичные страницы, уровни, схемы, edge cases |

Запуск: `npm run test -w packages/frontend` (unit-конфиг подхватывает `entities/company`).
