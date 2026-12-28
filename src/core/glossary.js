// Guitar terms. Each one is defined once, in one or two plain sentences, and shown
// wherever it is used: on the Terms page and in each tool's "What is this?" panel.
// The Terms page shows one area at a time with no scrolling, so keep each area to
// 12 terms or fewer and each definition to about 200 characters.

export const AREAS = ['The Guitar', 'Notes', 'Chords', 'More Chords', 'Scales and Keys', 'Time', 'Technique'];

export const TERMS = [
  // The guitar
  { id: 'strings', term: 'String names', area: 0, text: 'From thickest to thinnest: E, A, D, G, B, e. The thick E is the 6th string and the thin e is the 1st.' },
  { id: 'fret', term: 'Fret', area: 0, text: 'One step along the neck. Each fret raises the note by the smallest step in music. Fret 0 means the open string, with no finger down.' },
  { id: 'openstring', term: 'Open string', area: 0, text: 'A string played with no finger on it. Written as 0. Open chords are chords that use some open strings.' },
  { id: 'neck', term: 'Neck and fretboard', area: 0, text: 'The long part you hold. The fretboard is its front face, where your fingers press. The dots at frets 3, 5, 7, 9 and 12 help you keep your place.' },
  { id: 'nut', term: 'Nut', area: 0, text: 'The small grooved bar at the top of the neck where the strings leave the fretboard. It is "fret 0". Toward the nut means lower notes.' },
  { id: 'bridge', term: 'Bridge', area: 0, text: 'Where the strings are fixed on the body. Toward the bridge means higher notes. Picking near it sounds bright and thin.' },
  { id: 'headstock', term: 'Headstock and tuners', area: 0, text: 'The end of the neck, holding the six tuning pegs. Turning a peg tightens or loosens a string, which raises or lowers its note.' },
  { id: 'tuning', term: 'Standard tuning', area: 0, text: 'The usual notes for the six open strings: E A D G B E. Tune before every session. A guitar that is slightly out makes right notes sound wrong.' },
  { id: 'pick', term: 'Pick', area: 0, text: 'The small flat piece held between thumb and first finger to strike the strings. Also called a plectrum. Thin picks strum easily, thicker ones give more control.' },
  { id: 'capo', term: 'Capo', area: 0, text: 'A clamp across one fret that acts like a new nut. Your open chord shapes then sound higher, which changes the key without new shapes.' },
  { id: 'action', term: 'Action', area: 0, text: 'How high the strings sit above the frets. Low action is easier to press. If chords hurt or buzz a lot, a guitar shop can adjust it.' },
  { id: 'tab', term: 'Tab', area: 0, text: 'A way of writing guitar music. Six lines are the six strings (thin e on top) and the numbers are frets.' },

  // Notes
  { id: 'notenames', term: 'Note names', area: 1, text: 'Music uses seven letters, A to G, then starts again. Between most letters there is one extra note, named with a sharp or a flat. That makes twelve notes in all.' },
  { id: 'sharp', term: 'Sharp and flat', area: 1, text: 'Sharp (#) is one fret higher than the plain note, flat (b) is one fret lower. C# and Db are the same fret with two names.' },
  { id: 'step', term: 'Half step and whole step', area: 1, text: 'A half step is one fret. A whole step is two frets. Scales are built from a set pattern of the two. Also called semitone and tone.' },
  { id: 'octave', term: 'Octave', area: 1, text: 'The same note, higher or lower. Twelve frets up any string is the same note one octave higher.' },
  { id: 'interval', term: 'Interval', area: 1, text: 'The distance between two notes. The numbers on the dots (3, 5 and so on) are intervals counted from the root.' },
  { id: 'root', term: 'Root', area: 1, text: 'The note a chord or scale is named after. The root of a G chord is G. Roots are the red dots marked R.' },
  { id: 'third', term: '3rd', area: 1, text: 'The note that makes a chord major or minor. It is the third note of the scale counted from the root. Blue dots.' },
  { id: 'fifth', term: '5th', area: 1, text: 'The fifth note counted from the root. It makes a chord sound full and is the same in major and minor. Green dots.' },
  { id: 'flatnotes', term: 'b3 and b7', area: 1, text: 'A small b before a number means that note is one fret lower than in the major scale. b3 is the minor 3rd. b7 is the note that gives blues and rock their sound.' },
  { id: 'position', term: 'Position', area: 1, text: 'An area of the neck about four frets wide where your hand stays put. Here each position is named after the CAGED shape that sits in it.' },
  { id: 'fingers', term: 'Finger numbers', area: 1, text: 'The fingers of the hand on the neck: 1 index, 2 middle, 3 ring, 4 little finger. 0 means an open string. Any tool with chords or scales can show them on the dots.' },
  { id: 'pitch', term: 'Pitch', area: 1, text: 'How high or low a note sounds. Thinner strings and higher frets give a higher pitch.' },

  // Chords
  { id: 'chord', term: 'Chord', area: 2, text: 'Three or more notes played together. A basic chord is built from a root, a 3rd and a 5th.' },
  { id: 'majmin', term: 'Major and minor', area: 2, text: 'Major chords sound bright, minor chords sound darker. The only difference is the 3rd, which is one fret lower in a minor chord. A small m means minor: Am.' },
  { id: 'openchord', term: 'Open chord', area: 2, text: 'A chord near the nut that lets some open strings ring. The first chords everyone learns: C, A, G, E, D and their minors.' },
  { id: 'shape', term: 'Shape', area: 2, text: 'A finger pattern. Move the whole pattern up the neck and you get the same kind of chord with a new name.' },
  { id: 'caged', term: 'CAGED', area: 2, text: 'The five open chord shapes C, A, G, E and D. Each one can slide up the neck, and together the five cover the whole neck for any chord.' },
  { id: 'barre', term: 'Barre', area: 2, text: 'Laying one finger flat across several strings to stand in for the open strings when a shape moves up the neck.' },
  { id: 'triad', term: 'Triad', area: 2, text: 'The smallest full chord: just three notes, a root, a 3rd and a 5th. Every CAGED shape has triads inside it on three strings next to each other.' },
  { id: 'inversion', term: 'Inversion', area: 2, text: 'Which note of a triad is the lowest. Root lowest is root position, 3rd lowest is the 1st inversion, 5th lowest is the 2nd inversion. Same chord, slightly different sound.' },
  { id: 'power', term: 'Power chord', area: 2, text: 'Just the root and the 5th, with no 3rd, so it is neither major nor minor. Written with a 5, like G5.' },
  { id: 'chordbox', term: 'Chord diagram', area: 2, text: 'A small picture of the neck standing upright. Dots show where fingers go, an X above a string means do not play it, and "3fr" means it starts at fret 3.' },
  { id: 'voicing', term: 'Voicing', area: 2, text: 'One way of playing a chord. C at the nut and C at fret 8 are two voicings of the same chord: same notes, different order and place.' },
  { id: 'chordchange', term: 'Chord change', area: 2, text: 'Moving from one chord to the next in time. Move all your fingers together, and look for a finger that can stay down or slide.' },

  // More chords
  { id: 'seventh', term: '7th chords', area: 3, text: 'A chord with a fourth note added, the 7th. G7 sounds bluesy and wants to move on. Gmaj7 sounds soft and dreamy. Gm7 is a mellow minor.' },
  { id: 'dominant', term: 'Dominant 7', area: 3, text: 'The plain "7" chord, like E7: a major chord with a b7 added. It is the main chord of the blues and pulls strongly back to the home chord.' },
  { id: 'sus', term: 'Sus chords', area: 3, text: 'The 3rd is swapped for the note next to it: the 4th in sus4, the 2nd in sus2. It sounds unfinished, and usually goes back to the normal chord.' },
  { id: 'slash', term: 'Slash chord', area: 3, text: 'A chord with a chosen bass note. D/F# means a D chord with F# as the lowest note.' },
  { id: 'dim', term: 'Diminished', area: 3, text: 'A tense chord with a b3 and a b5. Every major key has one, built on note 7. Written with a small circle or "dim".' },
  { id: 'arpeggio', term: 'Arpeggio', area: 3, text: 'The notes of a chord played one at a time, not strummed together.' },
  { id: 'mute', term: 'Muting', area: 3, text: 'Stopping a string from ringing by resting a finger or the side of your hand on it. Good chords are as much about the strings you silence as the ones you play.' },
  { id: 'buzz', term: 'Fret buzz', area: 3, text: 'A rattle from a note that is not pressed well. Press just behind the fret, not on top of it or far back, and use the tip of your finger.' },
  { id: 'extension', term: 'Add9, 9, 11, 13', area: 3, text: 'Chords with extra color notes stacked on top. You can nearly always play the plain chord in their place while you learn.' },
  { id: 'partial', term: 'Partial chord', area: 3, text: 'Only some strings of a full shape, often the top three or four. Most players use these up the neck in place of full barre chords.' },

  // Scales and keys
  { id: 'scale', term: 'Scale', area: 4, text: 'A set of notes played in order from one root to the next. Scales are where melodies and solos come from.' },
  { id: 'majorscale', term: 'Major scale', area: 4, text: 'The seven-note scale behind "do re mi". C major is C D E F G A B.' },
  { id: 'minorscale', term: 'Minor scale', area: 4, text: 'The darker seven-note scale. A minor is A B C D E F G: the same notes as C major, starting from A.' },
  { id: 'pentatonic', term: 'Pentatonic', area: 4, text: 'A five-note scale: the major scale with two notes left out. It is the easiest scale to start with because almost nothing sounds wrong.' },
  { id: 'blues', term: 'Blues scale', area: 4, text: 'The minor pentatonic with one extra note, the b5, called the blue note. Pass through it, do not stop on it.' },
  { id: 'key', term: 'Key', area: 4, text: 'The family of seven notes a song is built from, named after its home note. A song in the key of C uses the notes of the C major scale.' },
  { id: 'relminor', term: 'Relative minor', area: 4, text: 'Every major key shares its notes with one minor key, which starts on note 6. C major and A minor are the same notes with a different home.' },
  { id: 'roman', term: 'I, IV, V', area: 4, text: 'Chords numbered by which note of the key they start on. Capitals are major, small letters are minor. In the key of C, I is C, IV is F and V is G.' },
  { id: 'progression', term: 'Progression', area: 4, text: 'A set of chords played in order, usually on repeat. Writing it in numbers lets you play it in any key.' },
  { id: 'twelvebar', term: '12-Bar Blues', area: 4, text: 'The most common progression in blues and early rock: twelve bars using only the I, IV and V chords, then round again.' },
  { id: 'target', term: 'Target note', area: 4, text: 'A scale note that is also in the chord playing right now. Ending a phrase on one sounds settled.' },
  { id: 'improvise', term: 'Improvise', area: 4, text: 'Making up a melody as you go, using the notes of a scale that fits the chords. A solo is an improvised or written melody over the band.' },

  // Time
  { id: 'beat', term: 'Beat', area: 5, text: 'The steady pulse you tap your foot to. Each metronome click is one beat.' },
  { id: 'bar', term: 'Bar', area: 5, text: 'A group of beats, usually four. The first beat of each bar has a higher click and a gold light. Also called a measure.' },
  { id: 'bpm', term: 'BPM and tempo', area: 5, text: 'Tempo is how fast the music goes. It is measured in beats per minute. 60 BPM is one click a second.' },
  { id: 'metronome', term: 'Metronome', area: 5, text: 'A steady click at a set tempo. Practising with one is the quickest way to learn to play in time.' },
  { id: 'timesig', term: 'Time signature', area: 5, text: 'How many beats are in a bar. 4/4 is four beats and is by far the most common. 3/4 is three, like a waltz.' },
  { id: 'perclick', term: 'Between the clicks', area: 5, text: 'Drills here are always one note on every click. Strumming, solo phrases and some songs also have notes halfway between two clicks, counted "1 and 2 and".' },
  { id: 'notelength', term: 'Quarter and eighth notes', area: 5, text: 'In 4/4 a quarter note lasts one beat, an eighth note half a beat (two per click) and a sixteenth a quarter of a beat (four per click).' },
  { id: 'triplet', term: 'Triplet', area: 5, text: 'Three even notes in the space of one beat. Count "1 and a, 2 and a". Shuffle and blues rhythms are built on it.' },
  { id: 'rest', term: 'Rest', area: 5, text: 'A beat where you play nothing. The silence is part of the rhythm, so keep counting through it.' },
  { id: 'countin', term: 'Count In', area: 5, text: 'Clicks before the exercise starts, so you can get your hands ready and feel the speed.' },
  { id: 'strum', term: 'Down and up strokes', area: 5, text: 'Strumming toward the floor is a downstroke, back toward you is an upstroke. Downs land on the numbers, ups land on the "and".' },
  { id: 'clean', term: 'Clean', area: 5, text: 'Every note rang clearly, in time, with no fumbles. Only raise the tempo once it is clean.' },

  // Technique
  { id: 'hands', term: 'Fretting and picking hand', area: 6, text: 'The fretting hand presses the strings on the neck. The picking hand strikes them over the body. For a right-handed player that is left and right.' },
  { id: 'picking', term: 'Alternate picking', area: 6, text: 'Picking down, up, down, up without breaking the pattern, even when you change strings.' },
  { id: 'fingerstyle', term: 'Fingerpicking', area: 6, text: 'Plucking the strings with thumb and fingers in place of a pick. The thumb usually takes the three thick strings.' },
  { id: 'hammer', term: 'Hammer-On', area: 6, text: 'Pick one note, then sound a higher one on the same string by tapping a finger down hard. Written "h" in tab.' },
  { id: 'pulloff', term: 'Pull-Off', area: 6, text: 'The reverse of a hammer-on: pick a note, then flick that finger off sideways to sound a lower note already held. Written "p".' },
  { id: 'slide', term: 'Slide', area: 6, text: 'Pick a note, then keep pressing while you move the finger along the string to another fret. Written "/" or "\\".' },
  { id: 'bend', term: 'Bend', area: 6, text: 'Pushing a string sideways across the fret to raise its note. A full bend goes up two frets worth. Written "b".' },
  { id: 'release', term: 'Release', area: 6, text: 'Letting a bent string come back down to its own note while it still rings. Written "r", after the "b".' },
  { id: 'doublestop', term: 'Double stop', area: 6, text: 'Two notes played at the same time, often with one finger flat across two strings.' },
  { id: 'tapping', term: 'Tapping', area: 6, text: 'Hammering a fret with a finger of your picking hand, then flicking it off so the string keeps sounding. Written "t".' },
  { id: 'vibrato', term: 'Vibrato', area: 6, text: 'A small, repeated wobble of a held note, made by rocking the string. It makes long notes sing.' },
  { id: 'palmmute', term: 'Palm mute', area: 6, text: 'Resting the side of the picking hand on the strings right at the bridge, for a short, chunky sound. Written "P.M.".' },
  { id: 'legato', term: 'Legato', area: 6, text: 'Smooth playing where notes run into each other, mostly with hammer-ons, pull-offs and slides and very little picking.' },
  { id: 'riff', term: 'Riff and lick', area: 6, text: 'A riff is a short repeated phrase a song is built on. A lick is a short lead phrase you can drop into a solo.' },
  { id: 'harmonic', term: 'Harmonic', area: 6, text: 'A bell-like note made by touching a string lightly, right over fret 12, 7 or 5, without pressing it down.' },
];

