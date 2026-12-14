import { test, expect } from '@playwright/test';
import { mockAuth, createE2eUser, createE2eCompany, E2E_COMPANY_ID } from '../helpers/mock-auth';

/**
 * Минимальный элемент дашборда «График» для проверки конфигуратора:
 * line-график с одним набором данных и заполненными настройками (tension, periodId).
 */
const CHART_ITEM = {
  id: 'chart-1',
  bunchId: 'bunch-1',
  parentId: 'no_parentId',
  sheetId: 'no_sheetId',
  type: 'chart',
  order: 1,
  display: true,
  styles: {
    width: 600,
    minWidth: 40,
    height: 400,
    minHeight: 40,
    borderStyle: 'solid',
    borderWidth: 1,
    borderColor: 'rgba(146, 146, 146, 1)',
    borderRadius: 4,
    p: 24,
    m: 0,
  },
  settings: {
    periodId: 'period-1',
    charts: [
      {
        kod: '4-1-1',
        chartType: 'line',
        datasets: {
          data: [1, 2, 3],
          label: 'Продажи',
          borderColor: '#ff0000',
          backgroundColor: '#ff0000',
          tension: 0.2,
          pointRadius: 3,
          borderWidth: 2,
        },
      },
    ],
    chartOptions: {
      tension: 0.2,
      scales: {
        y: { display: true, position: 'left', grid: { display: true }, ticks: { display: true, color: '#333333' } },
        x: { display: true, grid: { display: true }, ticks: { display: true, color: '#333333', maxTicksLimit: 10 } },
      },
    },
  },
  createdAt: { userId: 'e2e-owner-id', date: 1 },
  lastChange: { userId: 'e2e-owner-id', date: 1 },
};

/**
 * Smoke-тесты владельца компании (админ): профиль компании и дашборд.
 * Авторизация мокается: владелец (owner) имеет полный доступ к компании.
 */
test.describe('Админ (владелец): управление компанией и дашборд', () => {
  test.beforeEach(async ({ page }) => {
    await mockAuth(page, {
      user: { email: 'owner@e2e.test', role: 'Owner' },
      company: { owner: 'owner@e2e.test', companyName: 'ООО «Тест»' },
    });

    // Данные Google-таблицы для дашборда: пустой ответ, чтобы не падал transform.
    await page.route('**/api/getData', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: '{}',
      }),
    );
  });

  test('Профиль компании доступен владельцу', async ({ page }) => {
    await page.goto('/company-profile');

    await expect(page.getByRole('heading', { level: 1, name: 'Профиль компании' })).toBeVisible();
    await expect(page.getByLabel('Название компании')).toHaveValue('ООО «Тест»');
    await expect(page.getByLabel('Владелец аккаунта')).toHaveValue('owner@e2e.test');
  });

  test('Дашборд компании отображается владельцу без редиректа', async ({ page }) => {
    await page.goto('/e2e-company-id/dashboard');

    // Не редиректим на /login — авторизация и проверка доступа прошли.
    await expect(page).toHaveURL(/\/e2e-company-id\/dashboard$/);
    // Сайдбар рендерится только внутри дашборда (после проверки доступа).
    await expect(page.getByAltText('Ритм').first()).toBeVisible();
    // Страница не должна показывать 404.
    await expect(page.getByText('Извините, запрошенная страница не найдена.')).toBeHidden();
  });

  test('Во вкладках конфигуратора графика нет горизонтальной прокрутки', async ({ page }) => {
    // Компания с непустым bunchesUpdated — иначе дашборд не запросит группу элементов
    await page.route('**/api/user/getAuth', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          userData: createE2eUser({ email: 'owner@e2e.test', role: 'Owner' }),
          companyData: createE2eCompany({
            owner: 'owner@e2e.test',
            companyName: 'ООО «Тест»',
            bunchesUpdated: { 'bunch-1': 12345 },
          }),
        }),
      }),
    );

    await page.route('**/api/dashboard/bunch/get', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ bunches: { 'bunch-1': { 'chart-1': CHART_ITEM } } }),
      }),
    );

    await page.route('**/api/templates/getBunchesUpdated', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ bunchesUpdated: {} }),
      }),
    );

    await page.goto(`/${E2E_COMPANY_ID}/dashboard`);

    // Включаем режим редактирования (подпись кнопки — в aria-label тултипа) и выбираем график
    await page.locator('[aria-label*="режим редактирования"] button').click();
    await page.locator('#chart-1').click({ position: { x: 20, y: 20 }, force: true });

    // Каждая вкладка конфигуратора не должна иметь горизонтальную прокрутку:
    // иконка очистки инпута (она вынесена вправо от поля) не должна выходить за край вкладки
    for (const tabName of ['Control', 'Styles', 'Settings']) {
      // eslint-disable-next-line no-await-in-loop
      await page.getByRole('tab', { name: tabName }).click();

      // eslint-disable-next-line no-await-in-loop
      const overflowX = await page.evaluate(() => {
        const panel = [...document.querySelectorAll<HTMLElement>('.MuiTabPanel-root')].find((it) => it.clientWidth > 0);

        return panel ? panel.scrollWidth - panel.clientWidth : null;
      });

      expect(overflowX, `Вкладка ${tabName}`).toBe(0);
    }
  });
});
