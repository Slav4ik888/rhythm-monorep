// packages/frontend/src/app/config/config.test.ts

import { readFileSync } from 'fs';
import { resolve } from 'path';
import cfg from '.';

// Версия бэкенда читается из исходника: фронт и бэкенд обязаны совпадать, иначе
// CheckVersionInterceptor (NestJS) отдаёт клиентам 409 и принудительно их перезагружает.
const backendConfigSource = readFileSync(resolve(__dirname, '../../../../backend/src/app/config/index.ts'), 'utf8');
const backendVersion = /VERSION:\s*'([^']+)'/.exec(backendConfigSource)?.[1];

describe('config', () => {
  it('VERSION в формате major.minor.patch', () => {
    expect(cfg.VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it('VERSION фронтенда совпадает с VERSION бэкенда', () => {
    expect(backendVersion).toBeDefined();
    expect(cfg.VERSION).toEqual(backendVersion);
  });

  it('ASSEMBLY_DATE в формате YYYY-MM-DD', () => {
    expect(cfg.ASSEMBLY_DATE).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('ASSEMBLY_DATE не в будущем', () => {
    // Дата собирается в UTC: тест не должен падать из-за часового пояса или времени суток
    const [year, month, day] = cfg.ASSEMBLY_DATE.split('-').map(Number);
    const assembly = Date.UTC(year, month - 1, day);
    expect(assembly).toBeLessThanOrEqual(Date.now());
  });
});

// npm run test:unit config.test.ts
