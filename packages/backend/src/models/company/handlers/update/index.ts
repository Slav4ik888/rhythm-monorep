import { creatorFixDate } from '../../../base';
import type { User } from '../../../user/types';
import { assertCanEditCompany, assertCanEditDashboard } from '../../access';
import { serviceGetCompany, serviceUpdateCompany } from '../../services';
import { PartialCompany } from '../../types';
import { validateCompanyData } from '../../validators';
import { filterCompanyData, isDashboardAccessOnlyUpdate } from '../../utils';

/** Аргументы для обновления компании */
export interface UpdateCompanyArgs {
  companyData: PartialCompany;
  user: User;
}

/**
 * Обновляет данные компании.
 *
 * Права:
 * - поля «Настройки доступа» к дашборду (`dashboardMembers`, `dashboardPublicAccess`)
 *   может менять и участник с правом редактирования дашборда (`a.f = 'e'`) — панель
 *   «Настройка доступа» часть редактирования дашборда;
 * - всё остальное (профиль компании: `companyName`, `logoUrl`, `sheets`, `customSettings`…)
 *   — только владелец или привилегированная роль.
 *
 * Запрещённые поля (ownerId, owner, status, createdAt, lastChange) отсекаются до проверки прав.
 *
 * @returns обновлённые данные компании
 */
export const updateCompanyModel = async (args: UpdateCompanyArgs): Promise<PartialCompany> => {
  const { companyData, user } = args;
  const companyId = companyData?.id;

  if (!companyId) {
    throw Object.assign(new Error('invalid body required field'), {
      statusCode: 400,
      body: { general: 'invalid body required field' },
    });
  }

  // Защита от mass assignment: убираем запрещённые поля
  const filtered = filterCompanyData(companyData);

  // Проверка прав: состав полей определяет, какие права нужны
  const company = await serviceGetCompany(companyId);
  if (isDashboardAccessOnlyUpdate(filtered)) assertCanEditDashboard(user, company);
  else assertCanEditCompany(user, company);

  // lastChange всегда проставляет сервер
  filtered.lastChange = creatorFixDate(user.id);

  validateCompanyData(filtered);

  return serviceUpdateCompany(filtered, user.id);
};

/** Сигнатура для обратной совместимости с Koa-контроллером */
export { updateCompanyModel as update };
