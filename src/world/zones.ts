const formats = new Map<string, Intl.DateTimeFormat>();

/** The wall-clock reading in a time zone, expressed as if it were UTC. */
export function wallTime(date: Date, zone: string): Date {
  let format = formats.get(zone);
  if (!format) {
    format = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
    formats.set(zone, format);
  }
  const p = Object.fromEntries(format.formatToParts(date).map((x) => [x.type, Number(x.value)]));
  return new Date(Date.UTC(p.year!, p.month! - 1, p.day!, p.hour!, p.minute!, p.second!));
}

export function compare(date: Date, zone: string, home: string) {
  const there = wallTime(date, zone);
  const here = wallTime(date, home);
  const day = (d: Date) => Math.floor(d.getTime() / 86_400_000);
  const minutes = Math.round((there.getTime() - here.getTime()) / 60_000);
  const hours = Math.floor(Math.abs(minutes) / 60);
  const rest = Math.abs(minutes) % 60;
  return {
    hour: there.getUTCHours(),
    minute: there.getUTCMinutes(),
    day: (['Yesterday', 'Today', 'Tomorrow'] as const)[day(there) - day(here) + 1] ?? 'Today',
    difference: minutes === 0 ? 'Same time' : `${hours ? `${hours} h ` : ''}${rest ? `${rest} min ` : ''}${minutes > 0 ? 'ahead' : 'behind'}`,
  };
}

/** The place on Earth where the sun is directly overhead, to within about a degree. */
export function subsolarPoint(date: Date) {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  const n = (date.getTime() - start) / 86_400_000;
  const b = (2 * Math.PI * (n - 81)) / 365;
  const equationOfTime = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
  const utc = date.getUTCHours() + date.getUTCMinutes() / 60;
  const lon = -15 * (utc - 12 + equationOfTime / 60);
  return { lat: -23.44 * Math.cos((2 * Math.PI * (n + 10)) / 365), lon: ((((lon + 180) % 360) + 360) % 360) - 180 };
}
