// The tempo number, which can be tapped and typed over. Used by the timed tools and the
// floating metronome. The screen it is on listens for its change event and reads typedTempo.

export const tempoInput = (attrs = '') => `<input ${attrs} class="tempo-in" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="3" autocomplete="off" enterkeyhint="done" aria-label="Type a tempo">`;

// The number typed, or null when it is not one. The caller keeps it between 30 and 240.
export const typedTempo = text => (/^\s*\d+\s*$/.test(text) ? +text : null);

// Show a tempo, but never over a number that is being typed.
export function showTempo(el, bpm) {
  if (el.dataset.typing) return;
  el.value = bpm;
  el.dataset.digits = String(bpm).length; // so the words beside it can sit close
}

// Tapping the number selects it, so typing replaces it. Enter, or a tap anywhere else, sets
// it. That happens before the tap itself does anything, so Start uses the new number.
export function watchTempo(el) {
  const away = e => { if (e.target !== el) el.blur(); };
  let was = '';
  el.addEventListener('focus', () => {
    was = el.value;
    el.dataset.typing = 'yes';
    requestAnimationFrame(() => el.select());
    document.addEventListener('pointerdown', away, true);
  });
  el.addEventListener('change', () => { delete el.dataset.typing; }); // runs before the screen's own listener
  el.addEventListener('blur', () => {
    delete el.dataset.typing;
    document.removeEventListener('pointerdown', away, true);
    window.scrollTo(0, 0); // an iPad may have moved the page to make room for its keyboard
  });
  el.addEventListener('keydown', e => {
    if (e.key === 'Escape') el.value = was;
    if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); el.blur(); }
  });
}
