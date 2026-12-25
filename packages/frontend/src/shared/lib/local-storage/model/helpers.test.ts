// packages/frontend/src/shared/lib/local-storage/model/helpers.test.ts
// Метка активной сессии: по ней 401 после холодного старта отличается от гостя.

import { clearSessionActive, getSessionActive, setSessionActive, setUserState } from './helpers';

describe('LS: метка активной сессии (sessionActive)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('по умолчанию метки нет — устройство не входило в систему', () => {
    expect(getSessionActive()).toBe(false);
  });

  it('setSessionActive ставит метку, clearSessionActive снимает', () => {
    setSessionActive();
    expect(getSessionActive()).toBe(true);

    clearSessionActive();
    expect(getSessionActive()).toBe(false);
  });

  it('метка переживает повторное чтение (лежит в localStorage с префиксом Rhythm-)', () => {
    setSessionActive();

    expect(localStorage.getItem('Rhythm-sessionActive')).toBe(JSON.stringify({ isActive: true }));
  });

  describe('миграция: вход был до появления метки', () => {
    it('ключа ещё нет — судим по сохранённому состоянию пользователя с auth: true', () => {
      setUserState('c1', { auth: true, user: {}, errors: {}, loading: false, _isLoaded: true } as never);

      expect(getSessionActive()).toBe(true);
    });

    it('состояние пользователя без auth не считается активной сессией', () => {
      setUserState('c1', { auth: false, user: {}, errors: {}, loading: false, _isLoaded: true } as never);

      expect(getSessionActive()).toBe(false);
    });

    it('после осознанного выхода метка false перебивает старый userState с auth: true', () => {
      setUserState('c1', { auth: true, user: {}, errors: {}, loading: false, _isLoaded: true } as never);
      clearSessionActive();

      expect(getSessionActive()).toBe(false);
    });
  });
});
