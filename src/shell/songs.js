// Adding songs to the library. Files stay on this device (IndexedDB).

import { saveSong } from '../core/store.js';
import { parseTab } from '../core/texttab.js';
import { toast } from '../ui/dom.js';

const GP = /\.(gp|gp3|gp4|gp5|gpx|gp7)$/i;
const nameOf = file => file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Untitled song';

export async function addSongFromFile(file) {
  try {
    if (GP.test(file.name)) {
      return saveSong({ title: nameOf(file), artist: '', format: 'gp', bytes: await file.arrayBuffer(), fileName: file.name });
    }
    return addSongFromText(nameOf(file), await file.text());
  } catch (err) {
    console.error(err);
    toast('That file could not be read.');
    return null;
  }
}

export function addSongFromText(title, text) {
  if (!parseTab(text).steps.length) {
    toast('No tab found in that text. A tab needs six lines of dashes and fret numbers.');
    return null;
  }
  return saveSong({ title: (title || '').trim() || 'Untitled song', artist: '', format: 'text', text });
}
