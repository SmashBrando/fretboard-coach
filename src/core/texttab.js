// Reads a plain text guitar tab into steps that can be played on the clock.
//
//   e|---3-----|      six lines per system, high e on top, low E at the bottom.
//   B|-----0h1-|      Numbers are frets. Notes in the same column are played together.
//
// Text tabs carry no rhythm, so each column of notes becomes one step.
// Returns { steps: [{ notes: [{ s, f, tech }], bar }], bars, lo, hi }.
// s is the string index used everywhere else (0 = low E, 5 = high e).

const TAB_LINE = /^\s*[A-Ga-g]?[#b]?\s*[|:\]]?[-\d|hpbrsxXt~\/\\()^*.<>=v:\s]+$/;
const dashes = line => (line.match(/-/g) || []).length;
const isTabLine = line => TAB_LINE.test(line) && (dashes(line) >= 4 || (line.includes('|') && dashes(line) >= 2));

export function parseTab(text) {
  const lines = String(text || '').replace(/\r/g, '').split('\n');
  const systems = [];
  let run = [];
  const flush = () => {
    // Use the last 6 lines of a run, so a stray dashed line above a system is ignored.
    for (let i = 0; i + 6 <= run.length; i += 6) systems.push(run.slice(i, i + 6));
    run = [];
  };
  for (const line of lines) {
    if (isTabLine(line)) run.push(line); else flush();
  }
  flush();

  const steps = [];
  let bar = 0;
  for (const sys of systems) {
    // Line everything up on the first bar line (or just after the string name).
    const body = sys.map(line => {
      const i = line.indexOf('|');
      return i >= 0 && i < 6 ? line.slice(i + 1) : line.replace(/^\s*[A-Ga-g]?[#b]?\s*/, '');
    });
    const width = Math.max(...body.map(b => b.length));
    const taken = body.map(() => -1); // last column consumed on each line
    for (let c = 0; c < width; c++) {
      if (body[0][c] === '|' && c > 0) { bar++; continue; }
      const notes = [];
      body.forEach((b, row) => {
        if (c <= taken[row]) return;
        const ch = b[c];
        if (ch == null || ch < '0' || ch > '9') return;
        let num = ch;
        const next = b[c + 1];
        if (next >= '0' && next <= '9' && +(ch + next) <= 24) num += next;
        taken[row] = c + num.length - 1;
        const before = b[c - 1];
        const after = b[c + num.length];
        const tech = 'hp/\\s'.includes(before) && before ? (before === 's' ? '/' : before) : after === 'b' ? 'b' : after === '~' ? '~' : '';
        // A star before a note is the instructor's mark for "the hand shifts here".
        notes.push({ s: 5 - row, f: +num, tech, ...(before === '*' ? { star: true } : {}) });
      });
      if (notes.length) steps.push({ notes: notes.sort((a, b) => a.s - b.s), bar });
    }
    if (!body[0].trimEnd().endsWith('|')) bar++; // a system with no closing bar line
  }

  const frets = steps.flatMap(st => st.notes.map(n => n.f));
  const fretted = frets.filter(f => f > 0);
  return {
    steps,
    bars: steps.length ? steps[steps.length - 1].bar + 1 : 0,
    lo: fretted.length ? Math.min(...fretted) : 0,
    hi: fretted.length ? Math.max(...fretted) : 0,
    open: frets.includes(0),
  };
}
