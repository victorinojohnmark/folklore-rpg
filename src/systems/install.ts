import fontUrl from '@fontsource/press-start-2p/files/press-start-2p-latin-400-normal.woff2?url';

interface InstallEvent extends Event {
  prompt(): Promise<unknown>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/** What a phone shows instead of the game. `none` means: just play. */
export type Gate = 'none' | 'prompt' | 'in-app' | 'apple' | 'wait' | 'menu';

/** How long we wait for the browser to offer an install, before we explain its menu. */
const WAIT_MS = 4000;
/** Browsers inside other apps. They cannot install anything. `; wv)` is any Android app that shows a web page. */
const IN_APP = /FBAN|FBAV|FB_IAB|Messenger|Instagram|musical_ly|Bytedance|TikTok|Twitter|Snapchat|Pinterest|LinkedInApp|MicroMessenger|Line\/|GSA\/|; wv\)/;

/** The install event of the browser, until we use it. It works only once, but the browser may send a new one. */
let ask: InstallEvent | null = null;

/** True when the game was opened from its own icon. */
export const isInstalled = () => ['fullscreen', 'standalone'].some((mode) => window.matchMedia(`(display-mode: ${mode})`).matches) || (navigator as { standalone?: boolean }).standalone === true;

/** `coarse`: a finger is the main input, so a laptop with a touch screen is not a phone. */
export function gateFor({ agent, installed, coarse, hasPrompt, waited }: { agent: string; installed: boolean; coarse: boolean; hasPrompt: boolean; waited: boolean }): Gate {
  if (installed || !coarse) return 'none';
  if (hasPrompt) return 'prompt';
  if (IN_APP.test(agent)) return 'in-app';
  // An iPad says it is a Mac, but a real Mac has no touch screen. Apps with a web page inside leave out "Safari".
  if (/iPhone|iPad|iPod|Macintosh/.test(agent)) return /Safari\//.test(agent) ? 'apple' : 'in-app';
  return waited ? 'menu' : 'wait';
}

function watchInstall(offered: () => void, installed: () => void) {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    ask = event as InstallEvent;
    offered();
  });
  window.addEventListener('appinstalled', () => {
    ask = null;
    installed();
  });
}

/** Opens the install question of the browser. True when the player says yes. */
async function askToInstall() {
  const event = ask;
  if (!event) return false;
  ask = null;
  await event.prompt();
  return (await event.userChoice).outcome === 'accepted';
}

/** Copies the address of the game. When that is not allowed, shows it, so the player can copy it by hand. */
async function copyLink(button: HTMLElement) {
  const link = location.origin + location.pathname;
  try {
    await navigator.clipboard.writeText(link);
    button.textContent = 'LINK COPIED';
  } catch {
    const text = document.createElement('p');
    text.className = 'link';
    text.textContent = link;
    button.replaceWith(text);
  }
}

/** On a phone, the player installs the game before playing. Everywhere else, the game starts right away. */
export function installFirst(root: HTMLElement, play: () => void) {
  const device = { agent: navigator.userAgent, installed: isInstalled(), coarse: window.matchMedia('(pointer: coarse)').matches };
  if (gateFor({ ...device, hasPrompt: false, waited: false }) === 'none') return play();

  const install = root.querySelector<HTMLButtonElement>('.go')!;
  const anyway = root.querySelector<HTMLElement>('.anyway')!;
  let [waited, refused, done] = [false, false, false];
  const show = () => {
    const gate = gateFor({ ...device, hasPrompt: ask !== null, waited });
    root.dataset.gate = done ? 'done' : gate;
    // A way out, only where the game may be impossible to install.
    anyway.hidden = done || refused || !['in-app', 'menu'].includes(gate);
  };
  const finish = () => {
    done = true;
    show();
  };

  watchInstall(show, finish);
  window.setTimeout(() => {
    waited = true;
    show();
  }, WAIT_MS);
  install.addEventListener('click', async () => {
    install.disabled = true; // one question at a time
    const yes = await askToInstall().catch(() => false);
    install.disabled = false;
    if (yes) return finish();
    waited = refused = true;
    show();
  });
  for (const button of root.querySelectorAll<HTMLElement>('.copy')) button.addEventListener('click', () => copyLink(button));
  anyway.addEventListener('click', () => {
    root.hidden = true;
    play();
  }, { once: true });

  // The game is not running, so nothing else loads its font.
  new FontFace('PressStart2P', `url(${fontUrl})`).load().then((font) => document.fonts.add(font)).catch(() => { /* another font is fine */ });
  show();
  root.hidden = false;
}

/** The button on the title screen, for touch screens that may play in the browser. */
export function offerInstall(button: HTMLElement) {
  const show = () => { button.hidden = !ask; };
  watchInstall(show, show);
  button.addEventListener('click', () => askToInstall().finally(show));
  show();
}

/** New versions of the game. The service worker (tools/sw.js) downloads them while the old one runs. */
export const updates = {
  /** A newer version is on the device. It starts after a reload. */
  ready: false,
  /** Asks the server for a newer version. Without internet nothing happens. */
  look() { /* until keepOffline() runs */ },
};

/** Saves the game on the device, for a fast start and for playing without internet. */
export function keepOffline() {
  if (!('serviceWorker' in navigator)) return;
  const worker = navigator.serviceWorker;
  // On the very first visit a worker takes over too, but that is the same version.
  if (worker.controller) worker.addEventListener('controllerchange', () => { updates.ready = true; });
  worker.register('./sw.js').then((registration) => {
    updates.look = () => void registration.update().catch(() => { /* no internet: next time */ });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) updates.look(); });
  }).catch(() => { /* the game still works online */ });
}
