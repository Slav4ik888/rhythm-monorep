// packages/frontend/src/features/company/dashboard-access/add-user/container/actions/actions.test.tsx
// Кнопка «Сохранить» в «Настройке доступа»: добавляет участника и не исчезает при отказе сервера.

import { MutableRefObject } from 'react';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import { renderPage } from 'shared/lib/tests/render-page';
import { Actions } from './index';
import { updateCompany } from 'shared/api/features/company';
import { useCompanyStore } from 'entities/company';

jest.mock('shared/api/features/company', () => ({
  updateCompany: jest.fn(),
  getParamsCompany: jest.fn(),
  deleteSheet: jest.fn(),
}));

const renderActions = (selectedEmail: string) =>
  renderPage(
    <Actions
      selectedEmail={selectedEmail}
      existingEmail={undefined}
      selectedAccessLevel='v'
      setSelectedEmail={jest.fn()}
      ref={{ current: null } as MutableRefObject<HTMLInputElement | null>}
    />,
  );

describe('features/company → Actions (сохранение доступа к дашборду)', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    (updateCompany as jest.Mock).mockResolvedValue(undefined);
    useCompanyStore.setState({
      loading: false,
      errors: {},
      paramsCompany: { id: 'c1', dashboardMembers: [{ e: 'owner@mail.ru' }] },
      storedCompany: { id: 'c1', dashboardMembers: [{ e: 'owner@mail.ru' }] },
    } as never);
  });

  it('добавляет участника в dashboardMembers', () => {
    renderActions('new@mail.ru');

    fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }));

    expect(updateCompany).toHaveBeenCalledTimes(1);
    expect(updateCompany).toHaveBeenCalledWith({
      id: 'c1',
      dashboardMembers: [{ e: 'owner@mail.ru' }, { e: 'new@mail.ru', a: { f: 'v' } }],
    });
  });

  it('при отказе сервера блок не исчезает: видна и ошибка, и кнопка повтора', () => {
    useCompanyStore.setState({ errors: { general: 'Недостаточно прав' } } as never);

    renderActions('');

    expect(screen.getByText('Недостаточно прав')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Сохранить' })).toBeInTheDocument();
  });

  it('reject от сервера гасится — нет unhandled rejection', async () => {
    (updateCompany as jest.Mock).mockRejectedValue(new Error('403'));

    renderActions('new@mail.ru');
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }));

    await waitFor(() => expect(updateCompany).toHaveBeenCalledTimes(1));
    // Если reject не погашен, тест упадёт на unhandled rejection
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 0);
    });
  });

  it('без корректного email и без ошибок блок не рендерится', () => {
    const { container } = renderActions('not-an-email');

    expect(container).toBeEmptyDOMElement();
  });
});
