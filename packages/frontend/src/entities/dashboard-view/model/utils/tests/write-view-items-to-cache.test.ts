// packages/frontend/src/entities/dashboard-view/model/utils/tests/write-view-items-to-cache.test.ts
// Unit-тесты записи view-элементов в локальный кэш bunches и меток версий.
// Главное: в кэш не должен попадать «огрызок» элемента (частичный объект из update),
// и группа с таким огрызком не должна считаться «свежей».

import { writeViewItemsToCache } from '../write-view-items-to-cache';
import { LS } from 'shared/lib/local-storage';
import type { BunchesViewItem, ViewItem } from '../../../types';

jest.mock('shared/lib/local-storage', () => ({
  LS: {
    getBunches: jest.fn(),
    setBunches: jest.fn(),
    getViewBunchesUpdated: jest.fn(),
    setViewBunchesUpdated: jest.fn(),
  },
}));

const COMPANY_ID = 'company-1';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const fullItem = (id: string, bunchId = 'b-1'): ViewItem => ({ id, bunchId, type: 'box' }) as any;
// Частичное обновление: id, bunchId, parentId, order — без type/styles/settings
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const partialItem = (id: string, bunchId = 'b-1'): ViewItem => ({ id, bunchId, parentId: 'p-1', order: 2000 }) as any;

const mockedLS = LS as jest.Mocked<typeof LS>;

describe('writeViewItemsToCache', () => {
  beforeEach(() => {
    mockedLS.getBunches.mockReturnValue({} as BunchesViewItem);
    mockedLS.getViewBunchesUpdated.mockReturnValue({});
  });

  it('созданный (полный) элемент пишется в кэш, метка группы ставится', () => {
    writeViewItemsToCache(COMPANY_ID, [fullItem('i-1')], 500);

    expect(mockedLS.setBunches).toHaveBeenCalledWith(COMPANY_ID, {
      'b-1': { 'i-1': fullItem('i-1') },
    });
    expect(mockedLS.setViewBunchesUpdated).toHaveBeenCalledWith(COMPANY_ID, { 'b-1': 500 });
  });

  it('частичное обновление элемента, который уже есть в кэше, дописывается (merge) и метка ставится', () => {
    mockedLS.getBunches.mockReturnValue({ 'b-1': { 'i-1': fullItem('i-1') } } as BunchesViewItem);

    writeViewItemsToCache(COMPANY_ID, [partialItem('i-1')], 500);

    const cached = mockedLS.setBunches.mock.calls[0][1] as BunchesViewItem;
    expect(cached['b-1']['i-1']).toEqual({
      id: 'i-1',
      bunchId: 'b-1',
      type: 'box',
      parentId: 'p-1',
      order: 2000,
    });
    expect(mockedLS.setViewBunchesUpdated).toHaveBeenCalledWith(COMPANY_ID, { 'b-1': 500 });
  });

  it('частичное обновление элемента, которого нет в кэше, НЕ создаёт огрызок в bunches', () => {
    writeViewItemsToCache(COMPANY_ID, [partialItem('i-2')], 500);

    expect(mockedLS.setBunches).not.toHaveBeenCalled();
  });

  it('метка версии группы с огрызком снимается — группа перезапросится с сервера', () => {
    mockedLS.getViewBunchesUpdated.mockReturnValue({ 'b-1': 400, 'b-2': 300 });

    writeViewItemsToCache(COMPANY_ID, [partialItem('i-2', 'b-1')], 500);

    expect(mockedLS.setViewBunchesUpdated).toHaveBeenCalledWith(COMPANY_ID, { 'b-2': 300 });
  });

  it('если часть элементов пишется, а часть — огрызки, метка снимается только у группы с огрызком', () => {
    mockedLS.getBunches.mockReturnValue({ 'b-1': { 'i-1': fullItem('i-1', 'b-1') } } as BunchesViewItem);
    mockedLS.getViewBunchesUpdated.mockReturnValue({ 'b-1': 400 });

    writeViewItemsToCache(COMPANY_ID, [partialItem('i-1', 'b-1'), partialItem('i-9', 'b-3')], 500);

    const cached = mockedLS.setBunches.mock.calls[0][1] as BunchesViewItem;
    expect(Object.keys(cached['b-1'])).toEqual(['i-1']);
    expect(cached['b-3']).toBeUndefined();
    expect(mockedLS.setViewBunchesUpdated).toHaveBeenCalledWith(COMPANY_ID, { 'b-1': 500 });
  });
});
