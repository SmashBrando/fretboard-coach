import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { NOTES, nearest } from '../src/core/lead-guitar.js';
import { LICKS, inKey, inShape, keysOf, together } from '../src/core/licks.js';
import { OPEN } from '../src/core/theory.js';

describe('the rock guitar', () => {
  it('has a recording for every pitch it lists, and nothing else', () => {
    expect(readdirSync('public/guitar').filter(f => f !== 'README.md').sort()).toEqual(NOTES.map(k => `${k}.wav`).sort());
    for (const k of NOTES) {
      const b = readFileSync(`public/guitar/${k}.wav`);
      expect([b.toString('latin1', 0, 4), b.readUInt16LE(22), b.readUInt32LE(24)]).toEqual(['RIFF', 1, 22050]);
      expect(b.length).toBeLessThan(160000); // one short note, not a song
    }
  });

  it('never stretches a recording far to reach a note', () => {
    for (const l of LICKS) for (const shape of [1, 3]) for (const [pc] of keysOf(l)) for (const n of inKey(inShape(l, shape), pc).notes) for (const x of together(n)) {
      const midi = OPEN[x.s] + x.f;
      expect(Math.abs(midi - nearest(midi)), `${l.id} ${midi}`).toBeLessThanOrEqual(3);
    }
  });

  it('has a recording near every chord note too', () => {
    for (const l of LICKS.filter(x => x.chords)) for (const [pc] of keysOf(l)) for (const c of inKey(l, pc).chords) for (const m of c.notes) expect(Math.abs(m - nearest(m)), `${c.name} ${m}`).toBeLessThanOrEqual(3);
  });

  it('is the only sound git holds, so no song audio is ever published', () => {
    const files = execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split('\n');
    const sound = files.filter(f => /^tracks\/|\.(m4a|mp3|wav|flac|aac|ogg|aiff?)$/i.test(f));
    expect(sound.filter(f => !/^public\/guitar\/\d{2}\.wav$/.test(f))).toEqual([]);
  });
});
