// packages/frontend/src/widgets/dashboard-templates/tests/add-to-dashboard-btn.test.tsx
// Копирование элемента шаблона в свой дашборд: доступно без прав на изменение шаблонов.

import { screen, fireEvent } from '@testing-library/react';
import { renderPage } from 'shared/lib/tests/render-page';
import { AddToDashboardBtn } from 'widgets/dashboard-templates/model/features/add-to-dashboard-btn';
import { useCanTemplateToDashboard, useDashboardTemplates } from 'entities/dashboard-templates';
import { getCopyViewItem, useDashboardViewServices } from 'features/dashboard-view';
import { useUser } from 'entities/user';
import { useUI } from 'entities/ui';
import { useAccess, useCompany } from 'entities/company';
import { NO_PARENT_ID, NO_SHEET_ID } from 'entities/dashboard-view';

// В моке намеренно НЕТ useCanEditTemplates: копирование из шаблона не должно зависеть
// от права менять сами шаблоны (его проверяют delete/create-кнопки).
jest.mock('entities/dashboard-templates', () => ({
  useDashboardTemplates: jest.fn(),
  useCanTemplateToDashboard: jest.fn(),
}));
jest.mock('features/dashboard-view', () => ({
  getCopyViewItem: jest.fn(),
  useDashboardViewServices: jest.fn(),
}));
jest.mock('entities/user', () => ({
  useUser: jest.fn(),
}));
jest.mock('entities/ui', () => ({
  useUI: jest.fn(),
}));
jest.mock('entities/company', () => ({
  useCompany: jest.fn(),
  useAccess: jest.fn(),
}));

const mockSetWarningMessage = jest.fn();
const mockSetOpened = jest.fn();
const mockServiceCreateGroupViewItems = jest.fn();

const template = {
  id: 'template-1',
  viewItems: { 'template-item-1': { id: 'template-item-1', type: 'box' } },
};

describe('widgets/dashboard-templates → AddToDashboardBtn (копирование в свой дашборд)', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    (useUser as jest.Mock).mockReturnValue({ userId: 'user-employee', role: 'Employee' });
    (useCompany as jest.Mock).mockReturnValue({ paramsCompanyId: 'company-1' });
    (useAccess as jest.Mock).mockReturnValue({ isDashboardAccessEdit: true });
    (useUI as jest.Mock).mockReturnValue({ setWarningMessage: mockSetWarningMessage });
    (useCanTemplateToDashboard as jest.Mock).mockReturnValue({ canAddFromTemplate: true });
    (useDashboardTemplates as jest.Mock).mockReturnValue({
      selectedId: 'template-item-1',
      selectedTemplate: template,
      setOpened: mockSetOpened,
    });
    (useDashboardViewServices as jest.Mock).mockReturnValue({
      selectedItem: undefined,
      viewItems: [],
      serviceCreateGroupViewItems: mockServiceCreateGroupViewItems,
    });
    (getCopyViewItem as jest.Mock).mockReturnValue([
      { id: 'copied-1', parentId: NO_PARENT_ID, type: 'box', bunchId: '' },
    ]);
  });

  it('сотрудник с правом редактирования дашборда копирует элемент шаблона в свою компанию', () => {
    renderPage(<AddToDashboardBtn type={'copyItemFirstOnly' as any} />);

    fireEvent.click(screen.getByText('1'));

    expect(getCopyViewItem).toHaveBeenCalledWith(
      { type: 'copyItemFirstOnly', id: 'template-item-1' },
      NO_PARENT_ID,
      [template.viewItems['template-item-1']],
      'user-employee',
    );
    expect(mockServiceCreateGroupViewItems).toHaveBeenCalledWith({
      companyId: 'company-1',
      bunchUpdatedMs: expect.any(Number),
      viewItems: [
        expect.objectContaining({
          id: 'copied-1',
          bunchId: expect.any(String),
          sheetId: NO_SHEET_ID,
        }),
      ],
      bunchAction: 'create',
    });
    expect(mockSetOpened).toHaveBeenCalledWith(false);
    expect(mockSetWarningMessage).not.toHaveBeenCalled();
  });

  it('без права редактирования дашборда показывает предупреждение и ничего не копирует', () => {
    (useAccess as jest.Mock).mockReturnValue({ isDashboardAccessEdit: false });
    renderPage(<AddToDashboardBtn type={'copyItemFirstOnly' as any} />);

    fireEvent.click(screen.getByText('1'));

    expect(mockSetWarningMessage).toHaveBeenCalledWith(
      'Нет прав на редактирование дашборда — добавлять элементы нельзя',
    );
    expect(getCopyViewItem).not.toHaveBeenCalled();
    expect(mockServiceCreateGroupViewItems).not.toHaveBeenCalled();
  });

  it('без выбранного элемента кнопка не рендерится', () => {
    (useDashboardTemplates as jest.Mock).mockReturnValue({
      selectedId: undefined,
      selectedTemplate: template,
      setOpened: mockSetOpened,
    });

    const { container } = renderPage(<AddToDashboardBtn type={'copyItemFirstOnly' as any} />);

    expect(container).toBeEmptyDOMElement();
  });
});
