// packages/frontend/src/entities/dashboard-templates/model/hooks/use-can-edit-templates/index.ts

import { useMemo } from 'react';
import { useUser, Role } from 'entities/user';

/**
 * Может ли пользователь менять глобальные шаблоны (примеры дашбордов).
 * Шаблоны общие для всех компаний, поэтому на бэкенде изменять и удалять их может только
 * владелец и привилегированные роли — `assertCanEditTemplates`
 * (`packages/backend/src/models/company/access/assert.ts`).
 * Остальным пользователям (в т.ч. с правом редактирования дашборда) шаблоны доступны
 * только для просмотра и копирования элементов в свой дашборд.
 */
export const useCanEditTemplates = (): boolean => {
  const { role } = useUser();

  return useMemo(() => role === Role.SUPER || role === Role.DEV || role === Role.OWNER, [role]);
};
