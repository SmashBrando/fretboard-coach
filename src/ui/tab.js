// Guitar tab as SVG: six lines, the thinnest string on top. runTab draws an exercise, one
// note per click. lickTab draws a phrase with long notes and gaps (Solo Lessons).

import { TECHNIQUES, countName, groupOf, handFrets, handShape, inPart, linked, moveAt, noteAt, noteBefore, onClick, partsOf, perOf, pickLabel, slotsOf, together, unpicked } from '../core/licks.js';

export const INK = '#f2ecdc', MUTED = '#9db3a8', LINE = '#47695e', ACCENT = '#f0b44c', PANEL = '#162a25', BG = '#0f1f1b';
export const NAMES = ['e', 'B', 'G', 'D', 'A', 'E'];

/* ---------- a run of single notes, one per click (the exercises) ---------- */

// How many notes fit across and how many rows fit down, and which note the first row starts
// on. The row being played is on top, so what comes next is always in view below it.
// perRow sets the notes in a row outright, for an exercise where a row means something.
export function tabLayout(count, i, width, height, { group = 4, minRow = 150, perRow: fixed } = {}) {
  const fit = Math.floor((width - 30) / 44 / group) * group;
  const perRow = fixed || Math.max(group, Math.min(Math.floor(16 / group) * group, fit));
  const total = Math.ceil(count / perRow);
  const rows = Math.min(total, Math.max(1, Math.floor(height / minRow)));
  const first = Math.max(0, Math.min(Math.floor(i / perRow), total - rows));
  return { perRow, rows, start: first * perRow };
}

// steps: [{ s, f, shift }], i: the note to play now (gold). group: notes between the thin
// divider lines. order: number the notes above the strings. Each note carries data-step, so
// tapping it goes there. When the notes say where the hand is (hand: [low, high]), each row is
// headed with those frets, and with the slide that gets there.
export function runTab(steps, i, width, height, { group = 4, order = false, perRow: fixed } = {}) {
  const W = Math.max(280, Math.round(width)), H = Math.max(110, Math.round(height));
  const hands = !!steps[0].hand;
  const { perRow, rows, start } = tabLayout(steps.length, i, W, H, { group, perRow: fixed, minRow: hands ? 155 : 150 });
  const left = 26, colW = (W - left - 4) / perRow;
  const rowH = Math.min(H / rows, 230);
  const title = hands ? 24 : 0; // room for the row's heading
  const head = (order ? 32 : 16) + title, foot = order ? 28 : 14; // keeps the order numbers clear of the row above
  const sp = Math.min(34, (rowH - head - foot) / 5);
  const fs = Math.max(13, Math.min(27, sp * 1.05, (colW - 10) / 1.2)); // two digits fit in a column
  const padTop = (H - rowH * rows) / 2;
  let o = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Guitar tab of the exercise">`;
  for (let r = 0; r < rows; r++) {
    const from = start + r * perRow;
    const row = steps.slice(from, from + perRow);
    const top = padTop + r * rowH + head;
    const y = line => top + line * sp; // line 0 is the high e string
    const x2 = left + row.length * colW;
    if (hands) {
      const { hand: [lo, hi], slide } = row[0];
      const now = i >= from && i < from + row.length;
      o += `<text x="${left}" y="${top - 13}" font-size="16" font-weight="700" fill="${now ? ACCENT : INK}">${slide ? `Slide ${slide} to frets` : 'Frets'} ${lo} to ${hi}</text>`;
    }
    for (let line = 0; line < 6; line++) {
      o += `<line x1="${left}" y1="${y(line)}" x2="${x2}" y2="${y(line)}" stroke="${LINE}" stroke-width="1.5"/>`;
      o += `<text x="${left - 9}" y="${y(line) + 4.5}" text-anchor="end" font-size="13" font-weight="600" fill="${MUTED}">${NAMES[line]}</text>`;
    }
    for (let c = 0; c <= row.length; c++) {
      const edge = c === 0 || c === row.length;
      if (edge || c % group === 0) o += `<line x1="${left + c * colW}" y1="${y(0)}" x2="${left + c * colW}" y2="${y(5)}" stroke="${edge ? MUTED : LINE}" stroke-width="${edge ? 2 : 1.5}"/>`;
    }
    row.forEach((n, c) => {
      const k = from + c, cur = k === i;
      const x = left + (c + 0.5) * colW, yy = y(5 - n.s);
      const text = (n.shift ? '*' : '') + n.f;
      const w = Math.max(fs * 1.25, text.length * fs * 0.6 + 8), h = fs * 1.16;
      o += `<g data-step="${k}"${cur ? ' class="cur"' : ''} style="cursor:pointer">`;
      o += `<rect x="${x - colW / 2}" y="${top - head}" width="${colW}" height="${rowH}" fill="transparent"/>`;
      o += `<rect x="${x - w / 2}" y="${yy - h / 2}" width="${w}" height="${h}" rx="${h * 0.3}" fill="${cur ? ACCENT : BG}"/>`;
      o += `<text x="${x}" y="${yy + fs * 0.36}" text-anchor="middle" font-size="${fs}" font-weight="700" fill="${cur ? '#2a2118' : INK}">${text}</text>`;
      if (order) o += `<text x="${x}" y="${top - fs * 0.58 - 5}" text-anchor="middle" font-size="14" font-weight="${cur ? 700 : 600}" fill="${cur ? ACCENT : MUTED}">${k + 1}</text>`;
      o += '</g>';
    });
  }
  return o + '</svg>';
}

