// What the words mean. Each term is defined once, in one or two plain
// sentences, and shown wherever it is used: on the Words page and in each
// tool's "How to use it" panel.

export const AREAS = ['Notes and the neck', 'Chords', 'Scales and keys', 'Time and rhythm'];

export const TERMS = [
  // Notes and the neck
  { id: 'fret', term: 'Fret', area: 0, text: 'One step along the neck. Each fret raises the note by the smallest step in music. Fret 0 means the open string, with no finger down.' },
  { id: 'strings', term: 'String names', area: 0, text: 'From thickest to thinnest: E, A, D, G, B, e. The thick E is the 6th string and the thin e is the 1st.' },
  { id: 'sharp', term: 'Sharp and flat', area: 0, text: 'Sharp (#) is one fret higher than the plain note, flat (b) is one fret lower. C# and Db are the same fret with two names.' },
  { id: 'octave', term: 'Octave', area: 0, text: 'The same note, higher or lower. Twelve frets up any string is the same note one octave higher.' },
  { id: 'interval', term: 'Interval', area: 0, text: 'The distance between two notes. The numbers on the dots (3, 5 and so on) are intervals counted from the root.' },
  { id: 'position', term: 'Position', area: 0, text: 'An area of the neck about four frets wide where your hand stays put. Here each position is named after the CAGED shape that sits in it.' },
  { id: 'tab', term: 'Tab', area: 0, text: 'A way of writing guitar music. Six lines are the six strings (thin e on top) and the numbers are frets.' },
  { id: 'fingers', term: 'Finger numbers', area: 0, text: 'The fingers of the hand on the neck: 1 index, 2 middle, 3 ring, 4 little finger. 0 means an open string. Any tool with chords or scales can show them on the dots.' },
  { id: 'picking', term: 'Alternate picking', area: 0, text: 'Picking down, up, down, up without breaking the pattern, even when you change strings.' },

  // Chords
  { id: 'chord', term: 'Chord', area: 1, text: 'Three or more notes played together. A basic chord is built from a root, a 3rd and a 5th.' },
  { id: 'root', term: 'Root', area: 1, text: 'The note a chord or scale is named after. The root of a G chord is G. Roots are the red dots marked R.' },
  { id: 'third', term: '3rd', area: 1, text: 'The note that makes a chord major or minor. It is the third note of the scale counted from the root. Blue dots.' },
  { id: 'fifth', term: '5th', area: 1, text: 'The fifth note counted from the root. It makes a chord sound full and is the same in major and minor. Green dots.' },
  { id: 'majmin', term: 'Major and minor', area: 1, text: 'Major chords sound bright, minor chords sound darker. The only difference is the 3rd, which is one fret lower in a minor chord. A small m means minor: Am.' },
  { id: 'shape', term: 'Shape', area: 1, text: 'A finger pattern. Move the whole pattern up the neck and you get the same kind of chord with a new name.' },
  { id: 'caged', term: 'CAGED', area: 1, text: 'The five open chord shapes C, A, G, E and D. Each one can slide up the neck, and together the five cover the whole neck for any chord.' },
  { id: 'barre', term: 'Barre', area: 1, text: 'Laying one finger flat across several strings to stand in for the open strings when a shape moves up the neck.' },
  { id: 'triad', term: 'Triad', area: 1, text: 'The smallest full chord: just three notes, a root, a 3rd and a 5th. Every CAGED shape has triads inside it on three strings next to each other, and players often use those instead of the whole shape.' },
  { id: 'inversion', term: 'Inversion', area: 1, text: 'Which note of a triad is the lowest. Root lowest is root position, 3rd lowest is the 1st inversion, 5th lowest is the 2nd inversion. Same chord, slightly different sound.' },
  { id: 'power', term: 'Power chord', area: 1, text: 'Just the root and the 5th, with no 3rd, so it is neither major nor minor. Written with a 5, like G5.' },

  // Scales and keys
  { id: 'scale', term: 'Scale', area: 2, text: 'A set of notes played in order from one root to the next. Scales are where melodies and solos come from.' },
  { id: 'majorscale', term: 'Major scale', area: 2, text: 'The seven-note scale behind "do re mi". C major is C D E F G A B.' },
  { id: 'key', term: 'Key', area: 2, text: 'The family of seven notes a song is built from, named after its home note. A song in the key of C uses the notes of the C major scale.' },
  { id: 'pentatonic', term: 'Pentatonic', area: 2, text: 'A five-note scale: the major scale with two notes left out. It is the easiest scale to start with because almost nothing sounds wrong.' },
  { id: 'relminor', term: 'Relative minor', area: 2, text: 'Every major key shares its notes with one minor key, which starts on note 6. C major and A minor are the same notes with a different home.' },
  { id: 'roman', term: 'I, IV, V', area: 2, text: 'Chords numbered by which note of the key they start on. Capitals are major, small letters are minor. In the key of C, I is C, IV is F and V is G.' },
  { id: 'progression', term: 'Progression', area: 2, text: 'A set of chords played in order, usually on repeat. Writing it in numbers lets you play it in any key.' },
  { id: 'target', term: 'Target note', area: 2, text: 'A scale note that is also in the chord playing right now. Ending a phrase on one sounds settled.' },

  // Time and rhythm
  { id: 'beat', term: 'Beat', area: 3, text: 'The steady pulse you tap your foot to. Each metronome click is one beat.' },
  { id: 'bar', term: 'Bar', area: 3, text: 'A group of beats, usually four. The first beat of each bar has a higher click and a gold light.' },
  { id: 'bpm', term: 'BPM', area: 3, text: 'Beats per minute: how fast the click is. 60 is one click a second.' },
  { id: 'perclick', term: 'Between the clicks', area: 3, text: 'Drills here are always one note on every click. Strumming and some songs also have notes halfway between two clicks, counted "1 and 2 and".' },
  { id: 'countin', term: 'Count in', area: 3, text: 'Clicks before the exercise starts, so you can get your hands ready and feel the speed.' },
  { id: 'strum', term: 'Down and up strokes', area: 3, text: 'Strumming toward the floor is a downstroke, back toward you is an upstroke. Downs land on the numbers, ups land on the "and".' },
  { id: 'clean', term: 'Clean', area: 3, text: 'Every note rang clearly, in time, with no fumbles. Your logged speed only counts when it was clean.' },
];

