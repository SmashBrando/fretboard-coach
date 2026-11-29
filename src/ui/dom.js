// Small helpers for building screens from HTML strings.

// Escape text that came from the user (lesson notes, imported files).
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const seg = (key, options, cur) =>
  `<div class="seg" role="group">${options.map(([v, t]) => `<button type="button" data-set="${key}" data-v="${v}" aria-pressed="${String(cur) === String(v)}">${t}</button>`).join('')}</div>`;

export const select = (key, options, cur) =>
  `<select data-set="${key}">${options.map(([v, t]) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select>`;

export const toggle = (key, label, on) =>
  `<label class="toggle"><input type="checkbox" data-set="${key}" ${on ? 'checked' : ''}><span>${label}</span></label>`;

// Values in data attributes are strings. Turn "2" back into 2 and "true" into true.
export const parse = v => (v === 'true' ? true : v === 'false' ? false : v !== '' && !isNaN(v) ? +v : v);

let toastTimer;
export function toast(text) {
  let el = document.getElementById('toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.append(el); }
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}
