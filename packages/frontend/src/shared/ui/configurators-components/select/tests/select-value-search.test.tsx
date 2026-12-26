// packages/frontend/src/shared/ui/configurators-components/select/tests/select-value-search.test.tsx
// SelectValue с поиском внутри меню (выбор кода в конфигураторе дашборда).
// MUI-меню (MenuList) перехватывало одиночные символы своим typeahead-поиском по пунктам
// и уводило фокус из поля поиска — ввести несколько символов было нельзя.

import { FC } from 'react';
import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderPage } from 'shared/lib/tests/render-page';
import { SelectValue } from '..';

// Простейший searchBox: поле без собственной логики фокуса — фокусом управляет SelectValue
const SearchBox: FC<{ onSearch: (value: string) => void }> = ({ onSearch }) => (
  <input data-testid='search' onChange={(e) => onSearch(e.target.value)} />
);

const Item: FC<{ item: { value: string; title: string } }> = ({ item }) => <span>{`${item.value} ${item.title}`}</span>;

const array = [
  { value: '4-1-1', title: 'Производство' },
  { value: '4-1-2', title: 'Продажи' },
  { value: '5-1', title: 'Ценность' },
];

interface RenderProps {
  onSelect?: (value: string) => void;
  onSearch?: (value: string) => void;
  withSearch?: boolean;
}

const renderSelect = ({ onSelect = jest.fn(), onSearch = jest.fn(), withSearch = true }: RenderProps = {}) =>
  renderPage(
    <SelectValue
      selectedValue=''
      array={array}
      component={Item}
      searchBox={withSearch ? SearchBox : undefined}
      onSelect={onSelect}
      onSearch={onSearch}
    />,
  );

const openMenu = () => fireEvent.click(screen.getByText('Выберите'));

describe('SelectValue — поиск внутри меню', () => {
  it('при открытии меню фокус остаётся в поле поиска, а не уходит на первый пункт', () => {
    renderSelect();
    openMenu();

    expect(document.activeElement).toBe(screen.getByTestId('search'));
  });

  it('в поле поиска можно ввести несколько символов подряд', async () => {
    const user = userEvent.setup();
    const onSearch = jest.fn();
    renderSelect({ onSearch });
    openMenu();

    const input = screen.getByTestId('search') as HTMLInputElement;
    await user.type(input, '4-1');

    expect(input.value).toBe('4-1');
    expect(onSearch).toHaveBeenLastCalledWith('4-1');
    expect(document.activeElement).toBe(input);
  });

  it('символы из поля поиска не перехватываются списком (клавиша не подавляется)', () => {
    renderSelect();
    openMenu();

    const input = screen.getByTestId('search');
    input.focus();

    // fireEvent возвращает false, если обработчик вызвал preventDefault
    expect(fireEvent.keyDown(input, { key: '4' })).toBe(true);
    expect(document.activeElement).toBe(input);
  });

  it('без поиска пункт списка выбирается как раньше', () => {
    const onSelect = jest.fn();
    renderSelect({ onSelect, withSearch: false });
    openMenu();

    fireEvent.click(screen.getByText('4-1-1 Производство'));

    expect(onSelect).toHaveBeenCalledWith('4-1-1');
  });
});
