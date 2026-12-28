# План развития проекта «Ритм»

> Пересоздан 15.08.2026 (сессия 32) после аудита покрытия тестами и технического долга.
> Детали аудита — в `.planning/codebase/TEST-AUDIT.md`.

## Резюме пройденного (этапы 0–21 — закрыты)

Реорганизация завершена:

- монорепо (`packages/frontend`, `packages/backend`, `packages/shared`);
- бэкенд NestJS + Fastify (10 контроллеров), фронт React 19 + Vite + MUI 9;
- Zustand + React Query, IndexedDB + BroadcastChannel-синхронизация;
- PWA (vite-plugin-pwa + workbox, полный офлайн-сценарий на production-сборке);
- E2E Playwright (guest/customer/admin) + PWA-офлайн-тесты.

Покрытие на момент аудита: backend 127 suites / 993 теста; frontend 377 suites / 2926 тестов; E2E 28 тестов.

---

## Новый план (что делать дальше)

### P0 — Unit-тесты бизнес-логики backend

**Этап 22. `models/*/services` — unit-тесты сервисов**

Сервисы сейчас покрыты только косвенно (integration-тесты контроллеров). Покрыть юнитами с моками Firestore/Redis/Email.

- [x] 22.1 Фикстуры/моки Firestore (общий `models/tests/mocks/firestore.ts`); Redis/Email — добавятся в этапе 25 по мере надобности
- [x] 22.2 `auth/signup/services` (create-new-company, create-new-user, complection-user) + `auth/login/services` (check-is-user-disabled)
- [x] 22.3 `user/services` (get, update, find-user-by-email, find-user-by-id, set-verification, check-user-verification)
- [x] 22.4 `company/services` (get, update, delete-sheet)
- [x] 22.5 `dashboard-view/services` (get-bunches, get-view-items, get-all-views, create-group-items, update, delete-group)
- [x] 22.6 `templates/services` (get-templates, get-bunches-updated, update, delete)
- [x] 22.7 `partner/services` (increase-follower, increase-register-started, increase-register-ended)
- [x] 22.8 `google/services` (get-data)

**Этап 23. guards / interceptors / decorators**

- [x] 23.1 `FirebaseAuthGuard` — `extractSessionCookie` (парсинг `uid/session`) + `canActivate` (мок `admin.auth()`)
- [x] 23.2 `CheckVersionInterceptor` — 409 при рассинхроне версии
- [x] 23.3 `LoggingInterceptor` — фильтрация internalUsers + `getUserId`
- [x] 23.4 `CurrentUser` decorator

### P1 — Безопасность: Rate limiting

**Этап 24. Rate limiting на auth-эндпоинтах** (заявлен в требованиях, не реализован)

- [x] 24.1 Подключить `@nestjs/throttler` (или Fastify-эквивалент) + конфигурация
- [x] 24.2 Применить на `/api/auth/login/byEmail`, `/api/auth/signup/*`, `/api/auth/login/resetEmailPassword`
- [x] 24.3 Integration-тесты: превышение лимита → 429

### P2 — Инфраструктурные unit-тесты backend

**Этап 25. libs / views / config**

- [x] 25.1 `libs/firebase` (create-session-fastify, set-cookie-fastify)
- [x] 25.2 `libs/redis` (session get/set, signup get/set/update-answer-time)
- [x] 25.3 `libs/emails` (send-mail, send-group-mail)
- [x] 25.4 `views/errors` (get-error-message, err-code)
- [x] 25.5 `config/load-env`

### P2 — Тесты frontend API/хуков

**Этап 26. `shared/api`**

- [x] 26.1 `api.ts` — interceptors, обработка 409 (сброс SW + reload), повтор запросов
- [x] 26.2 `hooks/` — use-auth-query, use-company-queries, use-dashboard-data-query, use-dashboard-view-queries
- [x] 26.3 `features/*` (company, dashboard-templates, dashboard-view, hints, user, docs, partner)

### P3 — Smoke-тесты frontend UI

**Этап 27. widgets / pages**

- [x] 27.1 `widgets/` — auth, sidebar, navbar, footer, dashboard-view, dashboard-data, hints, message-bar, page-loader
- [x] 27.2 `pages/` — dashboard, company, company-profile, user-profile, demo, root

### P4 — Чистка техдолга + документация

**Этап 28. Чистка и документация API**

- [x] 28.1 Удалить мёртвый код: `loggerServer`, `get-session-data-fastify.ts`, вложенный `packages/frontend/package-lock.json`, `packages/backend/src/sh`
- [x] 28.2 Вынести `internalUsers` из `LoggingInterceptor` в env/config (`cfg.INTERNAL_USERS`, env `INTERNAL_USERS`)
- [x] 28.3 Заменить `any` на типы (`FastifyRequest`) в guard/interceptors
- [x] 28.4 Swagger / OpenAPI для API-контрактов (`@nestjs/swagger`, Swagger UI на `/api/docs`)
- [x] 28.5 Дробление крупных файлов — ревизия: оба файла ≤ 500 строк (465 и 352), дробление не требуется по DoD test-policy

**Этап 29. Закрытие frontend-пробелов из TEST-AUDIT.md**

- [x] 29.1 Unit-тесты `features/`: company (DeleteMemberIconContainer), dashboard-data (transform-gs-data, get-ms-from-ref), dashboard-templates (chartOptionsToRemove), hints (useFeatureHints), ui (ClearCacheBtn), user (store)
- [x] 29.2 Smoke-тесты `widgets/`: version, logo-btn, offers, page-error, demo/goto-demo-btn, ui-configurator, dashboard-templates

### Этап 47 — Реальные сценарии входа/регистрации против эмуляторов (разблокировано)

**Реальные сценарии входа/регистрации** против Firebase Auth/Firestore/Redis-эмуляторов + сиды.

- [x] 47.1 Установлен Docker Desktop 29.7.2 + `docker compose` v5.3.1 (macOS arm64)
- [x] 47.2 Поднят стек эмуляторов (`docker-compose.yml`): официальный Firebase Emulator Suite
      (Auth 9099 / Firestore 8080 / Storage 9199 / UI 4000) + Redis 6379. Заменены удалённые/устаревшие
      сторонние образы (`spurin/firebase-auth-emulator` и др.) на Emulator Suite
      (`docker/firebase/Dockerfile` + `firebase.json` + `storage.rules`)
- [x] 47.3 Настроить бэкенд на эмуляторы: `FIRESTORE_EMULATOR_HOST` / `FIREBASE_AUTH_EMULATOR_HOST`
      в `.env` + `connectAuthEmulator` для client SDK `firebase/auth` (+ `projectId` в `admin.initializeApp`)
- [x] 47.4 Сиды (seed-данные пользователя/компании) в эмуляторы (`scripts/seed-emulators.ts`, `npm run seed:emulators`)
- [x] 47.5 Реальные сценарии входа/регистрации против эмуляторов (тесты: `*.emulators.spec.ts`, `npm run test:emulators`)

### Этап 49 — Swagger: детальные DTO-схемы запросов/ответов

**Полные схемы запросов/ответов** для всех 25 эндпоинтов (Swagger UI `/api/docs` уже был, но без детальных DTO).

- [x] 49.1 Общие DTO сущностей (`packages/backend/src/dto/`): `base.dto`, `common.dto`, `user.dto`, `company.dto`, `view-item.dto`, `template.dto`
- [x] 49.2 DTO запросов/ответов для каждого контроллера (`packages/backend/src/controllers/<name>/dto/`): auth, user, company, dashboard, templates, partner, params-company, google, docs
- [x] 49.3 Подключены в контроллеры: `@ApiBody({ type })`, `@ApiResponse({ status, type })`, `@ApiQuery` (params-company GET). Типы `@Body()`/`@Query()` оставлены модельными (DTO — только декораторами)
- [x] 49.4 Верификация: `SwaggerModule.createDocument` → 25 путей, 49 схем; `tsc`, `lint` (0), backend (170/1115) и frontend (446/3093) тесты — зелёные

### Этап 50 — Чистка техдолга: типизация `any` в контроллерах бэкенда

**Устранение `any` в NestJS-контроллерах** (оставшийся техдолг из TEST-AUDIT, пункт «Типизация any»).

- [x] 50.1 Общий хелпер ошибок `libs/errors/` (`ApiError`, `isApiError`, `toHttpException`) + unit-тест
- [x] 50.2 `@CurrentUser() user: any` → `User`; `@Body() body: { companyData: any }` → `PartialCompany`
- [x] 50.3 `catch (err: any)` → `catch (err: unknown)` с единой конвертацией в `toHttpException` (все 10 контроллеров)
- [x] 50.4 `Promise<any>` → конкретные типы (`PartialCompany`, `SuccessResponseDto`, `FastifyReply`, `Record<string, never>`); `@Req() request: any` → типизированный `RequestWithCookies` (google)
- [x] 50.5 Верификация: `tsc`, `lint` (0), backend-тесты (171 suites / 1119 тестов) — зелёные