/* ---------- a phrase with a rhythm (Solo Lessons) ---------- */

// One color for each finger, 1 to 4, wherever a phrase is drawn.
// The fifth is a tap by the other hand.
export const FINGER_COLORS = [null, '#74bbff', '#7fd8a4', '#ff9f8c', '#cbaaff', '#f2ecdc'];
export const ON_COLOR = '#14211d';

export const moveText = (lick, slot) => { const { by } = moveAt(lick, slot); return `Move ${by > 0 ? 'up' : 'back'} ${Math.abs(by)} ${Math.abs(by) === 1 ? 'fret' : 'frets'}`; };

// A note: a ring in its finger's color with a number inside.
// full: filled in, for the note to play now.
export function noteMark(cx, cy, r, text, color, { full = false } = {}) {
  const size = r * 1.18;
  return `<circle cx="${cx}" cy="${cy}" r="${r - 1.5}" fill="${full ? color : BG}" stroke="${color}" stroke-width="3"/>`
    + `<text x="${cx}" y="${cy + size * 0.355}" text-anchor="middle" font-size="${size}" font-weight="700" fill="${full ? ON_COLOR : INK}">${text}</text>`;
}

// How a note is reached, drawn behind it. x1 is the middle of the note before. An arch for a
// hammer-on or pull-off, a straight bar for a slide.
export function linkMark(how, x1, x2, cy, r, color) {
  if (how === 's') return `<line x1="${x1}" y1="${cy}" x2="${x2}" y2="${cy}" stroke="${color}" stroke-width="${r * 0.55}"/>`;
  const up = cy - r * 0.8;
  return `<path d="M${x1} ${up}Q${(x1 + x2) / 2} ${up - r * 1.3} ${x2} ${up}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round"/>`;
}
// How a note rings on, from its edge to x2: a straight tail, or for a bend one that curves up
// and stays there (b), for a release one that comes back down (b, then r), and for vibrato a wave.
export function tailMark(how, cx, cy, r, x2, colW, lift, color) {
  const x1 = cx + r, line = `fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"`;
  const wave = (a, y) => {
    const n = Math.max(2, Math.round((x2 - a) / 12)), step = (x2 - a) / n, up = Math.min(7, r * 0.45);
    return Array.from({ length: n }, (_, k) => `Q${a + (k + 0.5) * step} ${y + (k % 2 ? up : -up) * 1.6} ${a + (k + 1) * step} ${y}`).join('');
  };
  if (how === 'v') return `<path class="wave" d="M${x1} ${cy}${wave(x1, cy)}" ${line}/>`;
  const y2 = cy - lift, x3 = Math.min(x2, x1 + r * 1.3);
  const sign = (t, x) => `<text x="${x}" y="${cy + 5}" font-size="${Math.max(14, r * 0.95)}" font-weight="700" fill="${color}">${t}</text>`;
  if (how === 'b') return `<path class="bend" d="M${x1} ${cy}Q${x3} ${cy} ${x3} ${y2}L${x2} ${y2}" ${line}/>${sign('b', x3 + 5)}`;
  if (how === 'w') return `<path class="bend" d="M${x1} ${cy}Q${x3} ${cy} ${x3} ${y2}L${x3 + colW} ${y2}${wave(x3 + colW, y2)}" ${line}/>${sign('b', x3 + 5)}`;
  if (how === 'r') {
    const x4 = cx + 2 * colW, x5 = Math.min(x2, x4 + r * 1.3);
    return `<path class="bend" d="M${x1} ${cy}Q${x3} ${cy} ${x3} ${y2}L${x4} ${y2}Q${x4} ${cy} ${x5} ${cy}L${x2} ${cy}" ${line}/>${sign('b', x3 + 5)}<text x="${x4 + 8}" y="${Math.min(y2 + 7, cy - 6)}" font-size="${Math.max(14, r * 0.95)}" font-weight="700" fill="${color}">r</text>`;
  }
  return `<line x1="${cx}" y1="${cy}" x2="${x2}" y2="${cy}" stroke="${color}" stroke-width="4" stroke-linecap="round"/>`;
}

