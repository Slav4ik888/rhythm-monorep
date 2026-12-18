// packages/frontend/src/widgets/dashboard-render/render-item-by-type/chart/chartjs/lib/get-options/get-legend-filter/tests/get-legend-filter.test.ts

import { getLegendFilter } from '..';
// @ts-ignore
import type { ChartData, LegendItem } from 'node_modules/chart.js/dist/types/index.d.ts';

const createData = () =>
  ({
    labels: ['Jan'],
    datasets: [
      { label: 'График 1', data: [1] },
      { label: 'Тренд', data: [2], hideLabel: true },
      { label: 'Тренд 2', data: [3], hideLabel: false },
    ],
  }) as unknown as ChartData;

const item = (datasetIndex: number) => ({ datasetIndex }) as LegendItem;

describe('getLegendFilter', () => {
  const filter = getLegendFilter();

  test('показывает label обычного графика и тренда без hideLabel', () => {
    const data = createData();

    expect(filter(item(0), data)).toBe(true);
    expect(filter(item(2), data)).toBe(true);
  });

  test('скрывает label тренда с hideLabel: true (чекбокс «Не показывать label»)', () => {
    expect(filter(item(1), createData())).toBe(false);
  });

  test('не скрывает элемент легенды без datasetIndex', () => {
    expect(filter({} as LegendItem, createData())).toBe(true);
  });

  test('пустые данные не ломают фильтр', () => {
    expect(filter(item(5), {} as ChartData)).toBe(true);
    // @ts-ignore
    expect(filter(item(5), undefined)).toBe(true);
  });
});
