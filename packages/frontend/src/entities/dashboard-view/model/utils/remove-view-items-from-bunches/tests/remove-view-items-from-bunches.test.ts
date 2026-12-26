// packages/frontend/src/entities/dashboard-view/model/utils/remove-view-items-from-bunches/tests/remove-view-items-from-bunches.test.ts

import { removeViewItemsFromBunches } from '..';
import type { BunchesViewItem, ViewItem } from '../../../../types';

const item = (id: string, bunchId: string) => ({ id, bunchId }) as unknown as ViewItem;

describe('removeViewItemsFromBunches', () => {
  const bunches: BunchesViewItem = {
    'bunch-1': {
      'item-1': item('item-1', 'bunch-1'),
      'item-2': item('item-2', 'bunch-1'),
    },
    'bunch-2': {
      'item-3': item('item-3', 'bunch-2'),
    },
  };

  it('удаляет только указанные элементы, остальные остаются в кэше', () => {
    const res = removeViewItemsFromBunches(bunches, [{ id: 'item-1', bunchId: 'bunch-1' }]);

    expect(Object.keys(res['bunch-1'])).toEqual(['item-2']);
    expect(Object.keys(res['bunch-2'])).toEqual(['item-3']);
    // исходный объект не мутируется
    expect(Object.keys(bunches['bunch-1'])).toEqual(['item-1', 'item-2']);
  });

  it('пустой bunch удаляется из кэша целиком (сигнал «загрузить заново»)', () => {
    const res = removeViewItemsFromBunches(bunches, [{ id: 'item-3', bunchId: 'bunch-2' }]);

    expect(res['bunch-2']).toBeUndefined();
    expect(Object.keys(res['bunch-1'])).toEqual(['item-1', 'item-2']);
  });

  it('без bunchId удаляет элемент по id из всех bunch', () => {
    const res = removeViewItemsFromBunches(bunches, [{ id: 'item-3' }]);

    expect(res['bunch-2']).toBeUndefined();
    expect(Object.keys(res['bunch-1'])).toEqual(['item-1', 'item-2']);
  });

  it('не трогает кэш, если удаляемого элемента в нём нет', () => {
    const res = removeViewItemsFromBunches(bunches, [{ id: 'item-unknown', bunchId: 'bunch-1' }]);

    expect(res).toEqual(bunches);
  });

  it('пустой список удаляемых элементов возвращает кэш как есть', () => {
    expect(removeViewItemsFromBunches(bunches, [])).toBe(bunches);
  });

  it('не падает на пустом кэше', () => {
    expect(removeViewItemsFromBunches({}, [{ id: 'item-1', bunchId: 'bunch-1' }])).toEqual({});
  });
});