### Этап 51 — Server-side права доступа и валидация полей в handlers

**Закрытие TODO «Permissions / Remove fields / validate» в `models/*/handlers`** (пропущенная server-side логика из TEST-AUDIT).

- [x] 51.1 Модуль контроля доступа `models/company/access/` (зеркалит фронтовой `use-access`):
      `ACCESS_PRIORITY`, `isOwner`, `isPrivileged`, `getUserDashboardAccess`, `canAccess`,
      `checkDashboardAccess`, `canEditCompany`, `canEditDashboard` + `assert*` (кидают 403).
- [x] 51.2 Утилиты `pick`/`omit` (`shared/utils/objects`) + фильтры полей (whitelist) для защиты от mass assignment:
      `filterCompanyData`, `filterUserData`, `toParamsCompany`, `filterViewItem`.
- [x] 51.3 Подключены права + фильтрация в handlers: company update/delete-sheet (владелец/привилегированные),
      user update (person/settings, id/companyId из аутентифицированного пользователя),
      dashboard-view create/update/delete (владелец или участник с правом `e`),
      templates update/delete (владелец/привилегированные; добавлен `FirebaseAuthGuard`).
- [x] 51.4 `OptionalFirebaseAuthGuard` + `extractSessionCookie`; проверка доступа в публичный
      `dashboard/bunch/get` (`checkDashboardAccess` requiredAccess `v`), публичная проекция
      `paramsCompany/get` (без `ownerId`/`createdAt`/`lastChange`).
- [x] 51.5 Контроллеры передают `user` вместо `userId`; обновлены integration-тесты контроллеров;
      unit-тесты access/фильтров/guard. Верификация: `tsc`, `lint` (0),
      backend (181 suites / 1173 теста), frontend (446 suites / 3093 теста) — зелёные.

### Этап 52 — Rate limiting на не-auth эндпоинтах

**Защита публичных read-эндпоинтов от DoS** (закрытие пункта техдолга «Rate limiting на не-auth эндпоинтах» из prompt-for-next сессии 51; продолжение этапа 24, где лимиты были навешаны только на auth).

- [x] 52.1 Подключён `@UseGuards(ThrottlerGuard)` на публичных эндпоинтах:
      `paramsCompany/get` (GET+POST), `dashboard/bunch/get` (POST, вместе с `OptionalFirebaseAuthGuard`),
      `templates/getBunchesUpdated` (GET), `templates/getTemplates` (POST), `getPolicy` (GET), `getData` (POST).
      Лимит по умолчанию из `app.module` (`ThrottlerModule.forRoot`, 10 запросов/мин на IP).
- [x] 52.2 Документирован статус 429 в Swagger (`@ApiResponse({ status: 429 })`) для всех перечисленных эндпоинтов.
- [x] 52.3 Integration-тесты 429: отдельный `describe` с `ThrottlerModule.forRoot([{ ttl: 60_000, limit: 2 }])`
      без override guard + последовательные `app.inject` (по образцу `auth.controller.spec.ts`).
      Бизнес-тесты переведены на `ThrottlerModule.forRoot([{ ttl: 60_000, limit: 1000 }])` + `overrideGuard(ThrottlerGuard)`.
- [x] 52.4 Верификация: `tsc`, `lint` (0), backend (181 suites / 1178 тестов), frontend (446 suites / 3093 теста) — зелёные.

### Этап 53 — Unit-тесты пропущенных frontend-модулей

**Закрытие пункта техдолга «недостающие unit-тесты» из TEST-AUDIT** (раздел «Не покрыты»: `api-paths.ts`, `query-keys.ts` и сущности без тестов).

- [x] 53.1 `shared/helpers/random` — unit-тесты всех функций (`getRandomNumber`, `getRandomNumbers`, `getRandomEngLitera`,
      `getRandomPasswordChar`, `getRandomLetters` + fixed-length, `getRandomElement`, `getRandomBoolean`, `getMixedArray`).
- [x] 53.2 `shared/api/api-paths.ts` — регрессионный тест эндпоинтов (сверка с глоссарием) + проверка отсутствия `/api`-префикса.
- [x] 53.3 `shared/api/query-keys.ts` — тест генераторов ключей TanStack Query.
- [x] 53.4 `entities/statistic-type` — тесты конфига `STATISTIC_PERIOD_TYPE` и утилит
      `gelStatisticPeriodLabel`/`gelStatisticPeriodColor`.
- [x] 53.5 `entities/company-type` (`CompanyTypeChip`) и `entities/blocks` (`DashboardBoxContainer`) — smoke-тесты (`.test.tsx`).
- [x] 53.6 Верификация: `lint` (0), backend (181 suites / 1178 тестов), frontend (460 suites / 3189 тестов) — зелёные.

### Этап 54 — Чистка техдолга (косметика)

**Удаление мёртвых TODO-комментариев и закомментированного кода** (закрытие пункта «Оставшийся техдолг (кандидаты)» из prompt-for-next сессии 53).

- [x] 54.1 Удалены TODO-комментарии в `models/base/types/base.ts` (`// TODO: remove from this`, `// TODO: алгоритм этого`)
      и в его фронтовом близнеце `entities/base/types/base.ts`.
- [x] 54.2 Удалены закомментированные строки в `models/helpers/get-ref-doc/index.ts`.
- [x] 54.3 Верификация: `lint` (0), backend (181 suites / 1178 тестов), frontend (460 suites / 3189 тестов) — зелёные.
- [x] 54.4 Решение: **платёжный модуль (этап 2, оплата/эквайринг) временно отменён** — до отдельного распоряжения.

### Этап 55 — Production-защита (rate limiting + Swagger + Firebase-правила)

**Закрытие замечаний из ревизии production-готовности.**

- [x] 55.1 `POST /api/increaseFollower` под `ThrottlerGuard` (защита от спама/накрутки счётчика) + `@ApiResponse(429)`.
- [x] 55.2 Swagger `/api/docs` отключён в production (`main.ts`: только при `NODE_ENV !== 'production'`).
- [x] 55.3 `storage.rules` закрыт (`allow read, write: if false`).
- [x] 55.4 Integration-тест 429 для `increaseFollower` (+1 тест).
- [x] 55.5 Верификация: `lint` (0), backend (181 suites / 1179 тестов) — зелёные.

### Этап 56 — Фикс деплоя: package-lock.json блокирует git pull

**Причина:** `npm install` на сервере (версия npm отличается от локальной) перезаписывает
`package-lock.json`, из-за чего `git pull` падал с «local changes would be overwritten».

- [x] 56.1 `deploy.sh`: `git pull` → `git fetch origin` + `git reset --hard origin/main`
      (сервер — чистая выкладка кода, секреты и сборки вне git).
- [x] 56.2 `deploy.sh`: `npm install` → `npm ci` (ставит строго по lock-файлу, не перезаписывает его).
- [x] 56.3 `README.dev.md`: ручной сценарий деплоя обновлён (`git fetch + reset --hard`, `npm ci`).
- [x] 56.4 `VERSION` не поднимался: изменение инфраструктурное, не затрагивает клиентский код/сборку.

### Этап 57 — Фикс: данные Google не кешировались в IndexedDB (перезагружались повторно)

**Причина:** в `entities/dashboard-data/model/store.ts` три экшена (`setActivePeriod`,
`setSelectedPeriod`, `finishGetData`) писали `dataState-*` в `LS.setDataState`, разворачивая весь
Zustand-стор (`...state`). `state` включает action-функции стора, а IndexedDB (`HeavyStorage.set` →
`db.put`) использует structured clone, который бросает `DataCloneError` на функциях. Ошибка глушилась
`__devLog` (в production молчит), поэтому `dataState-*` жил только в in-memory кеше и терялся после
релоада → `hasCachedData` в `pages/dashboard/ui/container.tsx` был `false`, и Google-данные грузились
заново. `bunches-*`/`viewBunchesUpdated-*` кешировались корректно (пишут плоские объекты без функций).

- [x] 57.1 `store.ts`: добавлен `pickDashboardData(state)` — выделяет только сериализуемые поля
      `StateSchemaDashboardData`; заменены `...state` на `...pickDashboardData(state)` в трёх местах записи.
- [x] 57.2 `store.test.ts`: добавлены тесты «сериализуемость данных в LS (IndexedDB)» (3 шт.) — проверяют,
      что в `LS.setDataState` не попадают action-функции.
- [x] 57.3 `README.dev.md`: добавлена заметка о DataCloneError в structured clone при записи в IndexedDB.
- [x] 57.4 Верификация: `lint` (0), backend (181 suites / 1179 тестов), frontend (460 suites / 3195 тестов) — зелёные.

