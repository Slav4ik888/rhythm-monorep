// packages/frontend/src/widgets/message-bar/lib/get-auto-hide-duration.ts

import cfg from 'app/config';

/**
 * Время автозакрытия снекбара в мс для MUI Snackbar.
 * null — не заводить таймер: сообщение закрывает только пользователь.
 * 0/undefined — дефолт из конфига (старое поведение `timeout || cfg.DEFAULT_MESSAGE_TIMEOUT`).
 */
export const getAutoHideDuration = (timeout?: number | null): number | null => {
  if (timeout === null) return null;

  return timeout || cfg.DEFAULT_MESSAGE_TIMEOUT;
};
