import { FC, memo } from 'react';
import { ChartLegends } from './chart-legends';
import { ViewItemChartSettingsList } from './chart-list';
import { ViewItemChartScaleYSettings } from './y-settings';
import { ViewItemChartScaleXSettings } from './x-settings';
import { ChartCutout } from './cutout';
import { ViewItem } from 'entities/dashboard-view';
import { ConfiguratorSubHeader as SubHeader } from 'shared/ui/configurators-components';
import { isAnyLine, isPie } from 'entities/charts';
import { IndividualPeriodId } from './individual-period-id';
import { ViewItemChartTension } from './tension';
import Box from '@mui/material/Box';
import { f } from 'shared/styles';

interface Props {
  selectedItem: ViewItem | undefined;
}

/** Вкладка Settings для графиков */
export const ViewItemChartSettingsConfigurator: FC<Props> = memo(({ selectedItem }) => (
  <>
    <SubHeader title='Базовые настройки'>
      <IndividualPeriodId />
    </SubHeader>

    {/* Настройки уровня всего графика. pr: 2 — как у SubHeader/SubBoxWrapper:
        резервируем место под иконку очистки поля (она вынесена на 16px вправо от инпута),
        иначе содержимое выходит за правый край вкладки и появляется горизонтальный скролл */}
    <Box sx={{ ...f('c'), width: '100%', pr: 2 }}>
      <ChartLegends />
      {isAnyLine(selectedItem) && <ViewItemChartTension />}
      {isPie(selectedItem) && <ChartCutout selectedItem={selectedItem} />}
    </Box>

    {/* Individual charts settings */}
    <ViewItemChartSettingsList selectedItem={selectedItem} />
    {/* TODO: возможность добавлять графики */}

    <ViewItemChartScaleYSettings selectedItem={selectedItem} />
    <ViewItemChartScaleXSettings selectedItem={selectedItem} />
  </>
));
