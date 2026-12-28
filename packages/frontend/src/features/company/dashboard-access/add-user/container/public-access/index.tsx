import { FC, useState, useCallback, useEffect } from 'react';
import { Tooltip } from 'shared/ui/tooltip';
import Switch from '@mui/material/Switch';
import FormControlLabel from '@mui/material/FormControlLabel';
import { useCompany } from 'entities/company';
import { useUI } from 'entities/ui';
import { getResponseErrorMessage } from 'shared/lib/errors';
import { usePages } from 'shared/lib/hooks';
import { pxToRem } from 'shared/styles';
import { NO_SHEET_ID } from 'entities/dashboard-view';

/** Управление публичным доступом к текущей dashboardSheetId */
export const PublicAccess: FC = () => {
  const { loading, paramsCompany, serviceUpdateCompany } = useCompany();
  const { setWarningMessage } = useUI();
  const { dashboardSheetId = NO_SHEET_ID } = usePages();

  const [checked, setChecked] = useState<boolean>(Boolean(paramsCompany?.dashboardPublicAccess?.[dashboardSheetId]));

  useEffect(() => {
    setChecked(Boolean(paramsCompany?.dashboardPublicAccess?.[dashboardSheetId]));
  }, [dashboardSheetId, paramsCompany]);

  const handleToggle = useCallback(() => {
    if (!dashboardSheetId) return;

    serviceUpdateCompany({
      id: paramsCompany.id,
      dashboardPublicAccess: {
        [dashboardSheetId]: !paramsCompany?.dashboardPublicAccess?.[dashboardSheetId],
      },
    })
      // Ошибку (например, 403 «Доступ запрещён») показываем пользователю:
      // ErrorBox рядом со Switch не выводится, раньше отказ был виден только в консоли
      .catch((err) => setWarningMessage(getResponseErrorMessage(err)));
  }, [paramsCompany, dashboardSheetId, serviceUpdateCompany, setWarningMessage]);

  return (
    <Tooltip title='Открыть публичный доступ к просмотру текущей страницы'>
      <FormControlLabel
        label={`${checked ? 'П' : 'Открыть п'}убличный доступ к просмотру`}
        labelPlacement='end'
        control={<Switch color='primary' size='small' checked={checked} disabled={loading} />}
        sx={{
          ml: 0,
          my: 2,
          '& .MuiFormControlLabel-label': {
            fontSize: pxToRem(14),
          },
        }}
        onChange={handleToggle}
      />
    </Tooltip>
  );
};
