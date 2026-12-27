// The list of tools and the areas they sit in on the home screen.
//
// To add a tool: write a file in this folder that exports a tool object
// (see .claude/rules/screens.md, "Adding a tool") and add it to `tools` below.
// Keep each area to 4 steps or fewer. Exercises, Pentatonic Shapes and Solo Lessons are the exceptions: lists, not steps.

import { data } from '../core/store.js';
import { songTool } from './song-tool.js';

import backingTracks from './backing-tracks.js';
import { cagedAll, cagedOpen, cagedSlide } from './caged.js';
import chordChanges from './chord-changes.js';
import chordFinder from './chord-finder.js';
import chordProgressions from './chord-progressions.js';
import { exerciseTool } from './exercise.js';
import keysChords from './keys-chords.js';
import { lickTool } from './lick.js';
import metronome from './metronome.js';
import neckNotes from './neck-notes.js';
import { pentTools } from './pentatonic.js';
import pickingTriplets from './picking-triplets.js';
import powerChords from './power-chords.js';
import { scaleDrill } from './scale-drill.js';
import scaleChord from './scale-chord.js';
import scalePositions, { scaleAll } from './scale-positions.js';
import shapeChanges from './shape-changes.js';
import soloTargets from './solo-targets.js';
import strumming from './strumming.js';
import tuner from './tuner.js';
import { EXERCISES } from '../core/exercises.js';
import { LICKS } from '../core/licks.js';
import { TUNES } from '../core/tunes.js';
import { tuneTool } from './tune.js';

// The home screen is these areas, top to bottom, each a row of numbered steps in the order
// to learn them: chords through the CAGED shapes, the scales that go with them, then
// chords in a set order. The metronome and the tuner are in the top bar.
export const GROUPS = [
  { id: 'CAGED' },
  { id: 'Scales' },
  { id: 'Chord Progressions' },
  // The instructor's warm-up sheet. `unit` says its tools are a list to work through, not steps to learn in order.
  { id: 'Exercises', unit: 'exercise' },
  // The five pentatonic boxes, one tool each. Also a list: any shape can be opened on its own.
  { id: 'Pentatonic Shapes', unit: 'shape' },
  // Short phrases that lead from drills to solos. Added one at a time as each proves useful.
  { id: 'Solo Lessons', unit: 'phrase' },
];

// The order here is the step order inside each area.
export const tools = [
  // CAGED chords
  cagedOpen, cagedSlide, cagedAll, shapeChanges,
  // Scales
  scaleChord, scalePositions, scaleAll,
  // Chord progressions
  keysChords, chordProgressions,
  // Exercises (core/exercises.js)
  ...EXERCISES.map(exerciseTool),
  // Pentatonic shapes 1 to 5
  ...pentTools,
  // Solo lessons (core/licks.js)
  ...LICKS.map(lickTool),
];

// Put away at the owner's request (December 2026) to keep the home screen to what he
// is working on. They are still built and can be opened by their address. To bring one
// back, move it into `tools` and give it a `group` from GROUPS.
const retired = [
  pickingTriplets, chordChanges, powerChords, strumming, neckNotes,
  soloTargets, // the synthesised backing band, replaced by Backing tracks (real recordings)
  ...TUNES.map(tuneTool),
  scaleDrill({ id: 'c-major-scale', key: 0 }), scaleDrill({ id: 'a-major-scale', key: 9 }),
];

// Which step of its area a tool is: { n, of, next }, or null for a tool outside the areas.
export function stepOf(tool) {
  const steps = tools.filter(t => t.group === tool.group);
  const i = steps.indexOf(tool);
  const unit = GROUPS.find(g => g.id === tool.group)?.unit || '';
  return i < 0 ? null : { n: i + 1, of: steps.length, next: steps[i + 1] || null, unit };
}

// Reached from the top bar of the home screen, not from an area.
export const utilities = [tuner, backingTracks, chordFinder];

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
  return [...tools, ...utilities, ...retired, metronome].find(t => t.id === id) || null;
}
