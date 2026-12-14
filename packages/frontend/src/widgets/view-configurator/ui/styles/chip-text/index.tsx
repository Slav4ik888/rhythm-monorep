import { FC, memo } from 'react';
import { ViewItem } from 'entities/dashboard-view';
import { ConfiguratorSubHeader as SubHeader } from 'shared/ui/configurators-components';
import { FontFamilyRow } from '../text/font-family-row';
import { FontSizeRow } from '../text/font-size-row';

interface Props {
  selectedItem: ViewItem | undefined;
}

/** Текст чипа (ChipType): шрифт и размер шрифта */
export const ChipTextBox: FC<Props> = memo(({ selectedItem }) => (
  <SubHeader title='Текст'>
    <FontFamilyRow scheme='styles.fontFamily' />
    <FontSizeRow scheme='styles.fontSize' selectedItem={selectedItem} />
  </SubHeader>
));
