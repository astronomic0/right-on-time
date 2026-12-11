import { describe, expect, it } from 'vitest';
import { add, between, isDate } from '../src/dates/calendar';
import { countdown, inOrder, nextDate, parseEvents, type Occasion } from '../src/dates/events';
import { moonLit, moonName, moonPhase, nextMoon, sunTimes } from '../src/dates/sky';
import { makeBackup, readBackup } from '../src/presets/backup';

const noon = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12).getTime();
const occasion = (date: string, more: Partial<Occasion> = {}): Occasion => ({ id: 1, name: 'x', date, time: '', yearly: false, ...more });
const minutesApart = (a: number, b: number) => Math.abs(a - b) / 60_000;

describe('date calculator', () => {
  it('measures a gap in either order', () => {
    expect(between('2026-03-01', '2026-01-01')).toMatchObject({ days: 59, weeks: 8, spareDays: 3, years: 0, months: 2, rest: 0 });
  });
  it('counts weekdays after the start up to the end', () => {
    // Friday to the following Monday.
    expect(between('2026-01-02', '2026-01-05').weekdays).toBe(1);
    expect(between('2026-01-05', '2026-01-19').weekdays).toBe(10);
  });
  it('adds months without spilling into the next one', () => {
    expect(add('2026-01-31', 1, 'months')).toBe('2026-02-28');
    expect(add('2028-02-29', 1, 'years')).toBe('2029-02-28');
    expect(add('2026-01-01', -1, 'days')).toBe('2025-12-31');
    expect(add('2026-12-25', 2, 'weeks')).toBe('2027-01-08');
  });
  it('knows which dates exist', () => {
    expect([isDate('2028-02-29'), isDate('2026-02-29'), isDate('2026-13-01'), isDate('')]).toEqual([true, false, false, false]);
  });
});

describe('countdowns', () => {
  it('counts whole days, and hours when a time is close', () => {
    expect(countdown(occasion('2026-12-25'), noon(2026, 12, 10)).value).toBe('15 days');
    expect(countdown(occasion('2026-12-11'), noon(2026, 12, 10)).value).toBe('Tomorrow');
    expect(countdown(occasion('2026-12-10', { time: '14:30' }), noon(2026, 12, 10)).value).toBe('2h 30m');
    expect(countdown(occasion('2026-12-08'), noon(2026, 12, 10))).toMatchObject({ value: '2 days ago', past: true });
  });
  it('rolls a yearly event forward and keeps a leap day', () => {
    const leap = occasion('2024-02-29', { yearly: true });
    expect(nextDate(leap, noon(2026, 1, 1))).toBe('2026-02-28');
    expect(nextDate(leap, noon(2027, 3, 1))).toBe('2028-02-29');
  });
  it('puts what is coming first', () => {
    const list = [occasion('2026-01-01', { id: 1 }), occasion('2027-01-01', { id: 2 }), occasion('2026-12-20', { id: 3 })];
    expect(inOrder(list, noon(2026, 12, 10)).map((x) => x.event.id)).toEqual([3, 2, 1]);
  });
  it('drops bad entries and travels in a backup', () => {
    expect(parseEvents([occasion('nope'), occasion('2026-01-01', { time: '99:99' })])).toEqual([]);
    const file = makeBackup((key) => (key === 'right-on-time.events' ? JSON.stringify([occasion('2026-01-01')]) : null));
    expect(readBackup(file, 0)[0]![0]).toBe('right-on-time.events');
  });
});

describe('sun and moon', () => {
  it('matches published sunrise and sunset in London at midsummer', () => {
    const sun = sunTimes(2026, 6, 21, 51.5, -0.12);
    if (sun.kind !== 'normal') throw new Error(sun.kind);
    expect(minutesApart(sun.rise, Date.UTC(2026, 5, 21, 3, 43))).toBeLessThan(3);
    expect(minutesApart(sun.set, Date.UTC(2026, 5, 21, 20, 21))).toBeLessThan(3);
  });
  it('stays on the right date far from Greenwich', () => {
    const sun = sunTimes(2026, 6, 21, -36.8, 174.8);
    expect(new Date(sun.noon).toISOString().slice(0, 10)).toBe('2026-06-21');
  });
  it('knows when the sun does not set or rise', () => {
    expect(sunTimes(2026, 6, 21, 78, 15).kind).toBe('always-up');
    expect(sunTimes(2026, 12, 21, 78, 15).kind).toBe('always-down');
  });
  it('matches published full and new moons', () => {
    const full = Date.UTC(2026, 0, 3, 10, 3);
    const dark = Date.UTC(2026, 0, 18, 19, 52);
    expect(minutesApart(nextMoon(Date.UTC(2026, 0, 1), 0.5), full)).toBeLessThan(90);
    expect(minutesApart(nextMoon(full + 86_400_000, 0), dark)).toBeLessThan(90);
    expect(moonName(moonPhase(full))).toBe('Full moon');
    expect(moonLit(moonPhase(dark))).toBeLessThan(0.01);
  });
});
