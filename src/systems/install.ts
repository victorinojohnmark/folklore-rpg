interface InstallEvent extends Event {
  prompt(): Promise<unknown>;
}

const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
/** True when the game was opened from its own icon. */
export const isInstalled = () => ['fullscreen', 'standalone'].some((mode) => window.matchMedia(`(display-mode: ${mode})`).matches) || (navigator as { standalone?: boolean }).standalone === true;

/** Shows the button only where the game can be installed. iPhones have no prompt, so we explain the steps. */
export function offerInstall(button: HTMLElement) {
  let ask: InstallEvent | null = null;
  button.hidden = isInstalled() || !isApple();
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    ask = event as InstallEvent;
    button.hidden = false;
  });
  window.addEventListener('appinstalled', () => { button.hidden = true; });
  button.addEventListener('click', async () => {
    if (!ask) return window.alert('To install: tap the Share button of your browser, then "Add to Home Screen".');
    await ask.prompt();
    ask = null; // a prompt works only once
    button.hidden = true;
  });
}

/** Saves the game on the device, for a fast start and for playing without internet. */
export function keepOffline() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => { /* the game still works online */ });
}
