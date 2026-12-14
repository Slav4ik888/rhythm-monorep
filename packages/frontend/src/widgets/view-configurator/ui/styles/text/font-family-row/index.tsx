import { FC, memo } from 'react';
import { arrayFontFamilies } from 'entities/dashboard-view';
import { RowSelectByScheme } from '../../../base-features-components';

interface Props {
  scheme: string;
}

/** Set fontFamily */
export const FontFamilyRow: FC<Props> = memo(({ scheme }) => (
  <RowSelectByScheme scheme={scheme} title='font-family' toolTitle='Шрифт' array={arrayFontFamilies} />
));
