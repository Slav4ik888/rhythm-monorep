import type { FontStyleType, TextWrapType } from '../types';

export const arrayBorderStyles = ['solid', 'dashed', 'dotted', 'double', 'groove', 'ridge', 'inset', 'outset', 'none'];
export const arrayFontStyles: Array<FontStyleType> = ['normal', 'italic'];
/**
 * Шрифты для `styles.fontFamily`: сначала реально загруженные в приложении
 * (@font-face в app/styles/index.scss), затем системные запасные
 */
export const arrayFontFamilies = [
  'Montserrat-Regular',
  'Montserrat-SemiBold',
  'Montserrat-Bold',
  'Manropelight',
  'Arial',
  'Helvetica',
  'Verdana',
  'Georgia',
  'Times New Roman',
  'Courier New',
  'monospace',
];
export const arrayFontWeights = [
  'lighter',
  'normal',
  'bold',
  'bolder',
  '100',
  '200',
  '300',
  '400',
  '500',
  '600',
  '700',
  '800',
  '900',
];
export const arrayTextWrap: Array<TextWrapType> = ['inherit', 'auto', 'balance'];
