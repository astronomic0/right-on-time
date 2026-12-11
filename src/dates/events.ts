import { addMonths, dayNumber, isDate, parts, plural, today } from './calendar';

export interface Occasion {
  id: number;
  name: string;
  date: string;
  /** "HH:MM", or empty for the whole day. */
  time: string;
  yearly: boolean;
}

export const MAX_EVENTS = 30;

const valid = (e: Occasion) =>
  Number.isInteger(e?.id) && typeof e.name === 'string' && isDate(e.date) && (e.time === '' || /^([01]\d|2[0-3]):[0-5]\d$/.test(e.time)) && typeof e.yearly === 'boolean';

export const parseEvents = (raw: unknown): Occasion[] => (Array.isArray(raw) ? raw.filter(valid).slice(0, MAX_EVENTS) : []);

/** The date being counted to: for a yearly event, this year's or the next one. */
export function nextDate(e: Occasion, now: number): string {
  const current = today(now);
  if (!e.yearly || e.date >= current) return e.date;
  const years = parts(current)[0] - parts(e.date)[0];
  // Counted from the original date, so 29 February comes back in leap years.
  const thisYear = addMonths(e.date, years * 12);
  return thisYear >= current ? thisYear : addMonths(e.date, (years + 1) * 12);
}

export interface Countdown {
  date: string;
  value: string;
  past: boolean;
}

export function countdown(e: Occasion, now: number): Countdown {
  const date = nextDate(e, now);
  const days = dayNumber(date) - dayNumber(today(now));
  const target = e.time ? new Date(`${date}T${e.time}`).getTime() : null;
  // Inside a day, a timed event counts in hours and minutes.
  if (target !== null && Math.abs(target - now) < 86_400_000) {
    const past = target <= now;
    const minutes = past ? Math.floor((now - target) / 60_000) : Math.ceil((target - now) / 60_000);
    const text = minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${minutes}m`;
    return { date, past, value: minutes === 0 ? 'Now' : past ? `${text} ago` : text };
  }
  const value = days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : days === -1 ? 'Yesterday' : days > 0 ? plural(days, 'day') : `${plural(-days, 'day')} ago`;
  return { date, past: days < 0, value };
}

/** Coming up first, soonest at the top; then what has passed, newest first. */
export function inOrder(events: Occasion[], now: number) {
  return events
    .map((event) => ({ event, ...countdown(event, now) }))
    .sort((a, b) => Number(a.past) - Number(b.past) || (a.past ? -1 : 1) * (a.date + a.event.time).localeCompare(b.date + b.event.time));
}
