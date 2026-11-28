import { memo, useEffect } from 'react';
import { useAccess, useCompany } from 'entities/company';
import { getInitialState as getInitialStateData, useDashboardData } from 'entities/dashboard-data';
import { DashboardBodyWrapper } from './wrapper';
import { DashboardBodyPanel, DashboardBodyContent } from 'widgets/dashboard-view';
import { getInitialState as getInitialStateView, useDashboardViewActions } from 'entities/dashboard-view';
import { ViewItemConfigurator } from 'widgets/view-configurator';
import cfg from 'app/config';
import { DashboardTemplates } from 'widgets/dashboard-templates';
import { CopyExampleBtn } from 'widgets/demo/copy-example-btn';

export const DashboardBody = memo(() => {
  const { paramsCompanyId } = useCompany();
  const { isMounted: isMountedData, setInitial: setInitialData } = useDashboardData();
  const { setInitial: setInitialView, editMode } = useDashboardViewActions();
  const { isDashboardAccessEdit } = useAccess();

  useEffect(
    () => {
      if (paramsCompanyId && isMountedData) {
        setInitialData(getInitialStateData(paramsCompanyId));
        setInitialView(getInitialStateView(paramsCompanyId));
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [paramsCompanyId, isMountedData],
  );

  // Вначале должен смонтироваться dashboardReducer
  if (!isMountedData) return null;

  return (
    <DashboardBodyWrapper>
      {/* На «Примерах дашбордов» — пояснение и копирование примера в свой дашборд */}
      <CopyExampleBtn />

      {isDashboardAccessEdit && (
        <>
          {editMode && <DashboardBodyPanel />}
          <ViewItemConfigurator />
          <DashboardTemplates />
        </>
      )}
      {!cfg.DASHBOARD_DISABLE && <DashboardBodyContent />}
    </DashboardBodyWrapper>
  );
});
