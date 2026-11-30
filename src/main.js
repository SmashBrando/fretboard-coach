// App start and routing.
//   #/  or  #/g/<group>   home, showing one group of tools
//   #/tool/<id>           practice stage for one tool
//   #/song/<id>           one song from the library
//   #/history/<id>        log and chart for one tool or song
//   #/notes               lesson notes
//   #/metronome           the metronome
//   #/words               what the music words mean

import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/instrument-sans';
import './styles.css';

import { stayAwake } from './core/awake.js';
import { loadData } from './core/store.js';
import { history } from './shell/history.js';
import { home } from './shell/home.js';
import { metronome } from './shell/metronome.js';
import { notes } from './shell/notes.js';
import { song } from './shell/song.js';
import { stage } from './shell/stage.js';
import { words } from './shell/words.js';
import { toolById } from './tools/index.js';

const root = document.getElementById('app');
let leave = null;

function route() {
  if (leave) leave();
  leave = null;
  root.onclick = root.onchange = root.oninput = null;
  const [, screen, rawId] = location.hash.split('/');
  const id = rawId ? decodeURIComponent(rawId) : '';
  const tool = screen === 'tool' ? toolById(id) : null;
  if (tool) leave = stage(root, tool);
  else if (screen === 'song') leave = song(root, id);
  else if (screen === 'history') leave = history(root, id);
  else if (screen === 'notes') leave = notes(root);
  else if (screen === 'metronome' || (screen === 'tool' && id === 'metronome')) leave = metronome(root);
  else if (screen === 'words') leave = words(root);
  else leave = home(root, screen === 'g' ? id : '');
}

stayAwake();
window.addEventListener('hashchange', route);
loadData().then(route);
