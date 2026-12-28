// packages/frontend/src/shared/lib/errors/get-response-errors/index.ts

import type { Errors } from '../../validators';
import { isObj } from '../../validators';

/**
 * Достаёт ошибки из ответа бэкенда. Бэкенд отвечает в двух форматах:
 * - `{ errors: { field: 'текст' } }` — ошибки валидации AJV (по полям формы);
 * - `{ general: 'текст' }` — общие отказы (403, 400, 500), см.
 *   `packages/backend/src/libs/errors/to-http-exception.ts`.
 *
 * Раньше читался только `errors`, поэтому на 403 стор получал `{ default: 'Request failed…' }`,
 * а `ErrorBox field='general'` не показывал ничего — пользователь не понимал, почему отказ.
 */
export const getResponseErrors = (err: any): Errors => {
  const data = err?.response?.data;

  if (isObj(data)) {
    const errors = (data as Errors).errors as unknown;
    if (isObj(errors) && Object.keys(errors as Errors).length) return errors as Errors;

    const { general } = data as Errors;
    if (typeof general === 'string' && general) return { general } as Errors;
  }

  return { default: err?.message || 'Ошибка запроса' } as Errors;
};

/**
 * Один текст ошибки для показа в message-bar (когда ErrorBox рядом нет)
 */
export const getResponseErrorMessage = (err: any): string => {
  const errors = getResponseErrors(err);

  return errors.general || errors.default || Object.values(errors)[0] || 'Ошибка запроса';
};
