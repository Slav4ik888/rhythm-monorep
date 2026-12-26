// packages/frontend/src/widgets/view-configurator/tests/select-kod-search.test.tsx
// Живой сценарий выбора кода в настройках элемента: открыли список, печатаем в поле
// «Поиск» несколько символов подряд — список фильтруется, фокус из поиска не уходит.
// Проверяется вся цепочка SelectKod → SelectByScheme → SelectValue → MUI Select/Menu.

import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderPage } from 'shared/lib/tests/render-page';
import { useDashboardDataStore } from 'entities/dashboard-data';
import { SelectKod } from 'widgets/view-configurator/ui/settings/base-components/select-kod';

const startEntities = {
  '4-1-1': { kod: '4-1-1', title: 'Производство (факт)', periodType: 'week' },
  '4-1-2': { kod: '4-1-2', title: 'Продажи (факт)', periodType: 'week' },
  '5-1': { kod: '5-1', title: 'Ценность сотрудников', periodType: 'week' },
};

const renderSelectKod = () => renderPage(<SelectKod scheme='settings.kod' selectedItem={undefined} />);

const openMenu = () => fireEvent.click(screen.getByText('Выберите'));

// Пункты списка (без служебных обёрток MUI) в порядке отображения
const getOptionValues = (): string[] =>
  screen
    .queryAllByRole('option')
    .map((el) => el.getAttribute('data-value'))
    .filter(Boolean) as string[];

describe('SelectKod — поиск внутри открытого списка', () => {
  beforeEach(() => {
    useDashboardDataStore.setState({ startEntities: startEntities as any, startDates: {} });
  });

  it('после открытия списка фокус в поле «Поиск», а не на первом пункте', () => {
    renderSelectKod();
    openMenu();

    expect(document.activeElement).toBe(screen.getByLabelText('Поиск'));
  });

  it('в поле «Поиск» вводится несколько символов подряд и список фильтруется', async () => {
    const user = userEvent.setup();
    renderSelectKod();
    openMenu();

    const input = screen.getByLabelText('Поиск') as HTMLInputElement;
    await user.type(input, '4-1-2');

    expect(input.value).toBe('4-1-2');
    expect(document.activeElement).toBe(input);
    expect(getOptionValues()).toEqual(['4-1-2']);
  });

  it('поиск по названию: фокус остаётся в поле, лишние коды скрываются', async () => {
    const user = userEvent.setup();
    renderSelectKod();
    openMenu();

    const input = screen.getByLabelText('Поиск') as HTMLInputElement;
    await user.type(input, 'ценность');

    expect(input.value).toBe('ценность');
    expect(getOptionValues()).toEqual(['5-1']);
  });

  it('стрелки из поля «Поиск» по-прежнему переводят фокус в список кодов', () => {
    renderSelectKod();
    openMenu();

    fireEvent.keyDown(screen.getByLabelText('Поиск'), { key: 'ArrowDown' });

    // Фокус ушёл на пункт списка (у него есть data-value с кодом)
    expect(document.activeElement?.getAttribute('data-value')).toBeTruthy();
  });

  it('Escape из поля «Поиск» закрывает список', () => {
    renderSelectKod();
    openMenu();
    expect(getOptionValues()).toHaveLength(3);

    fireEvent.keyDown(screen.getByLabelText('Поиск'), { key: 'Escape' });

    expect(getOptionValues()).toHaveLength(0);
  });
});
