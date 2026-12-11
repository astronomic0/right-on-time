import type { Entry } from './model';

export interface Day {
  date: Date;
  focus: number;
  work: number;
}

const startOfDay = (at: number, back = 0) => {
  const d = new Date(at);
  // By calendar date, so days stay right when the clocks change.
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - back);
};

export function summarize(log: Entry[], now: number) {
  const totals = new Map<number, { focus: number; work: number; sessions: number }>();
  for (const e of log) {
    const key = startOfDay(e.at).getTime();
    const day = totals.get(key) ?? { focus: 0, work: 0, sessions: 0 };
    day[e.kind] += e.ms;
    if (e.kind === 'focus' && e.full) day.sessions++;
    totals.set(key, day);
  }
  const on = (back: number) => totals.get(startOfDay(now, back).getTime());

  const week: Day[] = Array.from({ length: 7 }, (_, i) => ({ date: startOfDay(now, 6 - i), focus: on(6 - i)?.focus ?? 0, work: on(6 - i)?.work ?? 0 }));
  // A streak is not broken until a whole day has passed with nothing.
  let streak = 0;
  for (let back = on(0) ? 0 : 1; on(back); back++) streak++;

  return {
    today: on(0) ?? { focus: 0, work: 0, sessions: 0 },
    week,
    streak,
    focus: log.reduce((sum, e) => sum + (e.kind === 'focus' ? e.ms : 0), 0),
    work: log.reduce((sum, e) => sum + (e.kind === 'work' ? e.ms : 0), 0),
  };
}

/** "45s", "25m", "3h 05m". */
export function spentText(ms: number): string {
  if (ms < 60_000) return `${Math.round(ms / 1000)}s`;
  const minutes = Math.round(ms / 60_000);
  return minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`;
}
