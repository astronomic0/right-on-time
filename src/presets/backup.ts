import { parseAlarms } from '../alarm/model';
import { parseEvents } from '../dates/events';
import { parseConfig, parseFocus } from '../focus/model';
import { parseBreathing, parseChess, parseMetronome, parseSaver } from '../fun/model';
import { parseSettings } from '../lib/settings';
import { parseThemes } from '../theme/themes';
import { parseCities } from '../world/cities';
import { parseLooks, parseSequences, parseTimerPresets } from './model';

const PREFIX = 'right-on-time.';

/** What gets saved to a file. Running timers and the stopwatch are left out. */
const SECTIONS: Record<string, (raw: unknown, now: number) => unknown> = {
  settings: (raw) => parseSettings(JSON.stringify(raw)),
  themes: parseThemes,
  looks: parseLooks,
  'timer-presets': parseTimerPresets,
  sequences: parseSequences,
  // Counted from the import, so old alarms are not reported as missed.
  alarms: (raw, now) => parseAlarms(raw).map((a) => ({ ...a, since: now, snoozedUntil: null, missed: null })),
  'alarm-presets': parseAlarms,
  cities: (raw) => parseCities(raw, 'UTC'),
  focus: (raw) => ({ ...parseFocus(raw), session: null, done: null }),
  'focus-config': parseConfig,
  events: parseEvents,
  chess: parseChess,
  metronome: parseMetronome,
  breathing: parseBreathing,
  saver: parseSaver,
};

export function makeBackup(read: (key: string) => string | null): string {
  const data: Record<string, unknown> = {};
  for (const name of Object.keys(SECTIONS)) {
    const raw = read(PREFIX + name);
    if (raw !== null) data[name] = JSON.parse(raw);
  }
  return JSON.stringify({ app: 'right-on-time', format: 1, data }, null, 2);
}

/** Checks the whole file before returning anything to write. Throws a readable message. */
export function readBackup(text: string, now: number): [key: string, value: string][] {
  let file: { app?: unknown; format?: unknown; data?: Record<string, unknown> };
  try {
    file = JSON.parse(text);
  } catch {
    throw new Error('That file is not readable.');
  }
  if (file?.app !== 'right-on-time' || file.format !== 1 || typeof file.data !== 'object' || !file.data) {
    throw new Error('That is not a Right on Time backup.');
  }
  return Object.entries(SECTIONS)
    .filter(([name]) => name in file.data!)
    .map(([name, parse]) => [PREFIX + name, JSON.stringify(parse(file.data![name], now))]);
}
