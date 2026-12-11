const two = (n: number) => String(n).padStart(2, '0');

/** 90000 -> "1:30", 3600000 -> "1:00:00". Whole seconds only. */
export function formatSeconds(total: number): string {
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`;
}

/** Time left, rounded up so zero appears exactly when it ends; "+" counts up afterwards. */
export function formatRemaining(ms: number): string {
  return ms > 0 ? formatSeconds(Math.ceil(ms / 1000)) : `+${formatSeconds(Math.floor(-ms / 1000))}`;
}

export function formatStopwatch(ms: number): string {
  const centis = Math.floor(ms / 10);
  const seconds = Math.floor(centis / 100);
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return `${h ? `${h}:` : ''}${two(m)}:${two(seconds % 60)}.${two(centis % 100)}`;
}

export const MAX_DURATION = (99 * 3600 + 59 * 60 + 59) * 1000;

/** Reads "25" (minutes), "1:30" (min:sec), "1:30:00", or "1h 30m 10s". Null if unclear. */
export function parseDuration(input: string): number | null {
  const text = input.trim().toLowerCase();
  let seconds: number;
  if (/^\d+(\.\d+)?$/.test(text)) {
    seconds = Number(text) * 60;
  } else if (/^\d+(:\d{1,2}){1,2}$/.test(text)) {
    seconds = text.split(':').reduce((sum, part) => sum * 60 + Number(part), 0);
  } else {
    const m = /^(?:(\d+)\s*h)?\s*(?:(\d+)\s*m)?\s*(?:(\d+)\s*s)?$/.exec(text);
    if (!text || !m) return null;
    seconds = Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0);
  }
  const ms = Math.round(seconds) * 1000;
  return ms > 0 && ms <= MAX_DURATION ? ms : null;
}
