import { pxToRem } from 'shared/styles';

/** Отношение высоты чипа к размеру шрифта: при базовых 12px высота — 15px */
export const CHIP_HEIGHT_TO_FONT_SIZE = 1.25;

/** Пиксели из fontSize: 16 | '16px' → 16; иначе undefined */
export const getFontSizePx = (fontSize?: number | string): number | undefined => {
  if (fontSize === undefined || fontSize === '') return undefined;

  const value = typeof fontSize === 'number' ? fontSize : parseFloat(fontSize);

  return Number.isFinite(value) && value > 0 ? value : undefined;
};

/**
 * Минимальная высота чипа под выбранный размер шрифта,
 * чтобы текст не вылезал за фон. Нет fontSize — ограничения нет
 */
export const getChipMinHeight = (fontSize?: number | string): string | undefined => {
  const fontSizePx = getFontSizePx(fontSize);

  return fontSizePx ? pxToRem(Math.round(fontSizePx * CHIP_HEIGHT_TO_FONT_SIZE)) : undefined;
};
