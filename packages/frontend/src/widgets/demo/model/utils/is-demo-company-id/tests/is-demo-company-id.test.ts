// packages/frontend/src/widgets/demo/model/utils/is-demo-company-id/tests/is-demo-company-id.test.ts
// Список демо-компаний выводится из DEMO_PAGES — тест держит их синхронными.

import { DEMO_PAGES } from '../../../constants';
import { getDemoCompanyIds, isDemoCompanyId } from '..';

describe('isDemoCompanyId', () => {
  it('собирает id демо-компаний из маршрутов витрины', () => {
    expect(getDemoCompanyIds()).toEqual(['demoPecarColor_JlY5D', 'demoPecarLight_sP4kL']);
    expect(getDemoCompanyIds()).toHaveLength(DEMO_PAGES.length);
  });

  it('распознаёт демо-компанию', () => {
    expect(isDemoCompanyId('demoPecarLight_sP4kL')).toBe(true);
  });

  it('обычная компания и пустое значение — не демо', () => {
    expect(isDemoCompanyId('korzan-company')).toBe(false);
    expect(isDemoCompanyId('')).toBe(false);
    expect(isDemoCompanyId(undefined)).toBe(false);
  });
});
