// packages/backend/src/models/company/utils/filter-company-data/index.ts

import { pick } from '../../../../shared/utils/objects/pick';
import type { PartialCompany } from '../../types';

/** Поля компании, которые разрешено обновлять через /company/update */
export const COMPANY_UPDATE_ALLOWED_FIELDS = [
  'id',
  'companyName',
  'logoUrl',
  'googleData',
  'customSettings',
  'sheets',
  'dashboardMembers',
  'companyMembers',
  'dashboardPublicAccess',
] as const;

/**
 * Поля «Настройки доступа» к дашборду: состав участников и публичный доступ.
 * Их разрешено менять не только владельцу, но и участнику с правом редактирования
 * дашборда (`a.f = 'e'`) — панель «Настройка доступа» часть редактирования дашборда.
 */
export const COMPANY_DASHBOARD_ACCESS_FIELDS = ['dashboardMembers', 'dashboardPublicAccess'] as const;

/** Есть ли в запросе поля профиля компании (всё, кроме id и доступа к дашборду) */
export const isDashboardAccessOnlyUpdate = (company: PartialCompany): boolean => {
  const accessFields: readonly string[] = COMPANY_DASHBOARD_ACCESS_FIELDS;

  return Object.keys(company || {}).every((field) => field === 'id' || accessFields.includes(field));
};

/**
 * Оставляет только разрешённые поля компании (защита от mass assignment).
 * Запрещено менять через update: ownerId, owner, status, createdAt, lastChange.
 */
export const filterCompanyData = (company: PartialCompany): PartialCompany =>
  pick(company, COMPANY_UPDATE_ALLOWED_FIELDS);
