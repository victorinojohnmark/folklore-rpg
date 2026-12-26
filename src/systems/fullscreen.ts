import { isInstalled } from './install';

/** Set when the player turned full screen off with the button. */
const OFF = 'hiwaga-no-fullscreen';
const remember = (off: boolean) => { try { if (off) localStorage.setItem(OFF, '1'); else localStorage.removeItem(OFF); } catch { /* private mode */ } };
const turnedOff = () => { try { return localStorage.getItem(OFF) !== null; } catch { return false; } };

async function enter() {
  try {
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    await (screen.orientation as ScreenOrientation & { lock?: (way: string) => Promise<void> }).lock?.('landscape');
  } catch { /* not allowed here: the game still works */ }
}

/**
 * Phones play in full screen. The browser only allows that after a tap, and it stops when the phone sleeps,
 * so any tap brings it back. `button` turns it off and on. iPhones cannot do this in the browser.
 */
export function keepFullscreen(button: HTMLElement) {
  button.hidden = !document.fullscreenEnabled || isInstalled();
  if (!document.fullscreenEnabled) return;
  button.addEventListener('click', () => {
    const leave = !!document.fullscreenElement;
    remember(leave);
    if (leave) document.exitFullscreen().catch(() => { /* already out */ });
    else void enter();
  });
  if (!window.matchMedia('(pointer: coarse)').matches) return; // a laptop with a touch screen decides with the button
  window.addEventListener('pointerup', (event) => {
    if (event.pointerType !== 'touch' || document.fullscreenElement || button.contains(event.target as Node)) return;
    if (isInstalled() || !turnedOff()) void enter(); // the installed game has no button, so it is always full screen
  }, true);
}
