import { describe, expect, it } from 'vitest';
import * as fun from '../src/fun/model';

describe('chess clock', () => {
  const config = { minutes: 3, increment: 2 };

  it('starts the other side, then swaps and adds the increment', () => {
    let game = fun.press(fun.newGame(config), 1, config, 0);
    expect(game.turn).toBe(0);
    game = fun.press(game, 0, config, 10_000);
    expect(game.times).toEqual([172_000, 180_000]);
    expect(game.moves).toEqual([1, 0]);
    expect(game.turn).toBe(1);
  });

  it('ignores a tap from the side that is waiting', () => {
    const game = fun.press(fun.newGame(config), 1, config, 0);
    expect(fun.press(game, 1, config, 5000)).toBe(game);
  });

  it('holds time while paused and resumes without an increment', () => {
    let game = fun.pause(fun.press(fun.newGame(config), 1, config, 0), 4000);
    expect(fun.timeLeft(game, 0, 999_000)).toBe(176_000);
    game = fun.press(game, 1, config, 50_000);
    expect(fun.timeLeft(game, 0, 51_000)).toBe(175_000);
    expect(game.moves).toEqual([0, 0]);
  });

  it('flags a side that runs out, even if it taps late', () => {
    const game = fun.press(fun.press(fun.newGame(config), 1, config, 0), 0, config, 200_000);
    expect(game.flagged).toBe(0);
    expect(game.times[0]).toBe(0);
    expect(fun.press(game, 1, config, 201_000)).toBe(game);
  });

  it('shows tenths near the end', () => {
    expect(fun.chessTime(180_000)).toBe('3:00');
    expect(fun.chessTime(9420)).toBe('9.5');
    expect(fun.chessTime(0)).toBe('0:00');
    expect(fun.chessTime(3_600_000)).toBe('1:00:00');
  });
});

describe('metronome', () => {
  it('finds a tempo from taps and starts over after a gap', () => {
    let taps: number[] = [];
    for (const t of [0, 500, 1000, 1500]) taps = fun.addTap(taps, t);
    expect(fun.tappedBpm(taps)).toBe(120);
    expect(fun.tappedBpm(fun.addTap(taps, 9000))).toBeNull();
  });

  it('keeps the tempo in range', () => {
    expect(fun.clampBpm(5)).toBe(30);
    expect(fun.clampBpm(500)).toBe(240);
    expect(fun.parseMetronome({ bpm: 9999, beats: 0 })).toEqual({ bpm: 100, beats: 4 });
  });
});

describe('breathing', () => {
  it('walks through a box breath', () => {
    expect(fun.breathAt('box', 1, 0)).toMatchObject({ name: 'Breathe in', count: 4, full: 0, step: 0 });
    expect(fun.breathAt('box', 1, 5)).toMatchObject({ name: 'Hold', full: 1 });
    expect(fun.breathAt('box', 1, 13)).toMatchObject({ name: 'Hold', full: 0 });
    expect(fun.breathAt('box', 1, 16)).toMatchObject({ name: 'Breathe in', step: 4 });
  });

  it('finishes the breath it is on', () => {
    // 4·7·8 is 19 seconds, so one minute becomes four whole breaths.
    expect(fun.breathAt('relax', 1, 75).done).toBe(false);
    expect(fun.breathAt('relax', 1, 76)).toMatchObject({ done: true, length: 76 });
  });
});

describe('time in words', () => {
  it.each([
    [10, 0, 'ten o’clock'],
    [10, 15, 'quarter past ten'],
    [10, 35, 'twenty-five to eleven'],
    [15, 28, 'nearly half past three'],
    [9, 31, 'just after half past nine'],
    [11, 58, 'nearly noon'],
    [12, 0, 'noon'],
    [23, 50, 'ten to midnight'],
    [0, 5, 'five past midnight'],
  ])('%i:%i', (h, m, words) => expect(fun.timeInWords(h, m)).toBe(words));
});
