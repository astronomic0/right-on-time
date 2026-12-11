import { describe, expect, it } from 'vitest';
import { DEFAULTS } from '../src/lib/settings';
import { makeBackup, readBackup } from '../src/presets/backup';
import { expand, parseLooks, parseSequences, pickLook } from '../src/presets/model';
import { BUILT_IN, contrast, DARK, LIGHT, parseThemes, resolveTheme, textOn } from '../src/theme/themes';
import * as timer from '../src/timer/model';

const steps = [{ name: 'Work', duration: 10_000 }, { name: 'Rest', duration: 5_000 }];

describe('sequences', () => {
  it('moves through the steps and only rings at the end', () => {
    let t = timer.start(timer.fromSteps(1, steps), 0);
    expect(timer.advance(t, 9_999)).toBe(t);
    expect(timer.isRinging(t, 10_000)).toBe(false);
    t = timer.advance(t, 10_000);
    expect(t).toMatchObject({ index: 1, endsAt: 15_000 });
    expect(timer.isRinging(t, 15_000)).toBe(true);
  });
  it('catches up after a long sleep', () => {
    const t = timer.advance(timer.start(timer.fromSteps(1, [...steps, ...steps]), 0), 1_000_000);
    expect(t).toMatchObject({ index: 3, endsAt: 30_000 });
  });
  it('resets to the first step', () => {
    const t = timer.advance(timer.start(timer.fromSteps(1, steps), 0), 12_000);
    expect(timer.reset(t)).toMatchObject({ index: 0, duration: 10_000, endsAt: null });
    expect(timer.parseTimers([t])[0]!.index).toBe(1);
  });
  it('repeats rounds and rejects bad ones', () => {
    expect(expand({ id: 1, name: 'x', rounds: 3, steps })).toHaveLength(6);
    expect(parseSequences([{ id: 1, name: 'x', rounds: 999, steps }])).toHaveLength(0);
  });
});

describe('themes', () => {
  it('follows the system until one is chosen', () => {
    expect(resolveTheme('system', [], true)).toBe(DARK);
    expect(resolveTheme('system', [], false)).toBe(LIGHT);
    expect(resolveTheme('custom-gone', [], true)).toBe(DARK);
  });
  it('keeps built-in themes readable', () => {
    for (const t of BUILT_IN) {
      expect(contrast(t.ink, t.bg), t.name).toBeGreaterThan(4.5);
      expect(contrast(textOn(t.accent), t.accent), t.name).toBeGreaterThan(4.5);
    }
  });
  it('rejects colours that are not plain hex', () => {
    expect(parseThemes([{ ...DARK, id: 'custom-a', bg: 'url(https://x)' }])).toHaveLength(0);
    expect(parseThemes([{ ...DARK, id: 'custom-a' }])).toHaveLength(1);
  });
});

describe('looks and backup', () => {
  it('saves only the look settings', () => {
    expect(Object.keys(pickLook(DEFAULTS))).not.toContain('keepAwake');
    expect(parseLooks([{ id: 1, name: 'a', settings: { face: 'nope' } }])[0]!.settings.face).toBe('big');
  });
  it('round-trips, re-arming alarms from the import time', () => {
    const alarm = { id: 1, hour: 7, minute: 0, days: Array(7).fill(true), label: '', challenge: 'none', enabled: true, since: 5, snoozedUntil: 9, missed: 3 };
    const store: Record<string, string> = { 'right-on-time.alarms': JSON.stringify([alarm]), 'right-on-time.timers': '[]' };
    const entries = readBackup(makeBackup((k) => store[k] ?? null), 1000);
    expect(entries.map(([k]) => k)).toEqual(['right-on-time.alarms']);
    expect(JSON.parse(entries[0]![1])[0]).toMatchObject({ since: 1000, snoozedUntil: null, missed: null });
  });
  it('refuses other files', () => {
    expect(() => readBackup('hello', 0)).toThrow('not readable');
    expect(() => readBackup('{"app":"other"}', 0)).toThrow('not a Right on Time backup');
  });
});
