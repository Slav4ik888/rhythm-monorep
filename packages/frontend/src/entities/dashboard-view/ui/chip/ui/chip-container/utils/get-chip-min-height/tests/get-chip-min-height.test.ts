// packages/frontend/src/entities/dashboard-view/ui/chip/ui/chip-container/utils/get-chip-min-height/tests/get-chip-min-height.test.ts
// Высота чипа под выбираемый размер шрифта (ChipType)

import { CHIP_HEIGHT_TO_FONT_SIZE, getChipMinHeight, getFontSizePx } from '..';

describe('getFontSizePx', () => {
  it('число трактуется как px', () => {
    expect(getFontSizePx(16)).toBe(16);
  });

  it('строка со значением в px преобразуется в число', () => {
    expect(getFontSizePx('16px')).toBe(16);
  });

  it('без fontSize или с невалидным значением — undefined', () => {
    expect(getFontSizePx(undefined)).toBeUndefined();
    expect(getFontSizePx('')).toBeUndefined();
    expect(getFontSizePx('auto')).toBeUndefined();
    expect(getFontSizePx(0)).toBeUndefined();
  });
});

describe('getChipMinHeight', () => {
  it('без fontSize ограничения по высоте нет', () => {
    expect(getChipMinHeight(undefined)).toBeUndefined();
    expect(getChipMinHeight('')).toBeUndefined();
  });

  it('базовый шрифт 12px даёт высоту 15px — как было у чипа по умолчанию', () => {
    expect(12 * CHIP_HEIGHT_TO_FONT_SIZE).toBe(15);
    expect(getChipMinHeight(12)).toBe('0.9375rem'); // 15 / 16
  });

  it('высота растёт вместе со шрифтом', () => {
    expect(getChipMinHeight(20)).toBe('1.5625rem'); // 25 / 16
  });
});
