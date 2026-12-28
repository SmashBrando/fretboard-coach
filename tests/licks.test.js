import { describe, expect, it } from 'vitest';
import { whatFor, wordsFor } from '../src/core/glossary.js';
import { BEND, LICKS, SLOTS, countName, groupOf, handFrets, inKey, inPart, inShape, keysOf, linked, moveAt, noteAt, noteBefore, partsOf, slotsOf, together, unpicked } from '../src/core/licks.js';
import { OPEN, mod, pentShape } from '../src/core/theory.js';
import { GROUPS, stepOf, toolById } from '../src/tools/index.js';
import { scrollHtml, scrollLayout } from '../src/ui/scroll.js';
import { lickTab } from '../src/ui/tab.js';
import { typedTempo } from '../src/ui/tempo.js';

const PLAYED = LICKS.flatMap(base => [1, ...(base.shape3 ? [3] : [])].flatMap(shape =>
  (partsOf(base) > 1 ? [0, ...Array.from({ length: partsOf(base) }, (_, k) => k + 1)] : [0]).map(part => ({ title: base.title, shape, part, lick: inPart(inKey(inShape(base, shape), 9), part) }))));

describe.each(PLAYED)('solo phrase: $title, shape $shape, part $part', ({ lick, shape, part }) => {
  const total = lick.bars * slotsOf(lick), GROUP = groupOf(lick);
  const tool = toolById(`lick-${lick.id}`);

  it('has notes in order that never overlap, all in A minor pentatonic', () => {
    lick.notes.forEach((n, k) => {
      expect(n.at + n.len).toBeLessThanOrEqual(lick.notes[k + 1]?.at ?? total);
      for (const x of together(n)) expect([9, 0, 2, 4, 7, ...(['slow-blues', 'top-of-the-neck'].includes(lick.id) ? [3] : ['power-ballad', 'metal-storm'].includes(lick.id) ? [5, 8, 11] : [])]).toContain(mod(OPEN[x.s] + x.f));
      if (n.and) expect([n.and.s, n.and.f]).toEqual([n.s + 1, n.f]); // one finger flat across the next string
    });
  });

  it('uses the finger that sits over each fret, and moves the hand only in a gap', () => {
    for (const n of lick.notes) {
      const h = lick.hands.find(x => n.at >= x.at && n.at + n.len <= x.to);
      expect(h, `note at ${n.at}`).toBeTruthy();
      if (n.how === 't') { expect([n.g, n.f > h.low + 4]).toEqual([5, true]); continue; } // the other hand, clear of this one
      expect(n.g).toBe(Math.min(4, n.f - h.low + 1));
      expect(n.f >= h.low && n.f <= (h.high ?? h.low + 3)).toBe(true);
    }
    for (let i = 0; i < total; i++) if (moveAt(lick, i)) expect(noteAt(lick, i)).toBe(null);
  });

  it('draws every slot, and the hand lights the finger in the picture', () => {
    const rt = tool.build({ ...tool.defaults, shape, part }, {});
    expect(rt.length).toBe(total);
    expect(rt.legend).toHaveLength(new Set(lick.notes.flatMap(n => (n.how === 'r' ? ['b', 'r'] : n.how === 'w' ? ['b', 'v'] : n.how || []))  ).size + (lick.per === 3 ? 2 : 0));
    for (let i = 0; i < total; i++) {
      const svg = lickTab(lick, i, 620, 400), now = rt.now(i), n = noteAt(lick, i);
      expect(svg + JSON.stringify(now)).not.toMatch(/NaN|undefined|—/);
      expect([...svg.matchAll(/data-step="(\d+)"/g)].map(m => +m[1])).toEqual(lick.notes.filter(x => Math.floor(x.at / GROUP) === Math.floor(i / GROUP)).map(x => x.at));
      expect((svg.match(/class="cur"/g) || []).length).toBe(n ? 1 : 0);
      expect(now.line).toMatch(/^A (minor pentatonic|blues scale|minor scale)$/);
      expect(Object.keys(now).sort()).toEqual(['aside', 'line', ...(lick.chords ? ['sub'] : [])]); // no words that change with every note
      expect([...now.aside.matchAll(/class="finger on" data-finger="(\d)"/g)].map(m => +m[1])).toEqual(n && n.how !== 't' ? [n.g] : []);
    }
  });

  it('draws hammer-on, pull-off and slide lines behind the notes before Start', () => {
    const row = svg => svg.split('aria-label')[1];
    const plain = row(lickTab({ ...lick, notes: lick.notes.map(n => ({ ...n, how: undefined })) }, 0, 620, 400));
    const svg = row(lickTab(lick, 0, 620, 400));
    const marks = (s, re) => (s.match(re) || []).length;
    const link = /<path d="M[\d.]+ [\d.]+Q[^L"]*" fill="none"/g;
    expect(marks(plain, link)).toBe(0);
    expect(marks(svg, link)).toBe(lick.notes.filter(n => n.at < GROUP && (n.how === 'h' || n.how === 'p')).length);
    for (const g of svg.match(/<g data-step.*?<\/g>/gs)) expect(marks(g, link)).toBe(0); // never inside a note, so never over one
  });

  it('has techniques a hand can play', () => {
    for (const n of lick.notes) {
      if (n.how === 'r') expect(n.len).toBeGreaterThanOrEqual(4); // time to go up, stay and come down
      if (n.how === 'w') expect(n.len).toBeGreaterThanOrEqual(5); // up, hold, then shake
      if (n.how === 'v') expect(n.len).toBeGreaterThanOrEqual(3);
      if (['b', 'r', 'w'].includes(n.how)) expect([9, 0, 2, 4, 7]).toContain(mod(OPEN[n.s] + n.f + BEND));
      if (!linked(n)) continue;
      const p = noteBefore(lick, n);
      expect([p.s, p.at + p.len]).toEqual([n.s, n.at]); // straight on from the note before, same string
      if (n.how === 'h') expect(n.f > p.f && n.g > p.g).toBe(true);
      if (n.how === 'p') expect(n.f < p.f && n.g < p.g).toBe(true);
      if (n.how === 's') expect(n.g === p.g && n.f !== p.f).toBe(true);
    }
    // The hand moves in a gap, or a slide carries it.
    lick.hands.slice(1).forEach((h, k) => {
      if (h.at === lick.hands[k].to) expect(lick.notes.find(n => n.at === h.at)?.how).toBe('s');
    });
  });

  it('scrolls with every note in it, and each note reaches its string circle on its own slot', () => {
    const html = scrollHtml(lick, 1140, 520), { colW, line, shift } = scrollLayout(1140);
    expect(html).not.toMatch(/NaN|undefined|—/);
    const now = [...html.matchAll(/<g class="note" data-from="(\d+)" data-to="(\d+)">.*?<circle cx="([\d.]+)"/g)];
    expect(now.map(m => +m[1])).toEqual(lick.notes.map(n => n.at));
    for (const [, from, , x] of now) expect(+x + shift(+from)).toBeCloseTo(line);
    expect(colW).toBeGreaterThanOrEqual(46);
  });

  it('fits the page before Start', () => {
    expect([2, 4, 8, 12, 16]).toContain(lick.bars);
    expect(lick.hands.at(-1).low === lick.hands[0].low || lick.hands.at(-1).to < total).toBe(true); // time to move back
  });

  it('is on the home screen with help', () => {
    expect(GROUPS.find(g => g.id === tool.group)).toMatchObject({ unit: 'phrase' });
    expect(stepOf(tool)).toBeTruthy();
    expect(whatFor(tool.id)).not.toBe('');
    expect(wordsFor(tool.id)).toHaveLength(LICKS.findIndex(l => l.id === lick.id) > 4 ? 9 : 8);
    expect(JSON.stringify([tool.title, tool.blurb, tool.tips, tool.controls({ shape })])).not.toMatch(/—/);
  });
});

