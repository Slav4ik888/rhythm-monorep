// packages/frontend/src/entities/dashboard-view/model/utils/get-copy-sheet-view-items/index.ts
// Копирование целого листа дашборда (пример нужен, чтобы «Примеры дашбордов» можно было
// забрать в свой дашборд без прав на редактирование демо-компании).

import { v4 as uuidv4 } from 'uuid';
import { creatorFixDate } from 'entities/base/creators';
import { cloneObj } from 'shared/helpers/objects';
import type { ViewItem, ViewItemId } from '../../../types';
import { NO_PARENT_ID } from '../../../consts';

export interface CopySheetViewItemsArgs {
  viewItems: ViewItem[];
  /** Лист-источник: копируются его корневые элементы вместе со всеми вложениями */
  sourceSheetId: string;
  /** Лист, в который переносим (в своём дашборде это обычно NO_SHEET_ID) */
  targetSheetId: string;
  /** Автор копий — попадает в createdAt / lastChange */
  userId: string;
}

/**
 * Возвращает копии всех элементов листа: корневые + вложения любой глубины.
 * У копий новые id, иерархия parentId сохранена, sheetId заменён на целевой.
 * bunchId намеренно пустой — его проставляет вызывающий, потому что один запрос
 * `createGroupViewItems` пишет ровно один бандл.
 */
export const getCopySheetViewItems = ({
  viewItems,
  sourceSheetId,
  targetSheetId,
  userId,
}: CopySheetViewItemsArgs): ViewItem[] => {
  if (!viewItems?.length) return [];

  const roots = viewItems.filter((item) => item.sheetId === sourceSheetId && item.parentId === NO_PARENT_ID);
  if (!roots.length) return [];

  // Дети по родителям: вложения могут быть на любой глубине (box → box → chart)
  const childrenByParent: Record<ViewItemId, ViewItem[]> = {};
  viewItems.forEach((item) => {
    if (item.parentId === NO_PARENT_ID) return;
    if (!childrenByParent[item.parentId]) childrenByParent[item.parentId] = [];
    childrenByParent[item.parentId].push(item);
  });

  const sourceItems: ViewItem[] = [];
  const collect = (item: ViewItem) => {
    sourceItems.push(item);
    (childrenByParent[item.id] || []).forEach(collect);
  };
  roots.forEach(collect);

  // Карта «старый id → новый id», иначе вложения потеряют своего родителя
  const newIds = new Map<ViewItemId, ViewItemId>();
  sourceItems.forEach((item) => newIds.set(item.id, uuidv4()));

  return sourceItems.map((item) => {
    const copy = cloneObj(item) as ViewItem;

    copy.id = newIds.get(item.id) as ViewItemId;
    copy.parentId = item.parentId === NO_PARENT_ID ? NO_PARENT_ID : newIds.get(item.parentId) || NO_PARENT_ID;
    copy.sheetId = targetSheetId;
    copy.bunchId = '';
    copy.createdAt = creatorFixDate(userId);
    copy.lastChange = creatorFixDate(userId);

    return copy;
  });
};
