// packages/backend/src/models/company/utils/tests/filter-company-data.test.ts

import { filterCompanyData, isDashboardAccessOnlyUpdate } from '../filter-company-data';

describe('filterCompanyData', () => {
  it('оставляет только разрешённые поля и убирает ownerId/owner/status', () => {
    const data = {
      id: 'c1',
      companyName: 'New',
      ownerId: 'hacker',
      owner: 'hacker@mail.ru',
      status: 'ACTIVE',
      dashboardMembers: [{ e: 'e@mail.ru', a: { f: 'e' } }],
    };

    const result = filterCompanyData(data as never);

    expect(result).toEqual({ id: 'c1', companyName: 'New', dashboardMembers: [{ e: 'e@mail.ru', a: { f: 'e' } }] });
    expect(result).not.toHaveProperty('ownerId');
    expect(result).not.toHaveProperty('owner');
    expect(result).not.toHaveProperty('status');
  });

  it('не мутирует исходный объект', () => {
    const data = { id: 'c1', ownerId: 'x' };
    filterCompanyData(data as never);
    expect(data).toEqual({ id: 'c1', ownerId: 'x' });
  });
});

describe('isDashboardAccessOnlyUpdate', () => {
  it('только id и состав участников — да', () => {
    expect(
      isDashboardAccessOnlyUpdate({
        id: 'c1',
        dashboardMembers: [{ e: 'e@mail.ru', a: { f: 'e' } }],
      } as never),
    ).toBe(true);
  });

  it('только id и публичный доступ — да', () => {
    expect(isDashboardAccessOnlyUpdate({ id: 'c1', dashboardPublicAccess: { main: true } } as never)).toBe(true);
  });

  it('id + поля доступа вместе — да', () => {
    expect(
      isDashboardAccessOnlyUpdate({
        id: 'c1',
        dashboardMembers: [],
        dashboardPublicAccess: { main: false },
      } as never),
    ).toBe(true);
  });

  it('есть поле профиля компании — нет', () => {
    expect(isDashboardAccessOnlyUpdate({ id: 'c1', companyName: 'Новое имя' } as never)).toBe(false);
  });

  it('профиль вместе с доступом — нет (нужны права владельца)', () => {
    expect(
      isDashboardAccessOnlyUpdate({
        id: 'c1',
        logoUrl: 'https://logo',
        dashboardMembers: [],
      } as never),
    ).toBe(false);
  });

  it('только id — да (менять нечего)', () => {
    expect(isDashboardAccessOnlyUpdate({ id: 'c1' } as never)).toBe(true);
  });
});
