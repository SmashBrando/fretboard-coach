import { describe, expect, it } from 'vitest';
import { parseTab } from '../src/core/texttab.js';

const tab = `
Intro (ignore this line and the chord names)
    G        C
e|---3-----|-----0-----|
B|-----0h1-|---1---1---|
G|---------|-0-------0-|
D|---------|-----------|
A|--2------|-----------|
E|-3-------|--10/12-x--|

Verse
e|-0-|
B|-1-|
G|-0-|
D|-2-|
A|-3-|
E|---|
`;

describe('text tab', () => {
  const t = parseTab(tab);
  it('reads notes in order, one step per column', () => {
    expect(t.steps.slice(0, 5).map(s => s.notes.map(n => `${n.s}:${n.f}`).join(' '))).toEqual(['0:3', '1:2', '5:3', '4:0', '4:1']);
  });
  it('reads hammer-ons, slides and two-digit frets', () => {
    expect(t.steps[4].notes[0].tech).toBe('h');
    const ten = t.steps.find(s => s.notes.some(n => n.f === 10));
    const twelve = t.steps.find(s => s.notes.some(n => n.f === 12));
    expect(ten).toBeTruthy();
    expect(twelve.notes[0]).toMatchObject({ s: 0, f: 12, tech: '/' });
  });
  it('plays notes in the same column together', () => {
    const chord = t.steps[t.steps.length - 1];
    expect(chord.notes.map(n => n.f)).toEqual([3, 2, 0, 1, 0]);
    expect(chord.notes.map(n => n.s)).toEqual([1, 2, 3, 4, 5]);
  });
  it('counts bars and ignores lyrics and chord lines', () => {
    expect(t.steps[0].bar).toBe(0);
    expect(t.steps.find(s => s.notes.some(n => n.f === 10)).bar).toBe(1);
    expect(t.bars).toBe(3);
    expect(t.hi).toBe(12);
  });
  it('returns nothing for text with no tab in it', () => {
    expect(parseTab('just some words\nand more words').steps).toEqual([]);
  });
});
