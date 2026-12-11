import { MAX_DURATION } from '../lib/duration';

export interface Step {
  name: string;
  duration: number;
}

export interface Timer {
  id: number;
  duration: number;
  /** Wall-clock end while running, so it stays right through sleep and restarts. */
  endsAt: number | null;
  /** Time left while not running. Negative once it has run past zero. */
  remaining: number;
  silenced: boolean;
  /** Set when running a sequence; `index` is the current step. */
  steps?: Step[];
  index?: number;
}

export const create = (id: number, duration = 5 * 60_000): Timer => ({ id, duration, endsAt: null, remaining: duration, silenced: false });
export const fromSteps = (id: number, steps: Step[]): Timer => ({ ...create(id, steps[0]!.duration), steps, index: 0 });
export const remainingAt = (t: Timer, now: number) => (t.endsAt === null ? t.remaining : t.endsAt - now);
export const hasMoreSteps = (t: Timer) => !!t.steps && (t.index ?? 0) < t.steps.length - 1;
export const isRinging = (t: Timer, now: number) => t.endsAt !== null && t.endsAt <= now && !t.silenced && !hasMoreSteps(t);
export const isFresh = (t: Timer) => t.endsAt === null && t.remaining === t.duration && !t.index;

export const start = (t: Timer, now: number): Timer => (t.endsAt === null ? { ...t, endsAt: now + t.remaining } : t);
export const pause = (t: Timer, now: number): Timer => (t.endsAt === null ? t : { ...t, endsAt: null, remaining: t.endsAt - now });
export const reset = (t: Timer): Timer => (t.steps ? fromSteps(t.id, t.steps) : create(t.id, t.duration));
export const setDuration = (t: Timer, duration: number): Timer => create(t.id, Math.min(MAX_DURATION, Math.max(1000, duration)));

/** One dial click is one minute; it never goes below one minute. */
export const nudge = (t: Timer, minutes: number): Timer => setDuration(t, Math.max(60_000, t.duration + minutes * 60_000));

/** Moves a running sequence to the step that should be showing now. Returns `t` if nothing changed. */
export function advance(t: Timer, now: number): Timer {
  let next = t;
  while (next.endsAt !== null && next.endsAt <= now && hasMoreSteps(next)) {
    const index = (next.index ?? 0) + 1;
    const { duration } = next.steps![index]!;
    // Each step starts when the last one ended, even if the Mac was asleep.
    next = { ...next, index, duration, remaining: duration, endsAt: next.endsAt + duration };
  }
  return next;
}

const validStep = (s: Step) => typeof s?.name === 'string' && Number.isFinite(s.duration) && s.duration > 0;

export function parseTimers(raw: unknown): Timer[] {
  const list = Array.isArray(raw) ? raw : [];
  const valid = list.filter(
    (t): t is Timer =>
      Number.isFinite(t?.id) && Number.isFinite(t?.duration) && t.duration > 0 && Number.isFinite(t?.remaining) && (t.endsAt === null || Number.isFinite(t.endsAt)) &&
      (t.steps === undefined || (Array.isArray(t.steps) && t.steps.every(validStep) && Number.isInteger(t.index) && t.index >= 0 && t.index < t.steps.length)),
  );
  return valid.length ? valid.map((t) => ({ ...t, silenced: t.silenced === true })) : [create(1)];
}