// One line per tool: what it is and why you are doing it.
export const WHAT = {
  exercise: 'A warm-up from your instructor\u2019s exercise sheet. It is a finger workout, not a piece of music: it builds clean, even notes and gets both hands working together.',
  'c-major-scale': 'The C major scale in one position, up and down in time. It trains your fingers to know where the seven notes of the key are.',
  'a-major-scale': 'The A major scale in one position, up and down in time. Same idea as C major, in a different key and place on the neck.',
  'picking-triplets': 'A finger and picking workout, not a piece of music. It builds the left and right hand working together across two strings.',
  'shape-changes': 'One chord played in five places on the neck, changing in time. It teaches you to move between the shapes without stopping.',
  'chord-changes': 'Count how many times you can switch cleanly between two chords in a minute. Fast, clean changes are what make songs playable.',
  'caged-open': 'The five open chords you know are also five movable shapes. This is where each shape gets its name.',
  'caged-slide': 'One chord played with each of the five shapes in turn, walking up the neck. It shows the full shape and the part of it most players really use.',
  'caged-all': 'Every shape of one chord on the neck at once, so you can see how they link together.',
  'scale-chord': 'One scale position with its chord shape inside it. Seeing the two together is how you know which scale goes with which chord.',
  'chord-finder': 'Look up any chord and see the usual ways to play it, as chord diagrams.',
  'backing-tracks': 'Real band recordings in the key you pick, to improvise over with a scale. This is where the scale positions turn into music.',
  'scale-all': 'One scale played in every position of the key, low to high, each ending on its own chord.',
  'keys-chords': 'Every key has seven notes and seven chords that sound good together. This shows which chords belong to a key and why.',
  'chord-progressions': 'Chords in a set order, one per bar, changing with the click. This is how most songs are built.',
  'power-chords': 'Rock chords made with two or three fingers that move anywhere. One shape and the note under your first finger names the chord.',
  strumming: 'Patterns of down and up strokes over a steady count. Your hand keeps moving like a pendulum and only sometimes hits the strings.',
  'scale-positions': 'Any scale in any key, one position at a time. Learn one small area well before moving to the next.',
  'neck-notes': 'The name of the note at each fret. Knowing the notes on the two thick strings lets you find any chord or scale.',
  'solo-targets': 'A backing track: chords in any key, strummed in time, for you to improvise over with a scale. The ringed notes belong to the chord playing now, so they are the safe ones to land on.',
  tune: 'A well-known melody in the key of C, one note at a time, with its chords underneath. It puts the C major scale to work as real music.',
  'pentatonic-shapes': 'One of the five pentatonic shapes, up and down in time. Together the five cover the whole neck, so knowing them means you can solo anywhere.',
  'solo-lessons': 'A short phrase written for this app, the step between drills and real solos. It has long notes, quick notes and gaps, and shows which finger and which pick stroke to use.',
  tuner: 'Get each string to the right note before you play.',
};

