import { describe, expect, it } from 'vitest';
import * as alarm from '../src/alarm/model';
import { CITIES, defaultCities, parseCities } from '../src/world/cities';
import { unwrap } from '../src/world/land';
import { compare, subsolarPoint } from '../src/world/zones';

const local = (day: number, h: number, m = 0) => new Date(2027, 0, day, h, m).getTime(); // 1 Jan 2027 is a Friday
const base: alarm.Alarm = { id: 1, hour: 7, minute: 0, days: Array(7).fill(false), label: '', challenge: 'none', enabled: true, since: local(1, 6), snoozedUntil: null, missed: null };
const weekdays = [false, true, true, true, true, true, false];

describe('alarms', () => {
  it('finds the next matching time', () => {
    expect(alarm.nextOccurrence(base, local(1, 6))).toBe(local(1, 7));
    expect(alarm.nextOccurrence(base, local(1, 7))).toBe(local(2, 7));
    expect(alarm.nextOccurrence({ ...base, days: weekdays }, local(1, 8))).toBe(local(4, 7));
  });
  it('rings at its time, snoozes, then turns off if it does not repeat', () => {
    expect(alarm.isRinging(base, local(1, 6, 59))).toBe(false);
    expect(alarm.isRinging(base, local(1, 7))).toBe(true);
    const snoozed = alarm.snooze(base, local(1, 7));
    expect(alarm.isRinging(snoozed, local(1, 7, 8))).toBe(false);
    expect(alarm.isRinging(snoozed, local(1, 7, 9))).toBe(true);
    expect(alarm.dismiss(snoozed, local(1, 7, 10)).enabled).toBe(false);
  });
  it('stays on for the next day when repeating', () => {
    const next = alarm.dismiss({ ...base, days: weekdays }, local(1, 7, 1));
    expect(alarm.dueAt(next)).toBe(local(4, 7));
  });
  it('reports a long-overdue alarm as missed instead of ringing', () => {
    expect(alarm.isRinging(base, local(1, 9))).toBe(false);
    expect(alarm.settleMissed(base, local(1, 9))).toMatchObject({ enabled: false, missed: local(1, 7) });
    expect(alarm.settleMissed(base, local(1, 7, 5))).toBe(base);
  });
  it('names repeat patterns and drops damaged data', () => {
    expect(alarm.describeDays(weekdays)).toBe('Weekdays');
    expect(alarm.describeDays(base.days)).toBe('Once');
    expect(alarm.parseAlarms([base, { id: 2, hour: 99 }, null])).toHaveLength(1);
  });
});

describe('world clock', () => {
  const noon = new Date('2027-01-15T12:00:00Z');
  it('compares zones, including half hours and day changes', () => {
    expect(compare(noon, 'Asia/Kolkata', 'Europe/London')).toMatchObject({ hour: 17, minute: 30, difference: '5 h 30 min ahead', day: 'Today' });
    expect(compare(noon, 'Pacific/Auckland', 'America/New_York').day).toBe('Tomorrow');
    expect(compare(noon, 'America/New_York', 'Pacific/Auckland').day).toBe('Yesterday');
  });
  it('only lists time zones this system knows', () => {
    for (const c of CITIES) expect(() => compare(noon, c.zone, 'UTC')).not.toThrow();
    expect(new Set(CITIES.map((c) => c.name)).size).toBe(CITIES.length);
  });
  it('puts the sun in the right place', () => {
    const equinox = subsolarPoint(new Date('2027-03-20T12:00:00Z'));
    expect(Math.abs(equinox.lat)).toBeLessThan(1.5);
    expect(Math.abs(equinox.lon)).toBeLessThan(3);
    expect(subsolarPoint(new Date('2027-06-21T00:00:00Z')).lat).toBeGreaterThan(23);
    expect(Math.abs(subsolarPoint(new Date('2027-06-21T00:00:00Z')).lon)).toBeGreaterThan(177);
  });
  it('starts with the local city', () => {
    expect(defaultCities('America/New_York')[0]).toBe('New York');
    expect(parseCities(['Paris', 'Atlantis', 'Paris'], 'UTC')).toEqual(['Paris']);
  });
});

describe('globe map', () => {
  it('keeps coastlines continuous across the 180th meridian', () => {
    expect(unwrap([[179, 65], [-179, 66], [-178, 65], [178, 64]]).map(([lon]) => lon)).toEqual([179, 181, 182, 178]);
  });
  it('leaves the edge along the south pole alone', () => {
    expect(unwrap([[180, -90], [-180, -90]]).map(([lon]) => lon)).toEqual([180, -180]);
  });
});
