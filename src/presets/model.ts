import { MAX_DURATION } from '../lib/duration';
import { parseSettings, type Settings } from '../lib/settings';
import type { Step } from '../timer/model';

export interface TimerPreset {
  id: number;
  name: string;
  duration: number;
}

export interface Sequence {
  id: number;
  name: string;
  steps: Step[];
  rounds: number;
}

/** The parts of the settings that make up how the app looks and sounds. */
export const LOOK_KEYS = ['theme', 'accent', 'pack', 'sound', 'face', 'showDate', 'showSeconds', 'hour12'] as const;
export type LookSettings = Pick<Settings, (typeof LOOK_KEYS)[number]>;

export interface Look {
  id: number;
  name: string;
  settings: LookSettings;
}

export const MAX_ROUNDS = 20;
export const MAX_STEPS = 12;

export const pickLook = (s: Settings): LookSettings => Object.fromEntries(LOOK_KEYS.map((k) => [k, s[k]])) as LookSettings;

export const expand = (s: Sequence): Step[] => Array.from({ length: s.rounds }, () => s.steps).flat();

export const nextId = (list: { id: number }[]) => Math.max(0, ...list.map((x) => x.id)) + 1;

const named = (x: { id?: unknown; name?: unknown }) => Number.isInteger(x?.id) && typeof x.name === 'string';
const length = (n: unknown) => typeof n === 'number' && n > 0 && n <= MAX_DURATION;
const list = <T>(raw: unknown, ok: (x: T) => boolean, fallback: T[]): T[] => (Array.isArray(raw) ? (raw as T[]).filter(ok) : fallback);

export const parseTimerPresets = (raw: unknown) =>
  list<TimerPreset>(raw, (p) => named(p) && length(p.duration), [
    { id: 1, name: 'Tea', duration: 3 * 60_000 },
    { id: 2, name: 'Nap', duration: 20 * 60_000 },
    { id: 3, name: 'Focus', duration: 25 * 60_000 },
  ]);

export const parseSequences = (raw: unknown) =>
  list<Sequence>(
    raw,
    (s) =>
      named(s) && Number.isInteger(s.rounds) && s.rounds >= 1 && s.rounds <= MAX_ROUNDS && Array.isArray(s.steps) && s.steps.length > 0 && s.steps.length <= MAX_STEPS &&
      s.steps.every((x) => typeof x?.name === 'string' && length(x.duration)),
    [
      { id: 1, name: 'Pomodoro', rounds: 4, steps: [{ name: 'Focus', duration: 25 * 60_000 }, { name: 'Break', duration: 5 * 60_000 }] },
      { id: 2, name: 'Intervals', rounds: 8, steps: [{ name: 'Work', duration: 40_000 }, { name: 'Rest', duration: 20_000 }] },
    ],
  );

export const parseLooks = (raw: unknown) =>
  list<Look>(raw, (l) => named(l) && typeof l.settings === 'object' && l.settings !== null, []).map((l) => ({
    ...l,
    settings: pickLook(parseSettings(JSON.stringify(l.settings))),
  }));
