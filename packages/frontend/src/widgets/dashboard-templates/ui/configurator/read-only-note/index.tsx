// packages/frontend/src/widgets/dashboard-templates/ui/configurator/read-only-note/index.tsx

import { FC, memo } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { f, pxToRem } from 'shared/styles';
import { useTheme } from 'app/providers/theme';

/**
 * Пояснение для пользователей без прав на изменение шаблонов.
 * Шаблоны — общие примеры дашбордов: менять и удалять их может только владелец,
 * остальным доступно копирование элементов в свой дашборд.
 */
export const TemplatesReadOnlyNote: FC = memo(() => {
  const theme = useTheme();

  return (
    <Box
      sx={{
        ...f('-fs'),
        gap: 1,
        mb: 2,
        p: 1,
        borderRadius: pxToRem(4),
        backgroundColor: theme.palette.background.paper,
      }}
    >
      <InfoOutlinedIcon
        sx={{
          fontSize: pxToRem(18),
          color: theme.palette.template.color,
          mt: pxToRem(2),
        }}
      />
      <Typography sx={{ fontSize: pxToRem(13), color: 'text.secondary' }}>
        Шаблоны — общие примеры дашбордов: изменять и удалять их может только владелец компании. Чтобы добавить пример к
        себе, выделите нужный элемент и нажмите «1» (без вложений) или «All» (со всеми вложенными элементами) — копия
        появится в вашем дашборде.
      </Typography>
    </Box>
  );
});
