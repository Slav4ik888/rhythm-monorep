// packages/frontend/src/widgets/dashboard-render/render-item-by-type/chart/chartjs/lib/get-options/tests/get-options.test.ts
// Легенда графика: опции должны содержать фильтр, скрывающий label datasets с hideLabel
// (линия тренда с включённым чекбоксом «Не показывать label»).

import { getOptions } from '..';
// @ts-ignore
import type { ChartData, LegendItem } from 'node_modules/chart.js/dist/types/index.d.ts';

const chartData = {
  labels: ['Jan'],
  datasets: [
    { label: 'График 1', data: [1] },
    { label: 'Тренд', data: [2], hideLabel: true },
  ],
} as unknown as ChartData;

const item = (datasetIndex: number) => ({ datasetIndex }) as LegendItem;

describe('getOptions — фильтр легенды', () => {
  test.each(['line', 'bar'] as const)('%s: скрывает label тренда с hideLabel', (type) => {
    const filter = getOptions(type, {}).plugins?.legend?.labels?.filter;

    expect(typeof filter).toBe('function');
    expect(filter!(item(0), chartData)).toBe(true);
    expect(filter!(item(1), chartData)).toBe(false);
  });

  test('сохраняет настройки легенды (display, position) и добавляет фильтр', () => {
    const options = getOptions('line', {
      plugins: {
        legend: {
          display: true,
          position: 'bottom',
        },
      },
    });

    expect(options.plugins?.legend?.display).toBe(true);
    expect(options.plugins?.legend?.position).toBe('bottom');
    expect(typeof options.plugins?.legend?.labels?.filter).toBe('function');
  });

  test('по умолчанию легенда скрыта, фильтр всё равно добавлен', () => {
    const options = getOptions('line', {});

    expect(options.plugins?.legend?.display).toBe(false);
    expect(typeof options.plugins?.legend?.labels?.filter).toBe('function');
  });
});
