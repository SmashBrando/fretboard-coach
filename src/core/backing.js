// Backing tracks by Tim Thurau (TGuitar), https://tguitar.bandcamp.com. The app holds no
// audio: each track is streamed from the artist's own Bandcamp page through Bandcamp's
// embedded player, which is what Bandcamp offers for putting a track on another site.
// One line per track: "<Bandcamp track id>~<number> - <title as published>".

const RAW = `
1584780269~0001 - Rock Backing Track A Major - 120 BPM
3804916359~0002 - Acoustic Guitar Backing Track E Major - 110 BPM
1021014031~0003 - Rock n Roll Backing Track C Mixolydian - 115 BPM
4269913792~0010 - Rock Backing Track B Minor - 105 BPM
3062016618~0012 - Rock Backing Track A Minor - 105 BPM
2235297174~0014 - Rock Backing Track D Major - 120 BPM
1144720915~0015 - Acoustic Guitar Backing Track F Major - F Dm Bb C - 85 BPM
2266244013~0016 - Rock Pop Backing Track C Major - 70 BPM
2556832630~0021 - Rock Pop Backing Track Bb Major - 70 BPM
1693778774~0022 - Rock Backing Track D Major - 100 BPM
2611060988~0026 - Rock Pop Backing Track Am - 87 BPM
3756584926~0028 - Acoustic Guitar Backing Track Am - 120 BPM
512810458~0030 - Rock Pop Backing Track Bm - Bm G D A - 87 BPM
3377576559~0031 - Thoughtful Slow Rock Ballad BACKING TRACK in E Major - 72 BPM
669382054~0032 - Pop Rock BACKING TRACK in E Major - 110 BPM
4064395086~0033 - Pop Rock BACKING TRACK C Major - 80 BPM
2251429777~0035 - Pop Rock BACKING TRACK G Major - 80 BPM
315389385~0038 - SLOW Blues BACKING TRACK in Am - 50 BPM
1346335075~0040 - Rock Pop Backing Track G Major - 70 BPM
233267521~0042 - Rock Pop BACKING TRACK in C#m - 95 BPM
384690158~0043 - Light Pop Rock Backing Track A Major - 100 BPM
1065316175~0044 - Rock Pop Backing Track C Major - 80 BPM
2677834970~0046 - Fast Hard Rock Backing Track D Minor - 150 BPM
1955046080~0047 - Rock Pop Backing Track E Major - 70 BPM
3334392808~0048 - Pop Rock BACKING TRACK B Minor - 100 BPM
507587945~0049 - Pop Rock BACKING TRACK F Minor - 100 BPM
2962359294~0050 - Rock Backing Track C Major - 100 BPM
2848271679~0052 - Rock Pop BACKING TRACK in Am - 95 BPM
1539662324~0053 - Southern Rock Backing Track in D - 80 BPM
371074666~0055 - Rock Pop Backing Track E Minor - 100 BPM
1934787987~0058 - Rock Pop Backing Track F Major - 70 BPM
3303297319~0060 - Southern Rock Backing Track in G - 80 BPM
3219141763~0062 - Dreamy Rock BACKING TRACK B Minor / G Lydian - 75 BPM
822454379~0063 - Rock Pop Backing Track A Major - 70 BPM
1974944890~0064 - Southern Rock BACKING TRACK in D Mixolydian / G Major - 85 BPM
1204353940~0065 - Rock Pop Backing Track D Major - 80 BPM
3961786498~0067 - Rock Pop BACKING TRACK D Minor - 87 BPM
1058773420~0068 - Southern Rock Backing Track in E - 80 BPM
2858275526~0069 - Pop Rock BACKING TRACK E Minor - Em G D C - 100 BPM
3258904706~0070 - Blues Shuffle Backing Track in E - 85 BPM
2968089004~0071 - Rock Pop Backing Track A Major - 80 BPM
3312840660~0072 - Rock Pop Backing Track B Minor - 110 BPM
3097556662~0073 - Rock Backing Track A Mixolydian - 112 BPM
1119942391~0074 - Rock Pop Backing Track B Minor - G Lydian - G Bm F#m A - 80 BPM
807672705~0075 - Rock Pop Backing Track G Major - C Lydian - C G D Em - 95 BPM
2793944885~0076 - Classic Rock Backing Track E Minor - 100 BPM
2483207996~0077 - Rock Pop Backing Track D Dorian - C Major - 110 BPM
1766918478~0078 - Rock Pop Backing Track E Dorian - 87 BPM
3170908531~0079 - Rock Pop BACKING TRACK A Minor - 70 BPM
3806636296~0080 - Pop Rock BACKING TRACK E Major - 112 BPM
4029297036~0081 - Melodic Rock Pop BACKING TRACK G Major - 72 BPM
1304220930~0082 - Emotional Rock Pop BACKING TRACK D Minor - Dm Bb F C - 80 BPM
3819767629~0083 - Rock Pop BACKING TRACK in D Mixolydian - 80 BPM
2929188444~0084 - Rock Pop Backing Track F# Minor - B Dorian - 110 BPM
1397476821~0085 - Rock Pop BACKING TRACK G Minor - 70 BPM
2347676027~0086 - Rock Pop BACKING TRACK C# Minor - 87 BPM
1604201122~0087 - Country BACKING TRACK in G - 120 BPM
2514528319~0088 - Pop Rock BACKING TRACK A Major - 112 BPM
2403929063~0089 - Southern Rock BACKING TRACK in D Major - 90 BPM
2232053460~0090 - Rock Pop BACKING TRACK B Minor - 95 BPM
51279855~0091 - Rock Pop BACKING TRACK E Minor - 70 BPM
1279335929~0092 - Rock Pop BACKING TRACK A Major - 100 BPM
2988567580~0093 - Blues Rock BACKING TRACK A Minor - 120 BPM
149218343~0094 - Rock Pop Backing Track D Major - G Lydian - 100 BPM
1132425610~0095 - Southern Rock BACKING TRACK in A - 80 BPM
819188251~0096 - Hard Rock BACKING TRACK E Minor - 100 BPM
3409733700~0097 - Rock BACKING TRACK in Em - 87 BPM
2392031629~0098 - Rock Pop BACKING TRACK E Major - 80 BPM
3432212549~0099 - Blues Rock BACKING TRACK E Minor - 120 BPM
2433692434~0100 - Country Rock BACKING TRACK in E - 120 BPM
2036805201~0101 - Emotional Rock Pop BACKING TRACK C# Minor - 80 BPM
2758646938~0102 - Pop Rock Backing Track G Major - 110 BPM
773065446~0103 - Rock Pop BACKING TRACK A Major - 110 BPM
952051703~0104 - Southern Rock BACKING TRACK in A - 80 BPM
4074375431~0105 - Rock Pop BACKING TRACK D Minor - Bb Lydian - 90 BPM
2903972451~0106 - Rock Pop BACKING TRACK C#m - 110 BPM
3304374310~0107 - Classic Rock BACKING TRACK G Minor - 60 BPM
2311407934~0108 - Rock Pop BACKING TRACK B Minor - 70 BPM
1950528725~0109 - Blues Rock BACKING TRACK G Minor - 120 BPM
282966944~0110 - Rock Pop BACKING TRACK C Major - 70 BPM
385159979~0111 - Rock Pop BACKING TRACK in Bm - 95 BPM
2028550948~0112 - Rock Pop BACKING TRACK in F#m Dorian - 85 BPM
2554335654~0113 - Rock Pop BACKING TRACK in G Major - 110 BPM
878957947~0114 - Rock Ballad BACKING TRACK in A Major
2155663816~0115 - Southern Rock Backing Track in Db - 80 BPM
3497694803~0116 - Rock Pop BACKING TRACK E Minor - 70 BPM
261679498~0117 - Simple Rock Drum Beat Backing Track 4/4 - 105 BPM
3807414949~0118 - Drum Backing Track Nashville Even 8th - 4/4 - 80 BPM
2907155638~0119 - Smooth Rock Pop Ballad BACKING TRACK C Major - 70 BPM
3477617523~0120 - Blues Shuffle BACKING TRACK in A - 110 BPM
602092792~0121 - Pop Rock BACKING TRACK Am Dorian - 100 BPM
3519839740~0122 - Pop Rock BACKING TRACK D Major - 100 BPM
3585165687~0123 - Pop Rock BACKING TRACK G Major - 80 BPM
3649931932~0124 - Rock Pop BACKING TRACK F Major - 95 BPM
1199797067~0125 - Rock Pop BACKING TRACK Bm Dorian - 95 BPM
3280004496~0126 - Pop Rock Ballad BACKING TRACK E Major - E B C#m A - 78 BPM
4050425230~0127 - Pop Rock BACKING TRACK G Major / E Minor - 105 BPM
197022517~0128 - Rock BACKING TRACK D Minor - 120 BPM
2725867906~0129 - Blues Rock BACKING TRACK C Minor - 120 BPM
2686020247~0130 - Rock Pop BACKING TRACK F# Minor - 70 BPM
2859055216~0131 - Rock Pop BACKING TRACK B Major - 100 BPM
3586790177~0132 - Rock Pop BACKING TRACK in C Major - 110 BPM
157927724~0133 - Melancholic Rock Ballad BACKING TRACK A Minor - Am Dm G C - 78 BPM
207056048~0134 - Uplifting Roadtrip Rock BACKING TRACK in C Major - C G Dm7 F - 120 BPM
65753517~0135 - Epic Rock Ballad BACKING TRACK E Major - E C#m7 B B - 78 BPM
2303589276~0136 - Rock Pop BACKING TRACK G Major - G D Am C - 80 BPM
1289067076~0137 - Rock Pop BACKING TRACK D Minor - Dm Bb F C - 70 BPM
1482419734~0138 - Driving Rock BACKING TRACK G Major - E Minor - C Em G D - 120 BPM
3810103189~0139 - Blues BACKING TRACK in A - 85 BPM
2981233939~0140 - Pop Rock BACKING TRACK A Minor - 100 BPM - Am F C G
2906651178~0141 - Blues Rock Pop BACKING TRACK A Major - 125 BPM - A E F#m D
622777920~0142 - Pop Rock Backing Track G Major - 80 BPM - G Em C D
2037838984~0143 - Pop Rock Backing Track D Major - 85 BPM - D G Bm A
1347729692~0144 - Pop Rock Backing Track D Minor - 70 BPM - Dm Bb F
2442972684~0145 - Rock Pop BACKING TRACK A Minor - 85 BPM - Am F C G
`;

