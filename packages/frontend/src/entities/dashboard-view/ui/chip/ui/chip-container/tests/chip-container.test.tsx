// packages/frontend/src/entities/dashboard-view/ui/chip/ui/chip-container/tests/chip-container.test.tsx
// Чип (ChipType): шрифт и размер шрифта из styles элемента

import { render } from '@testing-library/react';
import { ChipContainer } from '..';

const getChip = (container: HTMLElement): HTMLElement => container.querySelector('.MuiChip-root') as HTMLElement;

describe('ChipContainer', () => {
  it('отображает переданный label', () => {
    const { getByText } = render(<ChipContainer label='Норма' sx={{ color: '#000', background: '#eee' }} />);

    expect(getByText('Норма')).toBeInTheDocument();
  });

  it('без настроек текста — базовый размер 12px (0.75rem) и шрифт темы', () => {
    const { container } = render(<ChipContainer label='Норма' sx={{ color: '#000', background: '#eee' }} />);

    expect(getChip(container)).toHaveStyle({ fontSize: '0.75rem' });
  });

  it('применяет выбранные размер и семейство шрифта', () => {
    const { container } = render(
      <ChipContainer
        label='Норма'
        sx={{
          color: '#000',
          background: '#eee',
          fontSize: '18px',
          fontFamily: 'Montserrat-Bold',
        }}
      />,
    );

    expect(getChip(container)).toHaveStyle({
      fontSize: '18px',
      fontFamily: 'Montserrat-Bold',
    });
  });

  it('при заданной высоте не ниже, чем нужно увеличенному шрифту', () => {
    const { container } = render(
      <ChipContainer
        label='Норма'
        sx={{
          color: '#000',
          background: '#eee',
          height: '18px',
          fontSize: '24px', // minHeight = 30px = 1.875rem
        }}
      />,
    );

    expect(getChip(container)).toHaveStyle({ minHeight: '1.875rem' });
  });
});
