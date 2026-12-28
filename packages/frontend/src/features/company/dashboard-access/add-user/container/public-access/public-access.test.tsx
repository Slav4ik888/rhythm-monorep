// packages/frontend/src/features/company/dashboard-access/add-user/container/public-access/public-access.test.tsx
// Переключатель «Публичный доступ к просмотру»: отправляет флаг только текущего листа
// и показывает пользователю отказ сервера (раньше ошибка терялась в консоли).

import { screen, fireEvent, waitFor } from '@testing-library/react';
import { renderPage } from 'shared/lib/tests/render-page';
import { PublicAccess } from './index';
import { updateCompany } from 'shared/api/features/company';
import { useCompanyStore } from 'entities/company';
import { useUI } from 'entities/ui';

jest.mock('shared/api/features/company', () => ({
  updateCompany: jest.fn(),
  getParamsCompany: jest.fn(),
  deleteSheet: jest.fn(),
}));

jest.mock('shared/lib/hooks', () => ({
  usePages: () => ({ dashboardSheetId: 'sheet-1' }),
}));

jest.mock('entities/ui', () => ({
  useUI: jest.fn(),
}));

const mockSetWarningMessage = jest.fn();

describe('features/company → PublicAccess (публичный доступ к листу)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSetWarningMessage.mockClear();

    (useUI as jest.Mock).mockReturnValue({ setWarningMessage: mockSetWarningMessage });
    (updateCompany as jest.Mock).mockResolvedValue(undefined);
    useCompanyStore.setState({
      loading: false,
      paramsCompany: { id: 'c1', dashboardPublicAccess: {} },
    } as never);
  });

  it('включает публичный доступ для текущего листа', () => {
    renderPage(<PublicAccess />);

    fireEvent.click(screen.getByRole('switch'));

    expect(updateCompany).toHaveBeenCalledTimes(1);
    expect(updateCompany).toHaveBeenCalledWith({
      id: 'c1',
      dashboardPublicAccess: { 'sheet-1': true },
    });
  });

  it('показывает подпись «Публичный доступ…», если доступ уже открыт', () => {
    useCompanyStore.setState({
      paramsCompany: { id: 'c1', dashboardPublicAccess: { 'sheet-1': true } },
    } as never);

    renderPage(<PublicAccess />);

    expect(screen.getByText('Публичный доступ к просмотру')).toBeInTheDocument();
    expect(screen.getByRole('switch')).toBeChecked();
  });

  it('отказ сервера (403) показывает предупреждением, а не теряет в консоли', async () => {
    (updateCompany as jest.Mock).mockRejectedValue({
      response: { status: 403, data: { general: 'Недостаточно прав' } },
    });

    renderPage(<PublicAccess />);
    fireEvent.click(screen.getByRole('switch'));

    await waitFor(() => expect(mockSetWarningMessage).toHaveBeenCalledWith('Недостаточно прав'));
  });

  it('переключатель заблокирован, пока идёт запрос', () => {
    useCompanyStore.setState({ loading: true } as never);

    renderPage(<PublicAccess />);

    expect(screen.getByRole('switch')).toBeDisabled();
  });
});
