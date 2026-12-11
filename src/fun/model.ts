// The timing rules behind the Fun screen. No React, no sound, so they can be tested.

const whole = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max ? value : fallback;
const object = (raw: unknown) => (typeof raw === 'object' && raw ? raw : {}) as Record<string, unknown>;

// Chess

export interface ChessConfig {
  minutes: number;
  /** Seconds added after each move. */
  increment: number;
}
export const parseChess = (raw: unknown): ChessConfig => ({
  minutes: whole(object(raw).minutes, 1, 180, 5),
  increment: whole(object(raw).increment, 0, 60, 0),
});

export type Side = 0 | 1;
export interface Game {
  times: [number, number];
  moves: [number, number];
  turn: Side | null;
  /** When the running clock was started; null while paused or over. */
  since: number | null;
  flagged: Side | null;
}
export const newGame = (config: ChessConfig): Game => ({
  times: [config.minutes * 60_000, config.minutes * 60_000],
  moves: [0, 0],
  turn: null,
  since: null,
  flagged: null,
});

export function timeLeft(game: Game, side: Side, now: number): number {
  const used = game.since !== null && game.turn === side ? now - game.since : 0;
  return Math.max(0, game.times[side] - used);
}

/** Freezes the running clock. Marks the flag if that side ran out. */
export function pause(game: Game, now: number): Game {
  if (game.since === null || game.turn === null) return game;
  const times: [number, number] = [...game.times];
  times[game.turn] = timeLeft(game, game.turn, now);
  return { ...game, times, since: null, flagged: times[game.turn] === 0 ? game.turn : null };
}

/** A tap on one side of the clock: "I have moved". */
export function press(game: Game, side: Side, config: ChessConfig, now: number): Game {
  if (game.flagged !== null) return game;
  const other: Side = side === 0 ? 1 : 0;
  if (game.turn === null) return { ...game, turn: other, since: now };
  if (game.since === null) return { ...game, since: now };
  if (game.turn !== side) return game;
  const stopped = pause(game, now);
  if (stopped.flagged !== null) return stopped;
  const times: [number, number] = [...stopped.times];
  const moves: [number, number] = [...stopped.moves];
  times[side] += config.increment * 1000;
  moves[side] += 1;
  return { ...stopped, times, moves, turn: other, since: now };
}

/** Minutes and seconds, with tenths in the last twenty seconds. */
export function chessTime(ms: number): string {
  if (ms > 0 && ms < 20_000) return (Math.ceil(ms / 100) / 10).toFixed(1);
  const total = Math.ceil(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor(total / 60) % 60;
  const s = String(total % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

// Metronome

export const MIN_BPM = 30;
export const MAX_BPM = 240;
export const clampBpm = (bpm: number) => Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(bpm)));
export const parseMetronome = (raw: unknown) => ({
  bpm: whole(object(raw).bpm, MIN_BPM, MAX_BPM, 100),
  beats: whole(object(raw).beats, 1, 8, 4),
});

export function tempoName(bpm: number): string {
  const names: [number, string][] = [[60, 'Largo'], [76, 'Adagio'], [108, 'Andante'], [120, 'Moderato'], [168, 'Allegro'], [200, 'Presto']];
  return names.find(([below]) => bpm < below)?.[1] ?? 'Prestissimo';
}

/** Adds a tap (in milliseconds). A long gap starts over. */
export const addTap = (taps: number[], now: number) => (taps.length && now - taps[taps.length - 1]! > 2500 ? [now] : [...taps, now].slice(-6));
export const tappedBpm = (taps: number[]) =>
  taps.length < 2 ? null : clampBpm((60_000 * (taps.length - 1)) / (taps[taps.length - 1]! - taps[0]!));

// Breathing

export type Breath = 'Breathe in' | 'Hold' | 'Breathe out';
export const PATTERNS: { id: string; name: string; steps: [Breath, number][] }[] = [
  { id: 'box', name: 'Box 4·4·4·4', steps: [['Breathe in', 4], ['Hold', 4], ['Breathe out', 4], ['Hold', 4]] },
  { id: 'relax', name: 'Relax 4·7·8', steps: [['Breathe in', 4], ['Hold', 7], ['Breathe out', 8]] },
  { id: 'calm', name: 'Calm 4·6', steps: [['Breathe in', 4], ['Breathe out', 6]] },
  { id: 'even', name: 'Even 5·5', steps: [['Breathe in', 5], ['Breathe out', 5]] },
];
export const LENGTHS = [1, 3, 5, 10];
export const parseBreathing = (raw: unknown) => ({
  pattern: PATTERNS.find((p) => p.id === object(raw).pattern)?.id ?? 'box',
  minutes: LENGTHS.find((m) => m === object(raw).minutes) ?? 3,
});

/**
 * Where a session is after `elapsed` seconds. It ends at the first whole breath
 * past the chosen length, so it never stops halfway through one. `full` runs
 * from 0 (empty lungs) to 1.
 */
export function breathAt(id: string, minutes: number, elapsed: number) {
  const { steps } = PATTERNS.find((p) => p.id === id) ?? PATTERNS[0]!;
  const cycle = steps.reduce((sum, [, s]) => sum + s, 0);
  const length = Math.ceil((minutes * 60) / cycle) * cycle;
  if (elapsed >= length) return { done: true as const, length };
  let into = elapsed % cycle;
  let i = 0;
  while (into >= steps[i]![1]) into -= steps[i++]![1];
  const [name, seconds] = steps[i]!;
  const eased = (1 - Math.cos(Math.PI * (into / seconds))) / 2;
  // A hold keeps whatever the step before it left behind.
  const full = name === 'Breathe in' ? eased : name === 'Breathe out' ? 1 - eased : steps[i - 1]![0] === 'Breathe in' ? 1 : 0;
  return { done: false as const, length, step: Math.floor(elapsed / cycle) * steps.length + i, name, count: Math.ceil(seconds - into), full };
}

// Screensaver

export const FACES = ['Drift', 'Orbit', 'Words', 'Day'] as const;
export type Face = (typeof FACES)[number];
export const WAITS = [0, 2, 5, 10];
export interface SaverConfig {
  face: Face;
  /** Minutes without input on the Clock screen before it starts; 0 means never. */
  after: number;
}
export const parseSaver = (raw: unknown): SaverConfig => ({
  face: FACES.find((f) => f === object(raw).face) ?? 'Drift',
  after: WAITS.find((w) => w === object(raw).after) ?? 0,
});

const HOURS = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
const MINUTES = ['', 'five', 'ten', 'quarter', 'twenty', 'twenty-five', 'half'];

/** The time as someone would say it, to the nearest five minutes. */
export function timeInWords(hour: number, minute: number): string {
  const over = minute % 5;
  const mark = Math.floor(minute / 5) + (over >= 3 ? 1 : 0);
  const to = mark > 6;
  const named = (hour + (to || mark === 12 ? 1 : 0)) % 24;
  const name = named === 0 ? 'midnight' : named === 12 ? 'noon' : HOURS[named % 12]!;
  const part = mark % 12 === 0 ? '' : `${MINUTES[to ? 12 - mark : mark]} ${to ? 'to' : 'past'} `;
  const oclock = !part && named % 12 !== 0 ? ' o’clock' : '';
  const lead = over === 0 ? '' : over >= 3 ? 'nearly ' : 'just after ';
  return `${lead}${part}${name}${oclock}`;
}
