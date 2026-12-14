// packages/frontend/src/app/providers/session-expired/ui/session-expired-handler.tsx

import { FC, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { setUnauthorizedHandler } from 'shared/api';
import { MessageCode, useUIStore } from 'entities/ui';
import { useUserStore } from 'entities/user';
import { handleSessionExpired } from '../model/handle-session-expired';

/**
 * Связывает api-слой с приложением: на 401 от любого запроса — сброс сессии, постоянное
 * сообщение «Сессия истекла» и переход на /login. Рендерит null, ставится один раз в App.
 */
export const SessionExpiredHandler: FC = () => {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const auth = useUserStore((state) => state.auth);

  // Регистрируем обработчик 401; cleanup снимает его при размонтировании.
  // Текущий путь передаём, чтобы после повторного входа вернуть пользователя на его страницу.
  useEffect(
    () => setUnauthorizedHandler(() => handleSessionExpired(navigate, `${pathname}${search}`)),
    [navigate, pathname, search],
  );

  // Вошёл заново — сообщение «Сессия истекла» больше не актуально
  useEffect(() => {
    if (!auth) return;

    const { message, clearMessage } = useUIStore.getState();
    if (message?.code === MessageCode.SESSION_EXPIRED) clearMessage();
  }, [auth]);

  return null;
};
