import { wallTime } from './zones';

export const HOUR = 3_600_000;
/** The planner moves in quarter hours. */
export const STEP = 15;

export type Kind = 'work' | 'awake' | 'night';

/** How good the hour starting at `at` is for someone in `zone`: office hours, awake, or neither. */
export function hourKind(at: number, zone: string): Kind {
  const local = wallTime(new Date(at), zone);
  const start = local.getUTCHours() + local.getUTCMinutes() / 60;
  const within = (from: number, to: number) => start >= from && start + 1 <= to;
  return within(9, 17) ? 'work' : within(7, 22) ? 'awake' : 'night';
}

export const dayStart = (now: number, offset: number) => {
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset).getTime();
};

/** Where along the day a pointer is, in minutes, snapped to the step. */
export const minuteAt = (fraction: number) => Math.min(24 * 60 - STEP, Math.max(0, Math.round((fraction * 24 * 60) / STEP) * STEP));

/** Runs of consecutive true hours, as [first, after last]. */
export function runs(hours: boolean[]): [number, number][] {
  const found: [number, number][] = [];
  hours.forEach((good, h) => {
    if (!good) return;
    const last = found[found.length - 1];
    if (last && last[1] === h) last[1] = h + 1;
    else found.push([h, h + 1]);
  });
  return found;
}

/** The hours that suit every zone: office hours if there are any, otherwise waking hours. */
export function bestHours(start: number, zones: string[]) {
  const table = Array.from({ length: 24 }, (_, h) => zones.map((z) => hourKind(start + h * HOUR, z)));
  const work = runs(table.map((kinds) => kinds.every((k) => k === 'work')));
  if (work.length) return { kind: 'work' as const, runs: work };
  const awake = runs(table.map((kinds) => kinds.every((k) => k !== 'night')));
  return { kind: awake.length ? ('awake' as const) : null, runs: awake };
}

/**
 * The latitude where day turns to night at a longitude, for a sun directly
 * over (`lat`, `lon`). Night is below it in the northern summer, above it in winter.
 */
export function terminator(longitude: number, sun: { lat: number; lon: number }) {
  const rad = Math.PI / 180;
  // At the equinoxes the line runs pole to pole; a tiny tilt keeps it finite.
  const tilt = Math.abs(sun.lat) < 0.05 ? (sun.lat < 0 ? -0.05 : 0.05) : sun.lat;
  return Math.atan(-Math.cos((longitude - sun.lon) * rad) / Math.tan(tilt * rad)) / rad;
}