it('the first five each do what their text says', () => {
  expect(LICKS.slice(0, 5).map(l => l.id)).toEqual(['same-fret', 'leave-a-gap', 'call-and-answer', 'skip-a-string', 'first-solo']);
  const by = id => LICKS.find(l => l.id === id);
  const skips = l => l.notes.filter((n, k) => k && Math.abs(n.s - l.notes[k - 1].s) === 2).length;
  const bar = (l, b) => l.notes.filter(n => Math.floor(n.at / SLOTS) === b).map(n => [n.at % SLOTS, n.len, n.s, n.f]);
  const lasts = l => mod(OPEN[l.notes.at(-1).s] + l.notes.at(-1).f);
  expect(bar(by('leave-a-gap'), 0)[0][0]).toBe(2);
  expect(bar(by('leave-a-gap'), 1)[0][0]).toBe(2);
  expect(bar(by('call-and-answer'), 0)).toEqual(bar(by('call-and-answer'), 2));
  expect(skips(by('skip-a-string'))).toBe(5);
  expect(skips(by('first-solo'))).toBe(1);
  for (const id of ['leave-a-gap', 'call-and-answer', 'skip-a-string', 'first-solo']) expect(lasts(by(id))).toBe(9);
});

it('the next five each add one technique, then use them all', () => {
  const used = LICKS.slice(5, 10).map(l => [...new Set(l.notes.map(n => n.how).filter(Boolean))].sort().join(''));
  expect(used).toEqual(['h', 'p', 's', 'b', 'bhps']);
  for (const l of LICKS.slice(0, 5)) expect(l.notes.some(n => n.how)).toBe(false);
  for (const l of LICKS.slice(5)) expect(mod(OPEN[l.notes.at(-1).s] + l.notes.at(-1).f)).toBe(9); // home on A
  const [target, bend] = LICKS.find(l => l.id === 'bends').notes;
  expect(OPEN[bend.s] + bend.f + BEND).toBe(OPEN[target.s] + target.f); // the bend matches the note before it
});

