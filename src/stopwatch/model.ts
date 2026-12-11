export interface Stopwatch {
  startedAt: number | null;
  banked: number;
  /** Total elapsed time at each lap press. */
  marks: number[];
}

export const ZERO: Stopwatch = { startedAt: null, banked: 0, marks: [] };
export const elapsed = (s: Stopwatch, now: number) => s.banked + (s.startedAt === null ? 0 : now - s.startedAt);
export const toggle = (s: Stopwatch, now: number): Stopwatch =>
  s.startedAt === null ? { ...s, startedAt: now } : { ...s, startedAt: null, banked: elapsed(s, now) };
export const lap = (s: Stopwatch, now: number): Stopwatch => (s.startedAt === null ? s : { ...s, marks: [...s.marks, elapsed(s, now)] });

export function laps(s: Stopwatch) {
  const splits = s.marks.map((total, i) => total - (s.marks[i - 1] ?? 0));
  // One of each, even when laps tie.
  const fastest = splits.length > 1 ? splits.indexOf(Math.min(...splits)) : -1;
  const slowest = splits.length > 1 ? splits.indexOf(Math.max(...splits)) : -1;
  return splits.map((split, i) => ({
    number: i + 1,
    split,
    total: s.marks[i]!,
    rank: i === fastest ? ('fastest' as const) : i === slowest ? ('slowest' as const) : null,
  }));
}

export function parseStopwatch(raw: unknown): Stopwatch {
  const s = raw as Stopwatch | null;
  const ok = s && Number.isFinite(s.banked) && (s.startedAt === null || Number.isFinite(s.startedAt)) && Array.isArray(s.marks) && s.marks.every(Number.isFinite);
  return ok ? s : ZERO;
}
