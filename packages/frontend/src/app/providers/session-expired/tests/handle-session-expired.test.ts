// packages/frontend/src/app/providers/session-expired/tests/handle-session-expired.test.ts
// Unit-тесты реакции приложения на 401: сброс сессии, постоянное сообщение, переход на /login.

import { AppRoutes, RoutePath } from 'app/providers/routes/config/routes';
import { useCompanyStore, type Company } from 'entities/company';
import { MessageCode, MessageType, useUIStore } from 'entities/ui';
import { useUserStore } from 'entities/user';
import { handleSessionExpired, SESSION_EXPIRED_MESSAGE } from '../model/handle-session-expired';

describe('handleSessionExpired', () => {
  const navigate = jest.fn();

  beforeEach(() => {
    navigate.mockClear();
    useUserStore.setState({ auth: false, user: {} as never, _isLoaded: true });
    useCompanyStore.setState({
      company: {} as Company,
      paramsCompany: {} as never,
      storedCompany: {} as never,
    });
    useUIStore.setState({ message: {} as never, replacePath: '' });
  });

  it('сбрасывает пользователя и компанию, показывает постоянное сообщение и уводит на /login', () => {
    useUserStore.setState({ auth: true, user: { id: 'u1' } as never });
    useCompanyStore.setState({ company: { id: 'c1' } as Company });

    handleSessionExpired(navigate, '/company/c1/dashboard');

    expect(useUserStore.getState().auth).toBe(false);
    expect(useUserStore.getState().user).toEqual({});
    expect(useCompanyStore.getState().company).toEqual({});
    expect(useUIStore.getState().message).toEqual({
      type: MessageType.WARNING,
      message: SESSION_EXPIRED_MESSAGE,
      timeout: null, // без автозакрытия — закрывает только пользователь
      code: MessageCode.SESSION_EXPIRED,
    });
    expect(useUIStore.getState().replacePath).toBe('/company/c1/dashboard');
    expect(navigate).toHaveBeenCalledWith(RoutePath[AppRoutes.LOGIN], { replace: true });
  });

  it('ничего не делает для гостя (auth === false) — 401 от getAuth это норма', () => {
    handleSessionExpired(navigate, '/policy');

    expect(navigate).not.toHaveBeenCalled();
    expect(useUIStore.getState().message.message).toBeUndefined();
    expect(useUIStore.getState().replacePath).toBe('');
  });

  it('не запоминает /login как путь возврата', () => {
    useUserStore.setState({ auth: true });

    handleSessionExpired(navigate, RoutePath[AppRoutes.LOGIN]);

    expect(useUIStore.getState().replacePath).toBe('');
    expect(navigate).toHaveBeenCalledWith(RoutePath[AppRoutes.LOGIN], { replace: true });
  });

  it('без fromPath берёт текущий путь из window.location', () => {
    useUserStore.setState({ auth: true });

    handleSessionExpired(navigate);

    expect(useUIStore.getState().replacePath).toBe(`${window.location.pathname}${window.location.search}`);
  });
});