it('the first phrase plays the same fret with two different fingers', () => {
  const again = LICKS[0].notes.filter(n => n.s === 3 && n.f === 7);
  expect(again.map(n => n.g)).toEqual([3, 1]);
});

it('shape 3 is the same tune, inside the shape, and named by its own frets', () => {
  const box = pentShape(9, 'min', 3).notes.concat(pentShape(9, 'min', 4).notes);
  const moved = LICKS.filter(l => l.shape3);
  expect(moved.map(l => l.id)).toEqual([...LICKS.slice(0, 8).map(l => l.id), 'vibrato']);
  for (const l of moved) {
    const m = inShape(l, 3);
    const tune = x => x.notes.map(n => [n.at, n.len, n.how, OPEN[n.s] + n.f]);
    expect(tune(m)).toEqual(tune(l));
    for (const n of m.notes) expect(box.some(b => b.s === n.s && b.f === n.f), `${l.id} ${n.s}:${n.f}`).toBe(true);
    const near = m.notes.map(n => n.f); // every fret the words name is one that is played, or a hand edge
    for (const [, f] of inKey(m, 9).why.matchAll(/fret (\d+)/gi)) expect(near).toContain(+f);
  }
  expect(handFrets(inShape(LICKS[3], 3).hands[0])).toBe('Shape 3, frets 9 to 13');
  expect(inShape(LICKS[8], 3)).toBe(LICKS[8]); // the bends stay where they are
});

it('the first phrase changes finger on one fret in shape 3 too', () => {
  expect(inShape(LICKS[0], 3).notes.filter(n => n.s === 2 && n.f === 12).map(n => n.g)).toEqual([3, 1]);
});

it('lessons 11 to 14 add vibrato, release and two notes at once, then use them all', () => {
  const [vib, rel, two, solo] = LICKS.slice(10, 14);
  const how = l => [...new Set(l.notes.map(n => n.how).filter(Boolean))].sort().join('');
  expect([vib, rel, two].map(how)).toEqual(['v', 'br', '']);
  expect(two.notes.filter(n => n.and).length).toBeGreaterThan(8);
  expect(how(solo)).toBe('hprv');
  expect(solo.notes.some(n => n.and)).toBe(true);
  expect(solo.hands.map(h => h.low)).toEqual([5, 10]);
  // The two halves are the whole solo, and neither moves the hand.
  const [a, b] = [1, 2].map(p => inPart(solo, p));
  expect([...a.notes, ...b.notes.map(n => ({ ...n, at: n.at + 32 }))]).toEqual(solo.notes);
  expect([a, b].map(p => p.hands)).toEqual([[{ at: 0, to: 32, low: 5 }], [{ at: 0, to: 32, low: 10 }]]);
});

