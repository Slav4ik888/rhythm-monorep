# План текущей сессии (69)

> Файл **одной сессии**. Закрытая сессия: план перенесён в архив 14.12.2026 (сессия 69),
> см. PLAN.md этап 69 и .planning/SESSIONS.md.
> Шаг 4.0 — записать «что теперь работает иначе» ДО правок документации, версии и коммита.

## Задача владельца

Добавить возможность менять шрифт и размер шрифта в компоненте ChipType в режиме редактирования
(конфигуратор элемента-чипа: вкладка Styles, блок «Текст»).

## Понимание задачи

- `ChipType` — чип-элемент дашборда (`item.type === 'chip'`), сейчас его текст рисует
  `ChipContainer` с фиксированным `fontSize: pxToRem(12)` и шрифтом темы; `styles.fontFamily`
  и `styles.fontSize` уже есть в `ViewItemStyles`, но к чипу не применяются и в конфигураторе
  для чипа не выводятся (у чипа вкладка Styles показывает только Background/Alignment/Dimensions/Indents/Borders).
- Допущение: настройки кладём во вкладку Styles (раздел «Текст»), рядом с остальными
  типографическими настройками; для текстовых элементов строка `font-family` тоже включается
  (там стоял пустой комментарий-заглушка).
- Допущение: список шрифтов — только реально загруженные в приложении (`@font-face` в
  `app/styles/index.scss`: `Montserrat-Regular`, `Montserrat-SemiBold`, `Montserrat-Bold`,
  `Manropelight`) + системные (`Arial`, `Helvetica`, `Verdana`, `Georgia`, `Times New Roman`,
  `Courier New`, `monospace`).
- Допущение: размер шрифта — в px (как у остальных элементов), `stylesToSx` сам добавляет `px`.
  Минимальная высота чипа растёт вместе со шрифтом (`fontSize * 1.25`, при базовых 12px → 15px),
  чтобы текст не вылезал за фон.

## Что теперь работает иначе (было → стало)

- **Конфигуратор элемента-чипа** (вкладка Styles) — было: у чипа есть только
  Background/Alignment/Dimensions/Indents/Borders, шрифт текста задать нельзя → стало: для
  `type === 'chip'` выводится блок «Текст» со строками `font-family` (выпадающий список шрифтов)
  и `font-size` (число в px); изменения сохраняются в `styles.fontFamily` / `styles.fontSize`.
- **Чип на дашборде** (превью в редакторе и рабочий дашборд) — было: текст чипа всегда
  `12px` (`0.75rem`) шрифтом темы → стало: применяются сохранённые `styles.fontSize` и
  `styles.fontFamily`; без них — прежний вид (`0.75rem`, шрифт темы).
- **Высота чипа** — было: фиксированные 15px, увеличенный шрифт вылезал за фон → стало:
  минимальная высота чипа растёт вместе со шрифтом (`fontSize * 1.25`, при 12px это те же 15px),
  явно заданная `styles.height` остаётся, но не ниже минимума.
- **Текстовые элементы** (text/period/digitIndicator/list) — было: в блоке «Текст» вместо
  `font-family` стояла заглушка → стало: доступен выбор семейства шрифта.
- **Бэкенд** — DTO и типы стилей принимают `fontFamily` и `fontSize` как число или строку.

## Файлы

- `packages/frontend/src/entities/dashboard-view/consts/styles.ts` — `arrayFontFamilies`
- `packages/frontend/src/entities/dashboard-view/index.ts` — экспорт `arrayFontFamilies`
- `packages/frontend/src/entities/dashboard-view/ui/chip/ui/chip-container/index.tsx` — `fontSize`/`fontFamily` в `SxChipContainer`
- `packages/frontend/src/entities/dashboard-view/ui/chip/ui/chip-container/utils/get-chip-min-height/` — расчёт minHeight + тест
- `packages/frontend/src/widgets/dashboard-render/render-item-by-type/chip/index.tsx` — прокидывает `fontSize`/`fontFamily`
- `packages/frontend/src/widgets/view-configurator/ui/styles/text/font-family-row/` — строка выбора шрифта
- `packages/frontend/src/widgets/view-configurator/ui/styles/chip-text/` — блок «Текст» для чипа
- `packages/frontend/src/widgets/view-configurator/ui/styles/index.tsx` — выводит `ChipTextBox` для `chip`
- `packages/frontend/src/widgets/view-configurator/ui/styles/text/index.tsx` — `FontFamilyRow` вместо заглушки
- `packages/backend/src/models/dashboard-view/types/item-styles.ts`, `packages/backend/src/dto/view-item.dto.ts` — `fontFamily`, `fontSize: number | string`
- Тесты: chip-container, `ItemChip`, конфигуратор (chip-text)

## Риски

- MUI `Chip` задаёт `fontFamily` из темы — при отсутствии `styles.fontFamily` поведение не меняется
  (свойство просто не передаём).
- Существующие чипы в данных без `fontSize`/`fontFamily` — рендер как раньше.
