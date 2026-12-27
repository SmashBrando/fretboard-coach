// The warm-up exercises from the instructor's "Exercise Tabs" sheet, plus two handwritten
// ones. Each one is a run of single notes, played one per click. Most are kept as the tab
// the instructor wrote (high e string on top). Where the sheet says "continue the pattern",
// the rest of the pattern is worked out here.
//
// exerciseSteps(ex) gives [{ s, f, shift }]: s is the string (0 = low E, 5 = high e), f the fret.
// shift is true where the sheet has a star: the hand moves along the neck to reach that note.
// In the Bumblebees every note also has hand: [lowest fret, highest fret], the four frets the
// hand is over (the row headings, so noOrder drops the choice to number the notes), and slide ('up' or 'down') marks the first note after the hand slides one fret.

import { parseTab } from './texttab.js';

const run = (s, frets) => frets.map(f => ({ s, f }));
const range = (a, b) => Array.from({ length: Math.abs(b - a) + 1 }, (_, i) => (a < b ? a + i : a - i));

// One finger per fret, 1 2 3 4 on each string from the thickest up, then back down.
const vertical = () => [
  ...[0, 1, 2, 3, 4, 5].flatMap(s => run(s, [1, 2, 3, 4])),
  ...run(5, [3, 2, 1]),
  ...[4, 3, 2, 1, 0].flatMap(s => run(s, [4, 3, 2, 1])),
];
// Along one string from fret 1 to 12, back down the next string, and so on across all six.
const horizontal = () => [0, 1, 2, 3, 4, 5].flatMap(s => run(s, s % 2 ? range(12, 1) : range(1, 12)));
// A four-fret pattern on the D string that moves one fret along the neck each time round.
const BEE = [0, 1, 0, 1, 2, 1, 0, 1, 2, 3, 2, 1, 0, 1, 2, 3];
const beeSet = (frets, slide) => {
  const hand = [Math.min(...frets), Math.max(...frets)];
  return run(2, frets).map((n, i) => ({ ...n, hand, ...(slide && i === 0 ? { slide } : {}) }));
};
const beeUp = () => range(1, 9).flatMap((p, k) => beeSet(BEE.map(o => p + o), k > 0 && 'up'));
const beeDown = () => range(12, 4).flatMap((p, k) => beeSet(BEE.map(o => p - o), k > 0 && 'down'));
// One arpeggio up and down a single string, then the same frets on each string below it.
// The sheet stars the 12 on the way up and the 9 on the way down.
const arpeggios = () => [5, 4, 3, 2, 1, 0].flatMap(s => run(s, [5, 9, 12, 17, 12, 9, 5, 9, 12, 17, 12, 9, 5]).map((n, i) => ({ ...n, shift: [2, 5, 8, 11].includes(i) })));

const SILENT = `
D|---------------------------------|
A|---------------------------------|
E|---------------------------------|`;

