// Keep the screen on for as long as the app is open and in front, so an iPad on a
// music stand never dims mid-practice. The browser drops the lock whenever the
// app goes to the background, so it is taken again each time the app comes back
// and on the next tap if it was lost for any other reason.

let lock = null;
let asking = false;

async function take() {
  if (lock || asking || document.hidden || !navigator.wakeLock) return;
  asking = true;
  try {
    lock = await navigator.wakeLock.request('screen');
    lock.addEventListener('release', () => { lock = null; });
  } catch { /* refused (low power mode, or an older iPad): the screen may dim, nothing else breaks */ }
  asking = false;
}

export function stayAwake() {
  take();
  document.addEventListener('visibilitychange', take);
  document.addEventListener('pointerdown', take, { passive: true });
  document.addEventListener('keydown', take, { passive: true });
}
