// packages/frontend/src/app/providers/session-expired/model/handle-session-expired.ts

import { useCompanyStore, type Company } from 'entities/company';
import { MessageCode, MessageType, useUIStore } from 'entities/ui';
import { useUserStore } from 'entities/user';
import { AppRoutes, RoutePath } from 'app/providers/routes/config/routes';
import { LS } from 'shared/lib/local-storage';

/** Текст постоянного сообщения при истёкшей сессии */
export const SESSION_EXPIRED_MESSAGE = 'Сессия истекла. Войдите в систему заново.';

export type SessionNavigate = (path: string, options?: { replace?: boolean }) => void;

/**
 * Маршруты, открытые без входа. На них 401 от getAuth — норма (гость смотрит демо или политику),
 * поэтому сообщение «Сессия истекла» и переход на /login там не нужны.
 */
const PUBLIC_PATH_PREFIXES = [
  RoutePath[AppRoutes.LOGIN],
  RoutePath[AppRoutes.SIGNUP],
  RoutePath[AppRoutes.POLICY],
  RoutePath[AppRoutes.DEMO], // покрывает и /demo/:key
];

/** Публичный ли маршрут (без query/hash) */
export const isPublicPath = (path: string): boolean => {
  const clean = (path || '').split(/[?#]/)[0] || '';
  return PUBLIC_PATH_PREFIXES.some((prefix) => clean === prefix || clean.startsWith(`${prefix}/`));
};

/**
 * Реакция на 401 от API (сессия потеряна): сбрасываем пользователя и компанию, показываем
 * постоянное сообщение (без таймера — закрывает только пользователь) и уводим на страницу входа,
 * запоминая путь возврата.
 *
 * Когда считаем, что сессия потеряна:
 * 1. `auth === true` — сессия жила в памяти и умерла посреди работы (логаут в другом месте и т.п.);
 * 2. `auth === false`, но в LS стоит метка `sessionActive` (устройство уже входило в систему),
 *    а маршрут не публичный — холодный старт с протухшей cookie. Cookie сессии Firebase живёт
 *    один день (`cfg.SESSION_EXP`), поэтому «долго не входил» + открытая по закладке страница
 *    даёт именно этот случай. Без метки 401 от `getAuth` неотличим от гостевого.
 *
 * Гость (метки нет) — no-op: getAuth на старте тоже отвечает 401, и для гостя это норма.
 */
export const handleSessionExpired = (navigate: SessionNavigate, fromPath?: string): void => {
  const userState = useUserStore.getState();
  const from = fromPath ?? `${window.location.pathname}${window.location.search}`;

  const isLostInMemory = userState.auth;
  const isLostAfterReload = LS.getSessionActive() && !isPublicPath(from);

  if (!isLostInMemory && !isLostAfterReload) return;

  userState.clearUser();
  useCompanyStore.getState().setCompany({} as Company);

  const { setMessage, setReplacePath } = useUIStore.getState();
  setMessage({
    type: MessageType.WARNING,
    message: SESSION_EXPIRED_MESSAGE,
    timeout: null, // без автозакрытия
    code: MessageCode.SESSION_EXPIRED,
  });
  // Не запоминаем /login как путь возврата — иначе после входа останемся на форме входа
  if (from && from !== RoutePath[AppRoutes.LOGIN]) setReplacePath(from);

  navigate(RoutePath[AppRoutes.LOGIN], { replace: true });
};
