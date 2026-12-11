import { describe, expect, it } from 'vitest';
import { clockParts } from '../src/clock/format';
import { angleDelta, takeSteps, wrap } from '../src/lib/dial';
import { DEFAULTS, parseSettings } from '../src/lib/settings';

const at = (h: number, m = 5, s = 9) => new Date(2027, 0, 1, h, m, s);

describe('clockParts', () => {
  it('shows midnight and noon as 12 in 12-hour mode', () => {
    expect(clockParts(at(0), true)).toEqual({ hours: '12', minutes: '05', seconds: '09', period: 'AM' });
    expect(clockParts(at(12), true).period).toBe('PM');
    expect(clockParts(at(12), true).hours).toBe('12');
  });
  it('pads hours in 24-hour mode', () => {
    expect(clockParts(at(0), false)).toMatchObject({ hours: '00', period: null });
    expect(clockParts(at(23), false).hours).toBe('23');
  });
});

describe('parseSettings', () => {
  it('survives damaged data', () => {
    expect(parseSettings('{nope')).toEqual(DEFAULTS);
    expect(parseSettings('null')).toEqual(DEFAULTS);
  });
  it('keeps good fields and replaces bad ones', () => {
    expect(parseSettings('{"showSeconds":true,"accent":99,"theme":"url(x)"}')).toEqual({ ...DEFAULTS, showSeconds: true });
  });
});

describe('dial maths', () => {
  it('wraps both ways', () => {
    expect(wrap(-1, 8)).toBe(7);
    expect(wrap(9, 8)).toBe(1);
  });
  it('takes the short way across the angle seam', () => {
    expect(angleDelta(Math.PI - 0.1, -Math.PI + 0.1)).toBeCloseTo(0.2);
  });
  it('keeps the remainder of a partial step', () => {
    expect(takeSteps(95, 40)).toEqual([2, 15]);
    expect(takeSteps(-50, 40)).toEqual([-1, -10]);
  });
});
