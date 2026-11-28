// packages/frontend/src/widgets/demo/model/utils/is-demo-company-id/index.ts

import { DEMO_PAGES } from '../../constants';

/**
 * Id демо-компаний («Примеры дашбордов»).
 * Берём из route (`/:companyId/dashboard`), чтобы список не пришлось дублировать:
 * один источник правды — DEMO_PAGES.
 */
const DEMO_COMPANY_IDS: string[] = DEMO_PAGES.map((page) => page.route.split('/').filter(Boolean)[0]).filter(Boolean);

/** Список id демо-компаний */
export const getDemoCompanyIds = (): string[] => DEMO_COMPANY_IDS;

/**
 * Является ли компания демо-витриной.
 * Дашборды демо-компаний нельзя редактировать — их можно только смотреть
 * и копировать в свой дашборд.
 */
export const isDemoCompanyId = (companyId?: string): boolean =>
  Boolean(companyId) && DEMO_COMPANY_IDS.includes(companyId as string);
