// packages/frontend/src/features/dashboard-data/get-data/model/services/get-data/utils/transform-gs-data/tests/transform-gs-data.test.ts
// Unit-тест утилит преобразования данных Google Sheets.

import { transformGSData, getEntities } from '..';

describe('transformGSData', () => {
  it('транспонирует строки таблицы в столбцы', () => {
    const rows = [
      ['a', 'b', 'c'],
      [1, 2, 3],
      [4, 5, 6],
    ];

    expect(transformGSData(rows)).toEqual([
      ['a', 1, 4],
      ['b', 2, 5],
      ['c', 3, 6],
    ]);
  });

  it('возвращает пустой массив для пустых данных', () => {
    expect(transformGSData([])).toEqual([]);
  });
});

describe('getEntities', () => {
  it('извлекает startEntities и startDates из данных вкладки', () => {
    // Первая строка: B1 — тип статистики вкладки, B2 — номер строки начала данных.
    // Якоря (#kod/#periodType/...) расположены в первом столбце по строкам.
    const data = {
      Лист1: [
        ['', 'month'],
        ['', 8],
        ['#kod', 'metricA'],
        ['#periodType', 'month'],
        ['#companyType', 'ООО'],
        ['#productType', 'Товар'],
        ['#title', 'Продажи'],
        ['2024-01-01', 100],
        ['2024-02-01', 110],
      ],
    };

    const result = getEntities(data);

    expect(result.startEntities).toEqual({
      metricA: {
        kod: 'metricA',
        periodType: 'month',
        companyType: 'ООО',
        productType: 'Товар',
        title: 'Продажи',
        data: [100, 110],
      },
    });

    expect(result.startDates).toEqual({
      month: [new Date('2024-01-01').getTime(), new Date('2024-02-01').getTime()],
    });
  });

  it('не добавляет метрику, если тип периода не совпадает с типом вкладки', () => {
    const data = {
      Лист1: [
        ['', 'week'],
        ['', 8],
        ['#kod', 'metricA'],
        ['#periodType', 'month'],
        ['#companyType', 'ООО'],
        ['#productType', 'Товар'],
        ['#title', 'Продажи'],
        ['2024-01-01', 100],
      ],
    };

    const result = getEntities(data);

    expect(result.startEntities).toEqual({});
  });

  // В реальной таблице «Statistics» у части кодов #periodType не заполнен — раньше такие коды
  // не попадали ни в одну вкладку и пропадали из выбора кода в настройках элементов.
  it('не теряет код с пустым #periodType — относит его к типу вкладки', () => {
    const data = {
      Лист1: [
        ['', 'week'],
        ['', 8],
        ['#kod', '4-1-1'],
        ['#periodType', ''],
        ['#companyType', 'ГСО'],
        ['#productType', ''],
        ['#title', 'Производство (факт)'],
        ['2024-01-01', 100],
        ['2024-01-08', 120],
      ],
    };

    const result = getEntities(data);

    expect(result.startEntities['4-1-1']).toEqual({
      kod: '4-1-1',
      periodType: 'week',
      companyType: 'ГСО',
      productType: '',
      title: 'Производство (факт)',
      data: [100, 120],
    });
  });

  it('сравнивает тип периода с типом вкладки без учёта регистра и пробелов', () => {
    const data = {
      Лист1: [
        ['', ' Month '],
        ['', 8],
        ['#kod', 'metricA'],
        ['#periodType', 'month'],
        ['#companyType', 'ООО'],
        ['#productType', 'Товар'],
        ['#title', 'Продажи'],
        ['2024-01-01', 100],
      ],
    };

    const result = getEntities(data);

    expect(result.startEntities.metricA.periodType).toEqual('month');
    expect(result.startDates).toEqual({ month: [new Date('2024-01-01').getTime()] });
  });

  it('не теряет код, встречающийся на двух вкладках, и берёт данные первой вкладки', () => {
    const data = {
      weekData: [
        ['', 'week'],
        ['', 8],
        ['#kod', '6-5-C'],
        ['#periodType', ''],
        ['#companyType', 'ГСО'],
        ['#productType', ''],
        ['#title', 'Регистраций по ссылке'],
        ['2024-01-01', 3],
      ],
      monthData: [
        ['', 'month'],
        ['', 8],
        ['#kod', '6-5-C'],
        ['#periodType', ''],
        ['#companyType', 'ГСО'],
        ['#productType', ''],
        ['#title', 'Регистраций по ссылке'],
        ['2024-01-01', 0],
      ],
    };

    const result = getEntities(data);

    expect(result.startEntities['6-5-C'].periodType).toEqual('week');
    expect(result.startEntities['6-5-C'].data).toEqual([3]);
  });

  it('приводит числовой код к строке и убирает пробелы вокруг названия', () => {
    const data = {
      Лист1: [
        ['', 'month'],
        ['', 8],
        ['#kod', 5],
        ['#periodType', 'month'],
        ['#companyType', 'ООО'],
        ['#productType', 'Товар'],
        ['#title', '  Ценность сотрудников  '],
        ['2024-01-01', 100],
      ],
    };

    const result = getEntities(data);

    expect(Object.keys(result.startEntities)).toEqual(['5']);
    expect(result.startEntities['5'].title).toEqual('Ценность сотрудников');
  });
});
