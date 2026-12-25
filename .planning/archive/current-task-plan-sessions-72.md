# Сессия 72 — «Сессия истекла» после холодного старта с протухшей cookie

> Файл **закрытой сессии**, перенесён в архив 25.12.2026 (сессия 72),
> см. PLAN.md этап 72 и .planning/SESSIONS.md.

## Понимание задачи (владелец)

Владелец зашёл на `/osqgNlwk1qf0lyswtMq6/dashboard`, где раньше был залогинен, — данных нет,
а система **не сообщила**, что сессия закончилась и нужно переподключиться («в том числе если
долго не входил»).

Диагностика (прод `2.69.0` — механизм 401 из сессии 67 там есть):

1. Cookie сессии Firebase живёт 1 день (`cfg.SESSION_EXP = day(1)`), поэтому после долгого
   перерыва холодный старт приложения идёт с протухшей cookie.
2. `getAuth` отвечает 401 → interceptor `shared/api/api.ts` зовёт `unauthorizedHandler` →
   `handleSessionExpired`. Но в свежем (после перезагрузки) сторе `auth === false`, а функция
   выходит по `if (!userState.auth) return` — как для гостя. **Сообщения и перехода на /login нет.**
3. Дальше `failGetAuth` кладёт ответ 401 в `userErrors`, а `pages/company/ui/index.tsx`
   в самом начале эффекта делает `if (isNotEmpty(userErrors) && !isDashboardAccessView) return`.
   Значит не срабатывает ни `serviceGetParamsCompany`, ни ветка «У вас нет доступа…», ни
   ветка с лоадером. `CompanyPage` возвращает `null` → пустой экран без объяснений.

Итог: гость и «протухший» пользователь неотличимы по флагу `auth`, а единственная защита от
«молчаливого экрана» опирается на этот флаг.

Допущение: публичные маршруты (`/login`, `/signup`, `/policy`, `/demo`) при протухшей сессии
сообщение не показывают — там гость смотрит демо/политику, это норма.

## План

1. **Метка «сессия была» в LS** (`shared/lib/local-storage/model/helpers.ts`):
   `setSessionActive / getSessionActive / clearSessionActive`.
   Ставится при успешном входе (`entities/user/model/store.ts` → `setUser`, `finishGetAuth`),
   снимается при осознанном выходе (`features/user/model/store.ts` → `serviceLogout`).
   Сохраняется при `localStorage.clear()` (квота) и `LS.clearStorage()`.
2. **`handleSessionExpired`** (`app/providers/session-expired/model/handle-session-expired.ts`):
   реагировать, если сессия потеряна в памяти (`auth === true`) **или** была раньше
   (`LS.getSessionActive()`) и текущий путь не публичный.
3. Тесты: `handle-session-expired.test.ts` (холодный старт, гость, публичный путь),
   `session-expired-handler.test.tsx` (холодный старт через обработчик), `entities/user` и
   `features/user` стор-тесты (метка ставится/снимается), `local-storage` helpers (метка).
4. Гейты: `typecheck`, `lint`, `format:check`, тесты фронтенда.
5. Документация: `SESSIONS.md`, `prompt-for-next.md`, `PLAN.md`, `plan-todo.md`, версия `2.71.0`.

## Что теперь работает иначе (было → стало)

- **Дашборд компании после протухшей cookie (холодный старт)** — было: вернувшийся пользователь
  открывает `/osqg…/dashboard` по закладке, cookie сессии Firebase (живёт 1 день) уже протухла →
  `getAuth` отвечает 401, `handleSessionExpired` выходит по `auth === false`, `failGetAuth` кладёт
  401 в `userErrors`, `CompanyPage` возвращает `null` → **пустой экран без объяснений** → стало:
  показывается постоянное предупреждение «Сессия истекла. Войдите в систему заново.» (закрывает
  только пользователь) и переход на `/login`, а путь возврата запоминается — после входа `App`
  возвращает на тот же дашборд.
- **Признак «сессия была» (`Rhythm-sessionActive` в LS)** — было: гость и пользователь с протухшей
  cookie неотличимы (у обоих `auth === false`) → стало: метка ставится при входе и восстановлении
  сессии (`entities/user`: `setUser`, `finishGetAuth`), снимается при осознанном выходе
  (`features/user`: `serviceLogout`), переживает аварийную очистку LS по квоте и `LS.clearStorage()`.
  После кнопки «Выйти» метка = `false`, поэтому сообщение «Сессия истекла» не появляется.
- **Публичные маршруты остались тихими** — `/login`, `/signup`, `/policy`, `/demo` (и `/demo/:key`)
  на 401 по-прежнему ничего не показывают: гость смотрит демо и политику как раньше.
- **Устройства, вошедшие до обновления** (ключа `sessionActive` ещё нет) распознаются по
  сохранённому `userState-<companyId>` с `auth: true` — сообщение увидят и они, без повторного входа.

Ограничения: гость, который **никогда** не входил (или чистил LS) на приватном дашборде,
по-прежнему видит пустой экран — отдельный пункт в `plan-todo.md`. Публичные дашборды
(`company.dashboardPublicAccess`) для гостя работают как раньше.
