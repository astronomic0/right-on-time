/** Calendar dates are "YYYY-MM-DD" text and are counted in UTC, so clock changes never shift a day. */
const DAY = 86_400_000;
const two = (n: number) => String(n).padStart(2, '0');

export const isDate = (value: unknown): value is string => {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number) as [number, number, number];
  return y >= 1000 && m >= 1 && m <= 12 && d >= 1 && d <= daysIn(y, m);
};
const daysIn = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();
export const parts = (date: string) => date.split('-').map(Number) as [year: number, month: number, day: number];
export const dayNumber = (date: string) => {
  const [y, m, d] = parts(date);
  return Date.UTC(y, m - 1, d) / DAY;
};
export const fromDayNumber = (n: number) => new Date(n * DAY).toISOString().slice(0, 10);
/** Today as seen on this device. */
export const today = (now: number) => {
  const d = new Date(now);
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
};

/** Keeps the day of the month where it exists: 31 January plus a month is the end of February. */
export function addMonths(date: string, months: number): string {
  const [y, m, d] = parts(date);
  const total = y * 12 + (m - 1) + months;
  const year = Math.floor(total / 12);
  const month = total - year * 12 + 1;
  return `${year}-${two(month)}-${two(Math.min(d, daysIn(year, month)))}`;
}

export type Unit = 'days' | 'weeks' | 'months' | 'years';

export const add = (date: string, amount: number, unit: Unit) =>
  unit === 'days' || unit === 'weeks'
    ? fromDayNumber(dayNumber(date) + amount * (unit === 'weeks' ? 7 : 1))
    : addMonths(date, amount * (unit === 'years' ? 12 : 1));

/** The gap between two dates, in either order. */
export function between(a: string, b: string) {
  const [from, to] = a <= b ? [a, b] : [b, a];
  const days = dayNumber(to) - dayNumber(from);
  const [fy, fm] = parts(from);
  const [ty, tm] = parts(to);
  let months = (ty - fy) * 12 + tm - fm;
  if (addMonths(from, months) > to) months--;
  // Monday to Friday, counting the later date but not the earlier one.
  let weekdays = Math.floor(days / 7) * 5;
  for (let n = dayNumber(to) - (days % 7) + 1; n <= dayNumber(to); n++) {
    const day = new Date(n * DAY).getUTCDay();
    if (day !== 0 && day !== 6) weekdays++;
  }
  return { days, weeks: Math.floor(days / 7), spareDays: days % 7, years: Math.floor(months / 12), months: months % 12, rest: dayNumber(to) - dayNumber(addMonths(from, months)), weekdays };
}

export const plural = (n: number, word: string) => `${n.toLocaleString()} ${word}${n === 1 ? '' : 's'}`;

export const longDate = (date: string) =>
  new Date(dayNumber(date) * DAY).toLocaleDateString([], { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
