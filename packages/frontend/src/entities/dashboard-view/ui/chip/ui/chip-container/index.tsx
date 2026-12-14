import { FC, memo } from 'react';
import Chip from '@mui/material/Chip';
import { f, pxToRem } from 'shared/styles';
import { getChipMinHeight } from './utils';

export interface SxChipContainer {
  color: string;
  background: string;
  width?: string;
  height?: string;
  mr?: number;
  fontSize?: number | string; // В px | '16px'
  fontFamily?: string;
}

const useStyle = (sx: SxChipContainer) => {
  // Под выбранный размер шрифта чип не ниже, чем нужно тексту
  const minHeight = getChipMinHeight(sx.fontSize);

  return {
    tooltip: {
      ...f('-c'),
      height: pxToRem(20),
      cursor: 'default',
    },
    chip: {
      width: sx.width || pxToRem(70),
      height: sx.height || minHeight || pxToRem(15),
      minHeight,
      fontSize: sx.fontSize || pxToRem(12),
      // Если шрифт не выбран — остаётся шрифт из темы
      ...(sx.fontFamily ? { fontFamily: sx.fontFamily } : {}),
      color: sx.color || '#000',
      background: sx.background || '#eee',
      mr: sx.mr || 'inherit',
    },
  };
};

interface Props {
  label: string;
  sx: SxChipContainer;
}

/**
 * Base Chip container
 */
export const ChipContainer: FC<Props> = memo(({ label, sx: style }) => {
  const sx = useStyle(style);

  return <Chip label={label} size='small' sx={sx?.chip} />;
});
