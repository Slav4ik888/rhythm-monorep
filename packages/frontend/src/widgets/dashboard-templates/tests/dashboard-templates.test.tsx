// packages/frontend/src/widgets/dashboard-templates/tests/dashboard-templates.test.tsx
// Smoke-тесты виджета шаблонов дашборда.

import { screen, fireEvent } from '@testing-library/react';
import { renderPage } from 'shared/lib/tests/render-page';

import { useCanEditTemplates, useDashboardTemplates } from 'entities/dashboard-templates';
import { OpenTemplatesBtn } from 'widgets/dashboard-templates/model/features/open-template-btn';
import { DeleteBtn } from 'widgets/dashboard-templates/model/features/delete-btn';
import { CopyToTemplatesBtn } from 'features/dashboard-templates';
import { DashboardTemplates } from 'widgets/dashboard-templates/ui/templates';

jest.mock('entities/dashboard-templates', () => ({
  useDashboardTemplates: jest.fn(),
  useCanEditTemplates: jest.fn(),
}));

jest.mock('entities/user', () => ({
  useUser: () => ({ userId: 'user-1', role: 'Employee' }),
}));

// Изолируем тяжёлый рендер дашборда — его логика покрыта отдельно.
jest.mock('widgets/dashboard-render', () => ({
  DashboardRender: () => null,
}));

describe('widgets/dashboard-templates (smoke)', () => {
  const mockSetOpened = jest.fn();
  const mockServiceGetBunchesUpdated = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (useDashboardTemplates as jest.Mock).mockReturnValue({
      opened: false,
      setOpened: mockSetOpened,
      templates: [],
      entities: {},
      isUnsaved: false,
      selectedId: undefined,
      setSelectedId: jest.fn(),
      serviceGetBunchesUpdated: mockServiceGetBunchesUpdated,
    });
  });

  it('OpenTemplatesBtn рендерит кнопку Templates', () => {
    renderPage(<OpenTemplatesBtn />);

    expect(screen.getByText('Templates')).toBeInTheDocument();
  });

  it('OpenTemplatesBtn при клике открывает окно шаблонов', () => {
    renderPage(<OpenTemplatesBtn />);

    fireEvent.click(screen.getByText('Templates'));

    expect(mockSetOpened).toHaveBeenCalledWith(true);
  });

  it('DashboardTemplates рендерится и запрашивает актуальные bunchesUpdated', () => {
    renderPage(<DashboardTemplates />);

    expect(mockServiceGetBunchesUpdated).toHaveBeenCalledTimes(1);
  });
});

describe('widgets/dashboard-templates (права на изменение шаблонов)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useDashboardTemplates as jest.Mock).mockReturnValue({
      isMainItem: false,
      selectedId: 'template-item-1',
      selectedTemplate: undefined,
      deleteSelectedViewItem: jest.fn(),
      serviceDeleteTemplate: jest.fn(),
      setOpened: jest.fn(),
    });
  });

  it('DeleteBtn не рендерится сотруднику — примеры нельзя удалять', () => {
    (useCanEditTemplates as jest.Mock).mockReturnValue(false);

    renderPage(<DeleteBtn type='template' />);

    expect(screen.queryByTestId('DeleteOutlinedIcon')).toBeNull();
  });

  it('DeleteBtn доступен владельцу', () => {
    (useCanEditTemplates as jest.Mock).mockReturnValue(true);

    renderPage(<DeleteBtn type='template' />);

    expect(screen.queryByTestId('DeleteOutlinedIcon')).not.toBeNull();
  });

  it('CopyToTemplatesBtn не рендерится сотруднику — примеры не пополняются из его дашборда', () => {
    (useCanEditTemplates as jest.Mock).mockReturnValue(false);

    const { container } = renderPage(<CopyToTemplatesBtn type={'copyItemFirstOnly' as any} />);

    expect(container).toBeEmptyDOMElement();
  });
});
