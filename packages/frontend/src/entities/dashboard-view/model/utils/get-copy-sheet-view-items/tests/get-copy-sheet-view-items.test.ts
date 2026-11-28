// packages/frontend/src/entities/dashboard-view/model/utils/get-copy-sheet-view-items/tests/get-copy-sheet-view-items.test.ts
// Копирование листа демо-дашборда: иерархия сохраняется, id новые, лист заменяется.

import type { ViewItem } from '../../../../types';
import { NO_PARENT_ID, NO_SHEET_ID } from '../../../../consts';
import { getCopySheetViewItems } from '..';

const DEMO_SHEET = '';

describe('getCopySheetViewItems', () => {
  const viewItems = [
    // Корень демо-листа
    { id: '1', parentId: NO_PARENT_ID, sheetId: DEMO_SHEET, type: 'box', order: 1000 },
    { id: '1-1', parentId: '1', sheetId: DEMO_SHEET, type: 'text', order: 1000 },
    { id: '1-2', parentId: '1', sheetId: DEMO_SHEET, type: 'box', order: 2000 },
    { id: '1-2-1', parentId: '1-2', sheetId: DEMO_SHEET, type: 'chart', order: 1000 },
    // Второй корень
    { id: '2', parentId: NO_PARENT_ID, sheetId: DEMO_SHEET, type: 'divider', order: 2000 },
    // Чужой лист — копировать не должны
    { id: '3', parentId: NO_PARENT_ID, sheetId: 'sheet-2', type: 'box', order: 1000 },
    { id: '3-1', parentId: '3', sheetId: 'sheet-2', type: 'text', order: 1000 },
  ] as unknown as ViewItem[];

  const copy = () =>
    getCopySheetViewItems({
      viewItems,
      sourceSheetId: DEMO_SHEET,
      targetSheetId: NO_SHEET_ID,
      userId: 'user-1',
    });

  it('копирует только элементы нужного листа, вместе с вложениями любой глубины', () => {
    const result = copy();

    expect(result).toHaveLength(5);
    expect(result.map((item) => item.type)).toEqual(['box', 'text', 'box', 'chart', 'divider']);
  });

  it('генерирует новые id и сохраняет иерархию parentId', () => {
    const result = copy();
    const oldIds = viewItems.map((item) => item.id);

    result.forEach((item) => expect(oldIds).not.toContain(item.id));

    const [root, text, nestedBox, chart, divider] = result;
    expect(root.parentId).toEqual(NO_PARENT_ID);
    expect(text.parentId).toEqual(root.id);
    expect(nestedBox.parentId).toEqual(root.id);
    expect(chart.parentId).toEqual(nestedBox.id); // вложение третьего уровня
    expect(divider.parentId).toEqual(NO_PARENT_ID);
  });

  it('проставляет целевой лист, пустой bunchId и автора копии', () => {
    const result = copy();

    result.forEach((item) => {
      expect(item.sheetId).toEqual(NO_SHEET_ID);
      expect(item.bunchId).toEqual('');
      expect(item.createdAt.userId).toEqual('user-1');
      expect(item.lastChange.userId).toEqual('user-1');
    });
  });

  it('сохраняет порядок и не мутирует исходные элементы', () => {
    const result = copy();

    expect(result.map((item) => item.order)).toEqual([1000, 1000, 2000, 1000, 2000]);
    expect(viewItems[0].id).toEqual('1');
    expect(viewItems[0].sheetId).toEqual(DEMO_SHEET);
    expect(viewItems[0].parentId).toEqual(NO_PARENT_ID);
    expect((viewItems[0] as ViewItem).bunchId).toBeUndefined();
  });

  it('возвращает пустой массив, если на листе нет корневых элементов', () => {
    expect(
      getCopySheetViewItems({
        viewItems,
        sourceSheetId: 'empty-sheet',
        targetSheetId: NO_SHEET_ID,
        userId: 'user-1',
      }),
    ).toEqual([]);

    expect(
      getCopySheetViewItems({
        viewItems: [],
        sourceSheetId: DEMO_SHEET,
        targetSheetId: NO_SHEET_ID,
        userId: 'user-1',
      }),
    ).toEqual([]);
  });
});

// npm run test:unit get-copy-sheet-view-items.test.ts