### Этап 58 — Фикс: утечка состояния dashboard-data между компаниями

**Симптом (продакшен):** гость обновил данные чужой компании Б (11.09) → залогинился в свою А →
в дашборде видит «последнее обновление 11.09» и неотрисованные графики (данные Б, view А — коды
не совпадают). Авто-загрузка `/api/getData` не срабатывала.

**Причина:** глобальный Zustand-стор `dashboard-data` не был изолирован по `companyId`. При
переключении компании (логин / SPA-переход `:companyId` → `:companyId` без ремоунта) экшены
`setSelectedPeriod`/`setActivePeriod` вызывались с новым `companyId`, но записывали в кеш
`dataState-${новыйCompanyId}` состояние стора, которое ещё относилось к предыдущей компании
(`pickDashboardData(state)` содержал чужие `startEntities`/`lastUpdated`). Дополнительно
`hasCachedData = !!startEntities` считал пустой объект `{}` за «есть кеш», блокируя автозагрузку.

- ⚠️ **Ключевой момент на будущее:** данные дашборда изолируются по компании только через `companyId` в состоянии стора — любые новые экшены, пишущие в `LS.setDataState(companyId, ...)`, обязаны проверять `companyId === state.companyId`, иначе утечка вернётся.
- [x] 58.1 `StateSchemaDashboardData` + поле `companyId`; `getInitialState`/`pickDashboardData`/`finishGetData` прокидывают его.
- [x] 58.2 Защита от гонки: `setActivePeriod`/`setSelectedPeriod`/`finishGetData` игнорируют вызовы с «чужим» `companyId` (`state.companyId && companyId !== state.companyId → return state`).
- [x] 58.3 `hasCachedData` в `pages/dashboard/ui/container.tsx` — проверка реального количества сущностей (`Object.keys(startEntities).length > 0`), а не truthy-объекта.
- [x] 58.4 Тесты изоляции по `companyId` (+4: «чужой companyId — no-op», «свой companyId — применяется»).
- [x] 58.5 Верификация: `lint` (0), backend (181 suites / 1179 тестов), frontend (460 suites) — зелёные.

### Этап 59 — Проверки перед публикацией в прод (Firebase rules, LOGS_PASS, Redis, секреты)

**Закрытие пункта «Следующие шаги» сессий 55/56 — проверки продакшен-готовности.**

- [x] 59.1 Добавлен `firestore.rules` (закрыт: `allow read, write: if false`) — в репо был только
      `storage.rules`, и `firebase deploy --only firestore:rules` не имел файла правил. Подключён в
      `firebase.json` (`"firestore": { "rules": "firestore.rules" }`) и смонтирован в `docker-compose.yml`.
      Безопасно: все обращения к Firestore идут через бэкенд (Admin SDK, который правила обходит).
- [x] 59.2 Добавлен скрипт `check-prod-readiness.sh` (корень репо): проверка секретов `/etc/rhythm/`,
      `LOGS_PASS`, Redis, systemd-юнита, Nginx + напоминание про Firebase rules.
- [x] 59.3 `README.dev.md`: раздел «Проверки перед публикацией в прод (checklist)» + упоминание `firestore.rules`.
- [x] 59.4 `VERSION` → `2.58.0` в ДВУХ конфигах (клиентский код не менялся, бандл версии синхронизирован).
- [x] 59.5 Верификация: `lint` (0), backend / frontend тесты — зелёные.

### Этап 60 — Выкат в прод: проверки готовности + боевые Firebase-правила

**Ручные шаги на боевом сервере (выполняет человек).**

- [x] 60.1 `bash check-prod-readiness.sh` — все критические проверки пройдены
      (14 OK / 0 FAIL / 5 WARN; WARN — только напоминание про Firebase rules).
- [x] 60.2 Применить боевые правила Firestore: `firebase deploy --only firestore:rules` +
      убедиться в Firebase Console (project `rhythm-g2d7`), что Firestore закрыт
      (`allow read, write: if false`).
- [x] 60.3 Выяснено при деплое: **Firebase Storage в проекте не используется** (только
      Firestore + Auth — в коде нет `uploadBytes`/`getStorage`/`admin.storage()`, лишь поле
      `storageBucket` в стандартном web-конфиге). Деплой `firestore:rules,storage:rules` падает
      с «Firebase Storage has not been set up» (сервис Storage на проекте не включён), поэтому
      деплоятся только `firestore:rules`. `storage.rules` остаётся в репо для эмуляторов и на будущее.
- [x] 60.4 Обновлены `check-prod-readiness.sh` и `README.dev.md`: деплой правил — только
      `firebase deploy --only firestore:rules` + заметка, что Storage в прод не используется.
- [x] 60.5 `VERSION` → `2.59.0` + `ASSEMBLY_DATE` → `2026-09-19` в ДВУХ конфигах.
- [ ] 60.6 Выкатить код в прод (`./deploy.sh` на сервере), чтобы `VERSION 2.59.0` ушёл в прод
      (сейчас бэкенд и фронт в проде на 2.58.0, а в git — 2.59.0).

### Этап 61 — Правила оркестрации, typecheck-гейт и честные проверки форматирования

**Причина:** работа шла по свободному порядку — не было ролей, реестра живых задач и формы отчёта;
гейт `format:check` проверял весь репозиторий и был красным всегда, а `config.test.ts` падал в любой
день, кроме дня сборки, и обрывал всю цепочку фронтенд-тестов.

- [x] 61.1 `.clinerules/orchestrator.md` — режимы (стандартный / в бэклог / консультация), Шаг 0,
      5 ролей (планировщик → разработчик → тестировщик → ревьюер → финализатор), гейты, финализация
      с `VERSION` в двух конфигах, правило языка ответов и «где выполнять».
- [x] 61.2 `.clinerules/report.md` — скелет отчёта, 3 жёстких требования, механический гейт,
      самопроверка и примеры «плохо/хорошо».
- [x] 61.3 Скрипты: `.planning/scripts/report-gate.sh` (проверка отчёта грепами) и
      `format-changed.sh` (prettier только по изменённым относительно `HEAD` файлам).
- [x] 61.4 Реестры планирования: `.planning/plan-todo.md` (живые задачи), `.planning/SESSIONS.md`
      (история сессий одной записью), `.planning/archive/README.md` (правила архива),
      `.planning/current-task-plan.md` (план текущей сессии, шаг 4.0).
- [x] 61.5 Гейты: `npm run typecheck` (per-package `tsc --noEmit`: shared → backend → frontend),
      `format:check` → только изменённые файлы, `format:check:all` → полный прогон,
      добавлен `.prettierignore`, из lint-staged убран `.md`.
- [x] 61.6 `config.test.ts` переписан: вместо «`ASSEMBLY_DATE` = сегодня» — формат версии и даты,
      дата не в будущем, и сверка `VERSION` фронта с `packages/backend/src/app/config/index.ts`
      (защита от 409 `CheckVersionInterceptor`).
- [x] 61.7 `VERSION` → `2.60.0` + `ASSEMBLY_DATE` → `2026-11-28` в ДВУХ конфигах.
- [x] 61.8 Документация: `README.dev.md` (гейты и соглашения), `PLAN.md` (правила ведения плана),
      `.clinerules/test-policy.md` (команды гейтов, счётчики, тест конфига).
- [x] 61.9 Верификация: `typecheck` (0), `lint` (0), `format:check` (0); backend (181 suites /
      1179 тестов), frontend (460 suites / 3206 тестов) — зелёные. `config.test.ts`: 4 теста.

**Долг, зафиксированный этой сессией** (см. `.planning/plan-todo.md`): `format:check:all` красный
(~1485 файлов); фронтенд `npm test` обрывается на первом упавшем конфиге.

### Этап 62 — Профиль компании не сохранялся: конверт `companyData` в `POST /api/company/update`

**Причина (баг из прода):** владелец добавил ссылку на Google-таблицу в профиле компании
(Самваро, `info@samvaro.ru`) — `400 {"general":"invalid body required field"}`. Бэкенд читает
`body.companyData` (`updateCompanyModel` берёт `companyData.id`), а фронтенд после коммита
`6edf3b4` («полное удаление Redux») отправлял компанию плоским объектом. Обе стороны были
покрыты своими тестами, поэтому расхождение не ловилось.

- [x] 62.1 `shared/api/features/company/index.ts` — `updateCompany` отправляет `{ companyData }`
      (как в легаси-версии `patch(..., { companyData })` и в DTO `UpdateCompanyDto`).
- [x] 62.2 `shared/api/hooks/use-company-queries.ts` — `useUpdateCompanyMutation` отправляет тот же конверт.
- [x] 62.3 Тесты: `company.test.ts` и `use-company-queries.test.ts` ожидают конверт;
      добавлен контрактный `describe('контракт с бэкендом (POST /company/update)')` — читает
      `body.companyData` из `packages/backend/src/controllers/company/company.controller.ts`
      и `companyData` из `dto/index.ts` (по образцу `app/config/config.test.ts`).
