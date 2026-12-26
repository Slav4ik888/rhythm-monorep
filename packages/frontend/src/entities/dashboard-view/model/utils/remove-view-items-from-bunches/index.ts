// packages/frontend/src/entities/dashboard-view/model/utils/remove-view-items-from-bunches/index.ts

import type { BunchesViewItem } from '../../../types';

export interface RemovedViewItem {
  id: string;
  bunchId?: string;
}

/**
 * Удаляет элементы из кэша bunches, не трогая остальные (в отличие от `updateBunches`,
 * который удаление не обрабатывает).
 *
 * Пустой bunch удаляется из кэша целиком: его отсутствие — сигнал «загрузить заново»
 * (`getBunchesForLoad`), поэтому рассинхрон лечится сам.
 *
 * Нужна вместо `getBunchesFromViewItems(Object.values(entities))`: та перезаписывала весь кэш
 * набором из стора, и если в сторе в этот момент не было части элементов (не догружены или
 * сброшены), они пропадали из кэша — а после перезагрузки и с экрана.
 */
export function removeViewItemsFromBunches(bunches: BunchesViewItem, removedItems: RemovedViewItem[]): BunchesViewItem {
  if (!bunches) return {};
  if (!removedItems?.length) return bunches;

  const result: BunchesViewItem = { ...bunches };

  const removeFromBunch = (bunchId: string, id: string): void => {
    const bunch = result[bunchId];
    if (!bunch || !bunch[id]) return;

    const rest = { ...bunch };
    delete rest[id];

    if (Object.keys(rest).length === 0) {
      delete result[bunchId];
      return;
    }
    result[bunchId] = rest;
  };

  removedItems.forEach((item) => {
    if (!item?.id) return;

    // bunchId известен — удаляем точечно, иначе ищем id по всем bunch (id элементов уникальны)
    if (item.bunchId) {
      removeFromBunch(item.bunchId, item.id);
      return;
    }
    Object.keys(result).forEach((bunchId) => removeFromBunch(bunchId, item.id));
  });

  return result;
}
