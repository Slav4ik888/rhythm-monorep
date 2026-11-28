// packages/frontend/src/widgets/dashboard-templates/tests/templates-dialog-load.test.tsx
// Регрессия: на клиенте с пустым LocalStorage («новый» пользователь) окно «Шаблоны»
// должно оставаться открытым и загружать шаблоны из БД.
// Раньше setInitial(getInitialStateTemplates()) в dialog.tsx ставил opened: false
// и bunchesUpdated: undefined — окно закрывалось сразу после открытия, а шаблоны
// не загружались (у владельца они были видны только из кеша LocalStorage).

import { screen, fireEvent, waitFor } from '@testing-library/react';
import { renderPage } from 'shared/lib/tests/render-page';
import { useDashboardTemplatesStore } from 'entities/dashboard-templates/model/store';
import { api } from 'shared/api';
import { OpenTemplatesBtn } from '../model/features/open-template-btn';
import { DashboardTemplates } from '../ui/templates';

jest.mock('shared/api', () => ({
  api: { get: jest.fn(), post: jest.fn() },
  API_PATHS: {
    templates: {
      getBunchesUpdated: '/templates/getBunchesUpdated',
      getTemplates: '/templates/getTemplates',
    },
  },
}));

jest.mock('shared/lib/local-storage', () => {
  const actual = jest.requireActual('shared/lib/local-storage');
  return {
    LS: {
      ...actual.LS,
      getTemplates: jest.fn(() => []), // Кеш пустой — как у нового пользователя
      setTemplates: jest.fn(),
      getTemplatesBunchesUpdated: jest.fn(() => ({})),
      setTemplatesBunchesUpdated: jest.fn(),
    },
  };
});

// Изолируем тяжёлый рендер дашборда — его логика покрыта отдельно.
jest.mock('widgets/dashboard-render', () => ({
  DashboardRender: ({ parentId }: { parentId: string }) => <div data-testid='template-render'>{parentId}</div>,
}));

const TEMPLATE = {
  id: 'template-1',
  bunchId: 'bunch-1',
  type: 'box',
  order: 1,
  viewItems: {},
  createdAt: { date: 1, userId: 'user-1' },
  lastChange: { date: 1, userId: 'user-1' },
};

describe('Окно «Шаблоны» на пустом кеше (новый пользователь)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useDashboardTemplatesStore.getState().setInitial({
      loading: false,
      errors: {},
      _isMounted: true,
      bunchesUpdated: undefined,
      entities: {},
      opened: false,
      selectedId: undefined,
      storedSelected: undefined,
    });
    (api.get as jest.Mock).mockResolvedValue({ data: { 'bunch-1': 111 } });
    (api.post as jest.Mock).mockResolvedValue({
      data: { templates: [TEMPLATE], bunchesUpdated: { 'bunch-1': 111 } },
    });
  });

  it('окно остаётся открытым и показывает шаблоны из БД', async () => {
    renderPage(
      <>
        <OpenTemplatesBtn />
        <DashboardTemplates />
      </>,
    );

    fireEvent.click(screen.getByText('Templates'));

    // Окно не должно закрываться сбросом initialState
    expect(useDashboardTemplatesStore.getState().opened).toBe(true);

    // Шаблон загружен из БД — значит bunchesUpdated не потерян
    await waitFor(() => {
      expect(Object.keys(useDashboardTemplatesStore.getState().entities)).toContain('template-1');
    });

    expect(useDashboardTemplatesStore.getState().opened).toBe(true);
    expect(await screen.findByTestId('template-render')).toHaveTextContent('template-1');
  });
});