- [x] 62.4 `README.dev.md` — раздел «Конверты тел запросов (важно)» под таблицей API-эндпоинтов.
- [x] 62.5 `VERSION` → `2.61.0` + `ASSEMBLY_DATE` → `2026-11-28` в ДВУХ конфигах.
- [x] 62.6 Верификация: `typecheck` (0), `lint` (0), `format:check` (0), frontend
      (460 suites / 3212 тестов) — зелёные.

### Этап 63 — Копирование шаблонов (примеров) в свой дашборд без прав на их редактирование

**Задача владельца:** «есть возможность копировать, но у пользователя, которому дан доступ к
редактированию, нет возможности копировать шаблоны, т.к. ему нельзя их редактировать — это могу только
я. Давай сделаем возможность копировать их, чтобы вставлять в свой дашборд, но без возможности
редактировать эти примеры».

**Причина:** бэкенд был прав — копирование в дашборд (`dashboard/view/createGroupItems`) требует
`assertCanEditDashboard`, а не прав на шаблоны; менять шаблоны может только владелец/привилегированные
(`assertCanEditTemplates`). Проблема была в UI: диалог «Шаблоны» одинаков для всех, поэтому сотрудник
видел редакторские кнопки (удаление шаблона/элемента, плашка несохранённых изменений) и не понимал,
что копирование ему разрешено.

- [x] 63.1 `entities/user/index.ts` — `Role` в публичном API сущности.
- [x] 63.2 Новый хук `entities/dashboard-templates/model/hooks/use-can-edit-templates`
      (`SUPER | DEV | OWNER`) — фронтовое зеркало `assertCanEditTemplates`, экспорт через
      `model/hooks/index.ts` и `entities/dashboard-templates/index.ts`.
- [x] 63.3 Self-guard `if (!canEditTemplates) return null`: `delete-btn`, `unsaved` (виджеты шаблонов),
      `features/dashboard-templates/ui/copy-to-template-btn`.
- [x] 63.4 Новая плашка `widgets/dashboard-templates/ui/configurator/read-only-note` — показывается
      в конфигураторе шаблонов без прав («примеры общие, менять их может только владелец…»).
- [x] 63.5 `add-to-dashboard-btn` — проверка `useAccess().isDashboardAccessEdit`: без права на
      редактирование дашборда предупреждение вместо «молчаливого» 403.
- [x] 63.6 `widgets/view-configurator/ui/control/movement-row` — `CopyToTemplatesBtn` только при
      `canEditTemplates`.
- [x] 63.7 Тесты: unit хука, `widgets/dashboard-templates/tests/dashboard-templates.test.tsx`
      (DeleteBtn у владельца есть / у сотрудника нет, CopyToTemplatesBtn не рендерится),
      новый `tests/add-to-dashboard-btn.test.tsx` (сотрудник копирует шаблон в свою компанию).
- [x] 63.8 Документация: `README.dev.md` («Права на шаблоны»), `.planning/codebase/DASHBOARD-ACCESS.md`
      (таблица прав + фронтовое зеркало + тесты).
- [x] 63.9 `VERSION` → `2.62.0` + `ASSEMBLY_DATE` → `2026-11-28` в ДВУХ конфигах.
- [x] 63.10 Верификация: `typecheck` (0), `lint` (0), `format:check` (0), frontend
      (463 suites / 3228 тестов) — зелёные.

### Этап 64 — Окно «Шаблоны» на новом клиенте: список не пустой

**Задача владельца:** «я под сотрудником с доступом к редактированию, захожу в Шаблоны — там пусто,
т.к. аккаунт новый. Перехожу в „Примеры дашбордов“, но это аккаунт korzan.va@mail.ru и доступ
к редактированию закрыт. А мне надо было скопировать шаблон из „Примеры дашбордов“».

**Причина:** шаблоны в БД есть и публичный API их отдаёт (проверено по прод-БД и
`/api/templates/getBunchesUpdated` + `/api/templates/getTemplates`); пусто было из-за фронтового
бага: `dialog.tsx` при открытии вызывал `setInitial(getInitialStateTemplates())`, а там
`opened: false` и `bunchesUpdated: undefined` — окно закрывалось сразу после открытия, а на клиенте
с пустым `LocalStorage` шаблоны не загружались (у владельца список брался из кеша LS).

- [x] 64.1 `widgets/dashboard-templates/ui/templates/dialog.tsx` — `setInitial` при открытии
      сохраняет `opened: true` и текущий `bunchesUpdated`; комментарий с причиной.
- [x] 64.2 Регрессионный тест `widgets/dashboard-templates/tests/templates-dialog-load.test.tsx`:
      пустой LS + мок API → окно не закрывается, шаблон грузится из БД и рендерится.
- [x] 64.3 Документация: `README.dev.md`, `.planning/codebase/DASHBOARD-ACCESS.md` — порядок
      загрузки шаблонов и правило «`setInitial` не затирает `opened`/`bunchesUpdated`».
- [x] 64.4 `VERSION` → `2.63.0` в ДВУХ конфигах, `ASSEMBLY_DATE` → `2026-11-28`.
- [x] 64.5 Верификация: `typecheck` (0), `lint` (0), `format:check` (0), frontend unit
      (250 suites / 1648 тестов) + шаблонные suites (8 / 66) — зелёные.

### Этап 65 — Копирование примера из «Примеров дашбордов» в свой дашборд

**Задача владельца:** «надо сделать чтобы любой у кого есть доступ на редактирование, мог
скопировать шаблон из „Примеры дашбордов“».

**Разбор:** копировать надо в **свою** компанию, а не в демо — бэкенд
(`POST /api/dashboard/view/createGroupItems` → `assertCanEditDashboard`) это уже разрешает любому
редактору дашборда. Значит, работа фронтовая: панель + кнопка на демо-дашборде и фильтр по праву
`'e'` на собственном дашборде. Права демо-компаний не расширяются — витрина остаётся read-only.

- [x] 65.1 `widgets/demo/model/constants/index.ts` — `DEMO_PAGES` + `DemoPageType` переехали из
      `pages/demo/model/constants` (нужны и витрине, и кнопке: `pages → widgets` разрешено);
      импорты в `pages/demo` обновлены, старый файл удалён.
- [x] 65.2 `widgets/demo/model/utils/is-demo-company-id` — `getDemoCompanyIds()` / `isDemoCompanyId()`
      из маршрутов `DEMO_PAGES` (единственный источник списка демо-компаний).
- [x] 65.3 `entities/dashboard-view/model/utils/get-copy-sheet-view-items` — весь лист (корни +
      вложения любой глубины) → новые `id`, `parentId` по карте, `sheetId` = целевой, `bunchId`
      пустой, `createdAt/lastChange` от пользователя; экспорт из `entities/dashboard-view`.
- [x] 65.4 `entities/company/model/hooks/use-access` — флаг `isOwnDashboardAccessEdit` (`'e'` на
      `NO_SHEET_ID` своей `company`).
- [x] 65.5 `widgets/demo/copy-example-btn` — пояснение + кнопка «Скопировать в мой дашборд»:
      loading/disabled, пачки по `MAX_COUNT_BUNCH_VIEWITEMS` последовательно, успех + ссылка
      «Открыть мой дашборд», warning при ошибке API, пояснение без права, ничего для гостя.
- [x] 65.6 `pages/dashboard/ui/body/index.tsx` — рендер `<CopyExampleBtn />` над контентом дашборда.
- [x] 65.7 Тесты: util копирования листа, виджет копирования, `isDemoCompanyId`, обновлён мок
      `shared/api/hooks` в smoke-тесте страницы дашборда.
- [x] 65.8 Документация: `README.dev.md` («Копирование примера из „Примеров дашбордов“»),
      `.planning/codebase/DASHBOARD-ACCESS.md` (флаг `isOwnDashboardAccessEdit` + новый раздел).
- [x] 65.9 `VERSION` → `2.64.0` в ДВУХ конфигах, `ASSEMBLY_DATE` → `2026-11-28`.
- [x] 65.10 Верификация: `typecheck` 0, `lint` 0, `format:check` 0, frontend
      (469 suites / 3250 тестов) — зелёные.

---

### Этап 66 — Все коды статистик из Google-таблицы видны в «Общих настройках»

**Задача владельца:** «не могу найти причину, по которой не все коды статистик (которые есть в
таблице во вкладке „Statistics“) отображаются при выборе кода в приложении в режиме редактирования
в „Общие настройки“».

