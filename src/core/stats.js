// Practice log maths. Pure functions over an array of runs.
//
// A run: { id, at, toolId, label, settings, startBpm, bpm, subdiv, pace,
//          seconds, clean }  where clean is true, false or null (not rated).

const DAY = 86400000;
export const dayStart = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
export const daysBetween = (a, b) => Math.round((dayStart(b) - dayStart(a)) / DAY);

export function toolStats(runs, toolId, now = Date.now()) {
  const mine = runs.filter(r => r.toolId === toolId).sort((a, b) => a.at - b.at);
  if (!mine.length) return { runs: [], count: 0, last: null, best: null, trend: 0, daysSince: null, seconds: 0 };
  const last = mine[mine.length - 1];
  const clean = mine.filter(r => r.clean === true);
  const best = clean.reduce((m, r) => (!m || r.pace > m.pace ? r : m), null);
  // Trend: latest clean run against the clean run before it.
  let trend = 0;
  if (clean.length >= 2) trend = Math.sign(clean[clean.length - 1].pace - clean[clean.length - 2].pace);
  return {
    runs: mine,
    count: mine.length,
    last,
    best,
    trend,
    daysSince: daysBetween(last.at, now),
    seconds: mine.reduce((a, r) => a + r.seconds, 0),
  };
}

// Minutes practised on each of the last 7 days, oldest first, today last.
export function weekMinutes(runs, now = Date.now()) {
  const today = dayStart(now);
  const out = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const from = d.getTime();
    const next = new Date(d);
    next.setDate(next.getDate() + 1);
    const secs = runs.filter(r => r.at >= from && r.at < next.getTime()).reduce((a, r) => a + r.seconds, 0);
    out.push({ at: from, label: d.toLocaleDateString(undefined, { weekday: 'short' }), minutes: secs / 60, today: i === 0 });
  }
  return out;
}

// Days in a row with at least one run, counting back from today
// (or from yesterday if nothing has been logged yet today).
export function streak(runs, now = Date.now()) {
  const days = new Set(runs.map(r => dayStart(r.at)));
  const d = new Date(dayStart(now));
  if (!days.has(d.getTime())) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days.has(d.getTime())) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

export function fmtDuration(seconds) {
  const s = Math.round(seconds);
  if (s < 60) return `${s} sec`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  return r ? `${m} min ${r} sec` : `${m} min`;
}

export function fmtAgo(days) {
  if (days == null) return 'Not played yet';
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return `${days} days ago`;
}
