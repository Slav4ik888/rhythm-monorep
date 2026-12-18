// packages/frontend/src/widgets/view-configurator/tests/trend-hide-label.test.tsx
// Чекбокс «Hide label» в блоке «Линия тренда»: сохраняет
// settings.charts[index].trendDataSets.hideLabel в выбранном элементе.

import { fireEvent, screen } from '@testing-library/react';
import { renderPage } from 'shared/lib/tests/render-page';
import { ViewItem, useDashboardViewStore } from 'entities/dashboard-view';
import { ViewItemChartSettingsList } from 'widgets/view-configurator/ui/settings/settings-chart/chart-list';

const createChart = (trendDataSets?: Record<string, unknown>): ViewItem =>
  ({
    id: 'chart-1',
    bunchId: 'bunch-1',
    parentId: 'no_parentId',
    sheetId: 'no_sheetId',
    type: 'chart',
    order: 1,
    styles: {},
    settings: {
      charts: [
        {
          chartType: 'line',
          datasets: { data: [1, 2] },
          trendDataSets: trendDataSets || {},
        },
      ],
    },
  }) as unknown as ViewItem;

const getTrendDataSets = () =>
  useDashboardViewStore.getState().entities['chart-1'].settings?.charts?.[0]?.trendDataSets;

describe('ViewItemChartSettingsList — «Не показывать label» линии тренда', () => {
  beforeEach(() => {
    const item = createChart();
    useDashboardViewStore.setState({ entities: { 'chart-1': item }, selectedId: 'chart-1' });
  });

  it('в блоке «Линия тренда» есть чекбокс Hide label, по умолчанию выключен', () => {
    renderPage(<ViewItemChartSettingsList selectedItem={createChart()} />);

    const checkbox = screen.getByRole('checkbox', { name: 'Hide label' });

    expect(checkbox).toBeInTheDocument();
    expect(checkbox).not.toBeChecked();
  });

  it('включение чекбокса пишет settings.charts[0].trendDataSets.hideLabel = true', () => {
    renderPage(<ViewItemChartSettingsList selectedItem={createChart()} />);

    fireEvent.click(screen.getByRole('checkbox', { name: 'Hide label' }));

    expect(getTrendDataSets()?.hideLabel).toBe(true);
  });

  it('сохранённый hideLabel показывается включённым и снимается кликом', () => {
    const item = createChart({ hideLabel: true });
    useDashboardViewStore.setState({ entities: { 'chart-1': item }, selectedId: 'chart-1' });

    renderPage(<ViewItemChartSettingsList selectedItem={item} />);

    const checkbox = screen.getByRole('checkbox', { name: 'Hide label' });
    expect(checkbox).toBeChecked();

    fireEvent.click(checkbox);
    expect(getTrendDataSets()?.hideLabel).toBe(false);
  });
});
