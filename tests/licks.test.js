import { describe, expect, it } from 'vitest';
import { whatFor, wordsFor } from '../src/core/glossary.js';
import { LICKS, SLOTS, moveAt, noteAt, stroke } from '../src/core/licks.js';
import { OPEN, mod } from '../src/core/theory.js';
import { GROUPS, stepOf, toolById } from '../src/tools/index.js';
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
      if (n) expect(now.sub).toContain(`Pick ${stroke(n.at)}`);
    }
  });

  it('is on the home screen with help', () => {
    expect(GROUPS.find(g => g.id === tool.group)).toMatchObject({ unit: 'phrase' });
    expect(stepOf(tool)).toBeTruthy();
    expect(whatFor(tool.id)).not.toBe('');
    expect(wordsFor(tool.id)).toHaveLength(8);
    expect(JSON.stringify([tool.title, tool.blurb, tool.tips, tool.controls({})])).not.toMatch(/—/);
  });
});

it('the first phrase plays the same fret with two different fingers', () => {
  const again = LICKS[0].notes.filter(n => n.s === 3 && n.f === 7);
  expect(again.map(n => n.g)).toEqual([3, 1]);
});
