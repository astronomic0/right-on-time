import { describe, expect, it } from 'vitest';
import { bestHours, HOUR, hourKind, minuteAt, runs, terminator } from '../src/world/plan';
import { subsolarPoint } from '../src/world/zones';

const day = Date.UTC(2026, 0, 15);

describe('planner hours', () => {
  it('sorts an hour into office, awake or night', () => {
    expect(hourKind(day + 9 * HOUR, 'UTC')).toBe('work');
    expect(hourKind(day + 16 * HOUR, 'UTC')).toBe('work');
    expect(hourKind(day + 17 * HOUR, 'UTC')).toBe('awake');
    expect(hourKind(day + 22 * HOUR, 'UTC')).toBe('night');
  });
  it('needs the whole hour inside office hours in half-hour zones', () => {
    // 11:00 UTC is 16:30 in India: the hour runs past five.
    expect(hourKind(day + 11 * HOUR, 'Asia/Kolkata')).toBe('awake');
  });
  it('finds shared office hours', () => {
    expect(bestHours(day, ['Europe/London', 'America/New_York'])).toEqual({ kind: 'work', runs: [[14, 17]] });
  });
  it('falls back to waking hours, then to nothing', () => {
    expect(bestHours(day, ['Europe/London', 'Asia/Tokyo']).kind).toBe('awake');
    expect(bestHours(day, ['Europe/London', 'Asia/Tokyo', 'America/Los_Angeles']).kind).toBeNull();
  });
  it('joins hours that follow each other', () => {
    expect(runs([true, true, false, true])).toEqual([[0, 2], [3, 4]]);
  });
  it('snaps a drag to quarter hours within the day', () => {
    expect([minuteAt(-1), minuteAt(0.5), minuteAt(0.5 + 8 / 1440), minuteAt(2)]).toEqual([0, 720, 735, 1425]);
  });
});

describe('day and night line', () => {
  it('leaves the north pole lit in June and dark in December', () => {
    const june = subsolarPoint(new Date(Date.UTC(2026, 5, 21, 12)));
    // Under the sun, day reaches down to the Antarctic Circle; opposite, up to the Arctic one.
    expect(terminator(june.lon, june)).toBeCloseTo(-66.6, 0);
    expect(terminator(june.lon + 180, june)).toBeCloseTo(66.6, 0);
    const december = subsolarPoint(new Date(Date.UTC(2026, 11, 21, 12)));
    expect(terminator(december.lon, december)).toBeCloseTo(66.6, 0);
  });
  it('stays finite at the equinox', () => {
    expect(Number.isFinite(terminator(30, { lat: 0, lon: 0 }))).toBe(true);
  });
});
