// Guitar tab as SVG, for the exercises: six lines, the thinnest string on top.

const INK = '#f2ecdc', MUTED = '#9db3a8', LINE = '#47695e', ACCENT = '#f0b44c', PANEL = '#162a25', BG = '#0f1f1b';
const NAMES = ['e', 'B', 'G', 'D', 'A', 'E'];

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