// One line per tool: what it is and why you are doing it.
export const WHAT = {
  'c-major-scale': 'The C major scale in one position, up and down in time. It trains your fingers to know where the seven notes of the key are.',
  'a-major-scale': 'The A major scale in one position, up and down in time. Same idea as C major, in a different key and place on the neck.',
  'picking-triplets': 'A finger and picking workout, not a piece of music. It builds the left and right hand working together across two strings.',
  'shape-changes': 'Step 4 of CAGED shapes. One chord played in five places on the neck, changing in time. It teaches you to move between the shapes without stopping.',
  'chord-changes': 'Count how many times you can switch cleanly between two chords in a minute. Fast, clean changes are what make songs playable.',
  caged: 'The five open chords you know are also five movable shapes. This shows how they slide up the neck and link together.',
  'keys-chords': 'Every key has seven notes and seven chords that sound good together. This shows which chords belong to a key and why.',
  'chord-progressions': 'Chords in a set order, one per bar, changing with the click. This is how most songs are built.',
  'power-chords': 'Rock chords made with two or three fingers that move anywhere. One shape and the note under your first finger names the chord.',
  strumming: 'Patterns of down and up strokes over a steady count. Your hand keeps moving like a pendulum and only sometimes hits the strings.',
  'scale-positions': 'Any scale in any key, one position at a time. Learn one small area well before moving to the next.',
  'neck-notes': 'The name of the note at each fret. Knowing the notes on the two thick strings lets you find any chord or scale.',
  'solo-targets': 'A backing track: chords in any key, strummed in time, for you to improvise over with a scale. The ringed notes belong to the chord playing now, so they are the safe ones to land on.',
  tune: 'A well-known melody in the key of C, one note at a time, with its chords underneath. It puts the C major scale to work as real music.',
  tuner: 'Get each string to the right note before you play.',
};

// Which words to explain inside each tool.
const WORDS = {
  'c-major-scale': ['majorscale', 'root', 'position', 'picking', 'bpm', 'clean'],
  'a-major-scale': ['majorscale', 'root', 'position', 'picking', 'bpm', 'clean'],
  'picking-triplets': ['picking', 'fret', 'bpm', 'clean'],
  'shape-changes': ['caged', 'shape', 'root', 'third', 'fifth', 'bar', 'clean'],
  'chord-changes': ['chord', 'barre', 'clean'],
  caged: ['caged', 'shape', 'root', 'third', 'fifth', 'majmin', 'barre', 'triad', 'inversion'],
  'keys-chords': ['key', 'majorscale', 'chord', 'roman', 'majmin', 'relminor'],
  'chord-progressions': ['progression', 'roman', 'key', 'bar', 'shape', 'power'],
  'power-chords': ['power', 'root', 'fifth', 'octave', 'roman'],
  strumming: ['strum', 'beat', 'bar', 'perclick', 'bpm'],
  'scale-positions': ['scale', 'key', 'pentatonic', 'relminor', 'position', 'root', 'interval'],
  'neck-notes': ['fret', 'strings', 'sharp', 'octave'],
  'solo-targets': ['target', 'scale', 'pentatonic', 'progression', 'roman', 'position'],
  tuner: ['strings', 'sharp'],
  song: ['tab', 'bar', 'bpm', 'clean'],
  tune: ['key', 'majorscale', 'chord', 'bar', 'beat', 'perclick', 'bpm', 'clean'],
};

const family = id => (id && id.startsWith('song:') ? 'song' : id && id.startsWith('tune-') ? 'tune' : id);
export const whatFor = id => WHAT[family(id)] || '';
export const wordsFor = id => (WORDS[family(id)] || []).map(w => TERMS.find(t => t.id === w)).filter(Boolean);