// Which words to explain inside each tool.
const WORDS = {
  exercise: ['tab', 'fret', 'position', 'picking', 'pentatonic', 'majorscale', 'arpeggio', 'bpm', 'clean'],
  'c-major-scale': ['majorscale', 'root', 'position', 'picking', 'bpm', 'clean'],
  'a-major-scale': ['majorscale', 'root', 'position', 'picking', 'bpm', 'clean'],
  'picking-triplets': ['picking', 'fret', 'bpm', 'clean'],
  'shape-changes': ['caged', 'shape', 'root', 'third', 'fifth', 'bar', 'clean'],
  'chord-changes': ['chord', 'barre', 'clean'],
  'caged-open': ['caged', 'shape', 'root', 'third', 'fifth'],
  'caged-slide': ['caged', 'shape', 'root', 'third', 'fifth', 'majmin', 'barre', 'triad', 'inversion'],
  'caged-all': ['caged', 'shape', 'root', 'third', 'fifth', 'majmin'],
  'scale-chord': ['scale', 'chord', 'position', 'shape', 'root', 'third', 'fifth', 'pentatonic', 'relminor'],
  'chord-finder': ['chordbox', 'openchord', 'barre', 'root', 'third', 'seventh', 'sus', 'power', 'fingers'],
  'backing-tracks': ['improvise', 'key', 'scale', 'pentatonic', 'blues', 'majmin', 'bpm', 'progression'],
  'scale-all': ['scale', 'key', 'pentatonic', 'relminor', 'position', 'root', 'interval'],
  'keys-chords': ['key', 'majorscale', 'chord', 'roman', 'majmin', 'relminor'],
  'chord-progressions': ['progression', 'roman', 'key', 'bar', 'shape', 'power'],
  'power-chords': ['power', 'root', 'fifth', 'octave', 'roman'],
  strumming: ['strum', 'beat', 'bar', 'perclick', 'bpm'],
  'scale-positions': ['scale', 'key', 'pentatonic', 'relminor', 'position', 'root', 'interval'],
  'neck-notes': ['fret', 'strings', 'sharp', 'octave'],
  'solo-targets': ['target', 'scale', 'pentatonic', 'progression', 'roman', 'position'],
  'pentatonic-shapes': ['pentatonic', 'shape', 'root', 'position', 'majmin', 'relminor', 'fingers', 'bpm', 'clean'],
  'solo-lessons': ['tab', 'position', 'fingers', 'pentatonic', 'picking', 'perclick', 'rest', 'bpm'],
  'solo-lessons-2': ['tab', 'fingers', 'hammer', 'pulloff', 'slide', 'bend', 'legato', 'perclick', 'rest'],
  'solo-lessons-3': ['tab', 'fingers', 'hammer', 'pulloff', 'bend', 'release', 'vibrato', 'doublestop', 'rest'],
  'solo-lessons-4': ['tab', 'fingers', 'blues', 'hammer', 'pulloff', 'bend', 'release', 'vibrato', 'rest'],
  'solo-lessons-5': ['tab', 'fingers', 'hammer', 'pulloff', 'slide', 'bend', 'release', 'vibrato', 'rest'],
  'solo-lessons-6': ['tab', 'fingers', 'blues', 'hammer', 'pulloff', 'slide', 'bend', 'vibrato', 'doublestop'],
  'solo-lessons-7': ['tab', 'fingers', 'target', 'scale', 'progression', 'bend', 'vibrato', 'pulloff', 'rest'],
  'solo-lessons-8': ['tab', 'fingers', 'triplet', 'tapping', 'hammer', 'pulloff', 'vibrato', 'scale', 'rest'],
  tuner: ['strings', 'sharp'],
  song: ['tab', 'bar', 'bpm', 'clean'],
  tune: ['key', 'majorscale', 'chord', 'bar', 'beat', 'perclick', 'bpm', 'clean'],
};

