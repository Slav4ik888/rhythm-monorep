// packages/frontend/src/entities/dashboard-data/utils/filter-kods-by-search/index.ts
// Поиск по кодам статистик: используется в списке выбора кода (общие настройки элемента и графиков).

/** Минимальный набор полей кода статистики, по которым идёт поиск */
export interface SearchableKod {
  value?: string;
  title?: string;
}

/**
 * Фильтрует коды статистик по поисковой строке: ищем и по самому коду (`4-1-1`),
 * и по названию статистики. Регистр и пробелы по краям не важны; пустой запрос —
 * весь список без изменений.
 */
export const filterKodsBySearch = <T extends SearchableKod>(kods: T[], search: string): T[] => {
  const query = String(search ?? '')
    .trim()
    .toLowerCase();

  if (!query) return kods;

  return kods.filter((kod) => {
    const value = String(kod?.value ?? '').toLowerCase();
    const title = String(kod?.title ?? '').toLowerCase();

    return value.includes(query) || title.includes(query);
  });
};
