// Backing tracks: real recorded band tracks to improvise over, picked by key. Each one is
// streamed from the artist's Bandcamp page in Bandcamp's own embedded player, so the app
// holds no audio. Tap a track, then press play in the player.

import './backing-tracks.css';
import { ARTIST, BPM_RANGE, GENRES, TRACKS, chordLine, embedUrl, scaleOnNeck, trackKeys, tracksFor } from '../core/backing.js';
import { chordGrips, chordLabel } from '../core/chords.js';
import { makeSolo, soloPosition, trackChords } from '../core/improv.js';
import { neckHtml } from '../core/lead.js';
import { COL, INT } from '../core/theory.js';
import { chordBox } from '../ui/chordbox.js';
import { tabSvg } from '../ui/tab.js';
import { esc } from '../ui/dom.js';

const KINDS = ['all', 'major', 'minor'];
// What can take the place of the track list: the scale on the neck, a made-up solo in tab,
// or the track's chords as diagrams.
// Set while a view is open: what the top bar's Back button does then (see draw).
let backCloses = null;
const VIEWS = [['scale', 'Scale'], ['solo', 'Solo'], ['chords', 'Chords']];

export default {
  id: 'backing-tracks',
  title: 'Backing Tracks',
  blurb: 'A real band in your key to improvise over',
  mode: 'explore',
  history: false,
  defaults: { root: 'C', kind: 'all', genre: 'all', bpmLo: BPM_RANGE[0], bpmHi: BPM_RANGE[1], track: '', view: '', big: false, scaleIx: 0, scalePos: 'all', soloPos: '', soloSeed: 1 },

  controls: () => [
    { key: 'root', label: 'Key', type: 'select', options: trackKeys().map(k => [k, k]) },
    { key: 'kind', label: 'Type', type: 'seg', options: [['all', 'All'], ['major', 'Major'], ['minor', 'Minor']] },
    { key: 'genre', label: 'Genre', type: 'select', options: [['all', 'All genres'], ...GENRES.map(g => [g, g])] },
    { type: 'range', label: 'Tempo in BPM', keys: ['bpmLo', 'bpmHi'], min: BPM_RANGE[0], max: BPM_RANGE[1], step: 5 },
    { type: 'button', label: 'Show the scale to play', act: 'view', value: 'scale' },
    { type: 'button', label: 'Make up a solo for me', act: 'view', value: 'solo' },
    { type: 'button', label: 'Show the chords to play', act: 'view', value: 'chords' },
  ],

  tips: [
    'Pick a key, then narrow the list by type, genre or tempo if you like. Tap a track, then press play in the player. The player belongs to Bandcamp, so play, pause and the slider are its own.',
    'The chords of the track are beside the player, one box for each bar. Two chords in one box share that bar. Tracks are listed slowest first.',
    'Show the scale to play puts the scale on the neck where the track list was: the whole neck, or one group of frets. The music keeps playing.',
    'Make up a solo for me writes a solo in tab that follows the track\u2019s chords. New solo writes another. Each bar has room for eight quick notes, so a number further along the bar comes later.',
    'In the tab, h is a hammer-on, p a pull-off, / and \\ are slides up and down, and b after a number means bend that note up until it sounds two frets higher.',
    'Show the chords to play draws each chord of the track so you can strum along. Expand makes any of the three fill the screen, and Shrink puts it back. Back to tracks brings the list back.',
    `The music is by ${ARTIST.name}. If you like a track, you can buy it on his Bandcamp page.`,
  ],

  build(s, api) {
    const root = trackKeys().includes(s.root) ? s.root : trackKeys()[0];
    const kind = KINDS.includes(s.kind) ? s.kind : 'all';
    const genre = GENRES.includes(s.genre) ? s.genre : 'all';
    const num = (v, d) => (Number.isFinite(+v) ? Math.max(BPM_RANGE[0], Math.min(BPM_RANGE[1], +v)) : d);
    const lo = num(s.bpmLo, BPM_RANGE[0]), hi = Math.max(lo, num(s.bpmHi, BPM_RANGE[1]));
    const all = tracksFor(root, kind, genre, [lo, hi]);
    const list = all; // every match: the list scrolls inside its own box when there are too many
    const now = TRACKS.find(t => t.id === String(s.track)) || null;

    const player = () => (now
      ? `<div class="bt-top">
          <div class="bt-frame"><iframe src="${embedUrl(now.id)}" title="Bandcamp player: ${esc(now.keyName)} backing track" loading="lazy" seamless></iframe></div>
          <div class="bt-info"><h2>${esc(now.keyName)}${now.bpm ? `, ${now.bpm} BPM` : ''}</h2><p>${esc(now.style)}</p><p class="bt-playline"><span>Play: <b>${esc(now.scale)}</b></span>${now.scales.length ? '<button type="button" class="bt-see" data-tool="view" data-v="scale">Show it</button>' : ''}</p>${wide(now) ? '' : chords(now)}</div>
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
    // What is shown where the track list was: nothing (the list), or one of VIEWS. The player
    // above is not touched by any of this, so the music keeps going.
    const can = v => !!now && (v === 'chords' ? now.progression.length > 0 : now.scales.length > 0);
    const view = VIEWS.some(([v]) => v === s.view) && can(s.view) ? s.view : '';
    const six = now && now.scales.length ? Math.max(0, Math.min(now.scales.length - 1, +s.scaleIx || 0)) : 0;
    const spos = s.scalePos === 'all' || s.scalePos == null ? 'all' : +s.scalePos || 0;
    const seg = (tool, items, cur) => `<div class="seg small" role="group">${items.map(([v, t]) => `<button type="button" data-tool="${tool}" data-v="${v}" aria-pressed="${String(v) === String(cur)}">${t}</button>`).join('')}</div>`;
    // The top of every view: switch between them, or go back to the list.
    // Expand lays the view over everything under the top bar (the player and the settings
    // too), so the neck, tab or chords are as large as the screen allows. The player is only
    // covered, not removed, so the music keeps playing. Shrink puts it back.
    const big = !!s.big && !!view;
    const tabs = (extra = '') => `<header>${seg('tab', VIEWS.filter(([v]) => can(v)), view)}${big ? `<h2 class="bt-what">${esc(now.keyName)}${now.bpm ? `, ${now.bpm} BPM` : ''}</h2>` : ''}${extra}
      <button type="button" class="navlink bt-grow" data-tool="big">${big ? 'Shrink' : 'Expand'}</button><button type="button" class="navlink" data-tool="view" data-v="">${big ? 'Tracks' : 'Back to tracks'}</button></header>`;
    const scaleSeg = () => (now.scales.length > 1 ? seg('scaleIx', now.scales.map((x, i) => [i, esc(scaleOnNeck(x).name)]), six) : '');

    // The scale on the neck: one position at a time or the whole neck.
    const scalePanel = (w, h) => {
      const sc = scaleOnNeck(now.scales[six], spos);
      const dots = sc.spots.map(n => ({ s: n.s, f: n.f, text: INT[n.iv], color: n.iv === 0 ? COL.root : n.iv === sc.blue ? COL.blue : COL.other, op: n.on ? 1 : 0.22, small: !n.on }));
      return `${tabs()}
        <div class="bt-row">${scaleSeg() || `<h2>${esc(sc.name)}</h2>`}<p><b>${sc.notes.join(' ')}</b>. Red dots are ${esc(sc.root)}, the root: the safe note to end on.</p></div>
        <div class="bt-pick"><span class="lbl">Frets</span>${seg('scalePos', [['all', 'Whole neck'], ...sc.positions.map((g, i) => [i, `${g.from} to ${g.to}`])], spos)}</div>
        <div class="bt-neck">${neckHtml(w - 32, Math.max(100, h - (now.scales.length > 1 ? 202 : 184)), { dots })}</div>`;
    };

    // A solo made up to fit the chords, as tab. The same seed gives the same solo, so it
    // stays put when the screen is redrawn; New solo picks another seed.
    const soloPanel = (w, h) => {
      const scale = now.scales[six];
      const pos = /^[0-4]$/.test(String(s.soloPos)) ? +s.soloPos : soloPosition(scale);
      const solo = makeSolo(now, scale, pos, +s.soloSeed || 1);
      const sc = scaleOnNeck(scale, solo.pos);
      return `${tabs('<button type="button" class="navlink bt-new" data-tool="newSolo">New solo</button>')}
        <div class="bt-pick">${scaleSeg() || '<span class="lbl">Frets</span>'}${seg('soloPos', sc.positions.map((g, i) => [i, `${g.from} to ${g.to}`]), solo.pos)}</div>
        <div class="bt-neck">${tabSvg(solo, w - 32, Math.max(160, h - (now.progression.length ? 166 : 186)))}</div>
        <p class="bt-key">${now.progression.length ? '' : 'The chords of this track are not listed, so this stays on the home chord. '}<b>h</b> hammer-on, <b>p</b> pull-off, <b>/</b> <b>\\</b> slide, <b>b</b> bend up two frets\u2019 worth.</p>`;
    };

    // Every chord of the track as a diagram, to strum along.
    const chordsPanel = (w, h) => {
      const list = trackChords(now).map(c => {
        const grip = chordGrips(c.root, c.type)[0];
        const plain = chordLabel(c.root, c.type);
        return grip ? { c, grip, plain } : null;
      }).filter(Boolean);
      // One row or two: whichever draws the diagrams larger in the room there is.
      // Expanded, the bar-by-bar chords are shown above the diagrams (the ones beside the
      // player are covered), so their height comes off the room for the diagrams.
      const lines = now.progression.reduce((n, sec) => n + sec.length - 1, 0);
      const used = big ? 96 + lines * 32 + now.progression.length * 26 : 126;
      const fit = rows => Math.min(big ? 2.2 : 1.7, ((w - 32) / Math.max(3, Math.ceil(list.length / rows)) - 14) / 164, ((h - used) / rows - 52) / 138);
      const rows = list.length > 3 && fit(2) > fit(1) ? 2 : 1;
      const cols = Math.ceil(list.length / rows);
      const scale = Math.max(0.4, fit(rows));
      return `${tabs()}
        ${big ? `<div class="bt-prog">${chords(now)}</div>` : '<p>The chords in this track. Dot numbers are fingers: 1 index, 2 middle, 3 ring, 4 little.</p>'}
        <div class="bt-grips" style="grid-template-columns: repeat(${cols}, auto)">${list.map(({ c, grip, plain }) => `<figure><figcaption>${esc(plain)}</figcaption>${chordBox(grip, scale, true)}
          <span>${grip.open ? 'Open chord' : `Fret ${grip.low}`}${c.name !== plain ? `, for ${esc(c.name)}` : ''}</span></figure>`).join('')}</div>`;
    };
    const panels = { scale: scalePanel, solo: soloPanel, chords: chordsPanel };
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
        // The solo needs the room: while it is open the chord boxes beside the player are put
        // away (the tab has the chord names over each bar).
        box.className = `bt${view === 'solo' ? ' solo' : ''}`;
        l.className = view ? `bt-view bt-view-${view}${big ? ' big' : ''}` : 'bt-list';
        // While a view is open the top bar's Back button closes the view and returns to the
        // track list, and only leaves the screen from the list (the owner kept hitting it
        // when he meant to close the view). The runtime is rebuilt on every change, so the
        // one listener asks the newest runtime what to do.
        const stage = el.closest ? el.closest('.stage') : null;
        const back = stage ? stage.querySelector('.bar > a.navlink') : null;
        backCloses = view ? () => api.set('view', '') : null;
        if (back && !back.dataset.bt) {
          back.dataset.bt = '1';
          back.addEventListener('click', e => { if (backCloses) { e.preventDefault(); backCloses(); } });
        }
        const bar = big && stage ? stage.querySelector('.bar') : null;
        l.style.top = bar ? `${Math.round(bar.getBoundingClientRect().bottom) + 8}px` : '';
        const lSig = view ? `${view}|${big}|${pSig}|${six}|${spos}|${s.soloPos}|${s.soloSeed}|${l.clientWidth}x${l.clientHeight}` : `${root}|${kind}|${genre}|${lo}|${hi}|${pSig}`;
        if (l.dataset.sig !== lSig) {
          // Picking a track redraws the cards: keep the list where it was scrolled to,
          // unless the filters changed, when it starts again from the top.
          const filters = `${root}|${kind}|${genre}|${lo}|${hi}`;
          const top = !view && l.dataset.filters === filters ? l.scrollTop : 0;
          l.dataset.sig = lSig;
          l.innerHTML = view ? panels[view](l.clientWidth || 600, l.clientHeight || 360) : cards();
          if (!view) {
            l.dataset.filters = filters;
            l.scrollTop = top;
            // The player grows when a track is picked, so the list gets shorter: keep the picked card in sight.
            const on = l.querySelector('button.on');
            if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest' });
          } else l.scrollTop = 0;
        }
      },
      destroy() { backCloses = null; },
      act(name, value) {
        if (name === 'pick') api.set('track', String(value));
        else if (name === 'view') {
          const v = String(value ?? '');
          if (v && !now) api.toast('Tap a track first.');
          else if (v && !can(v)) api.toast(now.kind === 'drums' ? 'This one is only a drum beat. Anything goes.' : 'The artist does not list the chords for this track.');
          else api.set('view', v === view ? '' : v); // the same button again closes it
        } else if (name === 'big') api.set('big', !s.big);
        else if (name === 'tab') { if (can(String(value))) api.set('view', String(value)); } // inside the view: never closes it
        else if (name === 'newSolo') api.set('soloSeed', 1 + Math.floor(Math.random() * 1e9));
        else if (name === 'soloPos') api.set('soloPos', +value || 0);
        else if (name === 'scaleIx') api.set('scaleIx', +value || 0);
        else if (name === 'scalePos') api.set('scalePos', value === 'all' ? 'all' : +value || 0);
        return false;
      },
    };
  },
};
