import { describe, expect, it } from 'vitest';
import { describeOffset } from '../src/atomic/sync';
import { formatRemaining, formatStopwatch, parseDuration } from '../src/lib/duration';
import { best, readReply, toNtp } from '../src/shared/ntp';
import * as watch from '../src/stopwatch/model';
import * as timer from '../src/timer/model';

describe('parseDuration', () => {
  it('reads the supported forms', () => {
    expect(parseDuration('25')).toBe(1_500_000);
    expect(parseDuration('1:30')).toBe(90_000);
    expect(parseDuration('1:30:00')).toBe(5_400_000);
    expect(parseDuration('1h 20m')).toBe(4_800_000);
    expect(parseDuration('45s')).toBe(45_000);
  });
  it('rejects nonsense, zero and huge values', () => {
    for (const bad of ['', 'abc', '0', '1:2:3:4', '1000:00:00']) expect(parseDuration(bad)).toBeNull();
  });
});

describe('formatting', () => {
  it('rounds time left up and counts up after zero', () => {
    expect(formatRemaining(59_001)).toBe('1:00');
    expect(formatRemaining(1)).toBe('0:01');
    expect(formatRemaining(0)).toBe('+0:00');
    expect(formatRemaining(-61_500)).toBe('+1:01');
  });
  it('shows hundredths on the stopwatch', () => {
    expect(formatStopwatch(61_239)).toBe('01:01.23');
    expect(formatStopwatch(3_600_000)).toBe('1:00:00.00');
  });
});

describe('timer', () => {
  it('pauses, resumes, rings and resets', () => {
    let t = timer.start(timer.create(1, 10_000), 0);
    t = timer.pause(t, 4000);
    expect(t.remaining).toBe(6000);
    t = timer.start(t, 100_000);
    expect(timer.isRinging(t, 105_999)).toBe(false);
    expect(timer.isRinging(t, 106_000)).toBe(true);
    expect(timer.remainingAt(t, 108_000)).toBe(-2000);
    expect(timer.isFresh(timer.reset(t))).toBe(true);
  });
  it('does not let the dial go below a minute', () => {
    expect(timer.nudge(timer.create(1, 120_000), -10).duration).toBe(60_000);
  });
  it('recovers from damaged saved data', () => {
    expect(timer.parseTimers('junk')).toHaveLength(1);
    expect(timer.parseTimers([{ id: 'x' }])).toHaveLength(1);
  });
});

describe('stopwatch', () => {
  it('keeps time across stops and ranks laps', () => {
    let s = watch.toggle(watch.ZERO, 0);
    s = watch.lap(s, 3000);
    s = watch.lap(s, 4000);
    s = watch.lap(s, 9000);
    s = watch.toggle(s, 10_000);
    expect(watch.elapsed(s, 99_999)).toBe(10_000);
    expect(watch.laps(s).map((l) => [l.split, l.rank])).toEqual([[3000, null], [1000, 'fastest'], [5000, 'slowest']]);
  });
});

describe('time sync', () => {
  const reply = (sent: number, serverAhead: number) => {
    const view = new DataView(new ArrayBuffer(48));
    view.setUint8(0, 0x24);
    view.setUint8(1, 1);
    for (const [at, ms] of [[24, sent], [32, sent + serverAhead + 10], [40, sent + serverAhead + 10]] as const) {
      const [s, f] = toNtp(ms);
      view.setUint32(at, s);
      view.setUint32(at + 4, f);
    }
    return view;
  };
  const sent = 1_800_000_000_000;
  it('works out how far off the local clock is', () => {
    const sample = readReply(reply(sent, 500), sent, sent + 20)!;
    expect(sample.offset).toBeCloseTo(500, 0);
    expect(sample.delay).toBeCloseTo(20, 0);
  });
  it('ignores replies to a different request', () => {
    expect(readReply(reply(sent, 500), sent + 1, sent + 20)).toBeNull();
  });
  it('prefers the quickest sample', () => {
    expect(best([{ offset: 1, delay: 90 }, null, { offset: 2, delay: 10 }], 'x')).toMatchObject({ offset: 2, uncertainty: 5 });
    expect(best([null], 'x')).toBeNull();
  });
  it('describes the difference in words', () => {
    expect(describeOffset(14)).toBe('Your clock is 14 ms behind');
    expect(describeOffset(-2500)).toBe('Your clock is 2.50 s ahead');
  });
});
