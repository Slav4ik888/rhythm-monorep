import { FC, memo, useCallback } from 'react';
import { getTypography } from 'shared/styles';
import { CustomTheme } from 'app/providers/theme';
import CloseIcon from '@mui/icons-material/Close';
import IconButton from '@mui/material/IconButton';
import { CompanyDashboardMember, useCompany } from 'entities/company';
import { useUI } from 'entities/ui';
import { getResponseErrorMessage } from 'shared/lib/errors';
import { Tooltip } from 'shared/ui/tooltip';
import { getArrWithoutItem } from 'shared/helpers/arrays';

interface Props {
  member: CompanyDashboardMember;
}

export const DeleteMemberIconContainer: FC<Props> = memo(({ member }) => {
  const { loading, paramsCompany, serviceUpdateCompany } = useCompany();
  const { setWarningMessage } = useUI();

  const handleDelete = useCallback(() => {
    serviceUpdateCompany({
      id: paramsCompany.id,
      dashboardMembers: getArrWithoutItem(paramsCompany?.dashboardMembers, member.e, 'e'),
    })
      // Отказ (например, 403 «Доступ запрещён») показываем в message-bar:
      // рядом с крестиком нет ErrorBox, раньше ошибка терялась в консоли
      .catch((err) => setWarningMessage(getResponseErrorMessage(err)));
  }, [member, paramsCompany, serviceUpdateCompany, setWarningMessage]);

  return (
    <Tooltip title='Закрыть доступ этому пользователю'>
      <IconButton color='inherit' disabled={loading} onClick={handleDelete}>
        <CloseIcon
          sx={(theme) => ({
            fontSize: `${getTypography(theme as CustomTheme).size.xs} !important`,
            color: 'text.light',
            stroke: 'currentColor',
            strokeWidth: '1px',
            cursor: 'pointer',
            transform: 'translateY(1px)', // Сдвинуть вниз
          })}
        />
      </IconButton>
    </Tooltip>
  );
});
