import { useUser } from 'entities/user';
import { useCallback, useMemo } from 'react';
import { usePages } from 'shared/lib/hooks';
import { NO_SHEET_ID } from 'entities/dashboard-view';
import { useCompany } from '../use-company';
import { CompanyDashboardAccessScheme } from './types';
import { checkDashboardAccess } from './utils';

export const useAccess = () => {
  const { paramsCompany, company } = useCompany();
  const { email } = useUser();
  const { dashboardSheetId } = usePages();

  /**
   * Имеет ли доступ к Просмотру Дашборда
   */
  const isDashboardAccessView = useMemo(
    () => checkDashboardAccess(paramsCompany, email, CompanyDashboardAccessScheme.AF, 'v', dashboardSheetId),
    [email, paramsCompany, dashboardSheetId],
  );

  /**
   * Имеет ли доступ к Редактированию Дашборда
   */
  const isDashboardAccessEdit = useMemo(
    () => checkDashboardAccess(paramsCompany, email, CompanyDashboardAccessScheme.AF, 'e', dashboardSheetId),
    [email, paramsCompany, dashboardSheetId],
  );

  /**
   * Имеет ли доступ к просмотру страницы по Id
   * используется в Sidebar для блокировки вкладок которые не открыты для общего доступа
   */
  const isDashboardAccessViewById = useCallback(
    (dashboardId: string) =>
      checkDashboardAccess(paramsCompany, email, CompanyDashboardAccessScheme.AF, 'v', dashboardId),
    [paramsCompany, email],
  );

  /**
   * Имеет ли доступ к Редактированию СВОЕГО дашборда (главный лист).
   * Нужно там, где действие выполняется не в просматриваемой компании, а в своей:
   * например копирование примера из «Примеров дашбордов» в собственный дашборд.
   */
  const isOwnDashboardAccessEdit = useMemo(() => {
    if (!company?.id) return false;

    return checkDashboardAccess(company, email, CompanyDashboardAccessScheme.AF, 'e', NO_SHEET_ID);
  }, [company, email]);

  return {
    isDashboardAccessView,
    isDashboardAccessEdit,
    isDashboardAccessViewById,
    isOwnDashboardAccessEdit,
  };
};
