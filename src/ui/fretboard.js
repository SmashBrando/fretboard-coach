// SVG guitar neck, drawn to fill its container. Low E at the bottom, nut on the left.
// Fret spacing is realistic (frets get closer together up the neck).
//
// fretboard(el, { dots, regions, from, to })
//   dots:    [{ s, f, color, text, ring, big, small, op }]
//            nums: [1, 6, 8] instead of text lists as many numbers as fit, then a +.
//   regions: [{ from, to, label, color }]   highlighted fret ranges
//   arrows:  [{ from: { s, f }, to: { s, f }, label }]   how to get from one note to another.
//            Along one string it is an arch over the frets, with the label under it, clear of the strings.
//   from/to: the frets to show. Leave out for the whole neck.
//   max:     the highest fret that can be shown (15 unless a tool needs to go higher).
//   hit:     true makes every string and fret tappable. Each spot carries
//            data-tool="fret" data-v="<string>:<fret>", which the stage passes to rt.act.

import { COL, MAXF, OPEN } from '../core/theory.js';

const fpos = f => 1 - Math.pow(2, -f / 12);

export function fretboard(el, { dots = [], regions = [], arrows = [], from = 0, to = MAXF, max = MAXF, hit = false } = {}) {
  const W = el.clientWidth || 800;
  const H = el.clientHeight || 300;
  from = Math.max(0, from);
  to = Math.min(max, Math.max(to, from + 3));
  const left = from === 0 ? 0 : from - 1; // fret wire at the left edge
  const showNut = left === 0;

  const padT = 30, padB = 34, padR = 14;
  const sw = Math.max(18, Math.min((H - padT - padB) / 5.9, 78));
  const openW = showNut ? Math.min(60, sw * 1.15) : 10;
  const padL = 10 + openW;
  const L = W - padL - padR;
  const span = fpos(to) - fpos(left);
  const x = f => padL + ((fpos(f) - fpos(left)) / span) * L;
  const neckH = sw * 5;
  const top = padT + (H - padT - padB - neckH) / 2;
  const y = s => top + (5 - s) * sw;
  const xc = f => (f === 0 ? padL - openW / 2 : (x(f - 1) + x(f)) / 2);
  const cell = f => (f === 0 ? openW : x(f) - x(f - 1));
  const y0 = top - sw * 0.5, y1 = top + neckH + sw * 0.5;
  const r = sw * 0.46;
  const labelSize = Math.max(13, Math.min(20, sw * 0.36));

  let o = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Guitar neck">
  <defs><linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#41291a"/><stop offset=".5" stop-color="#50331f"/><stop offset="1" stop-color="#3b2517"/></linearGradient></defs>`;
  o += `<rect x="${x(left)}" y="${y0}" width="${x(to) - x(left)}" height="${y1 - y0}" fill="url(#wood)" rx="5"/>`;

  for (const g of regions) {
    const a = Math.max(left, g.from === 0 ? 0 : g.from - 1), b = Math.min(to, g.to);
    if (b <= a && g.from !== 0) continue;
    // The outline sits a little outside the fret wires at each end, so it does not hide them.
    const out = 7;
    const x0 = Math.max(1, (g.from === 0 && showNut ? padL - openW : x(a)) - out);
    const x1 = Math.min(W - 1, x(b) + out);
    o += `<rect x="${x0}" y="${y0 - 4}" width="${x1 - x0}" height="${y1 - y0 + 8}" fill="${g.color}" fill-opacity=".12" stroke="${g.color}" stroke-opacity=".75" stroke-width="2" rx="8"/>`;
    if (g.label) o += `<text x="${(x0 + x1) / 2}" y="${y0 - 11}" text-anchor="middle" font-size="${labelSize}" font-weight="700" fill="${g.color}">${g.label}</text>`;
  }

  const inlay = (f, cy) => `<circle cx="${xc(f)}" cy="${cy}" r="${sw * 0.13}" fill="#e6dcc6" fill-opacity=".32"/>`;
  const mid = (y(2) + y(3)) / 2;
  for (const f of [3, 5, 7, 9, 15, 17]) if (f > left && f <= to) o += inlay(f, mid);
  if (12 > left && 12 <= to) o += inlay(12, (y(1) + y(2)) / 2) + inlay(12, (y(3) + y(4)) / 2);

  for (let f = left + (showNut ? 1 : 0); f <= to; f++) o += `<line x1="${x(f)}" y1="${y0}" x2="${x(f)}" y2="${y1}" stroke="#c4bdb0" stroke-width="2.5"/>`;
  if (showNut) o += `<line x1="${x(0)}" y1="${y0}" x2="${x(0)}" y2="${y1}" stroke="#f2ecdc" stroke-width="7"/>`;
  for (let s = 0; s < 6; s++) o += `<line x1="${showNut ? padL - openW : x(left)}" y1="${y(s)}" x2="${x(to)}" y2="${y(s)}" stroke="#ded6c4" stroke-opacity=".85" stroke-width="${(3.2 - s * 0.4).toFixed(2)}"/>`;

  // Fret numbers: every fret when zoomed in, landmarks only on the whole neck.
  const zoomed = to - left <= 9;
  for (let f = left + 1; f <= to; f++) {
    if (!zoomed && ![3, 5, 7, 9, 12, 15, 17].includes(f)) continue;
    o += `<text x="${xc(f)}" y="${y1 + labelSize + 8}" text-anchor="middle" font-size="${labelSize}" fill="#9db3a8" font-weight="600">${f}</text>`;
  }

  if (hit) {
    for (let s = 0; s < 6; s++) for (let f = showNut ? 0 : left + 1; f <= to; f++) {
      const x0 = f === 0 ? padL - openW : x(f - 1);
      o += `<rect data-tool="fret" data-v="${s}:${f}" x="${x0}" y="${y(s) - sw / 2}" width="${cell(f)}" height="${sw}" fill="transparent" style="cursor:pointer"/>`;
    }
  }

  for (const d of dots) {
    if (d.f !== 0 && (d.f <= left || d.f > to)) continue;
    if (d.f === 0 && !showNut) continue;
    const cx = xc(d.f), cy = y(d.s);
    let rr = Math.min(r, cell(d.f) * 0.46);
    if (d.small) rr *= 0.8;
    if (d.big) rr *= 1.2;
    let t = String(d.text ?? '');
    let shown = null, wide = 0; // wide: the dot is stretched into a pill this many pixels across
    if (d.nums) {
      const room = cell(d.f) * 0.94, full = Math.max(13, Math.min(18, rr * 0.8));
      const label = c => d.nums.slice(0, c).join(', ') + (c < d.nums.length ? '+' : '');
      const widthOf = (c, size) => label(c).length * size * 0.49 + size * 0.8;
      let count = Math.min(4, d.nums.length);
      while (count > 1 && widthOf(count, 13) > room) count--; // smaller type before fewer numbers
      t = label(count);
      shown = d.nums.slice(0, count);
      if (t.length > 3) wide = Math.max(rr * 2, Math.min(room, widthOf(count, full)));
    }
    const fs = wide ? Math.max(11, Math.min(18, rr * 0.8, (wide - 8) / (t.length * 0.49))) : Math.max(10, rr * (t.length > 2 ? 0.72 : t.length > 1 ? 0.9 : 1.05));
    const dark = d.color === COL.other || d.color === COL.ring;
    o += `<g opacity="${d.op ?? 1}" ${hit ? 'style="pointer-events:none"' : `data-midi="${OPEN[d.s] + d.f}"`}${shown ? ` data-nums="${shown.join(' ')}"` : ''}>`;
    if (d.big) o += `<circle cx="${cx}" cy="${cy}" r="${rr + sw * 0.2}" fill="${COL.ring}" fill-opacity=".28"/>`;
    if (d.ring) o += `<circle cx="${cx}" cy="${cy}" r="${rr + 4}" fill="none" stroke="${COL.ring}" stroke-width="4"/>`;
    o += wide
      ? `<rect x="${cx - wide / 2}" y="${cy - rr}" width="${wide}" height="${rr * 2}" rx="${rr}" fill="${d.color}" stroke="#10201c" stroke-width="1.5"/>`
      : `<circle cx="${cx}" cy="${cy}" r="${rr}" fill="${d.color}" stroke="#10201c" stroke-width="1.5"/>`;
    o += `<text x="${cx}" y="${cy + fs * 0.35}" text-anchor="middle" font-size="${fs}" font-weight="700" fill="${dark ? '#2a2118' : '#fff'}">${t}</text></g>`;
  }

  for (const { from: a, to: b, label } of arrows) {
    const gap = f => Math.min(r, cell(f) * 0.46) + 6; // clear of the dot and its ring
    let [x1, y1a, x2, y2a] = [xc(a.f), y(a.s), xc(b.f), y(b.s)];
    let path, angle;
    if (a.s === b.s) {
      y1a -= gap(a.f); y2a -= gap(b.f);
      const cx = (x1 + x2) / 2, cy = Math.min(y1a, y2a) - sw * 0.75;
      path = `M${x1} ${y1a}Q${cx} ${cy} ${x2} ${y2a}`;
      angle = Math.atan2(y2a - cy, x2 - cx);
      if (label) o += `<text x="${cx}" y="${y(a.s) - sw * 0.22}" text-anchor="middle" font-size="${labelSize}" font-weight="700" fill="#fff">${label}</text>`;
    } else {
      angle = Math.atan2(y2a - y1a, x2 - x1);
      x1 += Math.cos(angle) * gap(a.f); y1a += Math.sin(angle) * gap(a.f);
      x2 -= Math.cos(angle) * gap(b.f); y2a -= Math.sin(angle) * gap(b.f);
      path = `M${x1} ${y1a}L${x2} ${y2a}`;
    }
    const wing = side => `${x2 - 15 * Math.cos(angle + side)} ${y2a - 15 * Math.sin(angle + side)}`;
    o += `<g class="arrow" style="pointer-events:none"><path d="${path}" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/><path d="M${x2} ${y2a}L${wing(0.45)}L${wing(-0.45)}Z" fill="#fff"/></g>`;
  }
  el.innerHTML = o + '</svg>';
}
