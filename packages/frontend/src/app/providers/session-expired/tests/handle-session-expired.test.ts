// packages/frontend/src/app/providers/session-expired/tests/handle-session-expired.test.ts
// Unit-тесты реакции приложения на 401: сброс сессии, постоянное сообщение, переход на /login.

import { AppRoutes, RoutePath } from 'app/providers/routes/config/routes';
import { useCompanyStore, type Company } from 'entities/company';
import { MessageCode, MessageType, useUIStore } from 'entities/ui';
import { useUserStore } from 'entities/user';
import { LS } from 'shared/lib/local-storage';
import { handleSessionExpired, isPublicPath, SESSION_EXPIRED_MESSAGE } from '../model/handle-session-expired';

const DASHBOARD_PATH = '/osqgNlwk1qf0lyswtMq6/dashboard';

describe('handleSessionExpired', () => {
  const navigate = jest.fn();

  beforeEach(() => {
    navigate.mockClear();
    localStorage.clear();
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

  describe('холодный старт с протухшей cookie (auth ещё false, метка сессии в LS есть)', () => {
    beforeEach(() => {
      LS.setSessionActive();
      useUserStore.setState({ auth: false, user: {} as never, _isLoaded: true });
    });

    it('сообщает о потере сессии и уводит на /login, запоминая путь возврата', () => {
      handleSessionExpired(navigate, DASHBOARD_PATH);

      expect(useUIStore.getState().message).toEqual({
        type: MessageType.WARNING,
        message: SESSION_EXPIRED_MESSAGE,
        timeout: null,
        code: MessageCode.SESSION_EXPIRED,
      });
      expect(useUIStore.getState().replacePath).toBe(DASHBOARD_PATH);
      expect(navigate).toHaveBeenCalledWith(RoutePath[AppRoutes.LOGIN], { replace: true });
    });

    it('на публичных маршрутах (/demo, /policy) молчит — там гость смотрит демо и политику', () => {
      handleSessionExpired(navigate, '/demo');
      handleSessionExpired(navigate, '/demo/promo-key');
      handleSessionExpired(navigate, '/policy?anchor=1');
      handleSessionExpired(navigate, RoutePath[AppRoutes.LOGIN]);

      expect(navigate).not.toHaveBeenCalled();
      expect(useUIStore.getState().message.message).toBeUndefined();
      expect(useUIStore.getState().replacePath).toBe('');
    });

    it('после осознанного выхода (метка снята) молчит на любом маршруте', () => {
      LS.clearSessionActive();

      handleSessionExpired(navigate, DASHBOARD_PATH);

      expect(navigate).not.toHaveBeenCalled();
      expect(useUIStore.getState().message.message).toBeUndefined();
    });
  });

  it('isPublicPath: публичные маршруты отделяются от рабочих', () => {
    expect(isPublicPath('/demo')).toBe(true);
    expect(isPublicPath('/demo/abc?x=1')).toBe(true);
    expect(isPublicPath('/policy')).toBe(true);
    expect(isPublicPath('/login')).toBe(true);
    expect(isPublicPath('/signup')).toBe(true);
    expect(isPublicPath(DASHBOARD_PATH)).toBe(false);
    expect(isPublicPath('/policy-extra')).toBe(false);
    expect(isPublicPath('')).toBe(false);
  });
});
