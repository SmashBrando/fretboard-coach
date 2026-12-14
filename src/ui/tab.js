// Draws a made-up solo (core/improv.js) as guitar tab: six lines, the thinnest string on
// top, fret numbers on the lines, four bars to a row, the chord names above each bar.
// Returns an SVG string sized to width by height.

import { SLOTS } from '../core/improv.js';

const INK = '#f2ecdc', MUTED = '#9db3a8', LINE = '#47695e', ACCENT = '#f0b44c', PANEL = '#162a25';
const NAMES = ['e', 'B', 'G', 'D', 'A', 'E'];
const PER_ROW = 4;

export function tabSvg(solo, width, height) {
  const bars = solo.bars;
  const rows = Math.max(1, Math.ceil(bars.length / PER_ROW));
  const W = Math.max(300, Math.round(width)), H = Math.max(120, Math.round(height));
  const rowH = H / rows;
  const head = 20; // room for the chord names
  const sp = Math.max(9, Math.min(22, (rowH - head - 12) / 5)); // gap between strings
  const fs = Math.max(10, Math.min(17, sp * 0.98));
  const left = 16;
  const barW = (W - left - 2) / PER_ROW;
  const sw = barW / (SLOTS + 0.5);
  const xOf = (col, slot) => left + col * barW + (slot + 0.75) * sw;
  let o = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Guitar tab of the solo" font-family="inherit">`;
  for (let r = 0; r < rows; r++) {
    const top = r * rowH + head + (rowH - head - 12 - sp * 5) / 2;
    const y = line => top + line * sp; // line 0 is the high e string
    const inRow = bars.slice(r * PER_ROW, r * PER_ROW + PER_ROW);
    const x1 = left + inRow.length * barW;
    for (let line = 0; line < 6; line++) {
      o += `<line x1="${left}" y1="${y(line)}" x2="${x1}" y2="${y(line)}" stroke="${LINE}" stroke-width="1"/>`;
      o += `<text x="${left - 6}" y="${y(line) + 3.5}" text-anchor="end" font-size="10" font-weight="600" fill="${MUTED}">${NAMES[line]}</text>`;
    }
    for (let c = 0; c <= inRow.length; c++) o += `<line x1="${left + c * barW}" y1="${y(0)}" x2="${left + c * barW}" y2="${y(5)}" stroke="${MUTED}" stroke-width="${c === 0 || c === inRow.length ? 2 : 1.2}"/>`;
    inRow.forEach((bar, c) => {
      bar.chords.forEach((ch, k) => {
        const label = (k === 0 && bar.section ? `<tspan fill="${MUTED}" font-weight="600" font-size="11">${bar.section} </tspan>` : '') + ch.name;
        o += `<text x="${left + c * barW + 4 + (k ? barW / 2 : 0)}" y="${top - 8}" font-size="13" font-weight="700" fill="${ACCENT}">${label}</text>`;
      });
      for (const n of bar.notes) {
        const x = xOf(c, n.slot), yy = y(5 - n.s);
        const text = String(n.f);
        const w = text.length * fs * 0.6 + 4 + (n.bend ? fs * 0.5 : 0);
        o += `<rect x="${x - (text.length * fs * 0.6 + 4) / 2}" y="${yy - fs * 0.55}" width="${w}" height="${fs * 1.1}" fill="${PANEL}"/>`;
        o += `<text x="${x}" y="${yy + fs * 0.36}" text-anchor="middle" font-size="${fs}" font-weight="700" fill="${INK}">${text}</text>`;
        if (n.bend) o += `<text x="${x + text.length * fs * 0.3 + 2}" y="${yy + fs * 0.36}" font-size="${fs * 0.8}" font-weight="700" fill="${ACCENT}">b</text>`;
        if (n.tech) {
          const mark = n.tech === '\\\\' ? '\\' : n.tech;
          o += `<rect x="${x - sw / 2 - fs * 0.25}" y="${yy - fs * 0.45}" width="${fs * 0.5}" height="${fs * 0.9}" fill="${PANEL}"/>`;
          o += `<text x="${x - sw / 2}" y="${yy + fs * 0.3}" text-anchor="middle" font-size="${fs * 0.8}" font-weight="700" fill="${ACCENT}">${mark}</text>`;
        }
      }
    });
  }
  return o + '</svg>';
}

// The same solo as plain text tab, one string per line, for tests and copying.
export function tabText(solo) {
  const lines = NAMES.map(n => `${n}|`);
  for (const bar of solo.bars) {
    const cells = NAMES.map(() => Array(SLOTS).fill('---'));
    for (const n of bar.notes) cells[5 - n.s][n.slot] = ((n.tech || '-') + n.f + (n.bend ? 'b' : '-')).padEnd(3, '-').slice(0, 4);
    cells.forEach((row, i) => { lines[i] += `${row.join('')}|`; });
  }
  return lines.join('\n');
}
