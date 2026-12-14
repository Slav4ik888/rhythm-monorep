// packages/frontend/src/widgets/dashboard-render/render-item-by-type/chip/tests/item-chip.test.tsx
// Чип на дашборде (ChipType): размер и семейство шрифта берутся из styles элемента

import { renderPage } from 'shared/lib/tests/render-page';
import { useDashboardDataStore } from 'entities/dashboard-data';
import { ViewItem, useDashboardViewStore } from 'entities/dashboard-view';
import { ItemChip } from 'widgets/dashboard-render/render-item-by-type/chip';

const createChip = (styles: ViewItem['styles'] = {}): ViewItem =>
  ({
    id: 'chip-1',
    bunchId: 'bunch-1',
    parentId: 'no_parentId',
    sheetId: 'no_sheetId',
    type: 'chip',
    order: 1,
    styles,
    settings: {
      chipType: 'condition',
      kod: '2-0-4',
    },
  }) as unknown as ViewItem;

const getChip = (container: HTMLElement): HTMLElement => container.querySelector('.MuiChip-root') as HTMLElement;

describe('ItemChip', () => {
  beforeEach(() => {
    const item = createChip();

    useDashboardViewStore.setState({ entities: { 'chip-1': item }, selectedId: '' });
    // Условие «Норма» для кода 2-0-4-C
    useDashboardDataStore.setState({
      activeEntities: { '2-0-4-C': { data: ['Норма'] } } as any,
    });
  });

  it('без настроек текста — базовый размер 12px (0.75rem)', () => {
    const { container, getByText } = renderPage(<ItemChip item={createChip()} />);

    expect(getByText('Норма')).toBeInTheDocument();
    expect(getChip(container)).toHaveStyle({ fontSize: '0.75rem' });
  });

  it('применяет выбранные в Styles размер и семейство шрифта', () => {
    const { container } = renderPage(<ItemChip item={createChip({ fontSize: 18, fontFamily: 'Montserrat-Bold' })} />);

    expect(getChip(container)).toHaveStyle({
      fontSize: '18px',
      fontFamily: 'Montserrat-Bold',
    });
  });

  it('увеличенный шрифт поднимает минимальную высоту чипа', () => {
    const { container } = renderPage(<ItemChip item={createChip({ fontSize: 24 })} />);

    // 24 * 1.25 = 30px = 1.875rem
    expect(getChip(container)).toHaveStyle({ minHeight: '1.875rem' });
  });
});
