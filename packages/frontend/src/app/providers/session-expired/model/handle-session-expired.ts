// packages/frontend/src/app/providers/session-expired/model/handle-session-expired.ts

import { useCompanyStore, type Company } from 'entities/company';
import { MessageCode, MessageType, useUIStore } from 'entities/ui';
import { useUserStore } from 'entities/user';
import { AppRoutes, RoutePath } from 'app/providers/routes/config/routes';

/** Текст постоянного сообщения при истёкшей сессии */
export const SESSION_EXPIRED_MESSAGE = 'Сессия истекла. Войдите в систему заново.';

export type SessionNavigate = (path: string, options?: { replace?: boolean }) => void;

/**
 * Реакция на 401 от API (сессия потеряна): сбрасываем пользователя и компанию, показываем
 * постоянное сообщение (без таймера — закрывает только пользователь) и уводим на страницу входа,
 * запоминая путь возврата.
 *
 * Гость (auth === false) — no-op: getAuth на старте тоже отвечает 401, и для гостя это норма.
 */
export const handleSessionExpired = (navigate: SessionNavigate, fromPath?: string): void => {
  const userState = useUserStore.getState();
  if (!userState.auth) return;

  const from = fromPath ?? `${window.location.pathname}${window.location.search}`;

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