const family = id => (id && id.startsWith('song:') ? 'song' : id && id.startsWith('tune-') ? 'tune' : id && id.startsWith('ex-') ? 'exercise' : id && id.startsWith('pent-') ? 'pentatonic-shapes' : id && id.startsWith('lick-') ? 'solo-lessons' : id);
export const whatFor = id => WHAT[family(id)] || '';
// The solo phrases that use hammer-ons and the like explain those words.
const LEAD = new Set(['lick-hammer-ons', 'lick-pull-offs', 'lick-slides', 'lick-bends', 'lick-second-solo', 'lick-up-the-neck', 'lick-shred-starter']);
const LEAD_2 = new Set(['lick-vibrato', 'lick-bend-release', 'lick-two-notes', 'lick-third-solo', 'lick-high-bends']);
export const wordsFor = id => (WORDS[id === 'lick-metal-storm' ? 'solo-lessons-8' : id === 'lick-power-ballad' ? 'solo-lessons-7' : id === 'lick-top-of-the-neck' ? 'solo-lessons-6' : id === 'lick-face-melter' ? 'solo-lessons-5' : id === 'lick-slow-blues' ? 'solo-lessons-4' : LEAD_2.has(id) ? 'solo-lessons-3' : LEAD.has(id) ? 'solo-lessons-2' : family(id)] || []).map(w => TERMS.find(t => t.id === w)).filter(Boolean);
