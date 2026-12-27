import { describe, expect, it } from 'vitest';
import { whatFor, wordsFor } from '../src/core/glossary.js';
import { BEND, LICKS, SLOTS, linked, moveAt, noteAt, noteBefore, stroke } from '../src/core/licks.js';
import { OPEN, mod } from '../src/core/theory.js';
import { GROUPS, stepOf, toolById } from '../src/tools/index.js';
import { scrollHtml, scrollLayout } from '../src/ui/scroll.js';
import { lickTab } from '../src/ui/tab.js';

describe.each(LICKS)('solo phrase: $title', lick => {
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
      expect(n.g).toBe(n.f - h.low + 1);
      expect(n.g >= 1 && n.g <= 4).toBe(true);
    }
    for (let i = 0; i < total; i++) if (moveAt(lick, i)) expect(noteAt(lick, i)).toBe(null);
  });

  it('draws every slot, and the words match the picture', () => {
    const rt = tool.build({ ...tool.defaults }, {});
    expect(rt.length).toBe(total);
    for (let i = 0; i < total; i++) {
      const svg = lickTab(lick, i, 620, 400), now = rt.now(i), n = noteAt(lick, i);
      expect(svg + JSON.stringify(now)).not.toMatch(/NaN|undefined|—/);
      expect((svg.match(/data-step/g) || []).length).toBe(lick.notes.length);
      expect((svg.match(/class="cur"/g) || []).length).toBe(n ? 1 : 0);
      if (n && !linked(n)) expect(now.sub).toContain(`Pick ${stroke(n.at)}`);
      if (n && linked(n)) expect(now.sub).toContain('no pick');
    }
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
    expect(JSON.stringify([tool.title, tool.blurb, tool.tips, tool.controls({})])).not.toMatch(/—/);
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
