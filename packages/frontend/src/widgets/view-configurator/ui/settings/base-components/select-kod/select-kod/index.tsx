// packages/frontend/src/widgets/view-configurator/ui/settings/base-components/select-kod/select-kod/index.tsx
// Универсальный Select для выбора Кодов в обычных ViewItem и Charts

import { FC, memo, useCallback, useMemo, useState } from 'react';
import { filterKodsBySearch, useDashboardData } from 'entities/dashboard-data';
import { SelectByScheme } from '../../../../base-features-components';
import { SelectKodItem } from '../select-kod-item';
import { ViewItem } from 'entities/dashboard-view';
import { SelectKodItemSearchBox } from '../search-box';

interface Props {
  scheme: string;
  selectedItem: ViewItem | undefined;
}

/** Универсальный Select для выбора Кодов в обычных ViewItem и Charts */
export const SelectKod: FC<Props> = memo(({ selectedItem, scheme }) => {
  const { kods } = useDashboardData();
  const [search, setSearch] = useState('');

  // Список считаем из актуальных kods, а не храним в useState: данные из Google Sheets
  // приходят уже после монтирования, и «замороженный» на первом рендере пустой массив
  // дальше не обновлялся — в настройках не было видно ни одного кода.
  const filteredKods = useMemo(() => filterKodsBySearch(kods, search), [kods, search]);

  // Ищем и по коду (4-1-1), и по названию статистики — раньше поиск шёл только по названию
  const handleSearch = useCallback((value: string) => setSearch(value), []);

  const disabled = Boolean(selectedItem?.settings?.fromGlobalKod);

  if (disabled) return null;

  return (
    <SelectByScheme
      scheme={scheme}
      array={filteredKods}
      component={SelectKodItem}
      searchBox={SelectKodItemSearchBox}
      onSearch={handleSearch}
    />
  );
});
