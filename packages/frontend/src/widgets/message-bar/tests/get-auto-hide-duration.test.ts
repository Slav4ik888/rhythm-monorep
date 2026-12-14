// packages/frontend/src/widgets/message-bar/tests/get-auto-hide-duration.test.ts
// Unit-тесты времени автозакрытия снекбара: null — без таймера (закрывает только пользователь).

import cfg from 'app/config';
import { getAutoHideDuration } from '../lib/get-auto-hide-duration';

describe('getAutoHideDuration', () => {
  it('null — не закрывать автоматически', () => {
    expect(getAutoHideDuration(null)).toBeNull();
  });

  it('число — берём его', () => {
    expect(getAutoHideDuration(5000)).toBe(5000);
  });

  it('undefined — дефолт из конфига', () => {
    expect(getAutoHideDuration(undefined)).toBe(cfg.DEFAULT_MESSAGE_TIMEOUT);
  });

  it('0 — дефолт из конфига (как раньше: timeout || cfg.DEFAULT_MESSAGE_TIMEOUT)', () => {
    expect(getAutoHideDuration(0)).toBe(cfg.DEFAULT_MESSAGE_TIMEOUT);
  });
});
