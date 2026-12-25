// packages/frontend/src/app/providers/session-expired/tests/session-expired-handler.test.tsx
// Интеграционный тест связки api → приложение: 401 даёт постоянное сообщение и переход на /login.

import { act } from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { setUnauthorizedHandler } from 'shared/api';
import { MessageCode, MessageType, useUIStore } from 'entities/ui';
import { useCompanyStore, type Company } from 'entities/company';
import { useUserStore } from 'entities/user';
import { LS } from 'shared/lib/local-storage';
import { SESSION_EXPIRED_MESSAGE } from '../model/handle-session-expired';
import { SessionExpiredHandler } from '../ui/session-expired-handler';

// api-слой тянет axios и config — в этом тесте нужен только сам факт регистрации обработчика
jest.mock('shared/api', () => ({
  setUnauthorizedHandler: jest.fn(),
  api: { get: jest.fn(), post: jest.fn(), patch: jest.fn() },
  API_PATHS: {},
}));

const LocationProbe = () => {
  const { pathname, search } = useLocation();
  return <div data-testid='location'>{`${pathname}${search}`}</div>;
};

const renderHandler = (entry = '/') =>
  render(
    <MemoryRouter initialEntries={[entry]}>
      <SessionExpiredHandler />
      <LocationProbe />
    </MemoryRouter>,
  );

describe('SessionExpiredHandler', () => {
  const unsubscribe = jest.fn();
  let registeredHandler: (() => void) | undefined;

  beforeEach(() => {
    unsubscribe.mockClear();
    registeredHandler = undefined;
    localStorage.clear();

    (setUnauthorizedHandler as jest.Mock).mockImplementation((handler: (() => void) | null) => {
      registeredHandler = handler ?? undefined;
      return unsubscribe;
    });

    useUserStore.setState({ auth: false, user: {} as never, _isLoaded: true });
    useCompanyStore.setState({
      company: {} as Company,
      paramsCompany: {} as never,
      storedCompany: {} as never,
    });
    useUIStore.setState({ message: {} as never, replacePath: '' });
  });

  it('ничего не рендерит, регистрирует обработчик 401 и снимает его при размонтировании', () => {
    const { container, unmount } = render(
      <MemoryRouter>
        <SessionExpiredHandler />
      </MemoryRouter>,
    );

    expect(container).toBeEmptyDOMElement();
    expect(setUnauthorizedHandler).toHaveBeenCalledTimes(1);
    expect(typeof registeredHandler).toBe('function');

    unmount();
    expect(unsubscribe).toHaveBeenCalledTimes(1);
  });

  it('401 от API: сбрасывает сессию, показывает постоянное сообщение и уводит на /login', () => {
    useUserStore.setState({ auth: true, user: { id: 'u1' } as never });
    useCompanyStore.setState({ company: { id: 'c1' } as Company });

    const { getByTestId } = renderHandler('/company/c1/dashboard?sheet=2');

    act(() => registeredHandler?.());

    expect(useUserStore.getState().auth).toBe(false);
    expect(useCompanyStore.getState().company).toEqual({});
    expect(useUIStore.getState().message).toEqual({
      type: MessageType.WARNING,
      message: SESSION_EXPIRED_MESSAGE,
      timeout: null, // без таймера — закрывает только пользователь
      code: MessageCode.SESSION_EXPIRED,
    });
    expect(useUIStore.getState().replacePath).toBe('/company/c1/dashboard?sheet=2');
    expect(getByTestId('location').textContent).toBe('/login');
  });

  it('для гостя (auth === false) 401 не уводит на /login и не показывает сообщение', () => {
    const { getByTestId } = renderHandler('/policy');

    act(() => registeredHandler?.());

    expect(getByTestId('location').textContent).toBe('/policy');
    expect(useUIStore.getState().message.message).toBeUndefined();
  });

  it('холодный старт с протухшей cookie: 401 на дашборде даёт сообщение и переход на /login', () => {
    LS.setSessionActive(); // устройство уже входило в систему, но auth в памяти ещё false
    useUserStore.setState({ auth: false, user: {} as never, _isLoaded: false });

    const { getByTestId } = renderHandler('/osqgNlwk1qf0lyswtMq6/dashboard');

    act(() => registeredHandler?.());

    expect(useUIStore.getState().message).toEqual({
      type: MessageType.WARNING,
      message: SESSION_EXPIRED_MESSAGE,
      timeout: null,
      code: MessageCode.SESSION_EXPIRED,
    });
    expect(useUIStore.getState().replacePath).toBe('/osqgNlwk1qf0lyswtMq6/dashboard');
    expect(getByTestId('location').textContent).toBe('/login');
  });

  it('после повторного входа сообщение «Сессия истекла» снимается', () => {
    useUIStore.setState({
      message: {
        type: MessageType.WARNING,
        message: SESSION_EXPIRED_MESSAGE,
        timeout: null,
        code: MessageCode.SESSION_EXPIRED,
      },
    });

    renderHandler();

    expect(useUIStore.getState().message.code).toBe(MessageCode.SESSION_EXPIRED);

    act(() => useUserStore.setState({ auth: true }));

    expect(useUIStore.getState().message.message).toBeUndefined();
  });

  it('обычные сообщения не трогает даже при авторизованном пользователе', () => {
    useUserStore.setState({ auth: true });
    useUIStore.setState({
      message: { type: MessageType.SUCCESS, message: 'Данные сохранены', timeout: 3000 },
    });

    renderHandler();

    expect(useUIStore.getState().message.message).toBe('Данные сохранены');
  });
});
