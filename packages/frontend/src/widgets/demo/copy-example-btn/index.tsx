// packages/frontend/src/widgets/demo/copy-example-btn/index.tsx
// Копирование демо-примера в свой дашборд: демо-дашборды остаются read-only,
// но любой, у кого есть право редактировать СВОЙ дашборд, может забрать пример себе.

import { memo, useCallback, useState } from 'react';
import { NavLink } from 'react-router-dom';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { v4 as uuidv4 } from 'uuid';
import { useTheme } from 'app/providers/theme';
import { RoutePath } from 'app/providers/routes';
import { f, pxToRem } from 'shared/styles';
import { MDButton } from 'shared/ui/mui-design-components';
import { usePages } from 'shared/lib/hooks';
import { useCreateGroupViewItemsMutation } from 'shared/api/hooks';
import { useAccess, useCompany } from 'entities/company';
import { useUser } from 'entities/user';
import { useUI } from 'entities/ui';
import {
  MAX_COUNT_BUNCH_VIEWITEMS,
  NO_SHEET_ID,
  getCopySheetViewItems,
  useDashboardViewState,
} from 'entities/dashboard-view';
import { isDemoCompanyId } from '../model/utils/is-demo-company-id';

const NO_RIGHTS_TEXT = 'Копирование примера доступно пользователю с правом редактирования дашборда в своей компании';

/**
 * Панель на демо-дашборде: пояснение + кнопка «Скопировать в мой дашборд».
 * Показывается только на «Примерах дашбордов» и только авторизованным;
 * кнопка — только тем, у кого есть право редактировать свой дашборд.
 */
export const CopyExampleBtn = memo(() => {
  const { palette } = useTheme();
  const { userId } = useUser();
  const { companyId, paramsCompanyId } = useCompany();
  const { isOwnDashboardAccessEdit } = useAccess();
  const { setSuccessMessage, setWarningMessage } = useUI();
  const { entities } = useDashboardViewState();
  const { dashboardSheetId } = usePages();
  const { mutateAsync: createGroupViewItems } = useCreateGroupViewItemsMutation();
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  // Своя компания не может быть демо-компанией: у владельца витрины кнопки быть не должно
  const isDemoDashboard = isDemoCompanyId(paramsCompanyId) && paramsCompanyId !== companyId;
  const canCopy = Boolean(companyId) && isOwnDashboardAccessEdit;

  const handleCopy = useCallback(async () => {
    if (!canCopy || !companyId) return setWarningMessage(NO_RIGHTS_TEXT);

    const copiedViewItems = getCopySheetViewItems({
      viewItems: Object.values(entities),
      sourceSheetId: dashboardSheetId || NO_SHEET_ID,
      targetSheetId: NO_SHEET_ID, // Копируем в корневой лист своего дашборда
      userId,
    });

    if (!copiedViewItems.length) return setWarningMessage('В этом примере нет элементов для копирования');

    setLoading(true);

    try {
      // Один запрос createGroupViewItems пишет ровно один бандл, поэтому пример уезжает
      // пачками. Пачки отправляем строго последовательно (рекурсией, а не Promise.all):
      // так порядок бандлов и bunchUpdatedMs гарантированно возрастают.
      const saveChunk = async (chunkIndex: number): Promise<void> => {
        const from = chunkIndex * MAX_COUNT_BUNCH_VIEWITEMS;
        const chunk = copiedViewItems.slice(from, from + MAX_COUNT_BUNCH_VIEWITEMS);
        if (!chunk.length) return;

        const bunchId = uuidv4();
        await createGroupViewItems({
          companyId,
          bunchUpdatedMs: Date.now(),
          viewItems: chunk.map((item) => ({ ...item, bunchId })),
          bunchAction: 'create',
        });

        await saveChunk(chunkIndex + 1);
      };

      await saveChunk(0);

      setCopied(true);
      setSuccessMessage('Пример скопирован в ваш дашборд');
    } catch (e) {
      setWarningMessage('Не удалось скопировать пример — попробуйте ещё раз');
    } finally {
      setLoading(false);
    }
  }, [
    canCopy,
    companyId,
    createGroupViewItems,
    dashboardSheetId,
    entities,
    setSuccessMessage,
    setWarningMessage,
    userId,
  ]);

  if (!userId || !isDemoDashboard) return null;

  return (
    <Box
      sx={{
        ...f('r-fs'),
        gap: 1,
        m: 1,
        p: 1,
        borderRadius: pxToRem(4),
        backgroundColor: palette.background.paper,
      }}
    >
      <InfoOutlinedIcon sx={{ fontSize: pxToRem(18), color: palette.template.color, mt: pxToRem(2) }} />

      <Box sx={{ ...f('c'), gap: 1 }}>
        <Typography sx={{ fontSize: pxToRem(13), color: 'text.secondary' }}>
          Это пример дашборда — редактировать его нельзя. Скопируйте пример в свой дашборд, чтобы настроить под себя.
        </Typography>

        {canCopy ? (
          <Box sx={{ ...f('r-c'), gap: 2 }}>
            <MDButton size='small' color='dark' loading={loading} disabled={loading} onClick={handleCopy}>
              Скопировать в мой дашборд
            </MDButton>

            {copied && (
              <NavLink to={`/${companyId}/${RoutePath.DASHBOARD}`} style={{ fontSize: pxToRem(13) }}>
                Открыть мой дашборд
              </NavLink>
            )}
          </Box>
        ) : (
          <Typography sx={{ fontSize: pxToRem(13), color: 'text.secondary' }}>{NO_RIGHTS_TEXT}</Typography>
        )}
      </Box>
    </Box>
  );
});
