// Small chord diagram for one grip. Returns an SVG string.
// fingers: true writes the finger number on each dot in place of the interval.

import { gripFingers } from '../core/fingering.js';
import { COL, INT, chordColor, mod, pcAt } from '../core/theory.js';

export function chordBox(v, scale = 1, fingers = false) {
  const fr = v.frets;
  const fing = fingers ? v.fingers || gripFingers(v) : null;
  const used = fr.filter(f => f != null && f > 0);
  const maxF = used.length ? Math.max(...used) : 0;
  const minF = used.length ? Math.min(...used) : 1;
  const start = maxF <= 4 ? 1 : minF;
  const n = Math.max(4, maxF - start + 1);
  const sw = 22 * scale, fh = 26 * scale, padL = 38 * scale, padT = 26 * scale;
  const w = padL + 5 * sw + 16 * scale, h = padT + n * fh + 8 * scale;
  const rr = 9 * scale;
  let o = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Chord diagram">`;
  for (let f = 0; f <= n; f++) o += `<line x1="${padL}" y1="${padT + f * fh}" x2="${padL + 5 * sw}" y2="${padT + f * fh}" stroke="#9db3a8" stroke-width="${f === 0 && start === 1 ? 5 * scale : 1.3}"/>`;
  for (let s = 0; s < 6; s++) o += `<line x1="${padL + s * sw}" y1="${padT}" x2="${padL + s * sw}" y2="${padT + n * fh}" stroke="#9db3a8" stroke-width="1.3"/>`;
  if (start > 1) o += `<text x="${padL - rr - 3 * scale}" y="${padT + fh * 0.5 + 4 * scale}" text-anchor="end" font-size="${11 * scale}" fill="#9db3a8" font-weight="700">${start}fr</text>`;
  if (used.length) {
    const lo = fr.findIndex(f => f != null);
    if (minF > 0 && fr[lo] === minF && fr[5] === minF && lo < 5) {
      const y = padT + (minF - start + 0.5) * fh;
      o += `<rect x="${padL + lo * sw - rr}" y="${y - rr}" width="${(5 - lo) * sw + 2 * rr}" height="${2 * rr}" rx="${rr}" fill="#f2ecdc" fill-opacity=".18"/>`;
    }
  }
  fr.forEach((f, s) => {
    const x = padL + s * sw;
    if (f == null) { o += `<text x="${x}" y="${padT - 8 * scale}" text-anchor="middle" font-size="${12 * scale}" fill="#9db3a8" font-weight="700">✕</text>`; return; }
    const iv = mod(pcAt(s, f) - v.root), c = chordColor(iv);
    if (f === 0) { o += `<circle cx="${x}" cy="${padT - 12 * scale}" r="${5.5 * scale}" fill="none" stroke="${c}" stroke-width="2"/>`; return; }
    const y = padT + (f - start + 0.5) * fh;
    const t = fing ? String(fing[s]) : INT[iv];
    o += `<circle cx="${x}" cy="${y}" r="${rr}" fill="${c}"/><text x="${x}" y="${y + 3.6 * scale}" text-anchor="middle" font-size="${(t.length > 1 ? 8.5 : 10) * scale}" font-weight="700" fill="${c === COL.other ? '#2a2118' : '#fff'}">${t}</text>`;
  });
  return o + '</svg>';
}
