# Сессия 74 — пропавшие графики после деплоя: серверная метка версии bunch и кэш при удалении

> Файл **закрытой сессии**, перенесён в архив 26.12.2026 (сессия 74),
> см. PLAN.md этап 74 и .planning/SESSIONS.md.

## Понимание задачи (владелец)

«После деплоя обновил страницу — исчезли созданные вчера и сегодня графики. Почини то, о чём
написал» (диагноз из консультации: серверная метка версии bunch = клиентской, кэш считается
свежим при неполном содержимом; при удалении кэш перезаписывается всем набором из entities).

Допущения:
- Данные в Firestore целы (проверено: 329 элементов, 4 bunch, 33 новых элемента, 4 графика;
  метки `bunchesUpdated` компании уже «подтолкнуты» вручную 26.12.2026 — дашборд владельца
  восстановлен).
- Контракт API расширяем обратносовместимо: ответы create/update/delete получают поле
  `bunchUpdatedMs` (серверное время), старые клиенты его игнорируют.

## План

### Бэкенд — метка версии bunch ставится сервером
- `models/dashboard-view/services/create-group-items/index.ts`,
  `update/index.ts`, `delete-group/index.ts`: в `bunchesUpdated` компании писать `Date.now()`
  сервера (а не `bunchUpdatedMs` из тела), это же значение возвращать в ответе.
- `models/dashboard-view/handlers-view/delete/index.ts` + `controllers/dashboard`:
  ответ `viewDelete` → `{ bunchUpdatedMs }` (было `{}`).
- Тесты: `create-group-items.test.ts`, `update.test.ts`, `delete-group.test.ts`,
  `dashboard.controller.spec.ts`.

### Фронт — кэш не теряет элементы и пишет серверную метку
- Новая утилита `entities/dashboard-view/model/utils/remove-view-items-from-bunches`:
  удаляет из кэша только удалённые элементы (пустой bunch убирается целиком) — вместо
  `getBunchesFromViewItems(Object.values(newEntities))`, который затирал кэш набором из entities.
- `entities/dashboard-view/model/store.ts` (`saveUpdateViewItems`, `saveDeleteViewItem`) и
  `shared/api/hooks/use-dashboard-view-queries.ts` (`useUpdateViewItemsMutation`,
  `useDeleteViewItemMutation`): метка в `LS.setViewBunchesUpdated` — из ответа сервера
  (`bunchUpdatedMs`), fallback на клиентскую; удаление — через `removeViewItemsFromBunches`.
- Тесты: утилита (новый), `store.test.ts` (кэш при удалении не затирается),
  `use-dashboard-view-queries.test.ts` (метка из ответа сервера).

### Риски
- `removeViewItemsFromBunches` не должна удалять одноимённые id из других bunch (id уникальны —
  удаляем по bunchId+id).
- Ответ delete без `bunchUpdatedMs` (старый бэкенд) → fallback на клиентскую метку.

## Что теперь работает иначе (было → стало)

- **Дашборд после перезагрузки (пропавшие графики)** — было: метку версии bunch ставил сам клиент
  (`Date.now()` в теле запроса), она совпадала с тем, что клиент писал в свой кэш, поэтому
  «сервер новее кэша» не срабатывало и неполный кэш не перезапрашивался — созданные графики
  пропадали с экрана до ручной чистки кэша → стало: метку версии bunch ставит сервер
  (`Date.now()` на бэке) и возвращает её в ответе `createGroupItems` / `update` / `delete`
  полем `bunchUpdatedMs`; клиент пишет в кэш именно серверную метку, и любое расхождение
  с сервером приводит к перезагрузке нужного bunch (`POST /api/dashboard/bunch/get`).
- **Удаление элемента дашборда** — было: после удаления кэш bunches перезаписывался набором
  элементов из стора (`getBunchesFromViewItems(Object.values(entities))`), и элементы, которых
  в сторе в этот момент не было (не догружены / сброшены), исчезали из кэша, а после
  перезагрузки — с дашборда → стало: из кэша удаляются только удалённые элементы
  (`removeViewItemsFromBunches`), остальные остаются; опустевший bunch убирается из кэша
  целиком и догружается с сервера при следующем открытии дашборда.
- **Ответ `POST /api/dashboard/view/delete`** — было `{}` → стало `{ bunchUpdatedMs }`
  (серверная метка версии bunch; старые клиенты поле просто игнорируют).