export const ARROW = { down: '↓', up: '↑' };
// The key under a phrase: only the signs it uses. The hand (ui/hand.js) is the key to the fingers.
export const signKey = lick => Object.keys(TECHNIQUES).filter(k => lick.notes.some(n => n.how === k || (k === 'b' && n.how === 'r') || ('bv'.includes(k) && n.how === 'w')))
  .map(k => [null, `<span class="sign"><b>${{ s: '/', v: '~' }[k] || k}</b>${TECHNIQUES[k]}</span>`])
  .concat(perOf(lick) > 2 ? Object.entries(ARROW).map(([k, v]) => [null, `<span class="sign"><b>${v}</b>${k}</span>`]) : []);

// lick: see core/licks.js. slot: where the music is now. Two bars to a row, spaced by time: a
// slot is half a click wide, so a long note takes more room. Under the strings are the finger,
// the pick stroke and the count. Tapping a note goes to it. While playing, ui/scroll.js
// draws the phrase instead. Four bars fit, so a longer phrase shows the
// four that slot is in.
export function lickTab(whole, at, width, height) {
  const SLOTS = slotsOf(whole), GROUP = groupOf(whole);
  const skip = partsOf(whole) > 1 ? Math.floor(at / GROUP) * GROUP : 0;
  const lick = inPart(whole, skip / GROUP + 1), slot = at - skip;
  const W = Math.max(400, Math.round(width)), H = Math.max(240, Math.round(height));
  const PER = 2 * SLOTS, rows = Math.ceil(lick.bars / 2), tight = rows > 1;
  const left = 58, colW = (W - left - 6) / PER;
  // Curves and bends on the thinnest string rise above it, so the words go higher.
  const rise = tight && lick.notes.some(n => n.s === 5 && ['h', 'p', 'b', 'r', 'w'].includes(n.how)) ? 9 : 0;
  const rowH = tight ? 25 : 36, head = (tight ? 38 : 40) + rise, foot = tight ? 17 : 14;
  const sp = Math.max(14, Math.min(42, (H / rows - head - foot - rowH * 3 - (tight ? 6 : 28)) / 5));
  const small = Math.max(13, Math.min(tight ? 16 : 20, colW * 0.36)); // "down" has to fit in one slot
  const arrows = perOf(lick) > 2; // columns too narrow for "down"
  const noteR = Math.min(sp * 0.62, colW * 0.42, 20);
  const used = head + sp * 5 + foot + rowH * 3;
  const now = noteAt(lick, slot);
  const label = (t, yy) => `<text x="${left - 10}" y="${yy + 5}" text-anchor="end" font-size="14" font-weight="600" fill="${MUTED}">${t}</text>`;
  let o = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Guitar tab of the phrase">`;
  for (let r = 0; r < rows; r++) {
    const a = r * PER, z = a + PER;
    const top = (H / rows) * r + (H / rows - used) / 2 + head;
    const y = s => top + (5 - s) * sp;
    const x = at => left + (at - a) * colW;
    const row = k => y(0) + foot + rowH * (k + 0.5);
    // Everything about the hand goes above the strings: where it is, and when it moves.
    const say = (s, cx, anchor, fill) => `<text x="${cx}" y="${top - Math.max(14, noteR + 9) - rise}" text-anchor="${anchor}" font-size="${tight ? 15 : 16}" font-weight="700" fill="${fill}">${s}</text>`;
    const wide = s => s.length * 7.6; // about how much room words take
    lick.hands.forEach((h, k) => {
      const from = Math.max(a, h.at), to = Math.min(z, h.to), next = lick.hands[k + 1]?.at, end = next ?? lick.bars * SLOTS;
      // In a longer phrase the next bars follow, so the hand only moves where the whole one says so.
      const move = end > h.to && h.to >= a && h.to < z && moveAt(whole, h.to + skip) ? moveText(whole, h.to + skip) : '';
      if (move) o += say(move, x(end) - 8, 'end', ACCENT);
      // Where the hand moves again soon there is room for the shape and not the frets, or for neither.
      const room = (move ? x(end) - 8 - wide(move) : x(Math.min(z, next ?? z))) - x(from) - 12;
      const words = [handFrets(h), handShape(h)].find(s => wide(s) <= room);
      if (from < to && words) o += say(words, x(from) + 4, 'start', slot >= from && slot < to ? INK : MUTED);
    });
    for (let s = 0; s < 6; s++) o += `<line x1="${left}" y1="${y(s)}" x2="${x(z)}" y2="${y(s)}" stroke="${LINE}" stroke-width="1.5"/>${label(NAMES[5 - s], y(s))}`;
    for (let b = 0; b <= 2; b++) o += `<line x1="${x(a + b * SLOTS)}" y1="${y(5)}" x2="${x(a + b * SLOTS)}" y2="${y(0)}" stroke="${MUTED}" stroke-width="2"/>`;
    o += label('Finger', row(0)) + label('Pick', row(1)) + label('Count', row(2));
    // The links go in first, so both of their notes sit on top of them.
    for (const n of lick.notes) {
      const p = linked(n) && noteBefore(lick, n);
      if (p && p.at >= a && n.at < z) o += linkMark(n.how, x(p.at + 0.5), x(n.at + 0.5), y(n.s), noteR, FINGER_COLORS[n.g]);
    }
    for (const n of lick.notes) {
      if (n.at < a || n.at >= z) continue;
      const cur = n === now, color = FINGER_COLORS[n.g], cx = x(n.at + 0.5);
      o += `<g data-step="${n.at + skip}"${cur ? ' class="cur"' : ''} style="cursor:pointer"><rect x="${x(n.at)}" y="${top - 10}" width="${n.len * colW}" height="${row(1) + rowH / 2 - top + 10}" fill="transparent"/>`;
      for (const { s, f } of together(n)) {
        if (n.len > 1) o += tailMark(n.how, cx, y(s), noteR, x(n.at + n.len) - 8, colW, sp * 0.6, color);
        o += noteMark(cx, y(s), noteR, f, color, { full: cur });
      }
      o += noteMark(cx, row(0), tight ? 11 : 14, n.g === 5 ? 'T' : n.g, color, { full: cur });
      o += `<text x="${cx}" y="${row(1) + 5}" text-anchor="middle" font-size="${small}" font-weight="600" fill="${cur || unpicked(n) ? ACCENT : INK}">${arrows ? ARROW[pickLabel(lick, n)] || pickLabel(lick, n) : pickLabel(lick, n)}</text></g>`;
    }
    for (let i = a; i < z; i++) {
      const cur = i === slot, cx = x(i + 0.5);
      if (cur) o += `<rect x="${cx - colW * 0.42}" y="${row(2) - rowH * 0.42}" width="${colW * 0.84}" height="${rowH * 0.84}" rx="8" fill="${ACCENT}"/>`;
      o += `<text x="${cx}" y="${row(2) + 6}" text-anchor="middle" font-size="${tight ? 16 : 18}" font-weight="${onClick(lick, i) ? 700 : 500}" fill="${cur ? '#2a2118' : onClick(lick, i) ? INK : MUTED}">${countName(lick, i).replace('&', '&amp;')}</text>`;
    }
  }
  return o + '</svg>';
}
