import { MAX_DURATION } from '../lib/duration';

export interface Timer {
  id: number;
  duration: number;
  /** Wall-clock end while running, so it stays right through sleep and restarts. */
  endsAt: number | null;
  /** Time left while not running. Negative once it has run past zero. */
  remaining: number;
  silenced: boolean;
}

export const create = (id: number, duration = 5 * 60_000): Timer => ({ id, duration, endsAt: null, remaining: duration, silenced: false });
export const remainingAt = (t: Timer, now: number) => (t.endsAt === null ? t.remaining : t.endsAt - now);
export const isRinging = (t: Timer, now: number) => t.endsAt !== null && t.endsAt <= now && !t.silenced;
export const isFresh = (t: Timer) => t.endsAt === null && t.remaining === t.duration;

export const start = (t: Timer, now: number): Timer => (t.endsAt === null ? { ...t, endsAt: now + t.remaining } : t);
export const pause = (t: Timer, now: number): Timer => (t.endsAt === null ? t : { ...t, endsAt: null, remaining: t.endsAt - now });
export const reset = (t: Timer): Timer => create(t.id, t.duration);
export const setDuration = (t: Timer, duration: number): Timer => create(t.id, Math.min(MAX_DURATION, Math.max(1000, duration)));

/** One dial click is one minute; it never goes below one minute. */
export const nudge = (t: Timer, minutes: number): Timer => setDuration(t, Math.max(60_000, t.duration + minutes * 60_000));

export function parseTimers(raw: unknown): Timer[] {
  const list = Array.isArray(raw) ? raw : [];
  const valid = list.filter(
    (t): t is Timer =>
      Number.isFinite(t?.id) && Number.isFinite(t?.duration) && t.duration > 0 && Number.isFinite(t?.remaining) && (t.endsAt === null || Number.isFinite(t.endsAt)),
  );
  return valid.length ? valid.map((t) => ({ ...t, silenced: t.silenced === true })) : [create(1)];
}