it('solos get longer by level, and each four bars can be played alone', () => {
  const bars = id => LICKS.find(l => l.id === id).bars;
  expect(['first-solo', 'second-solo', 'third-solo', 'slow-blues', 'up-the-neck', 'shred-starter', 'face-melter', 'top-of-the-neck', 'power-ballad', 'metal-storm'].map(bars)).toEqual([4, 8, 8, 12, 12, 8, 16, 16, 16, 16]);
  for (const l of LICKS.filter(x => partsOf(x) > 1)) {
    const back = Array.from({ length: partsOf(l) }, (_, k) => inPart(l, k + 1).notes.map(n => ({ ...n, at: n.at + k * groupOf(l) }))).flat();
    expect(back).toEqual(l.notes);
    for (let k = 1; k <= partsOf(l); k++) expect(linked(inPart(l, k).notes[0])).toBe(false);
  }
});

it('the last three solos do what their text says', () => {
  const by = id => LICKS.find(l => l.id === id), pc = n => mod(OPEN[n.s] + n.f), last = l => pc(l.notes.at(-1));
  const [blues, neck, shred] = ['slow-blues', 'up-the-neck', 'shred-starter'].map(by);
  expect([blues, neck, shred].map(last)).toEqual([9, 9, 9]); // home on A
  const two = (l, b) => l.notes.filter(n => n.at >= b * SLOTS && n.at < (b + 2) * SLOTS).map(({ at, ...n }) => [at - b * SLOTS, n]);
  expect(two(blues, 4)).toEqual(two(blues, 0));
  const blue = blues.notes.filter(n => pc(n) === 3);
  expect([...new Set(blue.map(n => `${n.s}:${n.f}`))].sort()).toEqual(['1:6', '3:8']);
  for (const n of blue) expect(n.len).toBe(1); // passed through, never held
  expect(neck.hands.map(h => h.low)).toEqual([5, 7, 9, 7, 5]);
  expect(neck.notes[0].s).toBe(0);
  for (const h of neck.hands.slice(1)) expect(neck.notes.find(n => n.at === h.at).how).toBe('s');
  for (let b = 0; b < 8; b += 2) expect(noteAt(shred, (b + 2) * SLOTS - 1)).toBe(null); // a rest every two bars
});

it('the page before Start only says to move the hand where the notes being played need it', () => {
  const neck = LICKS.find(l => l.id === 'up-the-neck');
  expect(lickTab(neck, 0, 760, 500)).not.toContain('Move back');
  expect(lickTab(inPart(neck, 1), 0, 760, 500)).toContain('Move back 4 frets'); // bars 1 to 4 round again
});

it('a note on the thickest string stays clear of the finger under it', () => {
  for (const [w, h] of [[820, 500], [650, 446]]) {
    const svg = lickTab(LICKS.find(l => l.id === 'up-the-neck'), 0, w, h);
    const [note, finger] = [...svg.slice(svg.indexOf('data-step="0"')).matchAll(/cy="([\d.]+)" r="([\d.]+)"/g)].map(m => [+m[1], +m[2] + 1.5]);
    expect(finger[0] - note[0]).toBeGreaterThan(finger[1] + note[1]);
  }
});

it('every phrase can be played in every key, with the words moved too', () => {
  for (const l of LICKS) for (const shape of [1, 3]) for (const [pc, by] of keysOf(l)) {
    const a = inShape(l, shape), k = inKey(a, pc), tune = (x, up) => x.notes.map(n => [n.at, n.g, n.how, ...together(n).map(y => OPEN[y.s] + y.f + up)]);
    expect(tune(k, 0)).toEqual(tune(a, by));
    for (const n of k.notes) for (const x of together(n)) expect(x.f >= 3 && x.f <= (l.keys ? 22 : 19), `${l.id} ${pc} ${x.f}`).toBe(true);
    expect(k.why).not.toMatch(/[{}]|NaN|undefined/);
  }
  const why = (id, pc) => inKey(LICKS.find(l => l.id === id), pc).why;
  expect(why('call-and-answer', 9)).toContain('ends on D and sounds unfinished, like a question. Bar 4 ends on A,');
  expect(why('call-and-answer', 0)).toContain('ends on F and sounds unfinished, like a question. Bar 4 ends on C,');
  expect(why('same-fret', 7)).toContain('You play fret 5 on the G string twice');
  expect(why('leave-a-gap', 11)).toContain('over frets 7 to 10 the whole time');
});