import { TRACK_CHORDS } from './backing-chords.js';
import { FLAT, MAXF, OPEN, SCALES, SHARP, keyShapes, mod, noteName, regionOf } from './theory.js';
import { scaleInPosition, scaleLabel } from './lead.js';

const CHORD = /^[A-G][#b]?(m|m7|7|maj7|sus[24])?$/;
const MINOR_MODES = ['Minor', 'm', 'Dorian'];

// "0069 - Pop Rock BACKING TRACK E Minor - Em G D C - 100 BPM" to its parts.
export function parseTrack(line) {
  const [id, text] = line.split('~');
  const no = text.slice(0, 4);
  const [styleRaw, restRaw = ''] = text.slice(7).split(/\s*BACKING TRACK\s*/i);
  const style = styleRaw.replace(/\b([A-Z]{2,})\b/g, w => w[0] + w.slice(1).toLowerCase()).trim();
  const parts = restRaw.replace(/^in /i, '').split(' - ').map(p => p.trim()).filter(Boolean);
  const bpm = +(restRaw.match(/(\d+) BPM/) || [])[1] || null;
  const chords = parts.find(p => p.split(' ').length > 1 && p.split(' ').every(w => CHORD.test(w))) || '';
  const drums = /drum/i.test(text);
  const km = drums ? null : (parts[0] || '').match(/^([A-G][#b]?)\s*(m\b)?\s*(Major|Minor|Mixolydian|Dorian|Lydian)?/);
  const root = km ? km[1] : '';
  const mode = !km ? '' : km[3] && km[3] !== 'Minor' && km[3] !== 'Major' ? km[3] : km[2] || km[3] === 'Minor' ? 'Minor' : 'Major';
  const minor = MINOR_MODES.includes(mode);
  const blues = /blues/i.test(style);
  const kind = drums ? 'drums' : minor ? 'minor' : 'major';
  const keyName = drums ? 'Drums Only' : `${root} ${mode}`;
  // What to play over it, in the scales this app teaches.
  const scale = drums ? 'Any scale or chord. It is only a drum beat.'
    : blues ? `${root} minor pentatonic or the ${root} blues scale`
      : minor ? `${root} minor pentatonic`
        : mode === 'Major' ? `${root} major pentatonic or the ${root} major scale` : `${root} major pentatonic`;
  // The same advice as scale ids the app can draw. `key` is the major key the app files the scale under.
  const pc = root ? Math.max(SHARP.indexOf(root), FLAT.indexOf(root)) : -1;
  const ids = drums || pc < 0 ? [] : blues ? ['minpent', 'blues'] : minor ? ['minpent'] : mode === 'Major' ? ['majpent', 'major'] : ['majpent'];
  const scales = ids.map(sid => ({ id: sid, key: mod(pc - SCALES[sid].rel) }));
  // The full progression: from the artist's description, or else the chords in the title.
  const progression = TRACK_CHORDS[no] || (chords ? [['', chords.split(' ').join(' - ')]] : []);
  return { id, no, style, genre: genreOf(style), root, mode, kind, blues, keyName, bpm, chords, progression, scale, scales };
}

// The many style names in the titles, gathered into a few genres for the filter.
export const GENRES = ['Pop Rock', 'Rock', 'Blues', 'Ballad', 'Southern and Country', 'Acoustic'];
function genreOf(style) {
  if (/drum/i.test(style)) return 'Drums';
  if (/blues/i.test(style)) return 'Blues';
  if (/ballad/i.test(style)) return 'Ballad';
  if (/southern|country/i.test(style)) return 'Southern and Country';
  if (/acoustic/i.test(style)) return 'Acoustic';
  return /pop/i.test(style) ? 'Pop Rock' : 'Rock';
}

export const TRACKS = RAW.trim().split('\n').map(parseTrack);
export const ARTIST = { name: 'Tim Thurau (TGuitar)', url: 'https://tguitar.bandcamp.com' };

// Keys that have a track, most common guitar keys first.
const ORDER = ['C', 'G', 'D', 'A', 'E', 'B', 'F', 'F#', 'C#', 'Bb', 'Db'];
export const trackKeys = () => ORDER.filter(k => TRACKS.some(t => t.root === k));

// The slowest and fastest tempo any track has, rounded out to fives, for the tempo slider.
const BPMS = TRACKS.map(t => t.bpm).filter(Boolean);
export const BPM_RANGE = [Math.floor(Math.min(...BPMS) / 5) * 5, Math.ceil(Math.max(...BPMS) / 5) * 5];

// The tracks for one key, type (major or minor), genre and tempo range, slowest first.
// Drum-only tracks fit every key, so they show unless a type or genre is picked.
// A track with no tempo in its title only shows when the whole tempo range is chosen.
export function tracksFor(root, kind = 'all', genre = 'all', [lo, hi] = BPM_RANGE) {
  const whole = lo <= BPM_RANGE[0] && hi >= BPM_RANGE[1];
  const inTempo = t => (t.bpm == null ? whole : t.bpm >= lo && t.bpm <= hi);
  return TRACKS.filter(t => inTempo(t) && (t.kind === 'drums' ? kind === 'all' && genre === 'all' : t.root === root && (kind === 'all' || t.kind === kind) && (genre === 'all' || t.genre === genre)))
    .sort((a, b) => (a.kind === 'drums') - (b.kind === 'drums') || (a.bpm || 999) - (b.bpm || 999));
}

// One line of a progression ("D A - E F#m - D E - A x3") as its bars and how often to play it.
export function chordLine(line) {
  const m = line.match(/^(.*?)(?: x(\d+))?$/);
  const n = +m[2] || 0;
  return { bars: m[1].split(' - '), times: n > 1 ? `${n} times` : n === 1 ? 'once' : '' };
}

// One of a track's scales on the neck, for the "Show the scale" panel.
// pos is 'all' for the whole neck, or 0 to 4 for one of the five positions, lowest first.
// Gives { name, notes (letter names), positions: [{ from, to }], spots: [{ s, f, iv, on }] } where
// `on` marks the spots that belong to the chosen position (every spot when pos is 'all').
export function scaleOnNeck({ id, key }, pos = 'all') {
  const sc = SCALES[id];
  const sroot = mod(key + sc.rel);
  const shapes = keyShapes(key);
  const positions = shapes.map(v => regionOf(v));
  const i = pos === 'all' ? -1 : Math.max(0, Math.min(shapes.length - 1, +pos || 0));
  const chosen = i < 0 ? null : new Set(scaleInPosition(key, id, shapes[i].shape).notes.map(n => `${n.s}:${n.f}`));
  const spots = [];
  for (let s = 0; s < 6; s++) for (let f = 0; f <= MAXF; f++) {
    const iv = mod(OPEN[s] + f - sroot);
    if (sc.ints.includes(iv)) spots.push({ s, f, iv, on: !chosen || chosen.has(`${s}:${f}`) });
  }
  return { name: scaleLabel(key, id), root: noteName(sroot, key), notes: sc.ints.map(iv => noteName(sroot + iv, key)), blue: sc.blue, positions, pos: i, spots };
}

// "F#m7", "A/C#", "GMaj9#11" to { name, root, type, pcs }. type is one of the chord
// finder's types (core/chords.js), the nearest one when the written chord is fancier.
export function parseChord(text) {
  const m = String(text).replace(/[()]/g, '').match(/^([A-G][#b]?)([^/]*)/);
  if (!m) return null;
  const root = Math.max(SHARP.indexOf(m[1]), FLAT.indexOf(m[1]));
  const q = m[2];
  const maj7 = /maj/i.test(q);
  const minor = /^m(?!aj)/.test(q);
  const seven = !maj7 && /7|9/.test(q);
  const type = q === '5' ? '5' : maj7 ? 'maj7' : minor ? (seven ? 'm7' : 'min') : seven ? '7' : /sus4/.test(q) ? 'sus4' : /sus2/.test(q) ? 'sus2' : 'maj';
  const ints = type === '5' ? [0, 7] : [0, minor ? 3 : 4, 7, ...(seven ? [10] : []), ...(maj7 ? [11] : [])];
  return { name: String(text).replace(/[()]/g, ''), root, type, pcs: ints.map(i => mod(root + i)) };
}

// Every different chord a track uses, in the order they first appear.
export function trackChords(track) {
  const seen = new Map();
  for (const [, ...lines] of track.progression) for (const line of lines) for (const bar of chordLine(line).bars) for (const word of bar.split(' ')) {
    const c = parseChord(word);
    if (c && !seen.has(`${c.root}:${c.type}`)) seen.set(`${c.root}:${c.type}`, c);
  }
  return [...seen.values()];
}

// Bandcamp's embedded player for one track.
export const embedUrl = id => `https://bandcamp.com/EmbeddedPlayer/track=${id}/size=large/bgcol=333333/linkcol=f0b44c/tracklist=false/artwork=small/transparent=true/`;
