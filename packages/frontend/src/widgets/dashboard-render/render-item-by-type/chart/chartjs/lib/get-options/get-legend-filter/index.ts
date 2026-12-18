// packages/frontend/src/widgets/dashboard-render/render-item-by-type/chart/chartjs/lib/get-options/get-legend-filter/index.ts

import { ChartConfigDatasets } from 'entities/charts';
// @ts-ignore
import type { ChartData, LegendItem } from 'node_modules/chart.js/dist/types/index.d.ts';

/**
 * Фильтр элементов легенды Chart.js.
 * Исключает из списка меток datasets с hideLabel (линия тренда с включённым
 * чекбоксом «Не показывать label»). Функцию нельзя сохранить в БД,
 * поэтому она добавляется в опции в коде.
 */
export const getLegendFilter =
  () =>
  (legendItem: LegendItem, chartData: ChartData): boolean => {
    const datasetIndex = legendItem?.datasetIndex;
    if (typeof datasetIndex !== 'number') return true;

    const dataset = chartData?.datasets?.[datasetIndex] as unknown as ChartConfigDatasets | undefined;

    return !dataset?.hideLabel;
  };
