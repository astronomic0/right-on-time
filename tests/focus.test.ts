import { describe, expect, it } from 'vitest';
import * as model from '../src/focus/model';
import { spentText, summarize } from '../src/focus/stats';
import { makeBackup, readBackup } from '../src/presets/backup';

const empty = model.parseFocus(null);
const config = model.DEFAULTS;
const MIN = 60_000;

describe('pomodoro', () => {
  it('alternates focus and breaks, ending on a long one', () => {
    const names = model.phases('pomodoro', { ...config, every: 2 }).map((p) => p.name);
    expect(names).toEqual(['Focus', 'Short break', 'Focus', 'Long break']);
  });
  it('waits after each part unless told to carry on', () => {
    const s = model.advance(model.begin(empty, 'pomodoro', config, 0), 25 * MIN);
    expect(s.session).toMatchObject({ index: 1, endsAt: null, remaining: 5 * MIN });
    expect(s.log).toEqual([{ at: 25 * MIN, kind: 'focus', ms: 25 * MIN, full: true }]);
    expect(model.advance(s, 99 * MIN)).toBe(s);
  });
  it('catches up when set to carry on, and finishes', () => {
    const s = model.advance(model.begin(empty, 'pomodoro', { ...config, auto: true }, 0), 1000 * MIN);
    expect(s.session).toBeNull();
    expect(s.done).toBe('pomodoro');
    expect(s.log).toHaveLength(4);
  });
  it('counts part of a focus that is ended early, but not a false start', () => {
    const begun = model.begin(empty, 'pomodoro', config, 0);
    expect(model.stop(begun, 5000).log).toHaveLength(0);
    expect(model.stop(begun, 12 * MIN).log[0]).toMatchObject({ ms: 12 * MIN, full: false });
  });
  it('keeps the time left across a pause', () => {
    let s = model.toggle(model.begin(empty, 'pomodoro', config, 0), 10 * MIN);
    expect(s.session!.remaining).toBe(15 * MIN);
    s = model.toggle(s, 60 * MIN);
    expect(s.session!.endsAt).toBe(75 * MIN);
  });
  it('does not count breaks', () => {
    const s = model.skip(model.advance(model.begin(empty, 'pomodoro', config, 0), 25 * MIN), 40 * MIN);
    expect(s.log).toHaveLength(1);
    expect(s.session).toMatchObject({ index: 2, endsAt: null });
  });
});

describe('intervals', () => {
  it('leaves out rest after the last round, and empty parts', () => {
    expect(model.phases('intervals', { ...config, rounds: 2 }).map((p) => p.name)).toEqual(['Get ready', 'Work', 'Rest', 'Work']);
    expect(model.phases('intervals', { ...config, rounds: 2, rest: 0, prepare: 0 }).map((p) => p.name)).toEqual(['Work', 'Work']);
  });
  it('runs straight through and numbers the rounds', () => {
    const s = model.advance(model.begin(empty, 'intervals', config, 0), 75_000);
    expect(model.phaseOf(s.session!).name).toBe('Work');
    expect(model.round(s.session!)).toEqual([2, 8]);
    expect(s.session!.endsAt).toBe(110_000);
  });
});

describe('stats', () => {
  const at = (day: number) => new Date(2026, 2, day, 12).getTime();
  const entry = (day: number, ms = 25 * MIN): model.Entry => ({ at: at(day), kind: 'focus', ms, full: true });

  it('totals today and counts a streak that is still alive', () => {
    const s = summarize([entry(5), entry(7), entry(8), entry(9), entry(9)], at(10));
    expect(s.streak).toBe(3);
    expect(s.today.focus).toBe(0);
    expect(s.week.map((d) => d.focus / MIN)).toEqual([0, 25, 0, 25, 25, 50, 0]);
    expect(summarize([entry(8)], at(10)).streak).toBe(0);
  });
  it('writes time spent in plain units', () => {
    expect([spentText(45_000), spentText(25 * MIN), spentText(185 * MIN)]).toEqual(['45s', '25m', '3h 05m']);
  });
});

describe('saved focus data', () => {
  it('rejects nonsense', () => {
    expect(model.parseFocus({ session: { plan: 'x' }, log: [{ at: 'no' }] })).toEqual(empty);
    expect(model.parseConfig({ focus: 9999, work: 30 })).toEqual({ ...config, work: 30 });
  });
  it('backs up stats but not a running session', () => {
    const running = model.stop(model.begin(empty, 'pomodoro', config, 0), 5 * MIN);
    const saved = model.begin(running, 'pomodoro', config, 6 * MIN);
    const file = makeBackup((key) => (key === 'right-on-time.focus' ? JSON.stringify(saved) : null));
    const [[, value]] = readBackup(file, 0) as [[string, string]];
    expect(JSON.parse(value)).toMatchObject({ session: null, log: [{ ms: 5 * MIN }] });
  });
});
