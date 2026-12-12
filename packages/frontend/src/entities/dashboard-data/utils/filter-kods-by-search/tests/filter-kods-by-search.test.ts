// packages/frontend/src/entities/dashboard-data/utils/filter-kods-by-search/tests/filter-kods-by-search.test.ts
// Unit-тест поиска по кодам статистик в списке выбора кода.

import { filterKodsBySearch } from '..';

const kods = [
  { value: '4-1-1', title: 'Производство (факт)' },
  { value: '4-1-2', title: '' },
  { value: '5-1', title: 'Ценность сотрудников' },
  { value: '6-5-C', title: 'Регистраций по ссылке' },
];

describe('filterKodsBySearch', () => {
  it('пустой запрос возвращает весь список кодов', () => {
    expect(filterKodsBySearch(kods, '')).toEqual(kods);
    expect(filterKodsBySearch(kods, '   ')).toEqual(kods);
  });

  it('находит код по номеру статистики (4-1-1)', () => {
    expect(filterKodsBySearch(kods, '4-1-1').map((k) => k.value)).toEqual(['4-1-1']);
    expect(filterKodsBySearch(kods, '4-1').map((k) => k.value)).toEqual(['4-1-1', '4-1-2']);
  });

  it('находит код по названию статистики без учёта регистра', () => {
    expect(filterKodsBySearch(kods, 'ЦЕННОСТЬ').map((k) => k.value)).toEqual(['5-1']);
  });

  it('не падает на кодах с пустым названием', () => {
    expect(filterKodsBySearch(kods, '4-1-2').map((k) => k.value)).toEqual(['4-1-2']);
  });

  it('возвращает пустой массив, если совпадений нет', () => {
    expect(filterKodsBySearch(kods, 'нет-такого-кода')).toEqual([]);
  });
});
