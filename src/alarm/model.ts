import { PACKS, type Pack } from '../lib/settings';

export type Challenge = 'none' | 'hold' | 'maths';
export const CHALLENGES: { id: Challenge; name: string }[] = [
  { id: 'none', name: 'One click' },
  { id: 'hold', name: 'Press and hold' },
  { id: 'maths', name: 'Solve a sum' },
];
export const SNOOZE = 9 * 60_000;
/** An alarm found this late (the Mac slept, or the app was quit) is reported as missed instead of ringing. */
export const LATE_LIMIT = 15 * 60_000;

export interface Alarm {
  id: number;
  hour: number;
  minute: number;
  /** Sunday first. All false means ring once. */
  days: boolean[];
  label: string;
  challenge: Challenge;
  /** Sound pack for this alarm; the app's own when not set. */
  sound?: Pack;
  enabled: boolean;
  /** The moment it was switched on or last dealt with; it next rings after this. */
  since: number;
  snoozedUntil: number | null;
  missed: number | null;
}

export const repeats = (a: Alarm) => a.days.some(Boolean);

/** First matching local time strictly after `after`. */
export function nextOccurrence(a: Pick<Alarm, 'hour' | 'minute' | 'days'>, after: number): number {
  const from = new Date(after);
  const any = a.days.some(Boolean);
  for (let i = 0; i <= 8; i++) {
    const at = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i, a.hour, a.minute);
    if (at.getTime() > after && (!any || a.days[at.getDay()])) return at.getTime();
  }
  throw new Error('unreachable');
}

export const dueAt = (a: Alarm): number | null => (a.enabled ? (a.snoozedUntil ?? nextOccurrence(a, a.since)) : null);
export const isRinging = (a: Alarm, now: number) => {
  const due = dueAt(a);
  return due !== null && due <= now && now - due <= LATE_LIMIT;
};

export const arm = (a: Alarm, now: number): Alarm => ({ ...a, enabled: true, since: now, snoozedUntil: null, missed: null });
export const disarm = (a: Alarm): Alarm => ({ ...a, enabled: false, snoozedUntil: null });
export const snooze = (a: Alarm, now: number): Alarm => ({ ...a, snoozedUntil: now + SNOOZE });
export const dismiss = (a: Alarm, now: number): Alarm => ({ ...a, since: now, snoozedUntil: null, enabled: repeats(a) });

/** Moves on any alarm whose time passed long ago, and remembers that it was missed. */
export function settleMissed(a: Alarm, now: number): Alarm {
  const due = dueAt(a);
  return due !== null && now - due > LATE_LIMIT ? { ...dismiss(a, now), missed: due } : a;
}

export const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function describeDays(days: boolean[]): string {
  const on = days.map((d, i) => (d ? i : -1)).filter((i) => i >= 0);
  if (on.length === 0) return 'Once';
  if (on.length === 7) return 'Every day';
  if (on.join() === '1,2,3,4,5') return 'Weekdays';
  if (on.join() === '0,6') return 'Weekends';
  return on.map((i) => DAY_NAMES[i]).join(' ');
}

export function parseAlarms(raw: unknown): Alarm[] {
  return (Array.isArray(raw) ? raw : []).filter(
    (a): a is Alarm =>
      Number.isInteger(a?.id) &&
      Number.isInteger(a.hour) && a.hour >= 0 && a.hour < 24 &&
      Number.isInteger(a.minute) && a.minute >= 0 && a.minute < 60 &&
      Array.isArray(a.days) && a.days.length === 7 &&
      typeof a.label === 'string' &&
      CHALLENGES.some((c) => c.id === a.challenge) &&
      Number.isFinite(a.since) &&
      (a.sound === undefined || PACKS.includes(a.sound)),
  );
}
