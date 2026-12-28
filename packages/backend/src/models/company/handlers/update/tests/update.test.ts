// packages/backend/src/models/company/handlers/update/tests/update.test.ts
// Права на обновление компании: участник с правом редактирования дашборда может менять
// только состав доступа (`dashboardMembers`, `dashboardPublicAccess`), профиль — владелец.

import { updateCompanyModel } from '../index';
import { serviceGetCompany, serviceUpdateCompany } from '../../../services';
import { validateCompanyData } from '../../../validators';
import type { PartialCompany } from '../../../types';
import type { User } from '../../../../user/types';
import { Role } from '../../../../user/types/roles';

jest.mock('../../../services', () => ({
  serviceGetCompany: jest.fn(),
  serviceUpdateCompany: jest.fn(),
}));

jest.mock('../../../validators', () => ({
  validateCompanyData: jest.fn(),
}));

const getCompanyMock = serviceGetCompany as jest.Mock;
const updateCompanyMock = serviceUpdateCompany as jest.Mock;
const validateMock = validateCompanyData as jest.Mock;

const OWNER_EMAIL = 'owner@mail.ru';
const EDITOR_EMAIL = 'korzan.va@mail.ru';
const VIEWER_EMAIL = 'viewer@mail.ru';

// У каждого пользователя свой id (иначе проверка `ownerId === user.id` пропускала бы всех)
const user = (email: string, overrides: Partial<User> = {}): User =>
  ({ id: `uid-${email}`, companyId: 'c1', email, role: Role.EMPLOYEE, ...overrides }) as User;

const company = (overrides: Partial<PartialCompany> = {}): PartialCompany =>
  ({
    id: 'c1',
    companyName: 'Ритм',
    ownerId: user(OWNER_EMAIL).id,
    owner: OWNER_EMAIL,
    dashboardMembers: [
      { e: EDITOR_EMAIL, a: { f: 'e' } },
      { e: VIEWER_EMAIL, a: { f: 'v' } },
    ],
    dashboardPublicAccess: {},
    ...overrides,
  }) as PartialCompany;

/** Ожидание вызова serviceUpdateCompany от имени пользователя с данным email */
const lastChangeOf = (email: string) => ({ userId: user(email).id, date: expect.any(Number) });

