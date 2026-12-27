// A phrase that scrolls (Solo Lessons, while playing): the notes slide left along the strings
// into the circles that name them, and are played as they get there. Words about the hand go
// above the strings, the pick and the count below. Nothing sits behind the notes.
//
// scrollHtml builds the picture once. The tool then only slides the moving layer, and
// playNow fills the circle of the string being played.

import { countName, handFrets, linked, noteAt, noteBefore, onClick, perOf, pickLabel, rests, slotsOf, together, unpicked } from '../core/licks.js';
import { ARROW, ACCENT, BG, FINGER_COLORS, INK, LINE, MUTED, NAMES, ON_COLOR, linkMark, moveText, noteMark, tailMark } from './tab.js';

const LEFT = 62;   // room for the row names
const BEFORE = 4;  // slots drawn before the start and after the end, so the loop has no seam
const AFTER = 20;

export function scrollLayout(width) {
  const colW = Math.max(46, Math.min(74, (width - LEFT) / 15));
  const line = LEFT + colW * 0.85; // the middle of the string circles, where notes are played
  return { colW, line, shift: pos => line - (pos + BEFORE) * colW }; // where the moving layer sits
}

export function scrollHtml(lick, width, height) {
  const W = Math.max(400, Math.round(width)), H = Math.max(240, Math.round(height));
  const sign = s => (perOf(lick) > 2 && ARROW[s]) || s; // the same arrows as the still picture
  const SLOTS = slotsOf(lick), total = lick.bars * SLOTS, { colW, line } = scrollLayout(W);
  const rowH = 38, band = lick.chords ? 84 : 54, sp = Math.max(18, Math.min(58, (H - band - rowH * 2 - 60) / 5));
  const top = (H - (band + sp * 5 + 40 + rowH * 2)) / 2 + band;
  const y = s => top + (5 - s) * sp;
  const row = k => y(0) + 40 + rowH * (k + 0.5);
  const x = at => (at + BEFORE) * colW; // the middle of a note, or of a count
  const wide = (BEFORE + total + AFTER) * colW;
  const r = Math.min(25, sp * 0.45, colW * 0.42), above = top - r - 20;
  const svg = (w, body, cls) => `<svg class="${cls}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}" width="${w}" height="${H}" aria-hidden="true">${body}</svg>`;
  const text = (t, cx, cy, size, fill, extra = '') => `<text x="${cx}" y="${cy + size * 0.35}" text-anchor="middle" font-size="${size}" font-weight="700" fill="${fill}" ${extra}>${t}</text>`;

  const strings = [0, 1, 2, 3, 4, 5].map(s => `<line x1="${line}" y1="${y(s)}" x2="${W}" y2="${y(s)}" stroke="${LINE}" stroke-width="${1.5 + (5 - s) * 0.3}"/>`).join('');
  let under = '', notes = '';
  // The phrase, with the end of the last time round before it and the start of the next after it.
  for (const lap of [-1, 0, 1]) {
    const at = i => i + lap * total;
    const seen = (from, to) => at(to) > -BEFORE && at(from) < total + AFTER;
    const g = (body, from, to, cls = '') => `<g class="${lap < 0 ? 'before ' : ''}${cls}"${lap === 0 ? ` data-from="${from}" data-to="${to}"` : ''}>${body}</g>`;
    lick.hands.forEach((h, k) => {
      const end = lick.hands[k + 1]?.at ?? total;
      if (end <= h.to || !seen(h.to, end)) return;
      const x1 = x(at(h.to)) - colW * 0.4, x2 = x(at(end)) - colW * 0.6;
      under += g(`${text(moveText(lick, h.to), (x1 + x2) / 2, above - 6, 17, ACCENT)}<line x1="${x1}" y1="${above + 12}" x2="${x2}" y2="${above + 12}" stroke="${ACCENT}" stroke-width="3" stroke-linecap="round"/>`, h.to, end);
    });
    for (const [a, b] of rests(lick)) if (seen(a, b)) under += g(text('rest', (x(at(a)) + x(at(b - 1))) / 2, above - 6, 17, MUTED), a, b);
    for (let b = 0; b < lick.bars; b++) if (seen(b * SLOTS, b * SLOTS + 1)) under += `<line${lap < 0 ? ' class="before"' : ''} x1="${x(at(b * SLOTS)) - colW / 2}" y1="${y(5)}" x2="${x(at(b * SLOTS)) - colW / 2}" y2="${y(0)}" stroke="${LINE}" stroke-width="1.5"/>`;
    lick.chords?.forEach((c, b) => { if (seen(b * SLOTS, b * SLOTS + 1)) under += g(text(c.name, x(at(b * SLOTS)), above - 36, 22, INK), b * SLOTS, (b + 1) * SLOTS); });
    for (const n of lick.notes) {
      if (!seen(n.at, n.at + n.len)) continue;
      const cx = x(at(n.at)), color = FINGER_COLORS[n.g], end = cx + (n.len - 0.5) * colW;
      if (linked(n)) under += g(linkMark(n.how, x(at(noteBefore(lick, n).at)), cx, y(n.s), r, color), n.at, n.at + n.len);
      if (n.len > 1) for (const { s } of together(n)) under += g(tailMark(n.how, cx, y(s), r, end, colW, sp * 0.6, color), n.at, n.at + n.len);
      notes += g(together(n).map(({ s, f }) => noteMark(cx, y(s), r, f, color)).join(''), n.at, n.at + n.len, 'note');
      under += g(text(sign(pickLabel(lick, n)), cx, row(0), unpicked(n) ? 22 : 18, unpicked(n) ? ACCENT : INK), n.at, n.at + 1);
    }
    for (let i = 0; i < total; i++) if (seen(i, i + 1)) under += g(text(countName(lick, i).replace('&', '&amp;'), x(at(i)), row(1), onClick(lick, i) ? 23 : 18, onClick(lick, i) ? INK : MUTED, 'class="num"'), i, i + 1);
  }
  const cover = (y1, y2, w) => `<rect x="0" y="${y1}" width="${w}" height="${y2 - y1}" fill="${BG}"/>`;
  const label = (t, yy) => `<text x="${LEFT - 14}" y="${yy + 5}" text-anchor="end" font-size="15" font-weight="600" fill="${MUTED}">${t}</text>`;
  const fixed = cover(0, top - r - 4, 200) + cover(top - r - 6, y(0) + r + 4, line) + cover(y(0) + r + 4, H, LEFT - 8)
    // Words fade out as they reach the row names, so none is cut in half.
    + `<defs><linearGradient id="lickFade"><stop offset="0" stop-color="${BG}"/><stop offset="1" stop-color="${BG}" stop-opacity="0"/></linearGradient></defs><rect x="${LEFT - 9}" y="${y(0) + r + 4}" width="${colW * 0.5}" height="${H}" fill="url(#lickFade)"/>`
    + `<text class="where" x="8" y="${above}" font-size="17" font-weight="700" fill="${INK}"></text>`
    + (lick.chords ? `<text class="chord" x="8" y="${above - 28}" font-size="24" font-weight="700" fill="${ACCENT}"></text>` : '')
    + label('Pick', row(0)) + label('Count', row(1))
    + NAMES.map((n, k) => `<g class="target" data-s="${5 - k}" data-name="${n}"><circle cx="${line}" cy="${y(5 - k)}" r="${r + 1}" stroke-width="3"/>${text(n, line, y(5 - k), r * 1.1, MUTED)}</g>`).join('');
  return `<div class="lick-scroll" role="img" aria-label="The phrase, scrolling" style="height:${H}px">${svg(W, strings, 'fixed')}${svg(Math.ceil(wide), under + notes, 'moving')}${svg(W, fixed, 'fixed')}</div>`;
}

// Slot i has arrived: fill the circle of the string being played with the finger's color and
// the fret, and say where the hand should be. While it moves, that is where it is going.
export function playNow(box, lick, i) {
  const now = noteAt(lick, i);
  box.querySelectorAll('.target').forEach(g => {
    const on = now && together(now).find(n => +g.dataset.s === n.s);
    const [ring, name] = g.children;
    ring.setAttribute('fill', on ? FINGER_COLORS[now.g] : BG);
    ring.setAttribute('stroke', on ? FINGER_COLORS[now.g] : LINE);
    name.textContent = on ? on.f : g.dataset.name;
    name.setAttribute('fill', on ? ON_COLOR : MUTED);
  });
  if (lick.chords) box.querySelector('.chord').textContent = lick.chords[Math.max(0, Math.floor(i / slotsOf(lick)))].name;
  const hand = lick.hands.find(h => i < h.to) || lick.hands[0];
  const where = box.querySelector('.where');
  where.textContent = handFrets(hand);
  where.setAttribute('fill', i < hand.at || i >= lick.hands.at(-1).to ? ACCENT : INK);
}
