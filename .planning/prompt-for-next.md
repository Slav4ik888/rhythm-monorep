# Контекст для следующей сессии

## Дата

28.11.2026 (сессия 65)

## Контекст: что сделано в этой сессии

### Этап 65 — Копирование примера из «Примеров дашбордов» в свой дашборд

Владелец: «надо сделать чтобы любой у кого есть доступ на редактирование, мог скопировать шаблон
из „Примеры дашбордов“». В сессии 64 витрина `/demo` была закрыта как read-only, и забрать пример
было нечем.

Ключевое решение: **копия уходит в свою компанию, а не в демо** — бэкенд это уже разрешает
(`POST /api/dashboard/view/createGroupItems` → `assertCanEditDashboard`), права демо-компаний
не расширялись. Вся работа — фронтовая.

Сделано:

1. `widgets/demo/model/constants/index.ts` — `DEMO_PAGES` + `DemoPageType` переехали из
   `pages/demo/model/constants` (нужны и витрине, и виджету: `pages → widgets` можно, обратно нет).
2. `widgets/demo/model/utils/is-demo-company-id` — `getDemoCompanyIds()` / `isDemoCompanyId()`
   выводят id из маршрутов `DEMO_PAGES` (новый пример = одна запись в `DEMO_PAGES`).
3. `entities/dashboard-view/model/utils/get-copy-sheet-view-items` — весь лист (корни + вложения
   любой глубины) → новые `id`, карта `parentId`, `sheetId` = целевой, пустой `bunchId`,
   `createdAt/lastChange` от пользователя.
4. `entities/company/model/hooks/use-access` — флаг `isOwnDashboardAccessEdit` (`'e'` на
   `NO_SHEET_ID` **своей** компании; считается от `company`, а не от `paramsCompany`).
5. `widgets/demo/copy-example-btn` — пояснение, кнопка «Скопировать в мой дашборд»
   (loading/disabled, пачки по 100 последовательно рекурсией, success + ссылка «Открыть мой
   дашборд», warning при ошибке, пояснение без права, ничего для гостя).
6. `pages/dashboard/ui/body/index.tsx` — `<CopyExampleBtn />` над контентом дашборда.
7. Документация: `README.dev.md`, `.planning/codebase/DASHBOARD-ACCESS.md`, `PLAN.md` этап 65,
   `SESSIONS.md` сессия 65, `plan-todo.md`.
8. `VERSION` → `2.64.0` (оба конфига), `ASSEMBLY_DATE` → `2026-11-28`.

## Следующие шаги

1. **Выкат в прод (незакрытый пункт 60.6):** прод на `2.58.0`, в git — `2.64.0`.
   `firebase deploy --only firestore:rules` сделан с мака 28.11.2026 (`already up to date`).
   На сервере: `./deploy.sh` (git reset → `npm ci` → сборки → restart systemd), затем проверить
   `VERSION` = `2.64.0` в проде и отсутствие 409 у клиентов.
2. После деплоя — проверка руками: зайти на `/demo` под сотрудником с «Редактированием» своего
   дашборда → «Скопировать в мой дашборд» → открыть свой дашборд: пример на месте, элементы
   редактируются. Под гостем панели быть не должно.
3. Решить с владельцем, что делать с наложением `order`: сейчас копия добавляется в корень
   с порядком из примера — если в своём дашборде уже есть элементы, они могут перекрыться.
   Вариант на будущее: сдвигать `order`/`top`/`left` копии или копировать на новый лист.
4. Открытые пункты 🟠: `format:check:all` (~1485 файлов), обрыв цепочки фронтенд-тестов,
   E2E сохранения профиля компании (`e2e/admin/`), счётчики тестов в документации.

## Коммит

`feat: копирование примера из «Примеров дашбордов» в свой дашборд`

## Предупреждения/заметки

- **Пачки отправлять только последовательно** (рекурсия, не `Promise.all`): `createGroupViewItems`
  пишет ровно один бандл за запрос, и `bunchUpdatedMs`/порядок бандлов должны возрастать.
  `no-await-in-loop` в ESLint включён — обычный `for` с `await` его ломает.
- Демо-дашборды остаются read-only: не расширять права на демо-компании ради копирования.
- `isOwnDashboardAccessEdit` считается от `company`, `isDashboardAccessEdit` — от
  `paramsCompany` (просматриваемая компания). Не путать: на `/demo` второй даёт `false`.
- Копия ссылается на ключи Google-данных демо-компании — цифры пустые до настройки своих ключей
  (ожидаемо, вынесено в ограничения).
- Фронтенд-тесты: `jest.config.js` (unit) собирает все `*.test.ts(x)`; конфиги
  `entities/features/shared/widgets` матчат только `*.test.ts`. Падение первого конфига обрывает
  цепочку — при нужде запускать конфиги по отдельности с `cd packages/frontend`
  (иначе не резолвится `tsconfig.jest.json`).
- `VERSION` синхронно в `packages/frontend/src/app/config/index.ts` и
  `packages/backend/src/app/config/index.ts` (проверяет `config.test.ts`).
- `npm run format:check:all` красный — исторический долг, не регресс; гейт сессии —
  `npm run format:check` (только изменённые файлы).
- Серверный путь: `/var/www/vtempe/data/rhythm2`; секреты — `/etc/rhythm/`; Firebase Storage
  в проде не используется (только `firestore:rules`).
- Коммит — через `git commit -F /tmp/commit-msg.txt` (бэктики в `-m` ломают zsh).
- Подробности сессий — `.planning/SESSIONS.md`, живые задачи — `.planning/plan-todo.md`.
