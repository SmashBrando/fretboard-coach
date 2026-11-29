// A built-in public-domain song: the melody one note at a time on the neck,
// with the chords strummed softly underneath. See core/tunes.js for the songs.

import { pluck, strum } from '../core/audio.js';
import { FINGER_KEY } from '../core/fingering.js';
import { layoutTune } from '../core/tunes.js';
import { COL, STR_NAME, STR_SHORT, mod, noteName, pickVoicing, voicingMidis } from '../core/theory.js';
import { fretboard } from '../ui/fretboard.js';

// Half clicks as clicks: 1 is "½", 3 is "1½", 4 is "2".
const clicks = len => (len % 2 ? `${len > 1 ? Math.floor(len / 2) : ''}½` : String(len / 2));

export function tuneTool(tune) {
  const t = layoutTune(tune);
  const bars = tune.bars.length;
  const chordMidis = new Map(t.chords.map(c => [c.name, voicingMidis(pickVoicing(c, 'open'))]));
  const chordAt = i => { let hit = t.chords[0]; for (const c of t.chords) if (c.start <= i) hit = c; else break; return hit; };
  // One dot for each different note in the song, so the whole song is on screen at once.
  const spots = [...new Map(t.notes.map(n => [n.midi, n])).values()].sort((a, b) => a.midi - b.midi);

  return {
    id: `tune-${tune.id}`,
    group: 'Songs',
    title: tune.title,
    blurb: `${tune.by}. Melody and chords in C`,
    paceUnit: 'BPM',
    defaults: { label: 'note', chords: true },
    subdiv: () => 2, // the grid is half clicks, so quick notes can sit between clicks
    beats: () => tune.beats,
    pace: (s, bpm) => bpm,
    describe: s => `Melody${s.chords ? ' with chords' : ''}`,

    controls: () => [
      { key: 'label', label: 'Show on dots', type: 'seg', options: [['note', 'Notes'], ['finger', 'Fingers']] },
      { key: 'sound', label: 'Play the melody', type: 'toggle' },
      { key: 'chords', label: 'Strum the chords', type: 'toggle' },
      { type: 'note', text: `${tune.about} The row above the neck is the bar you are in: string and fret on top, how many clicks to hold it underneath.` },
    ],

    tips: [
      'This song is in the public domain, which means the melody is old enough that anyone may play, copy or record it.',
      'It is in the key of C in the open position, so every note comes from the C major scale you already practise.',
      'Not every note is one click long. The small number under each note says how many clicks to hold it. ½ means two notes share one click.',
      'Listen to it a few times with Play the melody on. Then turn the melody off and play it yourself over the chords.',
      'Use Click only if you want to play it your own way with just the metronome.',
      'The chord for each bar is named beside the note. Try strumming those chords in place of the melody.',
      'The rhythm is written simply. If your instructor shows you a different version, play theirs.',
    ],

    build(s) {
      const fing = s.label === 'finger';
      const text = n => (fing ? Math.min(4, n.f) : noteName(n.midi, 0));
      const noteAt = i => (t.at[i] >= 0 ? t.notes[t.at[i]] : null);
      return {
        length: t.length,
        stepOn: 'tick',
        heading: `Key of C, ${tune.beats} beats in a bar, ${bars} bars`,
        legend: [[COL.root, 'C, the home note'], ['ring', 'Play this one'], ...(fing ? [[null, FINGER_KEY]] : [])],
        sound(i, ev) {
          const n = noteAt(i);
          if (s.sound && n && n.start === i) pluck(n.midi, ev.time, 0.4);
          const c = t.chords.find(x => x.start === i);
          if (s.chords && c) strum(chordMidis.get(c.name), ev.time, 0.1);
        },
        tap: midi => pluck(midi),
        draw(el, i, live) {
          const n = noteAt(i);
          fretboard(el, {
            dots: spots.map(p => {
              const on = n && p.midi === n.midi;
              return { s: p.s, f: p.f, text: text(p), color: on && live ? COL.ring : mod(p.midi) === 0 ? COL.root : COL.other, ring: on, big: on && live };
            }),
            ...(live ? { from: 0, to: 5 } : {}),
          });
        },
        now(i) {
          const n = noteAt(i), c = chordAt(i);
          const where = `Bar ${Math.floor(i / t.perBar) + 1} of ${bars}. Chord: ${c.name}`;
          if (!n) return { big: '', line: 'Rest. Wait for the next note.', sub: where };
          const hold = n.len === 2 ? '' : n.len === 1 ? ', half a click' : `, hold for ${clicks(n.len)} clicks`;
          return { big: noteName(n.midi, 0), line: `${STR_NAME[n.s]} string, ${n.f ? `fret ${n.f}, finger ${Math.min(4, n.f)}` : 'open'}${hold}`, sub: where };
        },
        strip(i) {
          const bar = Math.floor(i / t.perBar);
          const cur = noteAt(i);
          return t.notes.filter(n => n.bar === bar).map(n => ({ top: `${STR_SHORT[n.s]} ${n.f}`, main: noteName(n.midi, 0), bottom: clicks(n.len), on: n === cur, root: mod(n.midi) === 0, step: n.start }));
        },
      };
    },
  };
}
