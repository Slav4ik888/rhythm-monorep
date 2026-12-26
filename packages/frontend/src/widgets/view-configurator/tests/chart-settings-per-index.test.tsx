// packages/frontend/src/widgets/view-configurator/tests/chart-settings-per-index.test.tsx
// Настройки «Точки» (Point radius / Point radius background) и индивидуальный Tension
// показываются у того графика, который линейный, а не только у первого графика элемента.
// Регрессия: элемент «bar + line» — у линейного (второго) графика пропадали настройки точки.

import { fireEvent, screen, within } from '@testing-library/react';
import { renderPage } from 'shared/lib/tests/render-page';
import { ViewItem, useDashboardViewStore } from 'entities/dashboard-view';
import { ViewItemChartSettingsList } from 'widgets/view-configurator/ui/settings/settings-chart/chart-list';
import { ViewItemChartSettingsConfigurator } from 'widgets/view-configurator/ui/settings/settings-chart';

// Popover react-colorful в jsdom не открыть — подменяем палитру кнопкой,
// которая отдаёт фиксированный цвет в тот же onChange
jest.mock('shared/lib/colors-picker', () => ({
  ColorPicker: ({ onChange }: { onChange: (color: string) => void }) => (
    <button
      type='button'
      aria-label='color-picker'
      data-testid='color-picker'
      onClick={() => onChange('rgba(10, 20, 30, 1)')}
    />
  ),
}));

/** Элемент-график с указанными типами графиков: ['bar', 'line'] и т.п. */
const createItem = (chartTypes: string[]): ViewItem =>
  ({
    id: 'chart-1',
    bunchId: 'bunch-1',
    parentId: 'no_parentId',
    sheetId: 'no_sheetId',
    type: 'chart',
    order: 1,
    styles: {},
    settings: {
      charts: chartTypes.map((chartType) => ({
        chartType,
        datasets: { data: [1, 2] },
      })),
    },
  }) as unknown as ViewItem;

/** Блок настроек одного графика («График N» в конфигураторе) */
const getChartBox = (title: string): HTMLElement => screen.getByText(title).parentElement as HTMLElement;

const renderList = (chartTypes: string[]): ViewItem => {
  const item = createItem(chartTypes);
  useDashboardViewStore.setState({ entities: { 'chart-1': item }, selectedId: 'chart-1' });
  renderPage(<ViewItemChartSettingsList selectedItem={item} />);
  return item;
};

const getDatasets = (index: number) =>
  useDashboardViewStore.getState().entities['chart-1'].settings?.charts?.[index]?.datasets;

describe('ViewItemChartSettingsList — настройки точки по индексу графика', () => {
  it('элемент [bar, line]: у «График 1» (bar) настроек точки нет, у «График 2» (line) есть', () => {
    renderList(['bar', 'line']);

    const barBox = getChartBox('График 1');
    const lineBox = getChartBox('График 2');

    expect(within(barBox).queryByText('Point radius')).not.toBeInTheDocument();
    expect(within(barBox).queryByText('Point radius background')).not.toBeInTheDocument();

    expect(within(lineBox).getByText('Point radius')).toBeInTheDocument();
    expect(within(lineBox).getByText('Point radius background')).toBeInTheDocument();
  });

  it('элемент [bar, line]: индивидуальный Tension есть только у линейного графика', () => {
    renderList(['bar', 'line']);

    const barBox = getChartBox('График 1');
    const lineBox = getChartBox('График 2');

    // В блоке столбцов Tension (индивидуальный) не показывается
    expect(within(barBox).queryByText('Tension')).not.toBeInTheDocument();
    expect(within(lineBox).getByText('Tension')).toBeInTheDocument();
  });

  it('элемент [line, bar]: «Точки» показываются у «График 1» (line) и не показываются у «График 2» (bar)', () => {
    renderList(['line', 'bar']);

    expect(within(getChartBox('График 1')).getByText('Point radius')).toBeInTheDocument();
    expect(within(getChartBox('График 2')).queryByText('Point radius')).not.toBeInTheDocument();
  });

  it('Point radius у «График 2» пишется в settings.charts[1].datasets.pointRadius', () => {
    renderList(['bar', 'line']);

    const lineBox = getChartBox('График 2');
    const row = within(lineBox).getByText('Point radius').closest('div') as HTMLElement;
    const input = row.querySelector('input') as HTMLInputElement;

    fireEvent.change(input, { target: { value: '7' } });
    fireEvent.blur(input);

    expect(getDatasets(1)?.pointRadius).toBe(7);
    // Первый (столбцовый) график не тронут
    expect(getDatasets(0)?.pointRadius).toBeUndefined();
  });

  it('Point radius background у «График 2» пишется в settings.charts[1].datasets.pointBackgroundColor', () => {
    renderList(['bar', 'line']);

    const lineBox = getChartBox('График 2');
    const row = within(lineBox).getByText('Point radius background').closest('div') as HTMLElement;

    fireEvent.click(within(row).getByTestId('color-picker'));

    expect(getDatasets(1)?.pointBackgroundColor).toBe('rgba(10, 20, 30, 1)');
    expect(getDatasets(0)?.pointBackgroundColor).toBeUndefined();
  });
});

describe('ViewItemChartSettingsConfigurator — глобальный Tension', () => {
  const renderConfigurator = (chartTypes: string[]): void => {
    const item = createItem(chartTypes);
    useDashboardViewStore.setState({ entities: { 'chart-1': item }, selectedId: 'chart-1' });
    renderPage(<ViewItemChartSettingsConfigurator selectedItem={item} />);
  };

  it('элемент [bar, line]: глобальный Tension есть, хотя первый график — столбцы', () => {
    renderConfigurator(['bar', 'line']);

    // Один Tension — глобальный (уровня элемента), второй — индивидуальный у линейного графика
    expect(screen.getAllByText('Tension')).toHaveLength(2);
  });

  it('элемент [bar, bar]: линейных графиков нет — Tension не показывается', () => {
    renderConfigurator(['bar', 'bar']);

    expect(screen.queryByText('Tension')).not.toBeInTheDocument();
  });
});