it('names the shape each hand is in, in any key', () => {
  const names = (l, pc) => inKey(l, pc).hands.map(handFrets);
  const neck = LICKS.find(l => l.id === 'up-the-neck');
  expect(names(neck, 9)).toEqual(['Shape 1, frets 5 to 8', 'Shape 2, frets 7 to 10', 'Shape 3, frets 9 to 13', 'Shape 2, frets 7 to 10', 'Shape 1, frets 5 to 8']);
  expect(names(neck, 0)[2]).toBe('Shape 3, frets 12 to 16');
  // Every note of the five note scale is in the shape that is named, or the one the hand slides out of.
  for (const l of LICKS) for (const s of [1, 3]) for (const h of inKey(inShape(l, s), 9).hands) {
    const box = pentShape(9, 'min', h.shape).notes, mine = inShape(l, s).notes.filter(n => n.at >= h.at && n.at < h.to && n.how !== 't' && [9, 0, 2, 4, 7].includes(mod(OPEN[n.s] + n.f)));
    expect(mine.filter(n => !box.some(b => b.s === n.s && b.f === (n.f > 16 && h.low > 16 ? n.f - 12 : n.f))).map(n => `${l.id} ${s} ${n.s}:${n.f}`)).toEqual([]);
  }
});

it('Face Melter has three speeds, and its fast bars are the medium ones at double speed', () => {
  const l = LICKS.find(x => x.id === 'face-melter'), cut = (a, b) => l.notes.filter(n => n.at >= a && n.at < b);
  expect(cut(32, 64).every(n => n.len === 2)).toBe(true);
  expect(cut(64, 80).map(n => [n.at, n.s, n.f])).toEqual(cut(32, 64).map(n => [64 + (n.at - 32) / 2, n.s, n.f]));
  expect(cut(116, 117)[0]).toMatchObject({ s: 5, f: 15, how: 'b' });
});

it('Top of the Neck reaches fret 22, in the two keys that fit, and leaves the key of the others alone', () => {
  const l = LICKS.find(x => x.id === 'top-of-the-neck'), tool = toolById('lick-top-of-the-neck');
  expect(Math.max(...l.notes.map(n => n.f))).toBe(22);
  expect(l.notes.find(n => n.at === 112)).toMatchObject({ s: 5, f: 22, how: 'w' });
  expect(tool.controls(tool.defaults)[0].options.map(o => o[1])).toEqual(['A minor', 'G minor']);
  expect(tool.shared.keys).toEqual([]);
  expect(inKey(l, 9).hands.map(handFrets).slice(-2)).toEqual(['Shape 1, frets 17 to 20', 'Shape 2, frets 20 to 22']);
  for (const n of l.notes.filter(x => mod(OPEN[x.s] + x.f) === 3)) expect(n.len).toBe(1); // the blue note is passed through
});

it('chords fit the solo, one a bar, and move with the key', () => {
  const PC = { C: [0, 4, 7], F: [5, 9, 0], G: [7, 11, 2], Am: [9, 0, 4], E: [4, 8, 11] };
  const withChords = LICKS.filter(l => l.chords);
  expect(withChords.map(l => l.id)).toEqual(['power-ballad', 'face-melter', 'top-of-the-neck', 'metal-storm']);
  for (const l of withChords) {
    expect(l.chords).toHaveLength(l.bars);
    // Something the solo plays in each bar, bent notes at the top of the bend, is in its chord.
    l.chords.forEach((c, b) => expect(l.notes.some(n => Math.floor(n.at / slotsOf(l)) === b && PC[c].includes(mod(OPEN[n.s] + n.f + (['b', 'w'].includes(n.how) ? BEND : 0)))), `${l.id} bar ${b + 1} ${c}`).toBe(true));
    for (const [pc, by] of keysOf(l)) inKey(l, pc).chords.forEach((c, b) => {
      expect(new Set(c.notes.map(x => mod(x)))).toEqual(new Set(PC[l.chords[b]].map(x => mod(x + by))));
      expect(c.notes[0]).toBeGreaterThanOrEqual(40);
    });
    expect(inPart(inKey(l, 9), 2).chords.map(c => c.name)).toEqual(l.chords.slice(4, 8));
  }
  expect(inKey(LICKS.find(l => l.id === 'face-melter'), 7).chords.slice(0, 4).map(c => c.name)).toEqual(['Gm', 'Bb', 'F', 'Eb']);
});