describe('updateCompanyModel: права на обновление компании', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    getCompanyMock.mockResolvedValue(company());
    updateCompanyMock.mockImplementation(async (data: PartialCompany) => data);
  });

  it('владелец обновляет профиль компании', async () => {
    const result = await updateCompanyModel({
      companyData: { id: 'c1', companyName: 'Новое имя' },
      user: user(OWNER_EMAIL, { role: Role.OWNER }),
    });

    expect(updateCompanyMock).toHaveBeenCalledWith(
      { id: 'c1', companyName: 'Новое имя', lastChange: lastChangeOf(OWNER_EMAIL) },
      user(OWNER_EMAIL).id,
    );
    expect(validateMock).toHaveBeenCalledTimes(1);
    expect(result.companyName).toBe('Новое имя');
  });

  it('участник с правом редактирования дашборда добавляет участника (dashboardMembers)', async () => {
    const dashboardMembers = [
      { e: EDITOR_EMAIL, a: { f: 'e' } },
      { e: 'new@mail.ru', a: { f: 'v' } },
    ] as never;

    await expect(
      updateCompanyModel({
        companyData: { id: 'c1', dashboardMembers },
        user: user(EDITOR_EMAIL),
      }),
    ).resolves.toBeDefined();

    expect(updateCompanyMock).toHaveBeenCalledWith(
      { id: 'c1', dashboardMembers, lastChange: lastChangeOf(EDITOR_EMAIL) },
      user(EDITOR_EMAIL).id,
    );
  });

  it('участник с правом редактирования дашборда может закрыть доступ себе (удалить себя из списка)', async () => {
    const dashboardMembers = [{ e: VIEWER_EMAIL, a: { f: 'v' } }] as never;

    await expect(
      updateCompanyModel({
        companyData: { id: 'c1', dashboardMembers },
        user: user(EDITOR_EMAIL),
      }),
    ).resolves.toBeDefined();

    expect(updateCompanyMock).toHaveBeenCalledWith(
      expect.objectContaining({ dashboardMembers }),
      user(EDITOR_EMAIL).id,
    );
  });

  it('участник с правом редактирования дашборда переключает публичный доступ', async () => {
    await expect(
      updateCompanyModel({
        companyData: { id: 'c1', dashboardPublicAccess: { main: true } as never },
        user: user(EDITOR_EMAIL),
      }),
    ).resolves.toBeDefined();

    expect(updateCompanyMock).toHaveBeenCalledWith(
      { id: 'c1', dashboardPublicAccess: { main: true }, lastChange: lastChangeOf(EDITOR_EMAIL) },
      user(EDITOR_EMAIL).id,
    );
  });

  it('участник с правом редактирования дашборда не может менять профиль компании — 403', async () => {
    await expect(
      updateCompanyModel({
        companyData: { id: 'c1', companyName: 'Захват компании' },
        user: user(EDITOR_EMAIL),
      }),
    ).rejects.toMatchObject({ statusCode: 403 });

    expect(updateCompanyMock).not.toHaveBeenCalled();
  });

  it('смешанный запрос (профиль + доступ) для участника дашборда — 403', async () => {
    await expect(
      updateCompanyModel({
        companyData: {
          id: 'c1',
          companyName: 'Захват компании',
          dashboardMembers: [{ e: EDITOR_EMAIL, a: { f: 'e' } }] as never,
        },
        user: user(EDITOR_EMAIL),
      }),
    ).rejects.toMatchObject({ statusCode: 403 });

    expect(updateCompanyMock).not.toHaveBeenCalled();
  });

  it('участник только с просмотром не может менять состав доступа — 403', async () => {
    await expect(
      updateCompanyModel({
        companyData: { id: 'c1', dashboardMembers: [] as never },
        user: user(VIEWER_EMAIL),
      }),
    ).rejects.toMatchObject({ statusCode: 403 });

    expect(updateCompanyMock).not.toHaveBeenCalled();
  });

  it('посторонний пользователь не может менять даже публичный доступ — 403', async () => {
    await expect(
      updateCompanyModel({
        companyData: { id: 'c1', dashboardPublicAccess: { main: true } as never },
        user: user('stranger@mail.ru'),
      }),
    ).rejects.toMatchObject({ statusCode: 403 });

    expect(updateCompanyMock).not.toHaveBeenCalled();
  });

  it('привилегированная роль (Super admin) может менять профиль', async () => {
    await expect(
      updateCompanyModel({
        companyData: { id: 'c1', companyName: 'Новое имя' },
        user: user('admin@mail.ru', { role: Role.SUPER }),
      }),
    ).resolves.toBeDefined();
  });

  it('запрещённые поля (owner/ownerId/status) отбрасываются и для владельца', async () => {
    await updateCompanyModel({
      companyData: {
        id: 'c1',
        owner: 'hacker@mail.ru',
        ownerId: 'hacker',
        status: 'ACTIVE',
        companyName: 'Новое имя',
      } as never,
      user: user(OWNER_EMAIL, { role: Role.OWNER }),
    });

    expect(updateCompanyMock).toHaveBeenCalledWith(
      { id: 'c1', companyName: 'Новое имя', lastChange: lastChangeOf(OWNER_EMAIL) },
      user(OWNER_EMAIL).id,
    );
  });

  it('запрос без id — 400', async () => {
    await expect(
      updateCompanyModel({ companyData: {} as never, user: user(OWNER_EMAIL, { role: Role.OWNER }) }),
    ).rejects.toMatchObject({ statusCode: 400 });

    expect(getCompanyMock).not.toHaveBeenCalled();
  });
});
