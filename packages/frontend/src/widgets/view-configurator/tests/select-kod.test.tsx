// packages/frontend/src/widgets/view-configurator/tests/select-kod.test.tsx
// Выбор кода статистики в «Общих настройках» элемента: в списке должны быть ВСЕ коды
// из Google Sheets, включая те, у которых не заполнен #periodType.

import { act, fireEvent, screen } from '@testing-library/react';
import { renderPage } from 'shared/lib/tests/render-page';
import { useDashboardDataStore } from 'entities/dashboard-data';
import { SelectKod } from 'widgets/view-configurator/ui/settings/base-components/select-kod';

// MUI-меню в jsdom не открыть надёжно — проверяем то, что компонент отдаёт списку
jest.mock('widgets/view-configurator/ui/base-features-components', () => ({
  SelectByScheme: ({
    array,
    onSearch,
  }: {
    array: { value: string; title: string }[];
    onSearch: (value: string) => void;
  }) => (
    <div>
      <input data-testid='search-box' onChange={(e) => onSearch(e.target.value)} />
      {array.map((item) => (
        <div key={item.value} data-testid={`kod-${item.value}`}>
          {item.title}
        </div>
      ))}
    </div>
  ),
}));

jest.mock('widgets/view-configurator/ui/settings/base-components/select-kod/select-kod-item', () => ({
  SelectKodItem: () => null,
}));

jest.mock('widgets/view-configurator/ui/settings/base-components/select-kod/search-box', () => ({
  SelectKodItemSearchBox: () => null,
}));

// 3 кода из 70: у «4-1-1» и «4-1-2» в таблице не заполнен #periodType — раньше они пропадали
const startEntities = {
  '4-1-1': { kod: '4-1-1', title: 'Производство (факт)', periodType: 'week' },
  '4-1-2': { kod: '4-1-2', title: '', periodType: 'week' },
  '5-1': { kod: '5-1', title: 'Ценность сотрудников', periodType: 'week' },
};

const renderSelectKod = () => renderPage(<SelectKod scheme='settings.kod' selectedItem={undefined} />);

const getKodsFromList = (): string[] =>
  screen.queryAllByTestId(/^kod-/).map((el) => el.getAttribute('data-testid') || '');

describe('SelectKod (выбор кода статистики)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useDashboardDataStore.setState({ startEntities: {}, startDates: {} });
  });

  it('показывает все коды из таблицы, включая коды без #periodType', () => {
    useDashboardDataStore.setState({ startEntities: startEntities as any });

    renderSelectKod();

    expect(getKodsFromList()).toEqual(['kod-4-1-1', 'kod-4-1-2', 'kod-5-1']);
  });

  it('показывает коды, которые догрузились уже после монтирования настроек', () => {
    renderSelectKod();
    expect(getKodsFromList()).toHaveLength(0);

    act(() => {
      useDashboardDataStore.setState({ startEntities: startEntities as any });
    });

    expect(getKodsFromList()).toHaveLength(3);
  });

  it('ищет по номеру кода (4-1-1)', () => {
    useDashboardDataStore.setState({ startEntities: startEntities as any });
    renderSelectKod();

    fireEvent.change(screen.getByTestId('search-box'), { target: { value: '4-1-1' } });

    expect(getKodsFromList()).toEqual(['kod-4-1-1']);
  });

  it('ищет по названию статистики без учёта регистра', () => {
    useDashboardDataStore.setState({ startEntities: startEntities as any });
    renderSelectKod();

    fireEvent.change(screen.getByTestId('search-box'), { target: { value: 'ЦЕННОСТЬ' } });

    expect(getKodsFromList()).toEqual(['kod-5-1']);
  });

  it('после очистки поиска показывает все коды снова', () => {
    useDashboardDataStore.setState({ startEntities: startEntities as any });
    renderSelectKod();

    fireEvent.change(screen.getByTestId('search-box'), { target: { value: '4-1-1' } });
    fireEvent.change(screen.getByTestId('search-box'), { target: { value: '' } });

    expect(getKodsFromList()).toHaveLength(3);
  });

  it('не рендерится, если код приходит из глобальных настроек', () => {
    useDashboardDataStore.setState({ startEntities: startEntities as any });

    const { container } = renderPage(
      <SelectKod scheme='settings.kod' selectedItem={{ settings: { fromGlobalKod: true } } as any} />,
    );

    expect(container).toBeEmptyDOMElement();
  });
});
