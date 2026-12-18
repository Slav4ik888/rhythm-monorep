import { FC, memo } from 'react';
import { RowFlagByScheme } from '../../../../../../base-features-components';

interface Props {
  index: number; // Index charts in settings.charts
}

/** Не показывать label линии тренда в легенде графика */
export const ChartTrendHideLabel: FC<Props> = memo(({ index }) => (
  <RowFlagByScheme
    scheme={`settings.charts.[${index}].trendDataSets.hideLabel`}
    title='Hide label'
    toolTitle='Не показывать label линии тренда в списке меток графика'
  />
));
