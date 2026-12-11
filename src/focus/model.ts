export type Plan = 'pomodoro' | 'intervals';

/** Pomodoro lengths are minutes, interval lengths are seconds, as they are typed. */
export interface Config {
  focus: number;
  short: number;
  long: number;
  every: number;
  auto: boolean;
  prepare: number;
  work: number;
  rest: number;
  rounds: number;
}

export const LIMITS = {
  focus: [1, 180], short: [1, 60], long: [1, 90], every: [1, 12],
  prepare: [0, 60], work: [5, 600], rest: [0, 600], rounds: [1, 50],
} as const;
export type NumberKey = keyof typeof LIMITS;

export const DEFAULTS: Config = { focus: 25, short: 5, long: 15, every: 4, auto: false, prepare: 10, work: 40, rest: 20, rounds: 8 };

export const inRange = (key: NumberKey, n: unknown): n is number => Number.isInteger(n) && (n as number) >= LIMITS[key][0] && (n as number) <= LIMITS[key][1];

export function parseConfig(raw: unknown): Config {
  const from = (typeof raw === 'object' && raw ? raw : {}) as Record<string, unknown>;
  const config = { ...DEFAULTS, auto: from.auto === true };
  for (const key of Object.keys(LIMITS) as NumberKey[]) if (inRange(key, from[key])) config[key] = from[key];
  return config;
}

export interface Phase {
  name: 'Focus' | 'Short break' | 'Long break' | 'Get ready' | 'Work' | 'Rest';
  duration: number;
}

export interface Session {
  plan: Plan;
  phases: Phase[];
  index: number;
  /** Wall-clock end of this phase while running. */
  endsAt: number | null;
  remaining: number;
  /** Whether the next phase starts by itself. */
  auto: boolean;
}

/** Time actually spent focusing or working. `full` means the phase ran to its end. */
export interface Entry {
  at: number;
  kind: 'focus' | 'work';
  ms: number;
  full: boolean;
}

export interface Focus {
  session: Session | null;
  log: Entry[];
  /** The plan that has just finished, until something else is started. */
  done: Plan | null;
}

const MAX_ENTRIES = 3000;
/** Shorter than this is a false start and is not counted. */
const MIN_COUNTED = 10_000;

export function phases(plan: Plan, c: Config): Phase[] {
  const list: Phase[] = [];
  if (plan === 'pomodoro') {
    for (let i = 1; i <= c.every; i++) {
      list.push({ name: 'Focus', duration: c.focus * 60_000 });
      list.push(i === c.every ? { name: 'Long break', duration: c.long * 60_000 } : { name: 'Short break', duration: c.short * 60_000 });
    }
  } else {
    if (c.prepare) list.push({ name: 'Get ready', duration: c.prepare * 1000 });
    for (let i = 1; i <= c.rounds; i++) {
      list.push({ name: 'Work', duration: c.work * 1000 });
      // No rest after the last round: the workout is over.
      if (c.rest && i < c.rounds) list.push({ name: 'Rest', duration: c.rest * 1000 });
    }
  }
  return list;
}

export function begin(state: Focus, plan: Plan, config: Config, now: number): Focus {
  const list = phases(plan, config);
  const { duration } = list[0]!;
  return { ...state, done: null, session: { plan, phases: list, index: 0, endsAt: now + duration, remaining: duration, auto: plan === 'intervals' || config.auto } };
}

export const phaseOf = (s: Session) => s.phases[s.index]!;
export const remainingAt = (s: Session, now: number) => (s.endsAt === null ? s.remaining : s.endsAt - now);

/** "2 of 4": which focus block or work round this phase belongs to. */
export function round(s: Session): [current: number, total: number] {
  const counted = (p: Phase) => p.name === 'Focus' || p.name === 'Work';
  return [Math.max(1, s.phases.slice(0, s.index + 1).filter(counted).length), s.phases.filter(counted).length];
}

export function toggle(state: Focus, now: number): Focus {
  const s = state.session;
  if (!s) return state;
  const next = s.endsAt === null ? { ...s, endsAt: now + s.remaining } : { ...s, endsAt: null, remaining: s.endsAt - now };
  return { ...state, session: next };
}

function record(log: Entry[], phase: Phase, ms: number, at: number): Entry[] {
  const kind: Entry['kind'] | null = phase.name === 'Focus' ? 'focus' : phase.name === 'Work' ? 'work' : null;
  const full = ms >= phase.duration;
  if (!kind || (!full && ms < MIN_COUNTED)) return log;
  return [...log, { at, kind, ms: Math.min(ms, phase.duration), full }].slice(-MAX_ENTRIES);
}

/** Moves on to the next phase, or finishes. `from` is when the next one counts from. */
function following(state: Focus, s: Session, log: Entry[], from: number | null): Focus {
  const phase = s.phases[s.index + 1];
  if (!phase) return { log, session: null, done: s.plan };
  const endsAt = from === null ? null : from + phase.duration;
  return { ...state, log, session: { ...s, index: s.index + 1, remaining: phase.duration, endsAt } };
}

/** Catches the session up to `now`. Returns `state` itself if nothing changed. */
export function advance(state: Focus, now: number): Focus {
  let next = state;
  while (next.session && next.session.endsAt !== null && next.session.endsAt <= now) {
    const s = next.session;
    const phase = phaseOf(s);
    const end = s.endsAt!;
    next = following(next, s, record(next.log, phase, phase.duration, end), s.auto ? end : null);
  }
  return next;
}

const spent = (s: Session, now: number) => phaseOf(s).duration - Math.max(0, remainingAt(s, now));

export function skip(state: Focus, now: number): Focus {
  const s = state.session;
  if (!s) return state;
  return following(state, s, record(state.log, phaseOf(s), spent(s, now), now), s.endsAt === null ? null : now);
}

export function stop(state: Focus, now: number): Focus {
  const s = state.session;
  if (!s) return { ...state, done: null };
  return { session: null, done: null, log: record(state.log, phaseOf(s), spent(s, now), now) };
}

const validEntry = (e: Entry) => Number.isFinite(e?.at) && (e.kind === 'focus' || e.kind === 'work') && Number.isFinite(e.ms) && e.ms > 0;

const validSession = (s: Session) =>
  (s?.plan === 'pomodoro' || s?.plan === 'intervals') && Array.isArray(s.phases) && s.phases.every((p) => typeof p?.name === 'string' && p.duration > 0) &&
  Number.isInteger(s.index) && s.index >= 0 && s.index < s.phases.length && (s.endsAt === null || Number.isFinite(s.endsAt)) && Number.isFinite(s.remaining);

export function parseFocus(raw: unknown): Focus {
  const from = (typeof raw === 'object' && raw ? raw : {}) as Partial<Focus>;
  return {
    session: from.session && validSession(from.session) ? from.session : null,
    log: Array.isArray(from.log) ? from.log.filter(validEntry) : [],
    done: from.done === 'pomodoro' || from.done === 'intervals' ? from.done : null,
  };
}
