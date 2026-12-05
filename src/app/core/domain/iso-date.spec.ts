import { fromIsoDate, toIsoDate } from './iso-date';

describe('ISO calendar dates', () => {
  it('reads an API date as local midnight of the same day', () => {
    const date = fromIsoDate('2026-06-30') as Date;

    expect([date.getFullYear(), date.getMonth(), date.getDate(), date.getHours()]).toEqual([
      2026, 5, 30, 0,
    ]);
    expect(fromIsoDate(null)).toBeNull();
    expect(fromIsoDate('2026-02-30')).toBeNull();
    expect(fromIsoDate('30/06/2026')).toBeNull();
  });

  it('writes a date back without shifting it to UTC', () => {
    // Late evening local time is already the next day in UTC east of Greenwich.
    expect(toIsoDate(new Date(2027, 0, 1, 23, 30))).toBe('2027-01-01');
    expect(toIsoDate(fromIsoDate('2026-06-30'))).toBe('2026-06-30');
    expect(toIsoDate(null)).toBeNull();
    expect(toIsoDate(new Date(Number.NaN))).toBeNull();
  });
});
