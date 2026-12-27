// A phrase that scrolls (Solo Lessons, while playing): the notes slide left along the strings
// and are played as they reach the gold line. A note is as long as it rings.
//
// scrollHtml builds the picture once. The tool then only slides the moving layer and marks the
// note being played, so nothing is rebuilt while the music runs.

import { SLOTS, countName, moveAt, rests, stroke } from '../core/licks.js';
import { ACCENT, BG, FINGER_COLORS, INK, LINE, MUTED, NAMES, ON_COLOR, PANEL } from './tab.js';

const LEFT = 62;   // the string names, which stay put
const BEFORE = 4;  // slots drawn before the start and after the end, so the loop has no seam
const AFTER = 20;

export function scrollLayout(width) {
  const colW = Math.max(46, Math.min(74, (width - LEFT) / 15));
  const line = LEFT + colW * 1.4;
  return { colW, line, shift: pos => line - (pos + BEFORE) * colW }; // where the moving layer sits
}

export function scrollHtml(lick, width, height) {
  const W = Math.max(400, Math.round(width)), H = Math.max(240, Math.round(height));
  const total = lick.bars * SLOTS, { colW, line } = scrollLayout(W);
  const rowH = 38, sp = Math.max(18, Math.min(50, (H - 60 - rowH * 3 - 40) / 5));
  const top = (H - (44 + sp * 5 + 24 + rowH * 3)) / 2 + 44;
  const y = s => top + (5 - s) * sp;
  const row = k => y(0) + 24 + rowH * (k + 0.5);
  const x = at => (at + BEFORE) * colW;
  const wide = (BEFORE + total + AFTER) * colW;
  const fs = Math.min(32, sp * 0.8), h = sp * 0.86;
  const svg = (w, body, cls) => `<svg class="${cls}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}" width="${w}" height="${H}" aria-hidden="true">${body}</svg>`;
  const text = (t, cx, cy, size, fill, extra = '') => `<text x="${cx}" y="${cy + size * 0.35}" text-anchor="middle" font-size="${size}" font-weight="700" fill="${fill}" ${extra}>${t}</text>`;
  const halo = `stroke="${BG}" stroke-width="7" paint-order="stroke"`;

  let zones = '', notes = '';
  // Drawn twice: behind everything for the count in, and on top of the shaded boxes.
  const strings = (x1, x2) => [0, 1, 2, 3, 4, 5].map(s => `<line x1="${x1}" y1="${y(s)}" x2="${x2}" y2="${y(s)}" stroke="${LINE}" stroke-width="${2 + (5 - s) * 0.3}"/>`).join('');
  // The phrase, with the end of the last time round before it and the start of the next after it.
  for (const lap of [-1, 0, 1]) {
    const at = i => i + lap * total;
    const seen = (from, to) => at(to) > -BEFORE && at(from) < total + AFTER;
    const g = (body, from, to, cls = '') => `<g class="${lap < 0 ? 'before ' : ''}${cls}"${lap === 0 ? ` data-from="${from}" data-to="${to}"` : ''}>${body}</g>`;
    for (let k = 0; k < lick.hands.length; k++) {
      const a = lick.hands[k], end = lick.hands[k + 1]?.at ?? total;
      if (seen(a.at, a.to)) zones += g(`<rect x="${x(at(a.at)) - 8}" y="${top - sp * 0.6}" width="${(a.to - a.at) * colW}" height="${sp * 6.2}" rx="12" fill="${PANEL}"/>`, a.at, a.to);
      // The words are repeated in every bar, so there is always one in view.
      for (let b = a.at; b < a.to; b += SLOTS) if (seen(b, b + 1)) notes += g(`<text x="${x(at(b))}" y="${top - sp * 0.6 - 10}" font-size="17" font-weight="700" fill="${MUTED}">Hand over frets ${a.low} to ${a.low + 3}</text>`, b, b + SLOTS);
      if (end > a.to && seen(a.to, end)) {
        const m = moveAt(lick, a.to), cx = (x(at(a.to)) + x(at(end))) / 2 - 8;
        notes += g(['Move', m.by > 0 ? 'up' : 'back', `${Math.abs(m.by)} frets`].map((t, j) => text(t, cx, top + sp * (1.5 + j), 20, INK, halo)).join(''), a.to, end);
      }
    }
    for (const [a, b] of rests(lick)) if (seen(a, b)) notes += g(text('rest', (x(at(a)) + x(at(b))) / 2 - 8, top + sp * 2.5, 20, MUTED, halo), a, b);
    for (let b = 0; b < lick.bars; b++) if (seen(b * SLOTS, b * SLOTS + 1)) zones += `<line${lap < 0 ? ' class="before"' : ''} x1="${x(at(b * SLOTS)) - 8}" y1="${y(5)}" x2="${x(at(b * SLOTS)) - 8}" y2="${y(0)}" stroke="${MUTED}" stroke-width="2"/>`;
    for (const n of lick.notes) {
      if (!seen(n.at, n.at + n.len)) continue;
      const x1 = x(at(n.at)), color = FINGER_COLORS[n.g], c = x1 + (colW - 8) / 2;
      notes += g(`<rect class="hit" x="${x1}" y="${y(n.s) - h / 2}" width="${n.len * colW - 8}" height="${h}" rx="${h * 0.32}" fill="${color}"/>${text(n.f, c, y(n.s), fs, ON_COLOR)}
        <circle class="hit" cx="${c}" cy="${row(0)}" r="16" fill="${color}"/>${text(n.g, c, row(0), 20, ON_COLOR)}
        ${text(stroke(n.at), c, row(1), 18, INK)}`, n.at, n.at + n.len, 'note');
    }
    for (let i = 0; i < total; i++) if (seen(i, i + 1)) notes += g(text(i % 2 ? '&amp;' : countName(i), x(at(i)) + (colW - 8) / 2, row(2), i % 2 ? 18 : 22, i % 2 ? MUTED : INK, 'class="num"'), i, i + 1);
  }
  let fixed = `<rect x="0" y="0" width="${LEFT}" height="${H}" fill="${BG}"/>`;
  const label = (t, yy) => `<text x="${LEFT - 10}" y="${yy + 5}" text-anchor="end" font-size="15" font-weight="600" fill="${MUTED}">${t}</text>`;
  NAMES.forEach((n, i) => { fixed += label(n, y(5 - i)); });
  fixed += label('Finger', row(0)) + label('Pick', row(1)) + label('Count', row(2));
  fixed += `<line x1="${line}" y1="${top - sp * 0.6}" x2="${line}" y2="${row(2) + 16}" stroke="${ACCENT}" stroke-width="4" stroke-linecap="round"/>`;
  return `<div class="lick-scroll" role="img" aria-label="The phrase, scrolling" style="height:${H}px">${svg(W, strings(LEFT, W), 'fixed')}${svg(Math.ceil(wide), zones + strings(0, wide) + notes, 'moving')}${svg(W, fixed, 'fixed')}</div>`;
}
