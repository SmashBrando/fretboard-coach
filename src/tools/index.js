// The list of tools and the areas they sit in on the home screen.
//
// To add a tool: write a file in this folder that exports a tool object
// (see CLAUDE.md, "Adding a tool") and add it to `tools` below.
// Keep each area to 8 tools or fewer so the home screen never scrolls.

import { data } from '../core/store.js';
import { songTool } from './song-tool.js';

import caged from './caged.js';
import chordChanges from './chord-changes.js';
import chordProgressions from './chord-progressions.js';
import keysChords from './keys-chords.js';
import metronome from './metronome.js';
import neckNotes from './neck-notes.js';
import pickingTriplets from './picking-triplets.js';
import powerChords from './power-chords.js';
import { scaleDrill } from './scale-drill.js';
import scalePositions from './scale-positions.js';
import shapeChanges from './shape-changes.js';
import soloTargets from './solo-targets.js';
import strumming from './strumming.js';
import tuner from './tuner.js';
import { TUNES } from '../core/tunes.js';
import { tuneTool } from './tune.js';

// Two areas, and nothing else: the owner is working on chords through the CAGED
// shapes and on scales. The metronome and the tuner are in the top bar.
export const GROUPS = [
  { id: 'Chords', blurb: 'The five CAGED shapes: learn where they sit, then change between them in time.' },
  { id: 'Scales', blurb: 'One position at a time, ending on the chord. Then improvise over a backing track.' },
];

export const tools = [
  // Chords
  caged,
  // Scales
  scalePositions,
  soloTargets,
];

// Put away at the owner's request (December 2026) to keep the home screen to what he
// is working on. They are still built, and still listed here so runs already logged
// under them show in History. To bring one back, move it into `tools` and give it a
// `group` from GROUPS.
const retired = [
  pickingTriplets, chordChanges, keysChords, chordProgressions, powerChords, strumming, neckNotes,
  ...TUNES.map(tuneTool),
  scaleDrill({ id: 'c-major-scale', key: 0 }), scaleDrill({ id: 'a-major-scale', key: 9 }),
];

// Step 4 of CAGED shapes: a timed tool of its own, reached from inside CAGED shapes.
const inside = [shapeChanges];

// Reached from the top bar of the home screen, not from an area.
export const utilities = [tuner];

// Also built, never reached in lessons, and not imported at all. To bring one back,
// import it here and add it to `tools` with a `group` from GROUPS:
//   intervals.js, connect-positions.js, techniques.js, phrase-prompts.js,
//   ear-chords.js, ear-intervals.js

// Songs the owner added before uploading was removed are tools too. Their ids look like "song:<id>".
export function toolById(id) {
  if (id && id.startsWith('song:')) {
    const song = data.songs.find(x => `song:${x.id}` === id);
    return song ? songTool(song) : null;
  }
  return [...tools, ...inside, ...utilities, ...retired, metronome].find(t => t.id === id) || null;
}

// Everything that can have history: the tools, the metronome, then the songs.
export const allTools = () => [
  ...[...tools, ...inside].filter(t => t.history !== false),
  ...retired.filter(t => t.history !== false && data.log.some(r => r.toolId === t.id)),
  metronome,
  ...data.songs.map(songTool),
];

// The big number shown for a run. Tools can supply their own.
export const headline = (tool, run) => (tool && tool.headline ? tool.headline(run) : { num: run.bpm, unit: 'BPM' });
