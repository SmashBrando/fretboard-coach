// Guitar tab as SVG: six lines, the thinnest string on top. runTab draws an exercise, one
// note per click. lickTab draws a phrase with long notes and gaps (Solo Lessons).

import { SLOTS, countName, moveAt, noteAt, rests, stroke } from '../core/licks.js';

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
export const FINGER_COLORS = [null, '#74bbff', '#7fd8a4', '#ff9f8c', '#cbaaff'];
export const ON_COLOR = '#14211d';

// lick: see core/licks.js. slot: where the music is now. Two bars to a row, spaced by time: a
// slot is half a click wide, so a long note takes more room. Under the strings are the finger,
// the pick stroke and the count. Tapping a note goes to it. While playing, ui/scroll.js
// draws the phrase instead.
export function lickTab(lick, slot, width, height) {
  const W = Math.max(400, Math.round(width)), H = Math.max(240, Math.round(height));
  const PER = 2 * SLOTS, rows = Math.ceil(lick.bars / 2), tight = rows > 1;
  const left = 58, colW = (W - left - 6) / PER;
  const rowH = tight ? 25 : 36, head = tight ? 38 : 40, foot = tight ? 10 : 14;
  const sp = Math.max(14, Math.min(42, (H / rows - head - foot - rowH * 3 - (tight ? 6 : 28)) / 5));
  const fs = Math.min(30, sp * 0.95, colW * 0.72);
  const small = Math.max(13, Math.min(tight ? 16 : 20, colW * 0.36)); // "down" has to fit in one slot
  const noteH = Math.min(fs * 1.16, sp * 1.05);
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
    let words = ''; // go on top of the strings
    const word = (t, cx, cy, on) => `<text x="${cx}" y="${cy + 5}" text-anchor="middle" font-size="${Math.min(16, sp * 0.8)}" font-weight="700" fill="${on ? ACCENT : MUTED}" stroke="${BG}" stroke-width="6" paint-order="stroke">${t}</text>`;
    lick.hands.forEach((h, k) => {
      const from = Math.max(a, h.at), to = Math.min(z, h.to);
      if (from < to) {
        o += `<rect x="${x(from)}" y="${top - 10}" width="${x(to) - x(from)}" height="${sp * 5 + 20}" rx="10" fill="${PANEL}"/>`;
        words += `<text x="${x(from) + 4}" y="${top - Math.max(17, noteH / 2 + 8)}" font-size="${tight ? 15 : 16}" font-weight="700" fill="${slot >= from && slot < to ? ACCENT : INK}">Hand over frets ${h.low} to ${h.low + 3}</text>`;
      }
      const end = lick.hands[k + 1]?.at ?? lick.bars * SLOTS;
      if (end > h.to && h.to >= a && h.to < z) {
        const m = moveAt(lick, h.to);
        ['Move', m.by > 0 ? 'up' : 'back', `${Math.abs(m.by)} frets`].forEach((t, j) => { words += word(t, (x(h.to) + x(end)) / 2, top + sp * (1.5 + j), slot >= h.to && slot < end); });
      }
    });
    for (const [f, t] of rests(lick)) if (f < z && t > a) words += word('rest', (x(Math.max(f, a)) + x(Math.min(t, z))) / 2, top + sp * 2.5, slot >= f && slot < t);
    for (let s = 0; s < 6; s++) o += `<line x1="${left}" y1="${y(s)}" x2="${x(z)}" y2="${y(s)}" stroke="${LINE}" stroke-width="1.5"/>${label(NAMES[5 - s], y(s))}`;
    for (let b = 0; b <= 2; b++) o += `<line x1="${x(a + b * SLOTS)}" y1="${y(5)}" x2="${x(a + b * SLOTS)}" y2="${y(0)}" stroke="${MUTED}" stroke-width="2"/>`;
    o += words + label('Finger', row(0)) + label('Pick', row(1)) + label('Count', row(2));
    for (const n of lick.notes) {
      if (n.at < a || n.at >= z) continue;
      const cur = n === now, color = FINGER_COLORS[n.g], cx = x(n.at + 0.5), yy = y(n.s);
      const w = Math.max(fs * 1.25, String(n.f).length * fs * 0.6 + 8), h = noteH, rad = tight ? 11 : 14;
      const ring = cur ? ` stroke="${ACCENT}" stroke-width="4"` : '';
      o += `<g data-step="${n.at}"${cur ? ' class="cur"' : ''} style="cursor:pointer"><rect x="${x(n.at)}" y="${top - 10}" width="${n.len * colW}" height="${row(1) + rowH / 2 - top + 10}" fill="transparent"/>`;
      if (n.len > 1) o += `<line x1="${cx + w / 2}" y1="${yy}" x2="${x(n.at + n.len) - 6}" y2="${yy}" stroke="${color}" stroke-width="5" stroke-linecap="round" opacity="${cur ? 1 : 0.6}"/>`;
      o += `<rect x="${cx - w / 2}" y="${yy - h / 2}" width="${w}" height="${h}" rx="${h * 0.3}" fill="${color}"${ring}/>`;
      o += `<text x="${cx}" y="${yy + fs * 0.36}" text-anchor="middle" font-size="${fs}" font-weight="700" fill="${ON_COLOR}">${n.f}</text>`;
      o += `<circle cx="${cx}" cy="${row(0)}" r="${rad}" fill="${color}"${ring}/>`;
      o += `<text x="${cx}" y="${row(0) + 5.5}" text-anchor="middle" font-size="${tight ? 15 : 17}" font-weight="700" fill="${ON_COLOR}">${n.g}</text>`;
      o += `<text x="${cx}" y="${row(1) + 5}" text-anchor="middle" font-size="${small}" font-weight="600" fill="${cur ? ACCENT : INK}">${stroke(n.at)}</text></g>`;
    }
    for (let i = a; i < z; i++) {
      const cur = i === slot, cx = x(i + 0.5);
      if (cur) o += `<rect x="${cx - colW * 0.42}" y="${row(2) - rowH * 0.42}" width="${colW * 0.84}" height="${rowH * 0.84}" rx="8" fill="${ACCENT}"/>`;
      o += `<text x="${cx}" y="${row(2) + 6}" text-anchor="middle" font-size="${tight ? 16 : 18}" font-weight="${i % 2 ? 500 : 700}" fill="${cur ? '#2a2118' : i % 2 ? MUTED : INK}">${i % 2 ? '&amp;' : countName(i)}</text>`;
    }
  }
  return o + '</svg>';
}
