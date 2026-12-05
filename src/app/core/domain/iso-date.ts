/*
 * Conversions between the API's calendar dates ("2026-06-30") and the `Date` objects a
 * datepicker works with. Both use local time: `toISOString()` would convert to UTC and
 * move the date one day back east of Greenwich.
 */

/** `"2026-06-30"` -> local midnight of that day; `null` for an empty or invalid value. */
export function fromIsoDate(value: string | null): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? '');
  if (!match) return null;
  const [, year, month, day] = match.map(Number);
  const date = new Date(year, month - 1, day);
  return date.getMonth() === month - 1 ? date : null;
}

/** A date -> `"2026-06-30"` in local time; `null` for no date or an invalid one. */
export function toIsoDate(date: Date | null): string | null {
  if (!date || Number.isNaN(date.getTime())) return null;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
