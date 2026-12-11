/** Sun and moon positions from standard low-precision formulas. Good to a few minutes. */
const DAY = 86_400_000;
const rad = Math.PI / 180;
const sin = (degrees: number) => Math.sin(degrees * rad);
const cos = (degrees: number) => Math.cos(degrees * rad);
const toJulian = (ms: number) => ms / DAY + 2440587.5;
const fromJulian = (jd: number) => (jd - 2440587.5) * DAY;

export type Sun =
  | { kind: 'normal'; rise: number; noon: number; set: number }
  | { kind: 'always-up' | 'always-down'; noon: number };

/** Sunrise and sunset for a calendar date at a place (east and north positive). */
export function sunTimes(year: number, month: number, day: number, lat: number, lon: number): Sun {
  const n = Math.round(toJulian(Date.UTC(year, month - 1, day, 12)) - 2451545);
  const mean = n - lon / 360;
  const anomaly = (357.5291 + 0.98560028 * mean) % 360;
  const centre = 1.9148 * sin(anomaly) + 0.02 * sin(2 * anomaly) + 0.0003 * sin(3 * anomaly);
  const ecliptic = (anomaly + centre + 180 + 102.9372) % 360;
  const transit = 2451545 + mean + 0.0053 * sin(anomaly) - 0.0069 * sin(2 * ecliptic);
  const declination = Math.asin(sin(ecliptic) * sin(23.4397)) / rad;
  // -0.833 allows for the sun's width and the air bending its light.
  const hourCos = (sin(-0.833) - sin(lat) * sin(declination)) / (cos(lat) * cos(declination));
  const noon = fromJulian(transit);
  if (hourCos < -1) return { kind: 'always-up', noon };
  if (hourCos > 1) return { kind: 'always-down', noon };
  const half = (Math.acos(hourCos) / rad / 360) * DAY;
  return { kind: 'normal', rise: noon - half, noon, set: noon + half };
}

/** How far round its cycle the moon is: 0 new, 0.25 first quarter, 0.5 full. */
export function moonPhase(ms: number): number {
  const t = (toJulian(ms) - 2451545) / 36525;
  const d = 297.8501921 + 445267.1114034 * t;
  const sunAnomaly = 357.5291092 + 35999.0502909 * t;
  const moonAnomaly = 134.9633964 + 477198.8675055 * t;
  const elongation =
    d + 6.289 * sin(moonAnomaly) - 2.1 * sin(sunAnomaly) + 1.274 * sin(2 * d - moonAnomaly) + 0.658 * sin(2 * d) + 0.214 * sin(2 * moonAnomaly) + 0.11 * sin(d);
  return (((elongation % 360) + 360) % 360) / 360;
}

export const moonLit = (phase: number) => (1 - cos(phase * 360)) / 2;

export function moonName(phase: number): string {
  const names = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
  return names[Math.round(phase * 8) % 8]!;
}

/** The next time the moon reaches a point in its cycle (0 for new, 0.5 for full). */
export function nextMoon(from: number, target: number): number {
  const behind = (ms: number) => (moonPhase(ms) - target + 1) % 1;
  let before = from;
  let after = from + DAY / 4;
  // Distance past the target only ever grows, until it wraps round to zero.
  while (behind(after) >= behind(before)) [before, after] = [after, after + DAY / 4];
  while (after - before > 60_000) {
    const middle = (before + after) / 2;
    if (behind(middle) > 0.5) before = middle;
    else after = middle;
  }
  return after;
}
