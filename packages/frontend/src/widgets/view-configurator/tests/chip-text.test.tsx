// packages/frontend/src/widgets/view-configurator/tests/chip-text.test.tsx
// Блок «Текст» для чипа (ChipType) в конфигураторе: выбор шрифта и размера шрифта
// сохраняется в styles выбранного элемента.

import { fireEvent, screen } from '@testing-library/react';
import { renderPage } from 'shared/lib/tests/render-page';
import { ViewItem, useDashboardViewActions, useDashboardViewStore } from 'entities/dashboard-view';
import { ChipTextBox } from 'widgets/view-configurator/ui/styles/chip-text';
import { ViewItemStylesConfigurator } from 'widgets/view-configurator/ui/styles';

// MUI-меню в jsdom не открыть надёжно — SelectValue подменяем нативным select
jest.mock('shared/ui/configurators-components/select', () => ({
  SelectValue: ({
    selectedValue,
    array,
    onSelect,
  }: {
    selectedValue: string;
    array: string[];
    onSelect: (v: string) => void;
  }) => (
    <select data-testid='select-value' value={selectedValue} onChange={({ target }) => onSelect(target.value)}>
      {array.map((item) => (
        <option key={item} value={item}>
          {item}
        </option>
      ))}
    </select>
  ),
}));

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

const ChipTextWrapper = () => {
  const { selectedItem } = useDashboardViewActions();
  return <ChipTextBox selectedItem={selectedItem} />;
};

const getStyles = () => useDashboardViewStore.getState().entities['chip-1'].styles;

describe('ChipTextBox', () => {
  beforeEach(() => {
    const item = createChip({ fontSize: 14 });
    useDashboardViewStore.setState({ entities: { 'chip-1': item }, selectedId: 'chip-1' });
  });

  it('показывает строки font-family и font-size', () => {
    renderPage(<ChipTextWrapper />);

    expect(screen.getByText('font-family')).toBeInTheDocument();
    expect(screen.getByText('font-size')).toBeInTheDocument();
  });

  it('в списке шрифтов — шрифты, подключённые в приложении', () => {
    renderPage(<ChipTextWrapper />);

    const options = screen.getAllByRole('option').map((o) => o.getAttribute('value'));

    expect(options).toContain('Montserrat-Regular');
    expect(options).toContain('Montserrat-Bold');
    expect(options).toContain('Times New Roman');
    expect(options).toContain('monospace');
  });

  it('выбранный шрифт сохраняется в styles.fontFamily', () => {
    renderPage(<ChipTextWrapper />);

    fireEvent.change(screen.getByTestId('select-value'), { target: { value: 'Montserrat-Bold' } });

    expect(getStyles().fontFamily).toBe('Montserrat-Bold');
  });

  it('новый размер шрифта сохраняется в styles.fontSize после потери фокуса', () => {
    renderPage(<ChipTextWrapper />);

    const input = screen.getByDisplayValue('14');
    fireEvent.change(input, { target: { value: '20' } });
    fireEvent.blur(input);

    expect(getStyles().fontSize).toBe(20);
  });
});

describe('ViewItemStylesConfigurator — блок текста для чипа', () => {
  it('для chip показывает настройки шрифта', () => {
    useDashboardViewStore.setState({
      entities: { 'chip-1': createChip() },
      selectedId: 'chip-1',
    });

    renderPage(<ViewItemStylesConfigurator />);

    expect(screen.getByText('font-family')).toBeInTheDocument();
    expect(screen.getByText('font-size')).toBeInTheDocument();
  });

  it('для других типов (box) настроек шрифта чипа нет', () => {
    const box = { ...createChip(), id: 'box-1', type: 'box' } as unknown as ViewItem;
    useDashboardViewStore.setState({
      entities: { 'box-1': box },
      selectedId: 'box-1',
    });

    renderPage(<ViewItemStylesConfigurator />);

    expect(screen.queryByText('font-family')).not.toBeInTheDocument();
    expect(screen.queryByText('font-size')).not.toBeInTheDocument();
  });
});
