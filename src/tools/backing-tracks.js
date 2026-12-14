// Backing tracks: real recorded band tracks to improvise over, picked by key. Each one is
// streamed from the artist's Bandcamp page in Bandcamp's own embedded player, so the app
// holds no audio. Tap a track, then press play in the player.

import './backing-tracks.css';
import { ARTIST, BPM_RANGE, GENRES, TRACKS, chordLine, embedUrl, scaleOnNeck, trackKeys, tracksFor } from '../core/backing.js';
import { neckHtml } from '../core/lead.js';
import { COL, INT } from '../core/theory.js';
import { esc } from '../ui/dom.js';

const MAX = 24; // four across, six down: what fits with no scrolling
const KINDS = ['all', 'major', 'minor'];

export default {
  id: 'backing-tracks',
  title: 'Backing Tracks',
  blurb: 'A real band in your key to improvise over',
  mode: 'explore',
  history: false,
  defaults: { root: 'C', kind: 'all', genre: 'all', bpmLo: BPM_RANGE[0], bpmHi: BPM_RANGE[1], track: '', showScale: false, scaleIx: 0, scalePos: 'all' },

  controls: () => [
    { key: 'root', label: 'Key', type: 'select', options: trackKeys().map(k => [k, k]) },
    { key: 'kind', label: 'Type', type: 'seg', options: [['all', 'All'], ['major', 'Major'], ['minor', 'Minor']] },
    { key: 'genre', label: 'Genre', type: 'select', options: [['all', 'All genres'], ...GENRES.map(g => [g, g])] },
    { type: 'range', label: 'Tempo in BPM', keys: ['bpmLo', 'bpmHi'], min: BPM_RANGE[0], max: BPM_RANGE[1], step: 5 },
    { type: 'button', label: 'Show the scale to play', act: 'scale' },
    { type: 'note', text: 'Shows the scale for the track you picked on the neck, in place of the track list. The music keeps playing.' },
  ],

  tips: [
    'Tempo in BPM has two handles. Drag the left one up or the right one down to keep only tracks in that speed range.',
    'The chords of the track are shown beside the player, one box for each bar. Two chords in one box share that bar. Each card shows the first line of its chords, with an upright line between bars.',
    'Pick a key, then narrow the list by type, genre or tempo if you like. Tap a track, then press play in the player at the top. The player belongs to Bandcamp, so play, pause and the slider are its own.',
    'Tracks are listed slowest first. Start slow.',
    'The Play line says which scale to use. Tap Show the scale to play to see it on the neck: the whole neck, or one group of frets at a time. Back to tracks brings the list back.',
    'Play short phrases of 3 to 5 notes, then rest. End a phrase on the root and it will sound finished.',
    'Major tracks sound bright, minor tracks darker. Blues tracks use the minor pentatonic even when the key is major.',
    `The music is by ${ARTIST.name}. If you like a track, you can buy it on his Bandcamp page.`,
  ],

  build(s, api) {
    const root = trackKeys().includes(s.root) ? s.root : trackKeys()[0];
    const kind = KINDS.includes(s.kind) ? s.kind : 'all';
    const genre = GENRES.includes(s.genre) ? s.genre : 'all';
    const num = (v, d) => (Number.isFinite(+v) ? Math.max(BPM_RANGE[0], Math.min(BPM_RANGE[1], +v)) : d);
    const lo = num(s.bpmLo, BPM_RANGE[0]), hi = Math.max(lo, num(s.bpmHi, BPM_RANGE[1]));
    const all = tracksFor(root, kind, genre, [lo, hi]);
    const list = all.slice(0, MAX);
    const now = TRACKS.find(t => t.id === String(s.track)) || null;

    const player = () => (now
      ? `<div class="bt-top">
          <div class="bt-frame"><iframe src="${embedUrl(now.id)}" title="Bandcamp player: ${esc(now.keyName)} backing track" loading="lazy" seamless></iframe></div>
          <div class="bt-info"><h2>${esc(now.keyName)}${now.bpm ? `, ${now.bpm} BPM` : ''}</h2><p>${esc(now.style)}</p><p>Play: <b>${esc(now.scale)}</b>${now.scales.length ? ' <button type="button" class="bt-see" data-tool="scale">Show it</button>' : ''}</p>${wide(now) ? '' : chords(now)}</div>
        </div>${wide(now) ? chords(now) : ''}`
      : '<div><h2>Tap a track below</h2><p>Then press play in the player that appears here. Tracks are listed slowest first.</p></div>');
    // A track in three or more parts has its chords across the full width, under the player,
    // so the box does not grow tall and squeeze the track list.
    const wide = t => t.progression.length > 2;
    // The chords of the track, one box per bar, so you can follow or play along.
    const chords = t => (t.progression.length
      ? `<div class="bt-chords">${t.progression.map(([label, ...lines]) => `<div class="bt-sec">${label ? `<h3>${esc(label)}</h3>` : t.progression.length === 1 ? '<h3>Chords, one box per bar</h3>' : ''}
          ${lines.map(chordLine).map(l => `<p>${l.bars.map(b => `<i>${esc(b)}</i>`).join('')}${l.times ? `<span>${l.times}</span>` : ''}</p>`).join('')}</div>`).join('')}</div>`
      : t.kind === 'drums' ? '' : '<p class="bt-nochords">The artist does not list the chords for this track.</p>');
    // On a card: the first line of the track's chords, bars divided by upright lines.
    const firstLine = t => chordLine(t.progression[0][1]).bars.join(' | ');
    // The scale to play, on the neck, shown where the track list was. One position at a time
    // or the whole neck. The player above is not touched, so the music keeps going.
    const open = !!s.showScale && !!now && now.scales.length > 0;
    const six = open ? Math.max(0, Math.min(now.scales.length - 1, +s.scaleIx || 0)) : 0;
    const spos = s.scalePos === 'all' || s.scalePos == null ? 'all' : +s.scalePos || 0;
    const scalePanel = (w, h) => {
      const sc = scaleOnNeck(now.scales[six], spos);
      const dots = sc.spots.map(n => ({ s: n.s, f: n.f, text: INT[n.iv], color: n.iv === 0 ? COL.root : n.iv === sc.blue ? COL.blue : COL.other, op: n.on ? 1 : 0.22, small: !n.on }));
      const seg = (tool, items, cur) => `<div class="seg small" role="group">${items.map(([v, t]) => `<button type="button" data-tool="${tool}" data-v="${v}" aria-pressed="${String(v) === String(cur)}">${t}</button>`).join('')}</div>`;
      // Two scales to choose from: the chooser is the title. One scale: its name is.
      return `<header>${now.scales.length > 1 ? seg('scaleIx', now.scales.map((x, i) => [i, esc(scaleOnNeck(x).name)]), six) : `<h2>${esc(sc.name)}</h2>`}
          <button type="button" class="navlink" data-tool="scale">Back to tracks</button></header>
        <p>The notes: <b>${sc.notes.join(' ')}</b>. Red dots are ${esc(sc.root)}, the root: the safe note to end on.</p>
        <div class="bt-pick"><span class="lbl">Frets</span>${seg('scalePos', [['all', 'Whole neck'], ...sc.positions.map((g, i) => [i, `${g.from} to ${g.to}`])], spos)}</div>
        <div class="bt-neck">${neckHtml(w - 32, Math.max(140, h - 172), { dots })}</div>`;
    };
    const cards = () => (list.length
      ? list.map(t => `<button type="button" data-tool="pick" data-v="${t.id}" class="${now && t.id === now.id ? 'on' : ''}">
          <b>${esc(t.keyName)}${t.bpm ? ` · ${t.bpm}` : ''}</b><span>${esc(t.style)}</span>${t.progression.length ? `<em>${esc(firstLine(t))}</em>` : ''}</button>`).join('')
      : `<p class="empty">No tracks like that in ${esc(root)}. Try another type, genre, tempo or key.</p>`);

    return {
      length: 1,
      now: () => null,
      strip: () => [],
      // The stage redraws on every resize. The player must not be rebuilt then, or the music
      // would stop, so each half is only replaced when what it shows has changed.
      draw(el) {
        let box = el.querySelector(':scope > .bt');
        if (!box) {
          el.innerHTML = '<div class="bt"><div class="bt-player"></div><div class="bt-list"></div></div>';
          box = el.firstElementChild;
        }
        const [p, l] = box.children;
        const pSig = now ? now.id : 'none';
        if (p.dataset.sig !== pSig) { p.dataset.sig = pSig; p.className = `bt-player${now ? '' : ' empty'}`; p.innerHTML = player(); }
        l.className = open ? 'bt-scale' : 'bt-list';
        const lSig = open ? `scale|${pSig}|${six}|${spos}|${l.clientWidth}x${l.clientHeight}` : `${root}|${kind}|${genre}|${lo}|${hi}|${pSig}`;
        if (l.dataset.sig !== lSig) { l.dataset.sig = lSig; l.innerHTML = open ? scalePanel(l.clientWidth || 600, l.clientHeight || 360) : cards(); }
      },
      act(name, value) {
        if (name === 'pick') api.set('track', String(value));
        else if (name === 'scale') {
          if (!now) api.toast('Tap a track first.');
          else if (!now.scales.length) api.toast('This one is only a drum beat. Any scale works.');
          else api.set('showScale', !s.showScale);
        } else if (name === 'scaleIx') api.set('scaleIx', +value || 0);
        else if (name === 'scalePos') api.set('scalePos', value === 'all' ? 'all' : +value || 0);
        return false;
      },
    };
  },
};