it('Power Ballad starts every bar on a note of its chord, and keeps G# for the E chord', () => {
  const l = LICKS.find(x => x.id === 'power-ballad'), pc = n => mod(OPEN[n.s] + n.f + (['b', 'w'].includes(n.how) ? BEND : 0));
  const PC = { C: [0, 4, 7], F: [5, 9, 0], G: [7, 11, 2], Am: [9, 0, 4], E: [4, 8, 11] };
  l.chords.forEach((c, b) => expect(PC[c], `bar ${b + 1}`).toContain(pc(l.notes.find(n => n.at === b * SLOTS))));
  for (const n of l.notes.filter(x => pc(x) === 8)) expect(l.chords[Math.floor(n.at / SLOTS)]).toBe('E');
  const why = k => inKey(l, k).why.match(/notes, (\S+) and (\S+), .* the (\S+) chord there is one more, (\S+),/).slice(1);
  expect([9, 7, 11, 0].map(why)).toEqual([['F', 'B', 'E', 'G#'], ['Eb', 'A', 'D', 'F#'], ['G', 'C#', 'F#', 'A#'], ['Ab', 'D', 'G', 'B']]);
});

it('Metal Storm splits the click in three, keeps the hand still, and taps only in the last four bars', () => {
  const l = LICKS.find(x => x.id === 'metal-storm'), tool = toolById('lick-metal-storm');
  expect([tool.subdiv(), slotsOf(l), l.hands.length]).toEqual([3, 12, 1]);
  expect(Array.from({ length: 4 }, (_, i) => countName(l, i))).toEqual(['1', '&', 'a', '2']);
  expect(Array.from({ length: 4 }, (_, i) => countName(LICKS[0], i))).toEqual(['1', '&', '2', '&']);
  const taps = l.notes.filter(n => n.how === 't');
  expect(taps.every(n => n.at >= 144 && n.s === 5)).toBe(true);
  expect([...new Set(taps.map(n => n.f))]).toEqual([12, 13, 16]);
  for (const n of l.notes.filter(x => mod(OPEN[x.s] + x.f) === 8)) expect(l.chords[Math.floor(n.at / 12)]).toBe('E');
  for (const n of l.notes.filter(unpicked)) expect(n.len === 1 || n.at === 105).toBe(true);
});

it('from 15 on, each solo comes after what it needs', () => {
  expect(LICKS.slice(14).map(l => l.id)).toEqual(['slow-blues', 'up-the-neck', 'high-bends', 'power-ballad', 'shred-starter', 'face-melter', 'top-of-the-neck', 'metal-storm']);
  const bent = l => l.notes.filter(n => ['b', 'r', 'w'].includes(n.how)), i = LICKS.findIndex(l => l.id === 'high-bends');
  for (const l of LICKS.slice(0, i)) for (const n of bent(l)) expect([n.s, n.f]).toEqual([3, 7]); // the thin strings start here
  const [target, first] = LICKS[i].notes, up = n => OPEN[n.s] + n.f + BEND;
  expect(up(first)).toBe(OPEN[target.s] + target.f); // the first bend matches the note before it
  expect(bent(LICKS[i]).map(n => [n.s, n.g, n.how])).toEqual([[4, 3, 'b'], [5, 3, 'b'], [5, 3, 'w']]);
});

it('the level filter covers every solo, in order', () => {
  const levels = LICKS.map(l => toolById(`lick-${l.id}`).level);
  expect(levels).toEqual([...Array(5).fill('Beginner'), ...Array(9).fill('Intermediate'), ...Array(8).fill('Advanced')]);
});

it('a typed tempo has to be a number', () => {
  expect(['120', ' 90 ', '', 'abc', '-5', '1.5'].map(typedTempo)).toEqual([120, 90, null, null, null, null]);
});
