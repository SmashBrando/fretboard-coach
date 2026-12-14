// App start and routing.
//   #/                    home
//   #/area/<name>        one area: its steps
//   #/tool/<id>           practice stage for one tool
//   #/song/<id>           one song from the library
//   #/terms               what the guitar terms mean

import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/instrument-sans';
import './styles.css';

import { stayAwake } from './core/awake.js';
import { loadData } from './core/store.js';
import { area, areaHref, home } from './shell/home.js';
import { song } from './shell/song.js';
import { stage } from './shell/stage.js';
import { openWidget, startWidgets, syncLaunchers } from './shell/widgets.js';
import { words } from './shell/words.js';
import { stepOf, toolById } from './tools/index.js';

const root = document.getElementById('app');
let leave = null;

function route() {
  if (leave) leave();
  leave = null;
  root.onclick = root.onchange = root.oninput = null;
  const [, screen, rawId] = location.hash.split('/');
  const id = rawId ? decodeURIComponent(rawId) : '';
  // The metronome and tuner are floating panels now. Their old addresses open the panel over home.
  const panel = screen === 'metronome' ? 'metronome' : screen === 'tool' && (id === 'metronome' || id === 'tuner') ? id : null;
  const tool = screen === 'tool' && !panel ? toolById(id) : null;
  if (tool) {
    // A tool that is a step of an area says so above its title and links to the step after it.
    const st = stepOf(tool);
    leave = stage(root, tool, st ? {
      back: areaHref(tool.group),
      kicker: st.unit ? `${tool.group}, ${st.n} of ${st.of}` : `${tool.group}, Step ${st.n} of ${st.of}`,
      extraLinks: st.next ? `<a class="navlink" href="#/tool/${encodeURIComponent(st.next.id)}">${st.unit ? 'Next' : 'Next step'}</a>` : '',
    } : {});
  }
  else if (screen === 'area') leave = area(root, id);
  else if (screen === 'song') leave = song(root, id);
  else if (screen === 'terms' || screen === 'words') leave = words(root);
  else leave = home(root);
  if (panel) { history.replaceState(null, '', '#/'); openWidget(panel); }
  syncLaunchers();
}

stayAwake();
startWidgets();
window.addEventListener('hashchange', route);
loadData().then(route);
