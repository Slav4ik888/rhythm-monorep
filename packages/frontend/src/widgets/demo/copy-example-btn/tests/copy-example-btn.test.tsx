// packages/frontend/src/widgets/demo/copy-example-btn/tests/copy-example-btn.test.tsx
// Копирование демо-примера в свой дашборд: доступно только редактору СВОЕГО дашборда.

import { screen, fireEvent, waitFor } from '@testing-library/react';
import { renderPage } from 'shared/lib/tests/render-page';
import { CopyExampleBtn } from 'widgets/demo/copy-example-btn';
import { useAccess, useCompany } from 'entities/company';
import { useUser } from 'entities/user';
import { useUI } from 'entities/ui';
import { NO_PARENT_ID, NO_SHEET_ID, useDashboardViewState } from 'entities/dashboard-view';
import { useCreateGroupViewItemsMutation } from 'shared/api/hooks';

// Разрываем циклическую зависимость (см. smoke-тесты страниц).
jest.mock('app/providers/routes', () => {
  const { AppRoutes, RoutePath, RouteName } = jest.requireActual('app/providers/routes/config/routes');
  return { AppRoutes, RoutePath, RouteName };
});

jest.mock('entities/company', () => ({
  useCompany: jest.fn(),
  useAccess: jest.fn(),
}));
jest.mock('entities/user', () => ({
  useUser: jest.fn(),
}));
jest.mock('entities/ui', () => ({
  useUI: jest.fn(),
}));
jest.mock('entities/dashboard-view', () => ({
  ...jest.requireActual('entities/dashboard-view'),
  useDashboardViewState: jest.fn(),
}));
jest.mock('shared/api/hooks', () => ({
  useCreateGroupViewItemsMutation: jest.fn(),
}));

const DEMO_COMPANY_ID = 'demoPecarColor_JlY5D';
const OWN_COMPANY_ID = 'company-own';

const mockCreateGroupViewItems = jest.fn();
const mockSetSuccessMessage = jest.fn();
const mockSetWarningMessage = jest.fn();

const demoViewItems = {
  'demo-root': { id: 'demo-root', parentId: NO_PARENT_ID, sheetId: NO_SHEET_ID, type: 'box', order: 1000 },
  'demo-text': { id: 'demo-text', parentId: 'demo-root', sheetId: NO_SHEET_ID, type: 'text', order: 1000 },
};

describe('widgets/demo → CopyExampleBtn (копирование примера в свой дашборд)', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    mockCreateGroupViewItems.mockResolvedValue(undefined);

    (useUser as jest.Mock).mockReturnValue({ userId: 'user-employee' });
    (useCompany as jest.Mock).mockReturnValue({ companyId: OWN_COMPANY_ID, paramsCompanyId: DEMO_COMPANY_ID });
    (useAccess as jest.Mock).mockReturnValue({ isOwnDashboardAccessEdit: true });
    (useUI as jest.Mock).mockReturnValue({
      setSuccessMessage: mockSetSuccessMessage,
      setWarningMessage: mockSetWarningMessage,
    });
    (useDashboardViewState as jest.Mock).mockReturnValue({ entities: demoViewItems });
    (useCreateGroupViewItemsMutation as jest.Mock).mockReturnValue({ mutateAsync: mockCreateGroupViewItems });
  });

  it('копирует весь лист примера в свой дашборд и сообщает об успехе', async () => {
    renderPage(<CopyExampleBtn />);

    fireEvent.click(screen.getByText('Скопировать в мой дашборд'));

    await waitFor(() => expect(mockCreateGroupViewItems).toHaveBeenCalledTimes(1));

    const payload = mockCreateGroupViewItems.mock.calls[0][0];
    expect(payload.companyId).toEqual(OWN_COMPANY_ID);
    expect(payload.bunchAction).toEqual('create');
    expect(payload.bunchUpdatedMs).toEqual(expect.any(Number));
    // Копируем весь лист примера: корень + вложение, с новыми id и в корневой лист своего дашборда
    expect(payload.viewItems).toHaveLength(2);
    payload.viewItems.forEach((item: any) => {
      expect(item.id).not.toEqual('demo-root');
      expect(item.id).not.toEqual('demo-text');
      expect(item.sheetId).toEqual(NO_SHEET_ID);
      expect(item.bunchId).toEqual(expect.any(String));
      expect(item.bunchId).toHaveLength(36); // uuid
    });
    expect(payload.viewItems[1].parentId).toEqual(payload.viewItems[0].id);

    expect(mockSetSuccessMessage).toHaveBeenCalledWith('Пример скопирован в ваш дашборд');
    expect(mockSetWarningMessage).not.toHaveBeenCalled();
    expect(await screen.findByText('Открыть мой дашборд')).toBeInTheDocument();
  });

  it('без права редактирования своего дашборда показывает пояснение без кнопки', () => {
    (useAccess as jest.Mock).mockReturnValue({ isOwnDashboardAccessEdit: false });

    renderPage(<CopyExampleBtn />);

    expect(screen.queryByText('Скопировать в мой дашборд')).not.toBeInTheDocument();
    expect(
      screen.getByText('Копирование примера доступно пользователю с правом редактирования дашборда в своей компании'),
    ).toBeInTheDocument();
  });

  it('на своём дашборде (не демо) ничего не рендерит', () => {
    (useCompany as jest.Mock).mockReturnValue({ companyId: OWN_COMPANY_ID, paramsCompanyId: OWN_COMPANY_ID });

    const { container } = renderPage(<CopyExampleBtn />);

    expect(container).toBeEmptyDOMElement();
  });

  it('гостю (не авторизован) ничего не рендерит', () => {
    (useUser as jest.Mock).mockReturnValue({ userId: undefined });

    const { container } = renderPage(<CopyExampleBtn />);

    expect(container).toBeEmptyDOMElement();
  });

  it('при ошибке API показывает предупреждение и не рисует ссылку на дашборд', async () => {
    mockCreateGroupViewItems.mockRejectedValue(new Error('403'));

    renderPage(<CopyExampleBtn />);

    fireEvent.click(screen.getByText('Скопировать в мой дашборд'));

    await waitFor(() =>
      expect(mockSetWarningMessage).toHaveBeenCalledWith('Не удалось скопировать пример — попробуйте ещё раз'),
    );
    expect(mockSetSuccessMessage).not.toHaveBeenCalled();
    expect(screen.queryByText('Открыть мой дашборд')).not.toBeInTheDocument();
  });
});
