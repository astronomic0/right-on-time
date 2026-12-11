export const ACCENTS = [
  { name: 'Signal', color: '#ff5a1f' },
  { name: 'Volt', color: '#c6f000' },
  { name: 'Sky', color: '#2fb4ff' },
  { name: 'Rose', color: '#ff4d8d' },
  { name: 'Mint', color: '#19d49b' },
  { name: 'Violet', color: '#9b7bff' },
  { name: 'Gold', color: '#ffbe0b' },
  { name: 'Chalk', color: '#a8a8b0' },
] as const;

export const THEMES = ['system', 'light', 'dark'] as const;

export interface Settings {
  hour12: boolean;
  showSeconds: boolean;
  theme: (typeof THEMES)[number];
  accent: number;
  sound: boolean;
  atomicSeconds: boolean;
  atomicMillis: boolean;
  keepAwake: boolean;
}

export const DEFAULTS: Settings = { hour12: true, showSeconds: false, theme: 'system', accent: 0, sound: true, atomicSeconds: true, atomicMillis: true, keepAwake: true };

/** Reads saved settings, falling back field by field if anything is missing or damaged. */
export function parseSettings(raw: string | null, defaults: Settings = DEFAULTS): Settings {
  let saved: Partial<Record<keyof Settings, unknown>> = {};
  try {
    saved = JSON.parse(raw ?? '{}') ?? {};
  } catch {
    // Damaged data: start from the defaults.
  }
  const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
  const accent = saved.accent;
  return {
    hour12: bool(saved.hour12, defaults.hour12),
    showSeconds: bool(saved.showSeconds, defaults.showSeconds),
    theme: THEMES.find((t) => t === saved.theme) ?? defaults.theme,
    accent: Number.isInteger(accent) && (accent as number) >= 0 && (accent as number) < ACCENTS.length ? (accent as number) : defaults.accent,
    sound: bool(saved.sound, defaults.sound),
    atomicSeconds: bool(saved.atomicSeconds, defaults.atomicSeconds),
    atomicMillis: bool(saved.atomicMillis, defaults.atomicMillis),
    keepAwake: bool(saved.keepAwake, defaults.keepAwake),
  };
}
