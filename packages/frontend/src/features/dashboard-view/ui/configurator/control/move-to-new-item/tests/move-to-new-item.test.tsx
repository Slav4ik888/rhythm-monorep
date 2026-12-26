// packages/frontend/src/features/dashboard-view/ui/configurator/control/move-to-new-item/tests/move-to-new-item.test.tsx
// Тест кнопки «Создать новый Box и перенести в него этот элемент».
// Главное правило: элемент получает parentId на новый Box ТОЛЬКО после успешного создания Box.
// Иначе элемент остаётся с parentId на несуществующего родителя и пропадает с дашборда.

import { fireEvent, screen, waitFor } from '@testing-library/react';
import { MoveToNewItem } from '../ui';
import { renderPage } from 'shared/lib/tests/render-page';
import { ORDER_STEP } from 'entities/dashboard-view/consts/consts';

const mockSelectedItem = {
  id: 'item-1',
  bunchId: 'bunch-1',
  parentId: 'parent-1',
  sheetId: 'sheet-1',
  order: 3000,
  type: 'digitIndicator',
};

const mockViewItems = [
  { id: 'parent-1', bunchId: 'bunch-1', parentId: 'no_parentId', order: 1000, type: 'box' },
  mockSelectedItem,
];

const mockCreateGroupViewItems = jest.fn();
const mockUpdateViewItems = jest.fn();

jest.mock('features/dashboard-view', () => ({
  useDashboardViewServices: () => ({
    selectedItem: mockSelectedItem,
    viewItems: mockViewItems,
    serviceCreateGroupViewItems: mockCreateGroupViewItems,
    serviceUpdateViewItems: mockUpdateViewItems,
  }),
}));

jest.mock('entities/user', () => ({
  useUser: () => ({ userId: 'user-1' }),
}));

jest.mock('entities/company', () => ({
  useCompany: () => ({ paramsCompanyId: 'comp-1' }),
}));

const clickMoveToNewBox = () => fireEvent.click(screen.getByRole('button', { name: /box/i }));

describe('MoveToNewItem', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('переносит элемент в новый Box только после успешного создания Box', async () => {
    let resolveCreate: (created: boolean) => void = () => {};
    mockCreateGroupViewItems.mockReturnValue(
      new Promise<boolean>((res) => {
        resolveCreate = res;
      }),
    );

    renderPage(<MoveToNewItem />);
    clickMoveToNewBox();

    await waitFor(() => expect(mockCreateGroupViewItems).toHaveBeenCalledTimes(1));

    // Создаём Box в свободном bunch (bunch-1 не заполнен) на месте элемента
    const createPayload = mockCreateGroupViewItems.mock.calls[0][0];
    const newBox = createPayload.viewItems[0];
    expect(createPayload.companyId).toBe('comp-1');
    expect(createPayload.bunchAction).toBe('update');
    expect(newBox).toEqual(
      expect.objectContaining({
        type: 'box',
        bunchId: 'bunch-1',
        parentId: 'parent-1',
        order: 3000,
        sheetId: 'sheet-1',
      }),
    );

    // Пока Box не создан — элемент не переносим
    expect(mockUpdateViewItems).not.toHaveBeenCalled();

    resolveCreate(true);

    await waitFor(() => expect(mockUpdateViewItems).toHaveBeenCalledTimes(1));

    const updatePayload = mockUpdateViewItems.mock.calls[0][0];
    expect(updatePayload.companyId).toBe('comp-1');
    expect(updatePayload.viewItems).toEqual([
      {
        id: 'item-1',
        bunchId: 'bunch-1',
        parentId: newBox.id,
        order: ORDER_STEP,
      },
    ]);
    expect(updatePayload.newStoredViewItem.parentId).toBe(newBox.id);
  });

  it('не переносит элемент, если Box создать не удалось (элемент не осиротеет)', async () => {
    mockCreateGroupViewItems.mockResolvedValue(false);

    renderPage(<MoveToNewItem />);
    clickMoveToNewBox();

    await waitFor(() => expect(mockCreateGroupViewItems).toHaveBeenCalledTimes(1));
    // Даём отработать продолжению обработчика после await
    await new Promise((res) => {
      setTimeout(res, 0);
    });

    expect(mockUpdateViewItems).not.toHaveBeenCalled();
  });
});
