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
