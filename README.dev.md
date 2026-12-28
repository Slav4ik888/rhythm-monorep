# README.dev.md — Техническое руководство для разработчиков «Ритм»

## Оглавление

- [Быстрый старт](#быстрый-старт)
- [Архитектура проекта](#архитектура-проекта)
- [Глоссарий доменных терминов](#глоссарий-доменных-терминов)
- [Соглашения по коду](#соглашения-по-коду)
- [Гейты проверок и правила агента](#гейты-проверок-и-правила-агента)
- [Команды разработки](#команды-разработки)
- [Структура базы данных (Firestore)](#структура-базы-данных-firestore)
- [API эндпоинты](#api-эндпоинты)
- [Формат Google-таблицы (данные дашборда)](#формат-google-таблицы-данные-дашборда)
- [Переменные окружения](#переменные-окружения)
- [PWA / Service Worker](#pwa--service-worker)
- [Технический долг и мёртвый код](#технический-долг-и-мёртвый-код)
- [E2E-тесты (Playwright)](#e2e-тесты-playwright)
- [Деплой](#деплой)

---

## Быстрый старт

```bash
# 1. Клонирование
git clone <repo-url>
cd rhythm

# 2. Установка зависимостей (включая husky)
npm install

# 3. Запуск
npm run dev -w packages/frontend   # Фронтенд (Vite, порт 3000)
npm run dev -w packages/backend    # Бэкенд (NestJS, порт 7575)
```

После запуска:

- **Фронтенд:** http://localhost:3000
- **Бэкенд API:** http://localhost:7575

---

## Архитектура проекта

```
rhythm/
├── packages/
│   ├── frontend/          # React SPA (Vite) — Feature-Sliced Design
│   │   ├── src/
│   │   │   ├── app/       # Глобальные провайдеры, роутинг, стили
│   │   │   ├── pages/     # Страницы (dashboard, company, login, signup, ...)
│   │   │   ├── widgets/   # Композиционные блоки (sidebar, navbar, footer, ...)
│   │   │   ├── features/  # Бизнес-фичи (auth, dashboard, user, partner, ...)
│   │   │   ├── entities/  # Бизнес-сущности (company, user, charts, blocks, ...)
│   │   │   ├── shared/    # Переиспользуемые модули (api, ui, helpers, lib, ...)
│   │   │   └── index.tsx  # Точка входа
│   │   ├── public/        # Статические файлы
│   │   ├── vite.config.ts
│   │   └── package.json
│   ├── backend/           # API-сервер (NestJS + Fastify + TypeScript)
│   │   ├── src/
│   │   │   ├── controllers/  # Auth, Company, Dashboard, User, Partner, ... (NestJS)
│   │   │   ├── models/       # Бизнес-логика, работа с Firestore
│   │   │   ├── guards/       # FirebaseAuthGuard (верификация сессии)
│   │   │   ├── interceptors/ # Логирование запросов
│   │   │   ├── libs/         # Firebase, Redis, Email, Валидаторы
│   │   │   └── main.ts       # Точка входа
│   │   └── package.json
│   └── shared/            # Общие типы и валидаторы
│       └── package.json
├── .husky/                # Git hooks (pre-commit: lint-staged)
├── .clinerules/           # Правила для AI-агента
├── .planning/             # Планирование и архитектурная документация
├── PLAN.md                # План реорганизации проекта
├── README.md              # Пользовательская документация
├── README.dev.md          # Этот файл — техническое руководство
└── package.json           # Корневой (workspaces)
```

### Стек технологий

| Слой               | Технология                                                                                |
| ------------------ | ----------------------------------------------------------------------------------------- |
| **Фронтенд**       | React 19, TypeScript (strict), Vite, MUI 9, Zustand, React Router 7, Chart.js, Highcharts |
| **Бэкенд**         | NestJS + Fastify, TypeScript (strict), Firebase Admin SDK, Redis, Winston                 |
| **База данных**    | Firebase Firestore                                                                        |
| **Аутентификация** | Firebase Auth (email/пароль)                                                              |
| **Деплой**         | VPS + systemd + Nginx                                                                     |
| **Качество кода**  | ESLint, Prettier, Husky, lint-staged                                                      |

### Хранение данных на клиенте (localStorage + IndexedDB)

Загруженные данные дашборда делятся на «лёгкие» и «тяжёлые»:

- **localStorage** (`shared/lib/local-storage`, префикс `Rhythm-`) — мелкое UI-состояние и флаги:
  cookie, `partnerId`, `hintsDontShowAgain`, `lastCompanyId`, `editMode-*`, `UIConfiguratorState`,
  `paramsCompany`, `templates`, `templatesBunchesUpdated`, `userState-*`, `companyState-*`.
- **IndexedDB** (`shared/lib/indexed-db`, БД `rhythm-heavy-data`, стор `kv`) — «тяжёлые» per-company данные:
  `dataState-*` (данные гугл-таблицы), `bunches-*` (view-элементы дашборда), `viewBunchesUpdated-*`,
  `Dashboard-GSData-*` (dev-сырые данные `/api/getData`). Причина: квота localStorage ~5 МБ исчерпывалась
  при загрузке данных нескольких компаний.

Реализация — **синхронный фасад `HeavyStorage`** (`shared/lib/indexed-db/storage.ts`):
in-memory `Map` для мгновенного синхронного чтения + асинхронная персистентность в IndexedDB через очередь
записи. Это сохраняет синхронные сигнатуры `LS.getBunches/getDataState/...` (они используются в Zustand-сторах,
`useMemo` и `getInitialState`) и не требует размазывать `await` по приложению.

- Инициализация: `LS.initHeavyStorage()` в `src/index.tsx` до `root.render` — сначала однократная миграция
  существующих «тяжёлых» ключей из localStorage в IndexedDB (`migrateHeavyFromLocalStorage`), затем
  `HeavyStorage.hydrate()` (загрузка всех ключей в память).
- Очистка: `LS.clearStorage()` (async) чистит и localStorage, и IndexedDB.
- Кросс-вкладочная синхронизация: IndexedDB не генерирует localStorage-событие `storage`, поэтому
  изменения «тяжёлых» ключей транслируются другим вкладкам через `BroadcastChannel`
  (`shared/lib/indexed-db/broadcast.ts`, канал `rhythm-heavy-data-sync`). `HeavyStorage.set/remove/clear`
  шлют сообщение `{ type, key, value? }`, принимающая вкладка обновляет in-memory кеш и диспатчит
  `storage`-событие для локальных подписчиков. Подписка включается в `LS.initHeavyStorage()`
  (`HeavyStorage.startSync()`). Same-tab синхронизация осталась на ручном
  `window.dispatchEvent(new Event('storage'))` (BroadcastChannel не доставляет сообщение отправителю).

> **Важно при записи в IndexedDB.** `HeavyStorage` пишет значение через structured clone,
> который **бросает `DataCloneError` на функциях** (в отличие от `JSON.stringify`, который их молча
> отбрасывает). Поэтому нельзя разворачивать весь Zustand-стор (`...state`) в `LS.setDataState` —
> action-функции стора попадут в значение, `db.put` упадёт (ошибка глушится `__devLog`, который
> молчит в production), и ключ **никогда не заперсистится** — данные будут жить только в in-memory
> кеше и перезагрузятся после релоада. Пиши только сериализуемые поля (см. `pickDashboardData` в
> `entities/dashboard-data/model/store.ts`).

---

## Глоссарий доменных терминов

**Обязательно использовать эти термины в коде, комментариях и документации. Не заменять синонимами.**

### Сущности и поля

| Термин        | Описание                         |
| ------------- | -------------------------------- |
| `User`        | Пользователь системы             |
| `Company`     | Компания (организация)           |
| `Dashboard`   | Дашборд (информационная панель)  |
| `Partner`     | Партнёр реферальной программы    |
| `Template`    | Шаблон дашборда                  |
| `Transaction` | Транзакция (финансовая операция) |

### Роли

| Роль          | Описание                    |
| ------------- | --------------------------- |
| `Super admin` | Супер-администратор системы |
| `Developer`   | Разработчик                 |
| `Owner`       | Владелец компании           |
| `Employee`    | Сотрудник компании          |

### Коллекции Firestore

| Коллекция      | Назначение                       |
| -------------- | -------------------------------- |
| `users`        | Пользователи системы             |
| `companies`    | Компании (организации)           |
| `dashboards`   | Дашборды и их view               |
| `templates`    | Шаблоны дашбордов                |
| `partners`     | Партнёры реферальной программы   |
| `transactions` | Транзакции (финансовые операции) |
| `docs`         | Документы (политики, оферты)     |
| `logs`         | Логи действий                    |

### Маршруты (страницы)

| Маршрут            | Страница                                |
| ------------------ | --------------------------------------- |
| `/`                | Главная (редирект на дашборд или логин) |
| `/login`           | Вход                                    |
| `/signup`          | Регистрация                             |
| `/dashboard`       | Дашборд (редактор и просмотр)           |
| `/company`         | Управление компанией                    |
| `/company-profile` | Профиль компании                        |
| `/user-profile`    | Личный кабинет пользователя             |
| `/policy`          | Политика конфиденциальности             |
| `/demo`            | Демо-режим                              |
| `/not-access`      | Нет доступа (403)                       |
| `/not-found`       | Страница не найдена (404)               |

### Типы дашборд-элементов

| Тип     | Описание                |
| ------- | ----------------------- |
| `Block` | Блок/виджет на дашборде |
| `Chart` | График/диаграмма        |
| `Sheet` | Лист (вкладка дашборда) |
| `View`  | Представление дашборда  |
| `Bunch` | Группа элементов        |

---

## Соглашения по коду

### Общие правила

- **Язык:** TypeScript (strict mode) — никакого `any` без крайней необходимости
- **Именование:** использовать только термины из глоссария
- **Комментарии:** на русском языке, описывать «почему», а не «что»
- **Формат:** ESLint + Prettier; `npm run format:check` проверяет только изменённые файлы
  (`format-changed.sh`), перед коммитом форматирование догоняется Husky + lint-staged

### Frontend (React / Vite)

- Функциональные компоненты, хуки
- Управление состоянием: Zustand (локальное), TanStack Query (серверное)
- Обработка состояний компонентов: **loading, empty, error, disabled** — всегда
- Доступность (WCAG AA): семантическая вёрстка, клавиатурная навигация, контрастность
- Адаптивность: mobile-first
- Lazy loading: страницы (React.lazy + Suspense), компоненты (React.lazy), изображения (loading="lazy")
- SVG как React-компонент: `import Foo from './foo.svg?react'`
- **Иконка очистки поля вынесена за инпут.** `InputByScheme`
  (`widgets/view-configurator/ui/base-features-components/by-scheme/input-by-scheme`) рисует
  `ClearIcon` абсолютно на `right: -16px` от поля. Поэтому контейнер конфигуратора, где такой инпут
  стоит у правого края, обязан резервировать 16px справа (`pr: 2`, как `ConfiguratorSubHeader` /
  `ConfiguratorSubBoxWrapper`) — иначе `scrollWidth` панели становится больше `clientWidth` и
  появляется горизонтальный скролл (сессия 68: вкладка Settings графика, 16px переполнения)
- **Типографика чипа (`item.type === 'chip'`).** В конфигураторе (вкладка Styles, блок «Текст» для
  чипа — `widgets/view-configurator/ui/styles/chip-text`) задаются `styles.fontFamily` и
  `styles.fontSize` (число в px). Список шрифтов — `arrayFontFamilies` из
  `entities/dashboard-view/consts/styles.ts`: сначала подключённые через `@font-face` в
  `app/styles/index.scss` (`Montserrat-Regular`, `Montserrat-SemiBold`, `Montserrat-Bold`,
  `Manropelight`), затем системные. Рендер — `ChipContainer`: `fontSize` по умолчанию `0.75rem`
  (12px), `fontFamily` при отсутствии не передаётся (остаётся шрифт темы), минимальная высота чипа
  растёт вместе со шрифтом (`fontSize * 1.25`, при 12px это 15px — `utils/get-chip-min-height`)

- **Легенда графика и «Не показывать label» линии тренда.** Общий список меток включает чекбокс
  «Chart label» (`settings.chartOptions.plugins.legend.display`, `settings-chart/chart-legends`).
  В блоке «Линия тренда» есть чекбокс «Hide label» (`chart-settings/trend/hide-label`) —
  он пишет `settings.charts[i].trendDataSets.hideLabel`. `getData` / `getTemplateData`
  переносят флаг в dataset тренда (`hideLabel`), а `getLineOptions` / `getBarOptions` добавляют
  в опции `plugins.legend.labels.filter` (`chartjs/lib/get-options/get-legend-filter`).
  Функцию нельзя сохранить в Firestore, поэтому фильтр строится в коде при каждом рендере
  и скрывает метку только у datasets с `hideLabel` (сама линия тренда рисуется как прежде).

- **Настройки графика в конфигураторе — по индексу графика, а не по нулевому.** В элементе-графике
  может быть несколько графиков (`settings.charts[]`), например «График 1 — столбцы», «График 2 —
  линия». Поэтому в `widgets/view-configurator/ui/settings/settings-chart/chart-list` блок «Точки»
  (`Point radius`, `Point radius background`) и индивидуальный `Tension` проверяются как
  `isLine(selectedItem, index)` — по типу **своего** графика; настройки столбцов уже были индексными
  (`item?.chartType === 'bar'`). `isLine(selectedItem)` без индекса смотрит только `charts[0]`, и при
  `charts[0] = bar` настройки точки пропадали у линейного графика (сессия 73). Общий (элементный)
  `Tension` в `settings-chart/index.tsx` показывается по `isAnyLine(selectedItem)` — есть хотя бы один
  `line` в `charts`. `isPie(selectedItem)` остаётся по нулевому графику: смешанные `pie + line`
  элементы не поддерживаются рендером (`getDataDoughnut` берёт все datasets). Тесты:
  `widgets/view-configurator/tests/chart-settings-per-index.test.tsx`,
  `entities/charts/model/utils/is-line/tests/is-line.test.ts`.

- **Несохранённые изменения view: `entities` обновляются только иммутабельно.** Бейдж «есть
  несохранённые изменения» (`widgets/view-configurator/ui/unsaved-changes`) считает разницу
  `getChanges(newStoredViewItem, entities[selectedId])` (`use-dashboard-view-state` →
  `changedViewItem`). `newStoredViewItem` — это **эталон, ссылка на исходный объект элемента**
  (не копия: JSON-клон `cloneObj` теряет `undefined`-поля и даёт ложные срабатывания). Поэтому
  любые экшены стора `entities/dashboard-view/model/store.ts` (`changeOneStyleField`,
  `changeOneSettingsField`, `changeOneChartsItem`, `changeOneDatasetsItem`, `setSelectedStyles`)
  обязаны создавать **новые** объекты `styles`/`settings` (spread), а не менять вложенные поля
  на месте: мутация меняет и эталон, `getChanges` возвращает `{}`, бейдж не появляется, правки
  не уходят на сервер и теряются после перезагрузки (сессия 70). Регресс-тесты — `store.test.ts`,
  блок «изменения элемента видны в getChanges»

- **Селект с полем поиска внутри меню (`SelectValue` + `SearchBox`).** Меню MUI при открытии
  ставит фокус само (`Menu.autoFocus` → `FocusTrap`), а `MenuList` перехватывает одиночные
  печатные символы своим typeahead-поиском по пунктам (`preventDefault`) — поэтому в поле поиска
  вводился только первый символ. В `shared/ui/configurators-components/select/index.tsx`:
  `MenuProps={SearchBox ? { autoFocus: false } : undefined}` (селекты без поиска — прежнее
  поведение MUI), поле поиска обёрнуто в `Box` с ref-callback (ставит фокус в `input` в момент
  монтирования меню — в `useEffect` содержимое меню ещё не смонтировано) и `onKeyDown`, который
  делает `stopPropagation` **только** для печатных одиночных символов без `ctrl/meta/alt`.
  Гасить все клавиши нельзя: `Escape` обрабатывает корень `Modal` (`useModal.js`), а `ArrowDown` /
  `Tab` дают навигацию по списку. Тесты: `select/tests/select-value-search.test.tsx`,
  `widgets/view-configurator/tests/select-kod-search.test.tsx` (сессия 75).

### Backend (Node.js / NestJS + Fastify)

- Все данные от клиента валидируются на бэке (AJV)
- Единый формат ошибок API
- Rate limiting на эндпоинтах
- Верификация Firebase-токена на каждом защищённом эндпоинте (FirebaseAuthGuard)

### База данных (Firestore)

- Составные индексы для частых запросов
- Security Rules: минимально необходимые права для каждой роли

### Гейты проверок и правила агента

Задача считается закрытой, только когда зелёные **все** гейты:

| Гейт                | Команда                            | Что проверяет                                                       |
| ------------------- | ---------------------------------- | ------------------------------------------------------------------- |
| Типы                | `npm run typecheck`                | `tsc --noEmit` в `shared` → `backend` → `frontend` (свои версии TS) |
| Линтер              | `npm run lint`                     | ESLint, `max-warnings 0`                                            |
| Формат (изменённые) | `npm run format:check`             | Prettier по файлам, изменённым относительно `HEAD`                  |
| Тесты               | `npm run test -w packages/<пакет>` | Тесты затронутых пакетов (или всех — при кросс-слойной правке)      |

- `npm run format:check:all` проверяет **весь** репозиторий и сейчас **красный**: это исторический
  долг (~1485 файлов в `packages/**`), он зафиксирован в `.planning/plan-todo.md`. Гейтом сессии
  он не является, иначе задача не могла бы закрыться никогда. Долг закрывается пакетами,
  отдельными коммитами.
- `.prettierignore` исключает артефакты сборки (`build/`, `dist/`, `server/`, `dev-dist/`),
  покрытие, отчёты Playwright, `package-lock.json` и `dump.rdb`.
- Из lint-staged убран `.md`: prettier переформатирует длинные документы в планировании и раздувает
  дифф, который потом нечем проверить.
- Фронтенд `npm test` — цепочка `test:unit && test:entities && …`: падение первого конфига
  обрывает остальные, поэтому полная картина видна только по логам каждого конфига.

**Где что лежит (процесс, а не код):**

| Файл                             | Роль                                                                        |
| -------------------------------- | --------------------------------------------------------------------------- |
| `.clinerules/orchestrator.md`    | Роли, режимы, гейты, финализация — **как** работать                         |
| `.clinerules/report.md`          | Форма финального отчёта владельцу + механический гейт                       |
| `.clinerules/promt-for-dev.md`   | Правила, стандарты и запреты проекта                                        |
| `.clinerules/test-policy.md`     | Политика тестирования, структура тестов, приоритеты покрытия                |
| `PLAN.md`                        | Этапы и их статусы — **что** делается                                       |
| `.planning/plan-todo.md`         | Живые задачи по приоритетам (единственный «TODO»-реестр)                    |
| `.planning/SESSIONS.md`          | История сессий: что сделано, коммит, что осталось                           |
| `.planning/prompt-for-next.md`   | Память одной сессии (~150 строк), перезаписывается                          |
| `.planning/current-task-plan.md` | План текущей сессии, шаг 4.0 «что теперь работает иначе»                    |
| `.planning/archive/`             | Закрытые планы сессий и устаревшие документы (правила — `README.md` внутри) |
| `.planning/codebase/*.md`        | Тематические документы по подсистемам                                       |

Скрипты процесса лежат в `.planning/scripts/`:

- `report-gate.sh <файл>` — гейт финального отчёта (служебное не в начале, «было → стало» про
  поведение, слова про продукт, «Задача» = постановка владельца).
- `format-changed.sh [base]` — проверка Prettier по изменённым файлам (вызывается из
  `npm run format:check`, по умолчанию `base=HEAD`).

---

## Команды разработки

```bash
# Запуск (всё вместе): бэкенд стартует первым, фронтенд — после готовности порта 7575
npm run dev                          # обёртка над dev.sh (wait-on tcp:7575)

# Или по отдельности (сначала бэкенд, дождаться «Listening on port 7575», потом фронтенд)
npm run dev -w packages/backend     # Бэкенд (NestJS, порт 7575)
npm run dev -w packages/frontend    # Фронтенд (Vite, порт 3000)

# Сборка
npm run build -w packages/frontend  # Фронтенд (production)
npm run build -w packages/backend   # Бэкенд (TypeScript → JavaScript)

# Тестирование
npm test -w packages/frontend       # Все тесты фронтенда (5 конфигов jest)
npm test -w packages/backend        # Все тесты бэкенда

# Типы (обязательный гейт)
npm run typecheck                   # tsc --noEmit: shared → backend → frontend

# Линтер
npm run lint                        # ESLint (max-warnings 0)
npm run lint:fix                    # ESLint с авто-исправлением

# Форматирование
npm run format                      # Prettier (запись) по коду проекта
npm run format:check                # Гейт: Prettier только по изменённым файлам
npm run format:check:all            # Полная проверка репозитория (сейчас красный — долг)
```

### Сборка бэкенда и build-артефакты

- `packages/backend/server/` — результат `npm run build -w packages/backend` (gitignored build-артефакт, не коммить).
- После локальной сборки в `server/` попадают скомпилированные `*.test.js` (тесты, лежащие вне папок `tests/`); jest игнорирует их через `testPathIgnorePatterns: ['/node_modules/', '/shared/', '/server/']` (`packages/backend/config/jest/jest.config.ts`).
- При необходимости чистая сборка: `rm -rf packages/backend/server && npm run build -w packages/backend` (в `deploy.sh` очистка `server/` уже выполняется).

---

## Структура базы данных (Firestore)

### Коллекция `users`

```
users/{uid}
  ├── email: string
  ├── displayName: string
  ├── role: 'super_admin' | 'owner' | 'employee' | 'developer'
  ├── companyId: string (ref → companies)
  ├── createdAt: Timestamp
  └── updatedAt: Timestamp
```

### Коллекция `companies`

```
companies/{companyId}
  ├── name: string
  ├── ownerId: string (ref → users)
  ├── settings: object
  ├── createdAt: Timestamp
  └── updatedAt: Timestamp
```

### Коллекция `dashboards`

```
dashboards/{dashboardId}
  ├── companyId: string (ref → companies)
  ├── name: string
  ├── sheets: Sheet[]
  ├── views: View[]
  ├── createdAt: Timestamp
  └── updatedAt: Timestamp
```

### Коллекция `partners`

```
partners/{partnerId}
  ├── userId: string (ref → users)
  ├── referralCode: string
  ├── followers: number
  ├── bonuses: number
  ├── createdAt: Timestamp
  └── updatedAt: Timestamp
```

---

## API эндпоинты

Базовый URL: `https://rhy.thm.su/api` (локально — `http://localhost:7575/api`).

Все маршруты объявлены в NestJS с префиксом `api` (`@Controller('api')`), поэтому фактический
путь всегда начинается с `/api`. Nginx проксирует `location /api/` → `127.0.0.1:7575` без
срезания префикса.

| Метод | Эндпоинт                               | Описание                                    |
| ----- | -------------------------------------- | ------------------------------------------- |
| POST  | `/api/auth/login/byEmail`              | Вход по email                               |
| POST  | `/api/auth/signup/byEmailStart`        | Начало регистрации (по email)               |
| POST  | `/api/auth/signup/sendCodeAgain`       | Повторная отправка кода подтверждения       |
| POST  | `/api/auth/signup/byEmailEnd`          | Завершение регистрации                      |
| POST  | `/api/auth/login/resetEmailPassword`   | Сброс пароля                                |
| GET   | `/api/user/getAuth`                    | Получение данных пользователя и компании    |
| POST  | `/api/user/update`                     | Обновление данных пользователя              |
| POST  | `/api/user/logout`                     | Выход (очистка cookie + редирект)           |
| POST  | `/api/company/update`                  | Обновление данных компании                  |
| POST  | `/api/company/deleteSheet`             | Удаление листа                              |
| GET   | `/api/paramsCompany/get`               | Получение параметров компании               |
| POST  | `/api/paramsCompany/get`               | Получение параметров компании               |
| POST  | `/api/dashboard/bunch/get`             | Получение групп элементов дашборда          |
| POST  | `/api/dashboard/view/createGroupItems` | Создание элементов дашборда                 |
| PATCH | `/api/dashboard/view/update`           | Обновление элементов дашборда               |
| POST  | `/api/dashboard/view/delete`           | Удаление элементов дашборда                 |
| GET   | `/api/templates/getBunchesUpdated`     | Получение обновлённых групп шаблонов        |
| POST  | `/api/templates/getTemplates`          | Получение шаблонов                          |
| POST  | `/api/templates/update`                | Обновление шаблона                          |
| POST  | `/api/templates/delete`                | Удаление шаблона                            |
| GET   | `/api/getPolicy`                       | Получение политики конфиденциальности       |
| POST  | `/api/getData`                         | Получение данных из Google Sheets           |
| POST  | `/api/increaseFollower`                | Увеличение счётчика последователей партнёра |
| GET   | `/api/logs/view/:name/:pass`           | Просмотр логов                              |
| GET   | `/api/logs/download/:name/:pass`       | Скачивание логов                            |
| GET   | `/api/logs/clear/:name/:pass`          | Очистка логов                               |

### Права на шаблоны (`templates`)

Шаблоны — глобальные записи, к компании не привязаны:

- читать (`templates/getBunchesUpdated`, `templates/getTemplates`) — любой клиент;
- менять/удалять — только `Owner`, `Super admin`, `Developer` (`assertCanEditTemplates`, иначе 403);
- копировать элемент шаблона в **свой** дашборд («1»/«All» → `dashboard/view/createGroupItems`) —
  владелец и участники с `a.f = 'e'` в `dashboardMembers` (`assertCanEditDashboard`).

Фронт дублирует правило только для UI через `useCanEditTemplates`
(`entities/dashboard-templates/model/hooks/use-can-edit-templates`): без прав не показываются
удаление шаблона, плашка несохранённых изменений и `CopyToTemplatesBtn` (дашборд → шаблон).
Подробности и таблица прав — `.planning/codebase/DASHBOARD-ACCESS.md`.

Список шаблонов не зависит от `LocalStorage`: кеш только ускоряет повторные открытия, при первом
открытии на новом клиенте бандлы догружаются из БД (`templates/getBunchesUpdated` →
`templates/getTemplates`).

### Копирование примера из «Примеров дашбордов» (`/demo`)

Демо-дашборды (`DEMO_PAGES` → `demoPecarColor_JlY5D`, `demoPecarLight_sP4kL`) — витрина
**read-only**: их нельзя редактировать никому, включая владельца демо-компании. Но забрать пример
себе может любой, у кого есть право редактирования **своего** дашборда:

- на демо-дашборде сверху показывается панель `widgets/demo/copy-example-btn` («это пример,
  редактировать нельзя») с кнопкой «Скопировать в мой дашборд» и ссылкой «Открыть мой дашборд»
  после успеха;
- копируется **весь текущий лист** примера (корневые элементы + вложения любой глубины) в корневой
  лист (`NO_SHEET_ID`) **своей** компании; элементы добавляются к существующим, не заменяют дашборд;
- трансформация — `entities/dashboard-view/model/utils/get-copy-sheet-view-items` (новые `id`,
  `parentId` по карте, `sheetId` = целевой, `bunchId` пустой), запись — `POST
/api/dashboard/view/createGroupItems`;
- фронтовое зеркало права — `useAccess().isOwnDashboardAccessEdit` (`'e'` на `NO_SHEET_ID` своей
  компании); источник истины — `assertCanEditDashboard` на бэкенде. Без права кнопки нет — вместо неё
  пояснение; гость не видит ничего.

Список демо-компаний живёт в `widgets/demo/model/constants` (не в `pages/demo`): он нужен и витрине
(`pages/demo`), и виджету копирования, а `pages → widgets` разрешено, обратное — нет.
`isDemoCompanyId()` выводит id из маршрутов `DEMO_PAGES` — один источник правды.

### Конверты тел запросов (важно)

Изменяющие эндпоинты принимают данные **в именованном поле**, а не плоским объектом:

- `POST /api/company/update` — `{ "companyData": { "id": "<companyId>", "googleData": { "url": "..." } } }`;
- `POST /api/user/update` — `{ "userData": { ... } }`.

Фронтенд оборачивает тело в `packages/frontend/src/shared/api/features/company/index.ts`
(`updateCompany`) и `packages/frontend/src/shared/api/hooks/use-company-queries.ts`
(`useUpdateCompanyMutation`). Если отправить компанию плоским объектом, `updateCompanyModel`
не найдёт `companyData.id` и вернёт `400 {"general":"invalid body required field"}` — так
и было сломано сохранение профиля компании с коммита `6edf3b4` (сессия 62). Совпадение конверта
зафиксировано контрактным тестом `packages/frontend/src/shared/api/features/company/company.test.ts`
(читает `body.companyData` из исходника NestJS-контроллера).

### Права на `POST /api/company/update`: доступ к дашборду ≠ профиль компании

`updateCompanyModel` (`models/company/handlers/update`) смотрит на **состав полей** после
`filterCompanyData`:

- только `id` + `dashboardMembers` / `dashboardPublicAccess` (`isDashboardAccessOnlyUpdate`
  в `models/company/utils/filter-company-data`) → `assertCanEditDashboard`: панель «Настройка
  доступа» — часть редактирования дашборда, её может менять и приглашённый участник с `a.f = 'e'`;
- любые другие поля (`companyName`, `logoUrl`, `sheets`, …) или смешанный запрос →
  `assertCanEditCompany` (владелец / привилегированная роль).

Фильтр полей применяется **до** выбора проверки — иначе через «запрос только про доступ» можно было
бы протащить `ownerId`/`role`. Таблица прав и фронтовое зеркало —
`.planning/codebase/DASHBOARD-ACCESS.md` → «Диалог „Доступ“».

Ошибки бэкенда приходят как `{ general: '…' }` (не `{ errors }`): разбор — единый
`shared/lib/errors/get-response-errors` (`getResponseErrors` / `getResponseErrorMessage`). Если
добавляешь новый вызов API — используй его, иначе текст отказа не дойдёт до пользователя.

### Версии bunch дашборда и клиентский кэш (`viewBunchesUpdated`)

View-элементы дашборда лежат в Firestore по bunch, а на клиенте — в IndexedDB
(`bunches-<companyId>`). Рядом хранятся метки версий (`viewBunchesUpdated-<companyId>`):
`bunchId → timestamp` последнего известного изменения. При загрузке страницы
`getBunchesForLoad` (`entities/dashboard-view/model/utils/get-bunches-for-load`) сравнивает метки
компании (`paramsCompany.bunchesUpdated`) с локальными и запрашивает с сервера только те bunch,
где серверная метка новее, плюс те, чьё содержимое в кэше пустое или отсутствует.

- **Метку версии ставит сервер.** В сервисах `create-group-items`, `update` и `delete-group`
  (`packages/backend/src/models/dashboard-view/services/*`) в `companies/{id}.bunchesUpdated`
  пишется `Date.now()` сервера, и это же значение возвращается клиенту полем `bunchUpdatedMs`
  в ответе (`POST /api/dashboard/view/delete` → `{ bunchUpdatedMs }`). Клиент пишет в кэш
  **серверную** метку из ответа (`shared/api/hooks/use-dashboard-view-queries.ts`,
  `entities/dashboard-view/model/store.ts`), клиентское `bunchUpdatedMs` из тела — только
  fallback. Причина: раньше сервер сохранял клиентское `Date.now()`, оно совпадало с локальной
  меткой, «сервер новее кэша» не срабатывало, и неполный кэш считался свежим — элементы
  (графики) пропадали с дашборда до ручной чистки кэша (инцидент 26.12.2026, сессия 74).
- **Созданные элементы сразу пишутся в стор и кэш.** `store.createGroupViewItems` и
  `useCreateGroupViewItemsMutation.onSuccess` записывают созданные элементы в `entities` и в кэш
  одной функцией `writeViewItemsToCache`
  (`entities/dashboard-view/model/utils/write-view-items-to-cache`: `updateBunches` +
  `getBunchesTimestamps`, метка — серверная). Раньше ответ `createGroupItems`
  выбрасывался: новый Box существовал только в БД, а перенесённый в него элемент (`MoveToNewItem`)
  получал `parentId` на несуществующего в `entities` родителя и пропадал с дашборда до
  перезагрузки (сессия 76). Сервис `serviceCreateGroupViewItems` возвращает `Promise<boolean>` —
  `MoveToNewItem` ждёт результат и прерывает перенос при ошибке.
- **Удаление элемента не перезаписывает кэш целиком.** `removeViewItemsFromBunches`
  (`entities/dashboard-view/model/utils/remove-view-items-from-bunches`) убирает из кэша только
  удалённые элементы (по `bunchId` + `id`); опустевший bunch удаляется из кэша целиком и
  догружается с сервера. Раньше кэш перезаписывался набором из стора
  (`getBunchesFromViewItems(Object.values(entities))`), и элементы, которых в сторе в этот момент
  не было (не догружены / сброшены), терялись.
- **В кэш не пишутся «огрызки», а неполная группа не считается свежей.** `writeViewItemsToCache`
  дописывает в `bunches-<companyId>` только те элементы, что уже есть в кэше (частичные поля
  мержатся к существующему объекту) или пришли полными (есть `type` — так приходят созданные).
  Частичное обновление элемента, которого в кэше нет (`{ id, bunchId, parentId, order }` без
  `type/styles/settings`), не пишется, а метка версии его группы **снимается** из
  `viewBunchesUpdated` — при следующей загрузке `getBunchesToUpdate` вернёт группу с сервера
  целиком. `getBunchesForLoad` дополнительно считает группу неполной, если в её кэше остался
  элемент без `type` (след старого бага): серверный bunch заменяет локальную группу, поэтому
  испорченный кэш лечится сам, без кнопки ♻ и ручной чистки IndexedDB (сессия 77).
- Ручная чистка кэша — кнопка «Очистить bunchesUpdated в LS» в конфигураторе
  (`features/dashboard-view/ui/configurator/clear-ls-buches-updated`), полная — `LS.clearStorage()`.
  После фикса чистить кэш вручную не нужно.


### Потеря сессии (401): сообщение и переход на `/login`

Бэкенд отвечает `401` из `FirebaseAuthGuard`, когда cookie/токен протух или пользователь
разлогинился в другом месте. На фронте реакция на 401 — **одна на всё приложение**:

- `shared/api/api.ts` в отклонённом ответе ловит `status === 401` и вызывает обработчик,
  зарегистрированный слоем приложения (`setUnauthorizedHandler`). `shared` не импортирует
  `entities`/`app`, поэтому «что делать» знает приложение, а не api-слой;
- регистрирует обработчик `app/providers/session-expired/ui/session-expired-handler.tsx`
  (рендерит `null`, монтируется в `app/index.tsx` рядом с `AppRouter`, `useEffect` возвращает
  отписку);
- `model/handle-session-expired.ts` → `handleSessionExpired(navigate, fromPath)`:
  сообщение и переход на `/login` срабатывают, если сессия потеряна **в памяти** (`auth === true`)
  или **после перезагрузки**: `auth === false`, но в `localStorage` стоит метка `sessionActive`
  (устройство уже входило в систему) и маршрут не публичный. Публичные маршруты
  (`/login`, `/signup`, `/policy`, `/demo` и `/demo/:key` — `isPublicPath`) на 401 молчат:
  гость смотрит демо и политику, и 401 от `getAuth` для него норма.
  Действия: `clearUser()` + `setCompany({})`, сообщение `MessageType.WARNING`
  «Сессия истекла. Войдите в систему заново.» с `timeout: null` (без автозакрытия) и
  `code: MessageCode.SESSION_EXPIRED`, `setReplacePath(pathname + search)` (кроме `/login`) и
  `navigate('/login', { replace: true })`. После повторного входа `App` возвращает пользователя
  по `replacePath`, а сообщение с кодом `SESSION_EXPIRED` снимается само
  (`SessionExpiredHandler` следит за `auth`).

**Метка `sessionActive`** (`shared/lib/local-storage/model/helpers.ts`):
`setSessionActive / getSessionActive / clearSessionActive`. Ставится при входе и восстановлении
сессии (`entities/user/model/store.ts` → `setUser`, `finishGetAuth`), снимается при осознанном
выходе (`features/user/model/store.ts` → `serviceLogout`) и переживает аварийную очистку LS по
квоте и `LS.clearStorage()`. Нужна, потому что после холодного старта `auth === false` и гость
неотличим от пользователя с протухшей cookie: cookie сессии Firebase живёт 1 день
(`cfg.SESSION_EXP`), поэтому «долго не входил» + закладка на дашборд = 401 на `getAuth` при
`auth === false`. Без метки такой пользователь получал **пустой экран**: `failGetAuth` кладёт 401
в `userErrors`, а `pages/company/ui/index.tsx` в начале эффекта выходит по
`isNotEmpty(userErrors) && !isDashboardAccessView`, не показывая ни данных, ни лендинга доступа.
Устройства, вошедшие до появления метки (ключа ещё нет), распознаются по сохранённому
`userState-<companyId>` с `auth: true`. Публичные дашборды (`company.dashboardPublicAccess`)
открываются гостем как раньше — метки у него нет.

Кнопка «Выйти» в меню профиля — **осознанный** выход: `serviceLogout()` → `/`, сообщение
«Сессия истекла» там не показывается.

`Message.timeout` (`entities/ui/types/messages.ts`): `null` — сообщение закрывает только
пользователь (`widgets/message-bar/lib/get-auto-hide-duration.ts` возвращает `null`, MUI Snackbar
не заводит таймер); `undefined`/`0` — дефолт `cfg.DEFAULT_MESSAGE_TIMEOUT`. Сеттеры
`setInfoMessage/setSuccessMessage/setWarningMessage/setErrorMessage` принимают второй аргумент
`timeout`.

---

## Формат Google-таблицы (данные дашборда)

Источник данных дашборда — Google Apps Script, URL которого хранится в
`company.googleData.url`. Бэкенд проксирует его через `POST /api/getData`
(`packages/backend/src/models/google/...`), фронт разбирает ответ в
`packages/frontend/src/features/dashboard-data/get-data/model/services/get-data/utils/transform-gs-data`.

Ответ скрипта — объект с вкладками (`weekData`, `monthData`, …), каждая вкладка — массив строк
листа:

- **`B1`** — тип статистики вкладки (`week` | `month`): `['#sheetType', 'week', ...]`;
- **`B2`** — номер строки, с которой начинаются данные (например, `8`) — до него идут якоря;
- **первая колонка** — якоря `#kod`, `#periodType`, `#companyType`, `#productType`, `#title`
  (порядок строк свободный: индексы ищутся по метке, а не по номеру);
- далее — по одной колонке на код статистики.

Правила разбора (важны, иначе коды пропадают из выбора):

1. Колонка становится кодом статистики, если в ней заполнен `#kod`. Список кодов для выбора
   в «Общих настройках» элемента строится именно из этих кодов (`startEntities`).
2. `#periodType` колонки сравнивается с типом вкладки **без учёта регистра и пробелов**
   (`' Month '` = `month`), а **пустой `#periodType` относится к типу вкладки**. Показывать код
   всё равно обязательно: в таблице «Statistics» у части кодов `#periodType` пуст, и жёсткое
   сравнение выбрасывало их из выбора (сессия 66: из 70 кодов было видно 63).
3. Если один код объявлен на нескольких вкладках, берётся первая вкладка в ответе скрипта —
   результат не зависит от порядка ключей.
4. `#kod` и `#title` приводятся к строке с обрезкой пробелов (в ячейках попадаются числа и
   переносы строк).

Рекомендация владельцу таблицы: заполнять `#periodType` у каждого кода. Приложение обязано
показывать код и без него, но период данных тогда определяется вкладкой, а не ячейкой.

---

Секреты (Firebase Admin SDK, web-конфиг Firebase, SMTP) хранятся **вне репозитория** и читаются
из переменных окружения (`process.env`).

- **Локально:** скопируй `packages/backend/.env.example` → `packages/backend/.env` и заполни значения.
  В dev/test-режиме `.env` подхватывается автоматически (см. `packages/backend/src/config/load-env.ts`).
- **На сервере:** переменные задаются через systemd (`EnvironmentFile=/etc/rhythm/rhythm-server.env`,
  см. `packages/backend/rhythm-server.service`). В production `.env` не читается.

### Backend

| Переменная                     | По умолчанию             | Назначение                                                                                            |
| ------------------------------ | ------------------------ | ----------------------------------------------------------------------------------------------------- |
| `PORT`                         | `7575`                   | порт API-сервера                                                                                      |
| `NODE_ENV`                     | `development`            | `development` / `test` / `production`. В production при недоступном Redis сервер завершится с ошибкой |
| `REDIS_URL`                    | `redis://localhost:6379` | адрес Redis                                                                                           |
| `SITE_URL`                     | `https://rhy.thm.su`     | публичный URL сайта (CORS, ссылки в письмах)                                                          |
| `FIREBASE_PROJECT_ID`          | —                        | Firebase Admin SDK: projectId                                                                         |
| `FIREBASE_CLIENT_EMAIL`        | —                        | Firebase Admin SDK: clientEmail (service account)                                                     |
| `FIREBASE_PRIVATE_KEY`         | —                        | Firebase Admin SDK: privateKey (переносы строк — литеральные `\n`)                                    |
| `FIREBASE_API_KEY`             | —                        | Firebase web-конфиг: apiKey                                                                           |
| `FIREBASE_AUTH_DOMAIN`         | —                        | Firebase web-конфиг: authDomain                                                                       |
| `FIREBASE_STORAGE_BUCKET`      | —                        | Firebase web-конфиг: storageBucket                                                                    |
| `FIREBASE_MESSAGING_SENDER_ID` | —                        | Firebase web-конфиг: messagingSenderId                                                                |
| `FIREBASE_APP_ID`              | —                        | Firebase web-конфиг: appId                                                                            |
| `SMTP_USER`                    | —                        | логин SMTP для отправки писем                                                                         |
| `SMTP_PASS`                    | —                        | пароль SMTP                                                                                           |
| `LOGS_PASS`                    | —                        | пароль доступа к логам (`/loggers/*`)                                                                 |

### Frontend

| Переменная     | По умолчанию            | Назначение                                                |
| -------------- | ----------------------- | --------------------------------------------------------- |
| `VITE_API_URL` | `http://localhost:7575` | URL бэкенда для dev-прокси Vite (в проде не используется) |

Пример задания переменной локально (если не используется `.env`):

```bash
SMTP_USER=you@mail.com SMTP_PASS=... npm run dev -w packages/backend
```

---

## PWA / Service Worker

- **`index.html` НЕ прекэшируется.** В `packages/frontend/vite.config.ts` (vite-plugin-pwa/workbox): `globPatterns` без `html` + `globIgnores: ['**/index.html']` + `navigateFallback: null`, навигация через `NetworkFirst` (свежий `index.html` из сети, кэш — только офлайн).
- **Не возвращай дефолтный `navigateFallback`** — иначе SW снова начнёт раздавать прекэшированный `index.html` (баг «вечная старая версия» после деплоя). Пользователям со старым SW нужен разовый сброс кэша: DevTools → Application → Clear site data / Unregister SW.
- При рассинхроне версии (409 от `CheckVersionInterceptor`) фронт снимает регистрацию SW и чистит кэш перед `reload` (см. `shared/api/api.ts`).

## Технический долг и мёртвый код

- (Сессия 45) Мёртвый код удалён: `loggerServer` (winston), `get-session-data-fastify.ts`,
  вложенный `packages/frontend/package-lock.json`, `packages/backend/src/sh`.
- `loggerApp` используется — в `CheckVersionInterceptor`; остальные логгеры — по доменам.
- **Rate limiting** — реализован (`@nestjs/throttler`): auth-эндпоинты (этап 24) + публичные
  read-эндпоинты и `increaseFollower` (этапы 52/55). Дефолтный лимит — 10 запросов/мин на IP.
- **Swagger / OpenAPI** — реализован (сессия 45): `@nestjs/swagger@11.4.6` + Fastify-адаптер.
  Swagger UI на `/api/docs`, OpenAPI JSON на `/api/docs-json`. Документированы все контроллеры
  (9 тегов, 25 эндпоинтов: `@ApiTags`, `@ApiOperation`, `@ApiResponse`, `@ApiParam`).
  В production Swagger **отключён** (`main.ts`: `SwaggerModule.setup` только при `NODE_ENV !== 'production'`).
- **Firebase-правила (production).** `firebase.json`/`firestore.rules`/`storage.rules` в репо применяются
  к локальным эмуляторам (монтируются в docker-compose). Боевые правила Firestore настраиваются
  в Firebase Console (`firebase deploy --only firestore:rules`). `firestore.rules` закрыт
  (`allow read, write: if false`): Firestore — как второй контур защиты, вся работа идёт
  через бэкенд (Admin SDK, который правила обходит). **Storage в прод не используется** (только
  Firestore + Auth): сервис Storage на проекте не включён, поэтому деплой `storage:rules` падает
  с «Firebase Storage has not been set up». `storage.rules` в репо — только для эмуляторов и на будущее.
- **Swagger DTO-схемы** (сессия 49): детальные схемы запросов/ответов для всех 25 эндпоинтов.
  DTO лежат в `packages/backend/src/dto/` (сущности: `user.dto`, `company.dto`, `view-item.dto`,
  `template.dto`, `base.dto`, `common.dto`) и `packages/backend/src/controllers/<name>/dto/`
  (запросы/ответы контроллера). Подключены через `@ApiBody({ type })`, `@ApiResponse({ status, type })`,
  `@ApiQuery` (params-company GET). Итог генерации: 25 путей, 49 схем.
  Контроллеры сохраняют исходные типы `@Body()`/`@Query()` (модельные типы), а не DTO-классы —
  иначе структурные несовпадения (например `CompanyDto.status: string` vs enum `CompanyStatus`)
  ломают типизацию; DTO подключаются только декораторами Swagger.
  Исключение из `max-classes-per-file`: DTO-файлы объединяют связанные схемы
  (`/* eslint-disable max-classes-per-file */`).
- **`INTERNAL_USERS`** — служебные пользователи (их логи не пишутся в `url.log`) задаются через
  env `INTERNAL_USERS` (ID через запятую); дефолт — `DEFAULT_INTERNAL_USERS` в `app/config/index.ts`.
- **Типизация `any` в контроллерах** (сессия 50): `@CurrentUser() user: any` → `User`,
  `catch (err: any)` → `catch (err: unknown)` с единой конвертацией в `HttpException` через
  хелпер `libs/errors/` (`ApiError`, `isApiError`, `toHttpException`). `Promise<any>` заменены на
  конкретные типы. Единственный контроллер с особым catch — `google` (пробрасывает `HttpException`,
  отдельно обрабатывает `response.status` axios-ошибки Google Apps Script → 502). Ошибки моделей
  по-прежнему кидаются как `Object.assign(new Error(...), { statusCode, body })` — `toHttpException`
  конвертирует их в `HttpException(statusCode, body)`.

- **`isEditAccess` — заглушка на время разработки.** Включает режим редактирования (Конструктор)
  индивидуально: вручную через консоль Firebase установить `isEditAccess: true` в документе
  `users/{uid}`. Дефолт `false` (в `creatorUser`), на бэке НЕ проверяется — гейт только на фронте
  (`DashboardSetEditBtn`). В перспективе — включать автоматически пользователям на платном тарифе.

## E2E-тесты (Playwright)

Сквозные smoke-тесты браузером. Расположение — `e2e/`, конфиг — `playwright.config.ts` (корень).

- **Проекты:** `guest` (`e2e/guest/`), `customer` (`e2e/customer/`),
  `admin` (`e2e/admin/`) — по ролям пользователей.
- **Бэкенд и Firebase не требуются.** `webServer` поднимает только Vite dev-сервер
  (`npm run dev -w packages/frontend`, порт 3000). Guest-страницы переживают 500 от `getAuth`/`getPolicy`
  (graceful error handling).
- **Авторизация мокается** перехватом `GET /api/user/getAuth` через `page.route()` — см.
  `e2e/helpers/mock-auth.ts` (`createE2eUser`, `createE2eCompany`, `mockAuth(page)`); формат ответа
  `{ userData, companyData }` = `ResGetAuth` фронтенда. Для дашборда дополнительно заглушается
  `**/api/getData` (пустой `{}`).
- **Доступ к дашборду** проверяется через `checkDashboardAccess`: чтобы защищённая страница/дашборд
  рендерились без «У вас нет доступа», мокай владельца (`mockAuth` с `company.owner === user.email`,
  как в `e2e/admin/dashboard.spec.ts`). Дефолтный `createE2eUser()` (`Employee`) без прав даст
  `isDashboardAccessView: false`. Полная модель подсистемы — `.planning/codebase/DASHBOARD-ACCESS.md`.
- **Элемент дашборда в E2E** (например, график в конфигураторе): `useGetBunchesQuery` грузит группы
  только при непустом `company.bunchesUpdated` (`getBunchesForLoad`). Поэтому мокай `getAuth` с
  `bunchesUpdated: { '<bunchId>': <ms> }` и `POST /api/dashboard/bunch/get` →
  `{ bunches: { '<bunchId>': { '<itemId>': <ViewItem> } } }`. Кнопка режима редактирования — `MenuIcon`:
  подпись лежит в `aria-label` обёртки тултипа, а не в имени кнопки
  (`[aria-label*="режим редактирования"] button`).
- **Особенность роутинга:** путь из одного сегмента (`/non-existent-page`) ловится роутом `:companyId`
  (страница чужой компании), а не `*` (404). Для 404 используй многосегментный путь.
- **Запуск:** `npm run test:e2e` (или `npx playwright test`; отдельный проект — `--project=guest|customer|admin`).
- **Офлайн-сценарий PWA** тестируется отдельно на production-сборке: `npm run test:e2e:pwa` →
  `playwright.pwa.config.ts` (поднимает `npm run build -w packages/frontend` + `vite preview`, порт 4173).
  Основной конфиг исключает `e2e/pwa/**` через `testIgnore`.

### Наборы E2E-тестов

| Файл                           | Покрытие                                                                                                                                                                                                                     |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `e2e/guest/pages.spec.ts`      | Статические страницы гостя (главная, вход, регистрация, политика, демо, 404) — 7 тестов                                                                                                                                      |
| `e2e/guest/auth.spec.ts`       | Вход (успех/валидация), восстановление пароля, полный сценарий регистрации (код → перенаправление) — 4 теста                                                                                                                 |
| `e2e/guest/referral.spec.ts`   | Реферальная программа `?ref=` (увеличение счётчика, невалидный код, идемпотентность, передача `partnerId` в регистрацию) — 4 теста                                                                                           |
| `e2e/guest/pwa.spec.ts`        | PWA: веб-манифест, ссылка на манифест, регистрация Service Worker — 3 теста                                                                                                                                                  |
| `e2e/pwa/offline.spec.ts`      | PWA на production-сборке: офлайн-рендер главной, дашборда и гостевых страниц (вход/регистрация/политика/404) из SW-кэша + проверка, что запросы обслуживаются из кэша (`expectServedFromCache`) — 6 тестов, отдельный конфиг |
| `e2e/customer/profile.spec.ts` | Личный кабинет (рендер данных / редирект неавторизованного) — 2 теста                                                                                                                                                        |
| `e2e/admin/dashboard.spec.ts`  | Профиль компании, дашборд владельца и конфигуратор графика (нет горизонтальной прокрутки во вкладках Control / Styles / Settings) — 3 теста                                                                                  |

Примечание про «реальные» сценарии входа/регистрации: фронтенд делегирует аутентификацию бэкенду
(`/api/auth/*`), поэтому сквозной флоу покрывается моками ответов `page.route()`. Полный сценарий против
реального бэкенда + Firebase Auth-эмуляторов (`docker-compose.yml`) + сидов — отдельная задача, требующая
поднятого стека (Auth/Firestore/Redis эмуляторы, seed-данные).

## Деплой

### Окружения

- **Dev:** локальная разработка (localhost)
- **Stage:** тестовый сервер
- **Prod:** боевой сервер

### Деплой на VPS

Бэкенд запускается через systemd (`rhythm-server.service`), фронтенд раздаётся Nginx из
`packages/frontend/build/`. Полный сценарий — в `deploy.sh` (корень репозитория).

```bash
# 0. Автоматический полный деплой — одной командой с мака. Кавычки ОБЯЗАТЕЛЬНЫ:
#    без них && раскроет локальная оболочка, ssh выполнит только cd, а deploy.sh
#    запустится на маке, где /var/www/vtempe/data/rhythm2 нет
#    (в логе: "./deploy.sh: line 33: cd: /var/www/vtempe/data/rhythm2: No such file or directory").
#    deploy.sh сам делает cd в REPO_DIR перед каждой командой.
ssh root@thm.su 'bash /var/www/vtempe/data/rhythm2/deploy.sh'

# 1. Разово: создать файлы секретов на сервере (права root:root 600)
#    /etc/rhythm/rhythm-server.env      — web-конфиг Firebase, SMTP, LOGS_PASS
#                                         (по шаблону packages/backend/.env.example)
#    /etc/rhythm/firebase-adminsdk.json — JSON сервисного аккаунта Firebase (Admin SDK)

# 2. Деплой вручную (на сервере, в каталоге монорепозитория):
cd /var/www/vtempe/data/rhythm2
git fetch origin && git reset --hard origin/main   # сервер — чистая выкладка кода (секреты/сборки вне git)
npm ci                                             # строго по lock-файлу, НЕ перезаписывает его (npm install — нельзя)
npm run build -w packages/backend      # TypeScript → packages/backend/server/
npm run build -w packages/frontend     # Vite → packages/frontend/build/

# 3. Перезапуск бэкенда
systemctl daemon-reload
systemctl restart rhythm-server
```

### Firebase rules — деплой ТОЛЬКО с мака (на VPS CLI нет)

`firebase deploy` **не делается на сервере**: там нет Firebase CLI (`firebase: command not found`),
и он не нужен. Правила Firestore деплоятся с локальной машины разработчика.

```bash
# где: мак (~/Development/rhythm), один раз — firebase login
cd ~/Development/rhythm
firebase deploy --only firestore:rules --project rhythm-g2d7 --non-interactive
```

- `.firebaserc` в репозитории **нет** (сознательно: project id не хардкодим), поэтому `--project`
  обязателен.
- `firebase.json` содержит также `storage.rules`, но Storage в прод не включён —
  `--only firestore:rules` его не трогает.
- Повторный деплой безопасен и идемпотентен: если правила в облаке те же, CLI пишет
  `latest version of firestore.rules already up to date, skipping upload` и всё равно
  завершает со `Deploy complete!`. Именно это и произошло 28.11.2026 (сессия 62): закрытые правила
  (`allow read, write: if false`) уже были применены — шаг чек-листа закрыт.
- Проверка вручную, если нужно: Firebase Console → проект `rhythm-g2d7` → Firestore → Rules.

### Серверная инфраструктура (prod)

- **systemd-юнит живёт в `/etc/systemd/system/rhythm-server.service`** (НЕ в каталоге проекта,
  чтобы не зависеть от папки репозитория). Источник — `packages/backend/rhythm-server.service`.
  При каждом полном деплое `deploy.sh` сам копирует его в `/etc/systemd/system/` (шаг
  `sync_service_file`) и выполняет `daemon-reload`.
- **Секреты** хранятся вне репозитория, в каталоге `/etc/rhythm/`:
  - `rhythm-server.env` — `FIREBASE_*` (web-конфиг), `SMTP_USER/SMTP_PASS`, `LOGS_PASS`
    (читает systemd через `EnvironmentFile=`).
  - `firebase-adminsdk.json` — JSON сервисного аккаунта Firebase Admin SDK (читает
    `GOOGLE_APPLICATION_CREDENTIALS`). privateKey нельзя держать в `EnvironmentFile`: systemd
    (≥240) съедает обратный слэш из `\n` и портит ключ.
- **Nginx** — конфиг `packages/backend/rhy.thm.su` (`/api/` → `127.0.0.1:7575`, SPA-fallback на
  `/index.html`). На сервере ставится в `/etc/nginx/sites-available/` + symlink в
  `sites-enabled/` (или через панель ISPmanager).

### Проверки перед публикацией в прод (checklist)

Перед/после выката в прод проверяй готовность скриптом (read-only, ничего не меняет):

```bash
bash check-prod-readiness.sh
```

Скрипт проверяет:

1. **Секреты `/etc/rhythm/`** — `rhythm-server.env` и `firebase-adminsdk.json` существуют, права `600`
   (root:root), а `firebase-adminsdk.json` — валидный JSON с `project_id`/`client_email`/`private_key`.
2. **`LOGS_PASS`** — задан и не пуст в `rhythm-server.env` (иначе `/loggers/*` остаются с пустым паролем).
3. **Redis** — отвечает на `redis-cli ping` (в production при недоступном Redis сервер падает на старте).
4. **systemd-юнит** — `/etc/systemd/system/rhythm-server.service` существует, сервис `active`.
5. **Nginx** — `nginx -t` валиден, сайт в `sites-enabled/`.
6. **Firebase rules** — правила Firestore деплоятся **с мака**, не с сервера (на VPS нет Firebase CLI):
   `firebase deploy --only firestore:rules --project rhythm-g2d7` в `~/Development/rhythm`
   (подробно — раздел «Firebase rules — деплой ТОЛЬКО с мака»). `firestore.rules` в репо закрыт
   (`allow read, write: if false`). Storage в прод не используется — деплой `storage:rules` не нужен
   (сервис Storage на проекте не включён).

Выходной код `1` при критичных проблемах (`[FAIL]`); предупреждения (`[WARN]`) на выход не влияют.

### Docker Compose (Firebase эмуляторы)

Для «реальных» сценариев входа/регистрации поднимается стек эмуляторов Firebase + Redis:

```bash
docker compose up -d             # сборка + запуск (первый раз — несколько минут)
docker compose ps                # статус контейнеров
docker compose logs -f firebase-emulators
docker compose down              # остановить (данные эмуляторов сбрасываются)
```

Состав (`docker-compose.yml`):

- **`firebase-emulators`** — официальный Firebase Emulator Suite (Auth + Firestore + Storage).
  Собирается из `docker/firebase/Dockerfile` (Node 20 + Java 21 + firebase-tools, т.к. firebase-tools ≥14
  требует JDK 21+). Конфиг — `firebase.json`, правила Storage — `storage.rules`.
- **`redis`** — кэш сессий и signup-данных.

Порты на хосте: Emulator UI `4000`, Firestore `8080`, Auth `9099`, Storage `9199`, Redis `6379`.

Данные эмуляторов хранятся in-memory (сбрасываются при перезапуске) — сиды применяются программно.
Кэш скачанных бинарников эмуляторов персистится в volume `firebase-emulator-cache`.

Подключение бэкенда к эмуляторам задаётся **не в `.env`**, а точечно в npm-скриптах:
`FIRESTORE_EMULATOR_HOST=localhost:8080` и `FIREBASE_AUTH_EMULATOR_HOST=localhost:9099`
задаются инлайн в `seed:emulators` (см. `packages/backend/package.json`) и в
`config/jest/setup-emulators.ts` (для `test:emulators`). Поэтому обычный `npm run dev`
ходит в боевой Firebase, а эмуляторы включаются только в эмуляторных сценариях — без
ручного комментирования `.env`. (Admin SDK подхватывает эти переменные автоматически;
client SDK `firebase/auth` подключается через `connectAuthEmulator` в `libs/firebase/config/fire.ts`.)

**Важно — projectId.** Эмулятор запускается с `--project rhythm-g2d7` (см. `command` в
`docker-compose.yml` / `CMD` в `docker/firebase/Dockerfile`). Это значение **должно совпадать**
с `FIREBASE_PROJECT_ID` из `packages/backend/.env`: иначе client SDK и Admin SDK попадают в разные
тенанты Auth-эмулятора и вход по email падает с `auth/user-not-found` (эмулятор пишет предупреждение
«Multiple projectIds are not recommended in single project mode»). Admin SDK также должен явно
получать `projectId` в `initializeApp` (см. `libs/firebase/config/admin-sdk.ts`).

### Сиды и «реальные» сценарии входа/регистрации

```bash
# 1. Поднять эмуляторы
docker compose up -d

# 2. Наполнить эмуляторы seed-данными (owner@rhythm.test + компания)
npm run seed:emulators -w packages/backend

# 3. Прогнать сценарии входа/регистрации против реальных эмуляторов
npm run test:emulators -w packages/backend
```

- `seed:emulators` — идемпотентный скрипт (`packages/backend/src/scripts/seed-emulators.ts`):
  создаёт владельца `owner@rhythm.test` / `Password123!` (Auth через `admin.auth().createUser`)
  и активную компанию + пользователя в Firestore. Адреса эмуляторов задаются инлайн в npm-скрипте
  (`FIRESTORE_EMULATOR_HOST`/`FIREBASE_AUTH_EMULATOR_HOST`), а скрипт отказывается работать без
  них (защита от записи в боевой Firebase).
- `test:emulators` — отдельный Jest-прогон (`jest.config-emulators.ts`, файлы `*.emulators.spec.ts`),
  покрывающий вход seed-пользователя и полный цикл регистрации (byEmailStart → код из Redis →
  byEmailEnd → вход). Не входит в обычный `npm test` (`.emulators.` исключён в `jest.config.ts`).
  Требует поднятых эмуляторов + Redis и запущенного seed.
