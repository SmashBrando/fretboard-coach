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

// The four areas match how lessons run: drills, chords, scales, songs.
export const GROUPS = [
  { id: 'Drills', blurb: 'Timed exercises from your lessons. Every run is tracked so you can see if you are getting faster.' },
  { id: 'Chords', blurb: 'The shapes, how they move around the neck, and playing them in time.' },
  { id: 'Scales', blurb: 'Where the notes are, one position at a time, ending on the chord.' },
  { id: 'Songs', blurb: 'Backing tracks in every key to improvise over, and well-known melodies in C that anyone is free to play.' },
];

export const tools = [
  // Drills
  pickingTriplets,
  shapeChanges,
  chordChanges,
  // Chords
  caged,
  keysChords,
  chordProgressions,
  powerChords,
  strumming,
  // Scales
  scalePositions,
  neckNotes,
  // Songs: backing tracks first, then the built-in public-domain melodies
  soloTargets,
  ...TUNES.map(tuneTool),
];

// No longer on the home screen (Scale positions in the Scales area covers both),
// but kept so any runs already logged under them still show in History.
const retired = [scaleDrill({ id: 'c-major-scale', key: 0 }), scaleDrill({ id: 'a-major-scale', key: 9 })];

// Reached from the top bar of the home screen, not from an area.
export const utilities = [tuner];

// Built but put away until lessons reach them. To bring one back, import it
// here and add it to `tools` with a `group` from GROUPS:
//   intervals.js, connect-positions.js, techniques.js, phrase-prompts.js,
//   ear-chords.js, ear-intervals.js

// Songs the owner added before uploading was removed are tools too. Their ids look like "song:<id>".
export function toolById(id) {
  if (id && id.startsWith('song:')) {
    const song = data.songs.find(x => `song:${x.id}` === id);
    return song ? songTool(song) : null;
  }
  return [...tools, ...utilities, ...retired, metronome].find(t => t.id === id) || null;
}

// Everything that can have history: the tools, the metronome, then the songs.
export const allTools = () => [
  ...tools.filter(t => t.history !== false),
  ...retired.filter(t => data.log.some(r => r.toolId === t.id)),
  metronome,
  ...data.songs.map(songTool),
];

// The big number shown for a run. Tools can supply their own.
export const headline = (tool, run) => (tool && tool.headline ? tool.headline(run) : { num: run.bpm, unit: 'BPM' });