**Разбор:** список кодов строится из `startEntities`, а он — из `getEntities`
(`features/dashboard-data/.../transform-gs-data`), где колонка принималась только при
`#periodType === B1 вкладки`. В реальной таблице **7 из 70 кодов** имеют пустой `#periodType`
(`4-1-1`, `4-1-1-C`, `4-1-2`, `4-1-2-C`, `5-1`, `6-5-C`, `6-7-C`) — они не попадали ни в одну
вкладку и пропадали из выбора (63 из 70). Дополнительно: сравнение типов было строгим
(`Month`/` month ` выпадали), `SelectKod` «замораживал» список через `useState(kods)`, а поиск шёл
только по названию.

- [x] 66.1 `transform-gs-data` — `toStr`/`normalizePeriodType`; пустой `#periodType` относится
      к типу вкладки; `#kod`/`#title` приводятся к строке с обрезкой; `dataRow` через `Number`;
      код, объявленный на нескольких вкладках, берётся с первой.
- [x] 66.2 `entities/dashboard-data/utils/filter-kods-by-search` — поиск по коду и названию
      (регистр и пробелы не важны), экспорт через `utils` и `entities/dashboard-data`.
- [x] 66.3 `SelectKod` — список через `useMemo` от актуальных `kods` (без «замороженного»
      `useState`), поиск через `filterKodsBySearch`.
- [x] 66.4 Тесты: `transform-gs-data` (+4 кейса: пустой/«грязный» `#periodType`, дубль кода на двух
      вкладках, числовой код), `filter-kods-by-search` (5 кейсов), smoke `SelectKod` (6 кейсов:
      все коды, догрузка после монтирования, поиск по коду/названию, сброс поиска, `fromGlobalKod`).
- [x] 66.5 Документация: `README.dev.md` → «Формат Google-таблицы (данные дашборда)».
- [x] 66.6 Проверка на реальном ответе скрипта: старая логика — 63 кода, новая — 70, ничего
      не потеряно.
- [x] 66.7 `VERSION` → `2.65.0` в ДВУХ конфигах, `ASSEMBLY_DATE` → `2026-12-12`.
- [x] 66.8 Верификация: `typecheck` 0, `lint` 0, `format:check` 0, frontend
      (472 suites / 3274 теста) — зелёные.

---

### Этап 67 — Потеря сессии (401): сообщение и возврат на `/login`

**Задача владельца:** при потере сессии (API вернул 401) пользователь должен сразу увидеть
сообщение о том, что сессия истекла, а не продолжать работу на «пустом» экране; после повторного
входа — вернуться туда, где он работал.

- [x] 67.1 `entities/ui`: `MessageCode` (`SESSION_EXPIRED`), `Message.timeout?: number | null`
      (`null` — без автозакрытия), `Message.code`; сеттеры `set*Message` принимают второй аргумент
      `timeout`; barrel экспортирует `MessageType`/`MessageCode` значениями, `Message` — типом.
- [x] 67.2 `widgets/message-bar`: `lib/get-auto-hide-duration` (`null → null`, иначе
      `timeout || cfg.DEFAULT_MESSAGE_TIMEOUT`), виджет больше не импортирует `app/config`.
- [x] 67.3 `shared/api/api.ts`: `setUnauthorizedHandler(handler | null): () => void` + ветка
      `status === 401` в интерсепторе ответа (зависимость `shared → entities/app` не появилась).
- [x] 67.4 `app/providers/session-expired`: `handleSessionExpired` (no-op для гостя, иначе
      `clearUser` + `setCompany({})` + warning с `timeout: null` и кодом + `replacePath` +
      `navigate('/login', { replace: true })`), `SessionExpiredHandler` (регистрация обработчика,
      снятие сообщения при `auth === true`), монтирование в `app/index.tsx`.
- [x] 67.5 Тесты: `store.spec.ts` (+5), `get-auto-hide-duration` (4), `api.test.ts`
      (describe «обработка 401», +5), `handle-session-expired` (4), `session-expired-handler` (5).
- [x] 67.6 Документация: `README.dev.md` → «Потеря сессии (401): сообщение и переход на `/login`»;
      `.clinerules/test-policy.md` (счётчики).
- [x] 67.7 `VERSION` → `2.66.0` в ДВУХ конфигах, `ASSEMBLY_DATE` → `2026-12-14`.
- [x] 67.8 Верификация: `typecheck` 0, `lint` 0, `format:check` 0, frontend
      (476 suites / 3305 тестов) — зелёные.

---

### Этап 68 — Горизонтальная прокрутка в конфигураторе (вкладка Settings графика)

**Задача владельца:** в панели настроек элемента дашборда (конфигураторе) появился горизонтальный
скролл ~5px — заметнее всего на вкладке Settings у графика. Прокрутки быть не должно.

**Разбор:** `InputByScheme` рисует иконку очистки (`ClearIcon`) абсолютно на `right: -16px` от поля.
Контейнеры конфигуратора (`ConfiguratorSubHeader`, `ConfiguratorSubBoxWrapper`) резервируют эти 16px
через `pr: 2`, а блоки уровня графика (Chart label / Position, Tension, Cutout) лежали прямо в
панели вкладки — иконка выходила за край контента: `scrollWidth` вкладки Settings был на 16px больше
`clientWidth` (на экране — прокрутка ~5px после учёта скроллбара).

- [x] 68.1 `widgets/view-configurator/ui/settings/settings-chart/index.tsx` — `ChartLegends`,
      `ViewItemChartTension`, `ChartCutout` обёрнуты в `Box` с `{ ...f('c'), width: '100%', pr: 2 }`
      (как `ConfiguratorSubHeader`); строки выровнены по правому краю с полями выше.
- [x] 68.2 E2E-регресс `e2e/admin/dashboard.spec.ts` — «Во вкладках конфигуратора графика нет
      горизонтальной прокрутки»: моки `getAuth` (`bunchesUpdated`), `dashboard/bunch/get`,
      `templates/getBunchesUpdated`, элемент-график, режим редактирования, вкладки Control / Styles /
      Settings — `scrollWidth - clientWidth === 0`. Проверено: без фикса падает (Settings: 16px).
- [x] 68.3 Документация: `README.dev.md` → «Иконка очистки поля вынесена за инпут» (соглашения
      фронтенда) и «Элемент дашборда в E2E» (моки `bunchesUpdated` / `bunch/get`, кнопка режима
      редактирования); `.clinerules/test-policy.md` (счётчики E2E: 22 → 23 теста).
- [x] 68.4 `VERSION` → `2.67.0` в ДВУХ конфигах, `ASSEMBLY_DATE` → `2026-12-14`.
- [x] 68.5 Верификация: `typecheck` 0, `lint` 0, `format:check` 0, `jest.config-widgets`
      (22 suites / 126 тестов), `playwright --project=admin` (3/3) — зелёные.

---

### Этап 69 — Шрифт и размер шрифта для чипа (ChipType) в конфигураторе

**Задача владельца:** добавить возможность менять шрифт и размер шрифта у элемента-чипа
(`ChipType`) в режиме редактирования (конфигуратор элемента, вкладка Styles, блок «Текст»).

- [x] 69.1 `entities/dashboard-view/consts/styles.ts` — `arrayFontFamilies` (шрифты из `@font-face`
      в `app/styles/index.scss` + системные), экспорт из `entities/dashboard-view`.
- [x] 69.2 `ChipContainer` (`entities/dashboard-view/ui/chip/ui/chip-container`): `SxChipContainer`
      принимает `fontSize` / `fontFamily`; базовый размер по-прежнему `0.75rem`, `fontFamily`
      без значения не передаётся; `utils/get-chip-min-height` — минимальная высота чипа
      `fontSize * 1.25` (12px → 15px).
- [x] 69.3 `widgets/dashboard-render/render-item-by-type/chip` — прокидывает `styles.fontSize` и
      `styles.fontFamily` (через `stylesToSx`) в `ChipContainer`.
- [x] 69.4 Конфигуратор: `ui/styles/text/font-family-row` (выбор шрифта по схеме `styles.fontFamily`),
      `ui/styles/chip-text` (блок «Текст» для чипа: шрифт + размер), подключён в
      `ui/styles/index.tsx` для `selectedItem.type === 'chip'`; в `ui/styles/text/index.tsx`
      заглушка `font-family` заменена на `FontFamilyRow`.
- [x] 69.5 Бэкенд: `models/dashboard-view/types/item-styles.ts` и `dto/view-item.dto.ts` —
      `fontFamily?: string`, `fontSize?: number | string`.
- [x] 69.6 Тесты: `get-chip-min-height` (6), `ChipContainer` (4), `ItemChip` (3),
      `ChipTextBox` + `ViewItemStylesConfigurator` (6).
- [x] 69.7 Документация: `README.dev.md` → «Типографика чипа»; `.clinerules/test-policy.md`
      (счётчики фронтенда).
- [x] 69.8 `VERSION` → `2.68.0` в ДВУХ конфигах, `ASSEMBLY_DATE` → `2026-12-14`.
- [x] 69.9 Верификация: `typecheck` 0, `lint` 0, `format:check` 0, frontend
      (481 suites / 3330 тестов), backend (dashboard: 8 suites / 22 теста) — зелёные.