export const EXERCISES = [
  { id: 'chromatic-vertical', title: 'Chromatic Vertical', blurb: 'Frets 1 to 4 on every string', notes: vertical,
    about: 'Frets 1, 2, 3, 4 on each string, one finger per fret, up through the strings and back down. The sheet says to continue the pattern: when it is easy here, move the whole thing up one fret.' },
  { id: 'chromatic-horizontal', title: 'Chromatic Horizontal', blurb: 'Along each string, fret 1 to 12', notes: horizontal,
    about: 'Every fret from 1 to 12 along the low E string, back down the A string, up the D string, and so on across all six strings.' },
  { id: 'segovia-c-major', title: 'Segovia C Major Scale', blurb: 'C major over two octaves', about: 'The C major scale over two octaves, up and back. Your hand shifts up the neck on the G string, and back down on the way home, where the sheet has a star.', tab: `
E|-------------------------5-7-8-7-5--------------------------|
B|-------------------5-6-8-----------8-6-5--------------------|
G|-----------2-4-*5-7----------------------7-5-*4-2-----------|
D|-----2-3-5----------------------------------------5-3-2-----|
A|-3-5----------------------------------------------------5-3-|
E|------------------------------------------------------------|` },
  { id: 'pentatonic-1', title: 'Pentatonic 1 (G Shape)', blurb: 'Frets 5 to 8', about: 'The first pentatonic position, up and back down.', tab: `
E|------------------------5-8-5--------------------------------|
B|--------------------5-8-------8-5----------------------------|
G|----------------5-7----------------7-5-----------------------|
D|------------5-7------------------------7-5-------------------|
A|--------5-7--------------------------------7-5---------------|
E|----5-8----------------------------------------8--5----------|` },
  { id: 'pentatonic-2', title: 'Pentatonic 2', blurb: 'Frets 7 to 10', about: 'The second pentatonic position, up and back down.', tab: `
E|-----------------------------8-10-8---------------------------|
B|------------------------8-10--------10-8----------------------|
G|-------------------7-9-------------------9-7------------------|
D|--------------7-10---------------------------10-7-------------|
A|---------7-10-------------------------------------10-7--------|
E|----8-10-----------------------------------------------10-8---|` },
  { id: 'pentatonic-3', title: 'Pentatonic 3', blurb: 'Frets 9 to 13', about: 'The third pentatonic position, up and back down.', tab: `
E|------------------------------10-12-10-------------------------------|
B|------------------------10-13----------13-10-------------------------|
G|-------------------9-12----------------------12-9--------------------|
D|-------------10-12--------------------------------12-10--------------|
A|-------10-12--------------------------------------------12-10--------|
E|-10-12--------------------------------------------------------12-10--|` },
  { id: 'pentatonic-4', title: 'Pentatonic 4', blurb: 'Frets 12 to 15', about: 'The fourth pentatonic position, up and back down.', tab: `
E|-------------------------------12-15-12------------------------------|
B|-------------------------13-15---------15-13-------------------------|
G|-------------------12-14---------------------14-12-------------------|
D|-------------12-14---------------------------------14-12-------------|
A|-------12-15---------------------------------------------15-12-------|
E|-12-15---------------------------------------------------------15-12-|` },
  { id: 'pentatonic-5', title: 'Pentatonic 5', blurb: 'Frets 14 to 17', about: 'The fifth pentatonic position, up and back down.', tab: `
E|-------------------------------15-17-15-------------------------------|
B|-------------------------15-17----------17-15-------------------------|
G|-------------------14-17----------------------17-14-------------------|
D|-------------14-17----------------------------------17-14-------------|
A|-------15-17----------------------------------------------17-15-------|
E|-15-17----------------------------------------------------------17-15-|` },
  { id: 'odair-b-e', title: 'Odair’s Favorite B and E', blurb: 'Skipping between two strings', about: 'Frets 1 to 4 on the B string, each answered by a note on the high e string. It trains the pick to cross strings.', tab: `
E|---4---1---2---3---4---1---2---3-|
B|-1---2---3---4---1---2---3---4---|
G|---------------------------------|${SILENT}` },
  { id: 'odair-g-e', title: 'Odair’s Favorite G and E', blurb: 'Skipping over a string', about: 'The same idea on the G string and the high e string, so the pick has to jump over the B string.', tab: `
E|---4---1---2---3---4---1---2---3-|
B|---------------------------------|
G|-1---2---3---4---1---2---3---4---|${SILENT}` },
  { id: 'bumblebee-up', title: 'Bumblebee Ascending', blurb: 'A pattern that climbs the D string', notes: beeUp, footnote: 'Continue up to the 12th fret', tabOnly: true, perRow: BEE.length, noOrder: true,
    about: 'A winding four-fret pattern on the D string, one finger per fret. Each row is one hand position. At the end of a row, slide your hand up one fret.' },
  { id: 'bumblebee-down', title: 'Bumblebee Descending', blurb: 'The same pattern coming down', notes: beeDown, footnote: 'Continue down to the 1st fret', tabOnly: true, perRow: BEE.length, noOrder: true,
    about: 'The Bumblebee pattern backwards from fret 12, one finger per fret. Each row is one hand position. At the end of a row, slide your hand down one fret.' },
  { id: 'three-per-string', title: '3 Notes per String Major Scale', blurb: 'Three notes on every string', about: 'A major scale played three notes on each string, up and back down. It stretches the hand wider than one position.', tab: `
E|-------------------------------5-7-8-7-5------------------------------|
B|-------------------------5-7-8-----------8-7-5------------------------|
G|-------------------4-5-7-----------------------7-5-4------------------|
D|-------------4-5-7-----------------------------------7-5-4------------|
A|-------3-5-7-----------------------------------------------7-5-3------|
E|-3-5-7----------------------------------------------------------7-5-3-|` },
  { id: 'string-arpeggios', title: 'Single String Arpeggios', blurb: 'Big jumps along one string', notes: arpeggios,
    about: 'Frets 5, 9, 12 and 17 up and down the high e string, then the same on every other string. Your hand shifts where the sheet has a star: at 12 going up and at 9 coming down.' },
  // These two are from a handwritten sheet (December 2026). The sheet only writes the way up;
  // `down` plays the same notes back down. Groups of three play the top note twice, so every
  // group still has three notes. Shown as tab only: most notes come round several times, which
  // was messy on the neck.
  { id: 'pentatonic-threes', title: 'Pentatonic Groups of 3', down: true, topTwice: true, group: 3, tabOnly: true, blurb: 'Three up, step back, repeat', about: 'The first pentatonic position in groups of three. Play three notes, then start the next three from the second note of the last group. Up to the top, then the same way back down.', tab: `
E|-------------------------------------------------------------5----5-8--|
B|-----------------------------------------------5----5-8--5-8----8------|
G|---------------------------------5----5-7--5-7----7--------------------|
D|-------------------5----5-7--5-7----7----------------------------------|
A|-----5----5-7--5-7----7------------------------------------------------|
E|-5-8----8--------------------------------------------------------------|` },
  { id: 'string-skipping', title: 'String Skipping', down: true, tabOnly: true, blurb: 'Jumping over strings', about: 'The first pentatonic position, jumping between a low note and a higher one so the pick has to pass over one or two strings each time. Up to the top, then back down.', tab: `
E|-----------------------5---8-|
B|---------------5---8---------|
G|-------5---7-------------5---|
D|---7-------------5---7-------|
A|---------5---7---------------|
E|-5---8-----------------------|` },
];

const fromTab = tab => parseTab(tab).steps.map(({ notes: [n] }) => ({ s: n.s, f: n.f, shift: !!n.star }));
const upAndDown = (up, topTwice) => [...up, ...up.slice(0, topTwice ? up.length : -1).reverse()];

const cache = new Map();
export function exerciseSteps(ex) {
  if (!cache.has(ex.id)) {
    const steps = ex.notes ? ex.notes() : fromTab(ex.tab);
    cache.set(ex.id, ex.down ? upAndDown(steps, ex.topTwice) : steps);
  }
  return cache.get(ex.id);
}
