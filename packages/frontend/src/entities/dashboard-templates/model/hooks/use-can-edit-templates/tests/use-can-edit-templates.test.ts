// packages/frontend/src/entities/dashboard-templates/model/hooks/use-can-edit-templates/tests/use-can-edit-templates.test.ts
// Unit-тест хука useCanEditTemplates: правило зеркалит бэкендовый assertCanEditTemplates.

import { renderHook } from '@testing-library/react';
import { useCanEditTemplates } from '../index';
import { useUser, Role } from 'entities/user';

jest.mock('entities/user', () => ({
  useUser: jest.fn(),
  // Role берём реальный: тест должен падать, если значения ролей в enum поменяются
  Role: jest.requireActual('entities/user/types').Role,
}));

const mockUseUser = useUser as unknown as jest.Mock;

describe('useCanEditTemplates', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it.each([Role.SUPER, Role.DEV, Role.OWNER])('разрешает менять шаблоны роли %s', (role) => {
    mockUseUser.mockReturnValue({ role });

    const { result } = renderHook(() => useCanEditTemplates());

    expect(result.current).toBe(true);
  });

  it('запрещает сотруднику — даже с правом редактирования дашборда', () => {
    mockUseUser.mockReturnValue({ role: Role.EMPLOYEE });

    const { result } = renderHook(() => useCanEditTemplates());

    expect(result.current).toBe(false);
  });

  it('запрещает при пустой роли (пользователь не авторизован)', () => {
    mockUseUser.mockReturnValue({});

    const { result } = renderHook(() => useCanEditTemplates());

    expect(result.current).toBe(false);
  });
});