---

---

### Этап 70 — Бейдж «есть несохранённые изменения» после копирования из Демо и правки размеров

**Задача владельца:** скопировал элемент (график) из Демо в свой дашборд, подвинул, изменил ширину
на `100%` и высоту — бейдж «есть несохранённые изменения» не появился, после перезагрузки правки
пропали.

**Разбор:** экшены стора `entities/dashboard-view/model/store.ts` (`changeOneStyleField`,
`changeOneSettingsField`, `changeOneChartsItem`, `changeOneDatasetsItem`) меняли `styles`/`settings`
элемента **на месте**. `newStoredViewItem` (эталон для сравнения) — ссылка на тот же объект элемента,
поэтому `getChanges(newStoredViewItem, entities[selectedId])` возвращал `{}`: бейдж не загорался,
`serviceUpdateViewItems` не вызывался, правки не уходили на сервер.

- [x] 70.1 `entities/dashboard-view/model/store.ts` — все `changeOne*` (`styles`, `settings`,
      `charts`, `datasets`) и `setSelectedStyles` обновляют `entities` иммутабельно (новые объекты
      через spread); эталон `newStoredViewItem` намеренно остаётся ссылкой на исходный элемент.
- [x] 70.2 `entities/dashboard-view/model/store.test.ts` — блок «изменения элемента видны в
      getChanges» (7 тестов): пустой diff сразу после выбора; `changeOneStyleField` (width, затем
      height — сценарий владельца), `setSelectedStyles`, `changeOneSettingsField`, `changeOneChartsItem`,
      `changeOneDatasetsItem` дают непустой diff; эталон не мутирован.
- [x] 70.3 Документация: `README.dev.md` → «Несохранённые изменения view: `entities` обновляются
      только иммутабельно» (соглашения фронтенда).
- [x] 70.4 `VERSION` → `2.69.0` в ДВУХ конфигах, `ASSEMBLY_DATE` → `2026-12-14`.
- [x] 70.5 Верификация: `typecheck` 0, `lint` 0, `format:check` 0, frontend (все конфиги) — зелёные.

---

### Этап 71 — Чекбокс «Не показывать label» для линии тренда в конфигураторе графика

**Задача владельца:** в настройках графика (конфигуратор → вкладка Settings → блок «Линия тренда»)
добавить чекбокс «Не показывать label», чтобы подпись линии тренда не показывалась в легенде
(«в списке всех, которые показываются»).

**Допущения:** флаг хранится в `settings.charts[i].trendDataSets.hideLabel`; касается только линии
тренда; фильтр легенды (`plugins.legend.labels.filter`) строится в коде — функцию нельзя сохранить
в Firestore; по умолчанию (флага нет) метка тренда показывается, как раньше.

- [x] 71.1 Типы: `entities/charts/types/chart-config.ts` — `ChartConfigDatasets.hideLabel`,
      `ChartConfigTrendDatasets.hideLabel`, `ChartConfigOptions.plugins.legend.labels.filter`;
      бэкенд — `models/dashboard-view/types/charts.ts` + `dto/view-item.dto.ts` (`hideLabel?`).
- [x] 71.2 Рендер: `get-data` и `get-template-data` переносят `trendDataSets.hideLabel` в dataset
      тренда (`hideLabel`).
- [x] 71.3 Опции: `chartjs/lib/get-options/get-legend-filter` (фильтр скрывает метку datasets с
      `hideLabel`) подключён в `getLineOptions` и `getBarOptions`.
- [x] 71.4 Конфигуратор: `chart-settings/trend/hide-label` (`RowFlagByScheme`, «Hide label») в
      `chart-list/index.tsx` под заголовком «Линия тренда».
- [x] 71.5 Тесты: `get-legend-filter` (4), `get-options` (4), конфигуратор `trend-hide-label` (3).
      Фронтенд: 486 suites / 3363 теста (unit 265/1735, entities 56/439, features 17/55,
      shared 124/1000, widgets 24/134); бэкенд: 181 suite / 1179 тестов.
- [x] 71.6 Документация: `README.dev.md` → «Легенда графика и «Не показывать label» линии тренда»;
      `.clinerules/test-policy.md` (счётчики фронтенда); `PLAN.md` этап 71; `SESSIONS.md`.
- [x] 71.7 `VERSION` → `2.70.0` в ДВУХ конфигах, `ASSEMBLY_DATE` → `2026-12-18`.
- [x] 71.8 Верификация: `typecheck` 0, `lint` 0, `format:check` 0; frontend (все 5 конфигов) и
      backend (181/1179) — зелёные.

---

### Этап 72 — «Сессия истекла» после холодного старта с протухшей cookie

**Задача владельца:** зашёл на `/osqgNlwk1qf0lyswtMq6/dashboard`, где раньше был залогинен, —
данных нет, и система **не сообщила**, что сессия закончилась и нужно переподключиться
(«в том числе если долго не входил»).

**Причина:** cookie сессии Firebase живёт 1 день (`cfg.SESSION_EXP`), поэтому холодный старт идёт
с протухшей cookie → `getAuth` 401 → `handleSessionExpired` выходил по `auth === false` (как для
гостя) → `failGetAuth` клал 401 в `userErrors` → `pages/company/ui/index.tsx` выходил по
`isNotEmpty(userErrors) && !isDashboardAccessView` → `CompanyPage` возвращал `null` (пустой экран).

**Допущения:** публичные маршруты (`/login`, `/signup`, `/policy`, `/demo`) на 401 молчат;
публичные дашборды (`company.dashboardPublicAccess`) для гостя работают как раньше.

- [x] 72.1 Метка активной сессии в LS: `setSessionActive / getSessionActive / clearSessionActive`
      (`shared/lib/local-storage/model/helpers.ts`), сохраняется при очистке LS по квоте и в
      `LS.clearStorage()`; фолбэк-миграция по `userState-<companyId>` с `auth: true`.
- [x] 72.2 Метка ставится при входе/восстановлении сессии (`entities/user`: `setUser`,
      `finishGetAuth`) и снимается при осознанном выходе (`features/user`: `serviceLogout`).
- [x] 72.3 `handleSessionExpired`: реакция при `auth === true` **или** `LS.getSessionActive()`
      на непубличном маршруте (`isPublicPath`), сообщение + `/login` + `replacePath`.
- [x] 72.4 Тесты: `handle-session-expired.test.ts` (8), `session-expired-handler.test.tsx` (6),
      `entities/user/model/store.test.ts` (14), `features/user/model/store.test.ts` (5),
      `shared/lib/local-storage/model/helpers.test.ts` (6 — новый).
      Фронтенд: 488 suites / 3388 тестов (unit 266/1750, entities 56/441, features 17/57,
      shared 125/1006, widgets 24/134); бэкенд: 181 suite / 1179 тестов.
- [x] 72.5 Документация: `README.dev.md` → «Потеря сессии (401): сообщение и переход на `/login`»
      (правила реакции + метка `sessionActive`); `.clinerules/test-policy.md` (счётчики);
      `PLAN.md` этап 72; `SESSIONS.md`.
- [x] 72.6 `VERSION` → `2.71.0` в ДВУХ конфигах, `ASSEMBLY_DATE` → `2026-12-25`.
- [x] 72.7 Верификация: `typecheck` 0, `lint` 0, `format:check` 0; frontend (все 5 конфигов) —
      зелёные.

---

### Этап 73 — Настройки точки у линейного графика в смешанном элементе (`bar` + `line`)

**Задача владельца:** в одном элементе два графика — «График 1» столбцы (недельный), «График 2»
линия (месячный). В настройках «График 2» нет полей «Point radius» и «Point radius background»,
хотя на графике точки рисуются — чёрные и крупные. Вопрос: ошибка или так задумано.

**Причина:** в `widgets/view-configurator/ui/settings/settings-chart/chart-list/index.tsx` блок
«Точки» и индивидуальный `Tension` проверялись как `isLine(selectedItem)` **без индекса**, а
`isLine` по умолчанию смотрит нулевой график элемента → при `charts[0] = bar` настройки точки
скрывались у всех графиков. Точки на графике видны, потому что рендер
(`chartjs/lib/get-data`) подставляет дефолты `pointRadius: fixPointRadius(dates)` (для 12 месяцев —
4) и `pointBackgroundColor: 'rgb(1, 1, 1)'`, пока настройка не сохранена.

**Допущения:** глобальный (элементный) `Tension` показываем, если в `charts` есть хотя бы один
`line`; `isPie(selectedItem)` остаётся по нулевому графику (смешанные `pie + line` не
поддерживаются рендером); дефолтный цвет точки не меняем.

