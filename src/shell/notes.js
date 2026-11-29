// Lesson notes: one dated entry per lesson. Saved as you type.

import { data, deleteNote, saveNote } from '../core/store.js';
import { esc, toast } from '../ui/dom.js';
import { fmtDate } from './home.js';

const today = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };

export function notes(root) {
  let current = data.notes[0] || null;
  let confirmDelete = false;

  function drawList() {
    root.querySelector('#list').innerHTML = data.notes.length
      ? data.notes.map(n => `<li><button type="button" data-id="${esc(n.id)}" class="${current && n.id === current.id ? 'on' : ''}"><b>${fmtDate(n.date)}</b><span>${esc(n.text.split('\n')[0].slice(0, 60)) || 'Empty'}</span></button></li>`).join('')
      : '<li class="empty">No lessons written up yet.</li>';
  }

  function drawEditor() {
    confirmDelete = false;
    root.querySelector('#editor').innerHTML = current
      ? `<div class="editor-top"><label>Lesson date <input type="date" id="date" value="${esc(current.date)}"></label><button type="button" class="ghost" data-act="del">Delete entry</button></div>
         <textarea id="text" placeholder="What did you work on? What did your instructor say to fix? What should you practise before next time?">${esc(current.text)}</textarea>`
      : '<p class="empty">Press New lesson to write up your first one.</p>';
  }

  root.innerHTML = `
  <div class="notes">
    <header class="bar">
      <a class="navlink" href="#/">Home</a>
      <h1>Lesson notes</h1>
      <span class="spacer"></span>
      <button type="button" class="navlink strong" data-act="new">New lesson</button>
    </header>
    <ol class="notelist" id="list"></ol>
    <section class="editor" id="editor"></section>
  </div>`;

  root.onclick = e => {
    const t = e.target.closest('[data-id],[data-act]');
    if (!t) return;
    if (t.dataset.id) { current = data.notes.find(n => n.id === t.dataset.id); drawList(); drawEditor(); }
    else if (t.dataset.act === 'new') { current = saveNote({ date: today(), text: '' }); drawList(); drawEditor(); root.querySelector('#text').focus(); }
    else if (t.dataset.act === 'del') {
      if (!confirmDelete) { confirmDelete = true; t.textContent = 'Tap again to delete'; return; }
      deleteNote(current.id); current = data.notes[0] || null; toast('Entry deleted.'); drawList(); drawEditor();
    }
  };
  root.oninput = e => {
    if (!current) return;
    if (e.target.id === 'text') current = saveNote({ ...current, text: e.target.value });
    if (e.target.id === 'date' && e.target.value) current = saveNote({ ...current, date: e.target.value });
    drawList();
  };

  drawList();
  drawEditor();
  return () => { root.onclick = null; root.oninput = null; };
}
