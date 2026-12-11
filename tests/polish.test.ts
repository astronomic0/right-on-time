import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { usableBounds } from '../apps/desktop/bounds';
import { notesFor } from '../src/lib/changelog';
import { spread } from '../src/world/labels';

describe('what’s new', () => {
  it('reads one version’s notes, ignoring the template comment', () => {
    const notes = notesFor(readFileSync('CHANGELOG.md', 'utf8'), '1.4.0');
    expect(notes.map((g) => g.heading)).toEqual(['Added', 'Changed']);
    expect(notes[0]!.items[0]!.title).toBe('Themes.');
  });
  it('is empty for an unknown version', () => {
    expect(notesFor('# Changelog', '9.9.9')).toEqual([]);
  });
});

describe('globe labels', () => {
  it('separates labels that would cover each other', () => {
    expect(spread([{ x: 0, y: 0 }, { x: 10, y: 5 }])[1]!.y).toBe(22);
    expect(spread([{ x: 0, y: 0 }, { x: 500, y: 5 }])[1]!.y).toBe(5);
  });
});

describe('saved window position', () => {
  const screen = [{ x: 0, y: 25, width: 1440, height: 875 }];
  it('is restored when still on screen', () => {
    expect(usableBounds({ x: 100, y: 100, width: 900, height: 600 }, screen)).toMatchObject({ x: 100 });
  });
  it('is ignored if the screen is gone or the data is bad', () => {
    expect(usableBounds({ x: 3000, y: 100, width: 900, height: 600 }, screen)).toBeNull();
    expect(usableBounds({ x: 0, y: -500, width: 900, height: 600 }, screen)).toBeNull();
    expect(usableBounds({ x: 'a' }, screen)).toBeNull();
  });
});