- [x] 73.1 `chart-list/index.tsx`: `isLine(selectedItem)` → `isLine(selectedItem, index)` в блоке
      «Точки» (Point radius + Point radius background) и у индивидуального `ViewItemChartTension`.
- [x] 73.2 `entities/charts`: новый `isAnyLine(selectedItem)` (есть хотя бы один `line` в `charts`),
      экспорт через `model/utils/index.ts` и `entities/charts/index.ts`; в
      `settings-chart/index.tsx` глобальный `ViewItemChartTension` показывается по `isAnyLine`.
- [x] 73.3 Тесты: новый `widgets/view-configurator/tests/chart-settings-per-index.test.tsx` (7) —
      `[bar, line]`: у «График 1» настроек точки нет, у «График 2» есть; индивидуальный и общий
      `Tension`; ввод радиуса и выбор цвета пишутся в `settings.charts[1].datasets`; `[line, bar]` —
      блок «Точки» только у первого. Плюс `isAnyLine` в
      `entities/charts/model/utils/is-line/tests/is-line.test.ts` (6).
      Фронтенд: 489 suites / 3407 тестов (unit 267/1763, entities 56/447, features 17/57,
      shared 125/1006, widgets 24/134); бэкенд: 181 suite / 1179 тестов.
- [x] 73.4 Документация: `README.dev.md` → «Настройки графика в конфигураторе — по индексу графика»;
      `.clinerules/test-policy.md` (счётчики); `PLAN.md` этап 73; `SESSIONS.md`; план сессии в
      `.planning/archive/current-task-plan-sessions-73.md`.
- [x] 73.5 `VERSION` → `2.72.0` в ДВУХ конфигах, `ASSEMBLY_DATE` → `2026-12-26`.
- [x] 73.6 Верификация: `typecheck` 0, `lint` 0, `format:check` 0; frontend (все 5 конфигов) —
      зелёные.

---

### Этап 74 — Пропавшие графики после деплоя: серверная метка версии bunch и кэш при удалении

**Задача владельца:** после выката в прод обновил страницу — исчезли графики, созданные 25–26.12.
Просьба починить причину (диагноз дан в консультации).

**Причина (две):**
1. Метку версии bunch в `companies/{id}.bunchesUpdated` сервер сохранял **из тела запроса**
   (клиентское `Date.now()`), то есть ровно то же число, что клиент писал в свой кэш
   (`viewBunchesUpdated-<companyId>` в IndexedDB). Условие «сервер новее кэша»
   (`getBunchesToUpdate`) не срабатывало никогда → неполный кэш считался свежим и не
   перезапрашивался. Данные в Firestore были целы (329 элементов, 4 bunch).
2. При удалении элемента кэш bunches перезаписывался набором из стора
   (`getBunchesFromViewItems(Object.values(entities))`) — элементы, которых в сторе в этот момент
   не было, пропадали из кэша, а после перезагрузки и с дашборда.

**Допущения:** `lastChange.date` в `update` остаётся на клиентском времени (как было); ответ
`delete` расширен полем `bunchUpdatedMs` обратносовместимо (старые клиенты поле игнорируют);
метки в Firestore владельца «подтолкнуты» вручную в этой же сессии (данные не менялись).

- [x] 74.1 Бэкенд: `create-group-items`, `update`, `delete-group` сервисы пишут в
      `companies/{id}.bunchesUpdated` серверное `Date.now()` и возвращают его в ответе
      (`bunchUpdatedMs`); `deleteViewItemModel` и `DashboardController.viewDelete` отдают
      `{ bunchUpdatedMs }` (было `{}`).
- [x] 74.2 Фронт: новая утилита `entities/dashboard-view/model/utils/remove-view-items-from-bunches`
      (удаляет только удалённые элементы; опустевший bunch убирается целиком); в
      `store.saveDeleteViewItem` и `useDeleteViewItemMutation.onSuccess` кэш больше не
      перезаписывается набором из entities.
- [x] 74.3 Фронт: `store.saveUpdateViewItems`, `store.saveDeleteViewItem`,
      `useUpdateViewItemsMutation`, `useDeleteViewItemMutation` пишут в `viewBunchesUpdated`
      серверную метку из ответа (`bunchUpdatedMs`), клиентская — fallback.
- [x] 74.4 Тесты: `create-group-items.test.ts`, `update.test.ts`, `delete-group.test.ts`,
      `dashboard.controller.spec.ts` (серверная метка); новый
      `remove-view-items-from-bunches.test.ts` (6); `store.test.ts` (3 — кэш и метка);
      `use-dashboard-view-queries.test.ts` (3 — метка из ответа, fallback, кэш при удалении).
      Фронтенд: 491 suite / 3431 тест (unit 268/1775, entities 57/456, features 17/57,
      shared 125/1009, widgets 24/134); бэкенд: 181 suite / 1179 тестов.
- [x] 74.5 Документация: `README.dev.md` → «Версии bunch дашборда и клиентский кэш
      (`viewBunchesUpdated`)»; `.clinerules/test-policy.md` (счётчики); `PLAN.md` этап 74;
      `SESSIONS.md`; план сессии в `.planning/archive/current-task-plan-sessions-74.md`.
- [x] 74.6 `VERSION` → `2.73.0` в ДВУХ конфигах, `ASSEMBLY_DATE` → `2026-12-26`.
- [x] 74.7 Верификация: `typecheck` 0, `lint` 0, `format:check` 0; backend (3 конфига) и
      frontend (5 конфигов) — зелёные.

---

### Этап 75 — Поиск кода в конфигураторе вводит только один символ

**Задача владельца:** в конфигураторе (режим редактирования) в выпадающем списке выбора кода
в поле поиска вводится только первый символ — набрать код целиком нельзя.

**Причина (две, обе внутри MUI-меню):**
1. `MenuList` перехватывает одиночные печатные символы своим typeahead-поиском по пунктам списка
   (`preventDefault`) — символ не доходит до поля поиска.
2. `Menu.autoFocus` (через `FocusTrap`) при открытии уводит фокус из поля поиска на корень меню /
   первый пункт списка.

**Допущения:** клавиатурная навигация меню сохраняется (`Escape` закрывает меню, `ArrowDown` / `Tab`
переводят фокус на пункты); селекты без поля поиска работают как раньше (MUI-дефолт `autoFocus`).

- [x] 75.1 `shared/ui/configurators-components/select/index.tsx`: `MenuProps={SearchBox ?
      { autoFocus: false } : undefined}`; поле поиска обёрнуто в `Box` с ref-callback (фокус в
      `input` в момент монтирования меню — в `useEffect` содержимое меню ещё не смонтировано) и
      `onKeyDown`, гасящим `stopPropagation` только для печатных одиночных символов без
      `ctrl/meta/alt`.
- [x] 75.2 Тесты: новый `shared/ui/configurators-components/select/tests/select-value-search.test.tsx`
      (4 — фокус в поиске, многосимвольный ввод доходит до `onSearch`, стрелки/`Escape` работают);
      новый `widgets/view-configurator/tests/select-kod-search.test.tsx` (5 — связка `SelectKod`:
      фокус, многосимвольный ввод, поиск по названию, `ArrowDown`, `Escape` закрывает меню).
      Проверено, что без фикса тесты падают (4 из 9). Фронтенд: 493 suite / 3440 тестов
      (unit 270/1784, entities 57/456, features 17/57, shared 125/1009, widgets 24/134).
- [x] 75.3 Документация: `README.dev.md` → «Селект с полем поиска внутри меню (`SelectValue` +
      `SearchBox`)»; `.clinerules/test-policy.md` (счётчики); `PLAN.md` этап 75; `SESSIONS.md`;
      план сессии в `.planning/archive/current-task-plan-sessions-75.md`.
- [x] 75.4 `VERSION` → `2.74.0` в ДВУХ конфигах, `ASSEMBLY_DATE` → `2026-12-26`.
- [x] 75.5 Верификация: `typecheck` 0, `lint` 0, `format:check` 0; frontend (все 5 конфигов) —
      зелёные.

---

### Этап 78 — Приглашённый редактор дашборда может менять «Настройку доступа»

**Задача владельца:** приглашённый редактор дашборда (`korzan.va@mail.ru`) открывает диалог
«Доступ», но не может добавить/удалить участника и переключить «Публичный доступ к просмотру» на
`/jOiXJDIY0nJeiIuBMtI4` — 403, причём ошибка нигде не показывалась.

**Причина:** `POST /api/company/update` всегда требовал `assertCanEditCompany` (владелец или
привилегированная роль), хотя UI диалог показывал по праву редактирования дашборда; плюс
`updateCompany` читал из тела ошибки только `errors` (формат AJV) и терял `general` от NestJS,
а `Actions` при непустых ошибках вообще не рендерился — кнопка «Сохранить» исчезала.

