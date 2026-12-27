import { describe, expect, it } from 'vitest';
import { whatFor, wordsFor } from '../src/core/glossary.js';
import { BEND, LICKS, SLOTS, handFrets, inShape, linked, moveAt, noteAt, noteBefore } from '../src/core/licks.js';
import { OPEN, mod, pentShape } from '../src/core/theory.js';
import { GROUPS, stepOf, toolById } from '../src/tools/index.js';
import { scrollHtml, scrollLayout } from '../src/ui/scroll.js';
import { lickTab } from '../src/ui/tab.js';
import { typedTempo } from '../src/ui/tempo.js';

const PLAYED = LICKS.flatMap(base => [1, ...(base.shape3 ? [3] : [])].map(shape => ({ title: base.title, shape, lick: inShape(base, shape) })));

describe.each(PLAYED)('solo phrase: $title, shape $shape', ({ lick, shape }) => {
  const total = lick.bars * SLOTS;
  const tool = toolById(`lick-${lick.id}`);

  it('has notes in order that never overlap, all in A minor pentatonic', () => {
    lick.notes.forEach((n, k) => {
      expect(n.at + n.len).toBeLessThanOrEqual(lick.notes[k + 1]?.at ?? total);
      expect([9, 0, 2, 4, 7]).toContain(mod(OPEN[n.s] + n.f));
    });
  });

  it('uses the finger that sits over each fret, and moves the hand only in a gap', () => {
    for (const n of lick.notes) {
      const h = lick.hands.find(x => n.at >= x.at && n.at + n.len <= x.to);
      expect(h, `note at ${n.at}`).toBeTruthy();
      expect(n.g).toBe(Math.min(4, n.f - h.low + 1));
      expect(n.f >= h.low && n.f <= (h.high ?? h.low + 3)).toBe(true);
    }
    for (let i = 0; i < total; i++) if (moveAt(lick, i)) expect(noteAt(lick, i)).toBe(null);
  });

  it('draws every slot, and the hand lights the finger in the picture', () => {
    const rt = tool.build({ ...tool.defaults, shape }, {});
    expect(rt.length).toBe(total);
    expect(rt.legend).toHaveLength(new Set(lick.notes.map(n => n.how).filter(Boolean)).size);
    for (let i = 0; i < total; i++) {
      const svg = lickTab(lick, i, 620, 400), now = rt.now(i), n = noteAt(lick, i);
      expect(svg + JSON.stringify(now)).not.toMatch(/NaN|undefined|—/);
      expect((svg.match(/data-step/g) || []).length).toBe(lick.notes.length);
      expect((svg.match(/class="cur"/g) || []).length).toBe(n ? 1 : 0);
      expect(Object.keys(now)).toEqual(['aside']); // no words that change with every note
      expect([...now.aside.matchAll(/class="finger on" data-finger="(\d)"/g)].map(m => +m[1])).toEqual(n ? [n.g] : []);
    }
  });

  it('draws hammer-on, pull-off and slide lines behind the notes before Start', () => {
    const row = svg => svg.split('aria-label')[1];
    const plain = row(lickTab({ ...lick, notes: lick.notes.map(n => ({ ...n, how: undefined })) }, 0, 620, 400));
    const svg = row(lickTab(lick, 0, 620, 400));
    const marks = (s, re) => (s.match(re) || []).length;
    const link = /<path d="M[\d.]+ [\d.]+Q[^L"]*" fill="none"/g;
    expect(marks(plain, link)).toBe(0);
    expect(marks(svg, link)).toBe(lick.notes.filter(n => n.how === 'h' || n.how === 'p').length);
    for (const g of svg.match(/<g data-step.*?<\/g>/gs)) expect(marks(g, link)).toBe(0); // never inside a note, so never over one
  });

  it('has techniques a hand can play', () => {
    for (const n of lick.notes) {
      if (n.how === 'b') expect([9, 0, 2, 4, 7]).toContain(mod(OPEN[n.s] + n.f + BEND));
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

  it('fits the page before Start, in at most four bars', () => {
    expect([2, 4]).toContain(lick.bars);
    expect(lick.hands.at(-1).low === lick.hands[0].low || lick.hands.at(-1).to < total).toBe(true); // time to move back
  });

  it('is on the home screen with help', () => {
    expect(GROUPS.find(g => g.id === tool.group)).toMatchObject({ unit: 'phrase' });
    expect(stepOf(tool)).toBeTruthy();
    expect(whatFor(tool.id)).not.toBe('');
    expect(wordsFor(tool.id)).toHaveLength(lick.notes.some(n => n.how) ? 9 : 8);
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
  const used = LICKS.slice(5).map(l => [...new Set(l.notes.map(n => n.how).filter(Boolean))].sort().join(''));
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
  expect(moved).toEqual(LICKS.slice(0, 8));
  for (const l of moved) {
    const m = inShape(l, 3);
    const tune = x => x.notes.map(n => [n.at, n.len, n.how, OPEN[n.s] + n.f]);
    expect(tune(m)).toEqual(tune(l));
    for (const n of m.notes) expect(box.some(b => b.s === n.s && b.f === n.f), `${l.id} ${n.s}:${n.f}`).toBe(true);
    const near = m.notes.map(n => n.f); // every fret the words name is one that is played, or a hand edge
    for (const [, f] of m.why.matchAll(/fret (\d+)/gi)) expect(near).toContain(+f);
  }
  expect(handFrets(inShape(LICKS[3], 3).hands[0])).toBe('Frets 9 to 13');
  expect(inShape(LICKS[8], 3)).toBe(LICKS[8]); // the bends stay where they are
});

it('the first phrase changes finger on one fret in shape 3 too', () => {
  expect(inShape(LICKS[0], 3).notes.filter(n => n.s === 2 && n.f === 12).map(n => n.g)).toEqual([3, 1]);
});

it('a typed tempo has to be a number', () => {
  expect(['120', ' 90 ', '', 'abc', '-5', '1.5'].map(typedTempo)).toEqual([120, 90, null, null, null, null]);
});
