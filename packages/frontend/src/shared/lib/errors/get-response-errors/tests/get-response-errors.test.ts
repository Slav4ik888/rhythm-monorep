// packages/frontend/src/shared/lib/errors/get-response-errors/tests/get-response-errors.test.ts

import { getResponseErrors, getResponseErrorMessage } from '..';

describe('getResponseErrors', () => {
  test('ошибки валидации по полям (формат AJV) — берём errors', () => {
    const err = { response: { data: { errors: { companyName: 'Некорректное имя' } } } };

    expect(getResponseErrors(err)).toEqual({ companyName: 'Некорректное имя' });
  });

  test('общий отказ бэкенда { general } — отдаём как general (раньше терялся)', () => {
    const err = { response: { data: { general: 'Недостаточно прав' } } };

    expect(getResponseErrors(err)).toEqual({ general: 'Недостаточно прав' });
  });

  test('errors приоритетнее general', () => {
    const err = { response: { data: { general: 'Недостаточно прав', errors: { id: 'Обязательное поле' } } } };

    expect(getResponseErrors(err)).toEqual({ id: 'Обязательное поле' });
  });

  test('пустой ответ — падаем на err.message', () => {
    expect(getResponseErrors({ message: 'Network Error' })).toEqual({ default: 'Network Error' });
  });

  test('совсем пустая ошибка — обобщённый текст', () => {
    expect(getResponseErrors(undefined)).toEqual({ default: 'Ошибка запроса' });
  });
});

describe('getResponseErrorMessage', () => {
  test('общий отказ — его текст', () => {
    expect(getResponseErrorMessage({ response: { data: { general: 'Недостаточно прав' } } })).toEqual(
      'Недостаточно прав',
    );
  });

  test('ошибка по полю без general — первый текст', () => {
    expect(getResponseErrorMessage({ response: { data: { errors: { email: 'Некорректный email' } } } })).toEqual(
      'Некорректный email',
    );
  });

  test('ошибка сети — err.message', () => {
    expect(getResponseErrorMessage({ message: 'Network Error' })).toEqual('Network Error');
  });
});

// npm run test:shared get-response-errors.test.ts