- [x] 78.1 Бэкенд: `COMPANY_DASHBOARD_ACCESS_FIELDS` + `isDashboardAccessOnlyUpdate` в
      `models/company/utils/filter-company-data` (реэкспорт из `utils`); `handlers/update` фильтрует
      поля, затем выбирает проверку: только доступ (`id` + `dashboardMembers` /
      `dashboardPublicAccess`) → `assertCanEditDashboard`, иначе `assertCanEditCompany`.
- [x] 78.2 Тесты бэкенда: новый `handlers/update/tests/update.test.ts` (11 — владелец, редактор,
      viewer, посторонний, смешанный запрос, mass-assignment, запрос без `id`) + 6 кейсов
      `isDashboardAccessOnlyUpdate` в `utils/tests/filter-company-data.test.ts`.
- [x] 78.3 Фронтенд: `shared/lib/errors/get-response-errors` (`getResponseErrors`,
      `getResponseErrorMessage` — понимают `errors` и `general`), подключён в
      `shared/api/features/company` и `shared/api/hooks/use-company-queries`; `Actions` не исчезает
      при ошибке и ловит reject; `PublicAccess` и `DeleteMemberIconContainer` показывают текст
      отказа через `useUI().setWarningMessage` и блокируются на время запроса.
- [x] 78.4 Тесты фронтенда: `public-access.test.tsx` (4), `actions.test.tsx` (4),
      `delete-member-icon-container.test.tsx` (+2 — 403 и disabled), `get-response-errors.test.ts` (8).
      Итог: бэкенд 182/1196, фронтенд 500/3488 (unit 275/1814, entities 58/466, features 17/57,
      shared 126/1017, widgets 24/134).
- [x] 78.5 Документация: `README.dev.md` → «Права на `POST /api/company/update`: доступ к дашборду
      ≠ профиль компании»; `.planning/codebase/DASHBOARD-ACCESS.md` → «Диалог „Доступ“»;
      `.clinerules/test-policy.md` (счётчики); `PLAN.md` этап 78; `SESSIONS.md`; план сессии в
      `.planning/archive/current-task-plan-sessions-78.md`.
- [x] 78.6 `VERSION` → `2.77.0` в ДВУХ конфигах, `ASSEMBLY_DATE` → `2026-12-28`.
- [x] 78.7 Верификация: `typecheck` 0, `lint` 0, `format:check` 0; бэкенд полностью зелёный,
      фронтенд (все 5 конфигов) — зелёный.

---

### Этап 77 — Пропажа карточек из-за неполного локального кэша больше не повторяется

**Задача владельца:** сделать так, чтобы пропажа элемента с дашборда из-за рассинхрона
клиентского кэша (инцидент 26.12.2026: «Кол-во подписчиков в МАХ» — данные в БД целы, на экране
карточки нет) не повторялась.

**Причина (клиент):** `writeViewItemsToCache` дописывал в `bunches-<companyId>` частичные
элементы из `update` (`{ id, bunchId, parentId, order }` без `type/styles/settings`) и ставил
группе серверную метку версии — группа считалась свежей и больше не запрашивалась. Метка
совпадала с серверной, поэтому «сервер новее кэша» не срабатывало. `getBunchesForLoad` при этом
считал группу полной, если в ней есть хоть один элемент.

- [x] 77.1 `entities/dashboard-view/model/utils/write-view-items-to-cache.ts`: в `bunches`
      пишутся только безопасные элементы (есть в кэше → merge частичных полей; или полный, с
      `type` → созданные); для группы с огрызком метка версии **снимается** из
      `viewBunchesUpdated` → `getBunchesToUpdate` вернёт её с сервера при следующей загрузке.
- [x] 77.2 `entities/dashboard-view/model/utils/get-bunches-for-load/index.ts`: группа считается
      неполной, если в её кэше остался элемент без `type` (авто-лечение уже испорченных кэшей,
      без ♻ и ручной чистки IndexedDB).
- [x] 77.3 Тесты: новый `model/utils/tests/write-view-items-to-cache.test.ts` (5),
      `get-bunches-for-load.test.ts` (+2 кейса, фикстуры с `type`), обновлены фикстуры
      `store.test.ts` и `use-dashboard-view-queries.test.ts` (частичные элементы → полные).
      Фронтенд: 496 suite / 3462 теста (unit 272/1796, entities 58/466, features 17/57,
      shared 125/1009, widgets 24/134); бэкенд не менялся (181/1179).
- [x] 77.4 Документация: `README.dev.md` → «Версии bunch дашборда и клиентский кэш» (пункт про
      огрызки и самолечение); `.clinerules/test-policy.md` (счётчики); `PLAN.md` этап 77;
      `SESSIONS.md`; план сессии в `.planning/archive/current-task-plan-sessions-77.md`.
- [x] 77.5 `VERSION` → `2.76.0` в ДВУХ конфигах, `ASSEMBLY_DATE` → `2026-12-26`.
- [x] 77.6 Верификация: `typecheck` 0, `lint` 0, `format:check` 0; frontend (все 5 конфигов) —
      зелёные.

---

### Этап 76 — Элемент пропадал после «Создать новый Box и перенести в него этот элемент»

**Задача владельца:** в конфигураторе (режим редактирования) `digitIndicator` исчезал с дашборда
после действия «Создать новый Box и перенести в него этот элемент» — до перезагрузки страницы.

**Причина (клиент):** `useDashboardViewStore.createGroupViewItems` дожидался ответа API, но
выбрасывал результат — созданные элементы не писались ни в `entities`, ни в кэш LS. Новый Box
на клиенте не существовал, перенесённый элемент получал `parentId` на несуществующего родителя
и не рендерился. Бэкенд и прод-БД проверены — данные целы.

- [x] 76.1 `entities/dashboard-view/model/store.ts`: `createGroupViewItems(data: CreateGroupViewItems)`
      → `Promise<boolean>`; при успехе созданные элементы пишутся в `entities` и в кэш LS
      (`updateBunches` + `getBunchesTimestamps`), метка версии bunch — серверная из ответа
      (`bunchUpdatedMs`), клиентская — fallback; при ошибке `false` и ничего не тронуто.
      Запись в кэш вынесена в `model/utils/write-view-items-to-cache` (её же используют
      `saveUpdateViewItems` и TanStack-хуки) — `store.ts` остался в лимите 500 строк (499).
- [x] 76.2 `features/dashboard-view/model/hooks/use-dashboard-view-services/index.ts` — сервис
      возвращает `Promise<boolean>` (снят `as any`).
- [x] 76.3 `features/.../control/move-to-new-item/ui/index.tsx` — `handleClick` стал `async`:
      ждёт создания Box и прерывает перенос, если Box не создан.
- [x] 76.4 `shared/api/hooks/use-dashboard-view-queries.ts` — `useCreateGroupViewItemsMutation`
      возвращает `{ bunchUpdatedMs }` и в `onSuccess` пишет созданное в кэш и `entities`
      (хук и стор ведут себя одинаково).
- [x] 76.5 Тесты: `store.test.ts` (раздел 23 — 3), `use-dashboard-view-queries.test.ts` (ожидания
      `onSuccess`), новый `move-to-new-item.test.tsx` (2). Фронтенд: 494 suite / 3448 тестов
      (unit 271/1789, entities 57/459, features 17/57, shared 125/1009, widgets 24/134).
- [x] 76.6 Документация: `README.dev.md` → «Версии bunch дашборда и клиентский кэш»; `.clinerules/
      test-policy.md` (счётчики); `PLAN.md` этап 76; `SESSIONS.md`; план сессии в
      `.planning/archive/current-task-plan-sessions-76.md`.
- [x] 76.7 `VERSION` → `2.75.0` в ДВУХ конфигах, `ASSEMBLY_DATE` → `2026-12-26`.
- [x] 76.8 Верификация: `typecheck` 0, `lint` 0, `format:check` 0; frontend (все 5 конфигов) —
      зелёные.

---

## Правила ведения плана

1. В конце каждой сессии: отметить выполненное `[x]`, обновить `.planning/prompt-for-next.md` (контекст, следующие шаги, коммит), дописать запись в `.planning/SESSIONS.md`, закрыть/завести пункты в `.planning/plan-todo.md`; при изменении кода — поднять `VERSION` в двух файлах синхронно.
2. В начале каждой сессии: прочитать `.planning/prompt-for-next.md`, `PLAN.md` и `.planning/plan-todo.md`.
3. Задача считается завершённой, когда проходят все гейты: `npm run typecheck` (0 ошибок), `npm run lint` (0 warnings), `npm run format:check` (только изменённые файлы) и тесты затронутых пакетов — `npm run test -w packages/backend` и/или `npm run test -w packages/frontend`.
4. Порядок ролей, гейтов и финализации описан в `.clinerules/orchestrator.md`; форма отчёта владельцу — `.clinerules/report.md`. Этот файл фиксирует **что** делается (этапы и статусы), правила — **как**.
