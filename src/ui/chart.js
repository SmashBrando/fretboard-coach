// Line charts for the practice log. Returns SVG strings. No library.

// Tiny trend line for a home tile. points: [{ v, clean }]
export function sparkline(points, w = 220, h = 44) {
  if (points.length < 2) return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><line x1="0" y1="${h - 6}" x2="${w}" y2="${h - 6}" stroke="currentColor" stroke-opacity=".25" stroke-dasharray="3 5"/></svg>`;
  const vs = points.map(p => p.v);
  const lo = Math.min(...vs), hi = Math.max(...vs);
  const x = i => 5 + (i / (points.length - 1)) * (w - 10);
  const y = v => (hi === lo ? h / 2 : h - 6 - ((v - lo) / (hi - lo)) * (h - 12));
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.v).toFixed(1)}`).join(' ');
  const last = points[points.length - 1];
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><path d="${path}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${x(points.length - 1)}" cy="${y(last.v)}" r="4.5" fill="currentColor"/></svg>`;
}

// Full history chart. runs: [{ at, pace, clean }], oldest first.
// Clean runs are filled and joined by the line. Other runs are hollow.
export function historyChart(runs, w, h, unit) {
  const pl = 54, pr = 18, pt = 16, pb = 34;
  if (!runs.length) return '';
  const vs = runs.map(r => r.pace);
  let lo = Math.min(...vs), hi = Math.max(...vs);
  const pad = Math.max(4, (hi - lo) * 0.15);
  lo = Math.max(0, Math.floor((lo - pad) / 5) * 5);
  hi = Math.ceil((hi + pad) / 5) * 5;
  const t0 = runs[0].at, t1 = runs[runs.length - 1].at;
  const x = t => (t1 === t0 ? (pl + w - pr) / 2 : pl + ((t - t0) / (t1 - t0)) * (w - pl - pr));
  const y = v => h - pb - ((v - lo) / (hi - lo)) * (h - pt - pb);
  let o = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Speed over time, in ${unit}">`;
  for (let i = 0; i <= 4; i++) {
    const v = lo + ((hi - lo) * i) / 4;
    o += `<line x1="${pl}" y1="${y(v)}" x2="${w - pr}" y2="${y(v)}" stroke="var(--line)"/><text x="${pl - 10}" y="${y(v) + 5}" text-anchor="end" font-size="14" fill="var(--muted)">${Math.round(v)}</text>`;
  }
  const fmt = t => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  o += `<text x="${pl}" y="${h - 8}" font-size="14" fill="var(--muted)">${fmt(t0)}</text>`;
  if (t1 !== t0) o += `<text x="${w - pr}" y="${h - 8}" text-anchor="end" font-size="14" fill="var(--muted)">${fmt(t1)}</text>`;
  const clean = runs.filter(r => r.clean === true);
  if (clean.length > 1) o += `<path d="${clean.map((r, i) => `${i ? 'L' : 'M'}${x(r.at).toFixed(1)} ${y(r.pace).toFixed(1)}`).join(' ')}" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linejoin="round"/>`;
  for (const r of runs) {
    o += r.clean === true
      ? `<circle cx="${x(r.at)}" cy="${y(r.pace)}" r="6.5" fill="var(--accent)" stroke="var(--bg)" stroke-width="2"/>`
      : `<circle cx="${x(r.at)}" cy="${y(r.pace)}" r="5.5" fill="var(--bg)" stroke="${r.clean === false ? 'var(--muted)' : 'var(--line-strong)'}" stroke-width="2.5"/>`;
  }
  return o + '</svg>';
}
