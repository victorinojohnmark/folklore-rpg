import { audio } from './audio';
import { isInstalled } from './install';
import type { Direction } from './movement';

export type TouchKey = 'action' | 'dodge' | 'bag' | 'map' | 'pause' | 'escape' | 'up' | 'down' | 'left' | 'right';
/** Which buttons make sense now. In `none`, the player taps the game itself. */
export type TouchMode = 'none' | 'title' | 'walk' | 'fight' | 'menu';

/** A tap that no scene reads in this time is forgotten, so it cannot do something later. */
const KEEP_MS = 250;
const STICK = { radius: 44, dead: 12 };

/** Eight ways, like the arrow keys. */
export function stickDirection(dx: number, dy: number): Direction {
  if (Math.hypot(dx, dy) < STICK.dead) return { x: 0, y: 0 };
  const eighth = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));
  return { x: Math.sign(Math.round(Math.cos(eighth * Math.PI / 4) * 10)) + 0, y: Math.sign(Math.round(Math.sin(eighth * Math.PI / 4) * 10)) + 0 };
}

/** Names the buttons on the screen instead of the keys. */
export const touchWords = (text: string) => text
  .replace(/\bPress B\b/g, 'Tap BAG').replace(/\b([Pp])ress SPACE\b/g, (_, p) => (p === 'P' ? 'Tap A' : 'tap A'))
  .replace(/\bPress Space\b/g, 'Tap').replace(/\bSPACE\b/g, 'A').replace(/\bSHIFT\b/g, 'B').replace(/\bTAB\b/g, 'MAP');

class Touch {
  /** True while the player uses a touch screen. A key press turns it off again. */
  on = false;
  direction: Direction = { x: 0, y: 0 };
  private readonly presses = new Map<TouchKey, number>();
  private mode: TouchMode = 'none';
  private root: HTMLElement | null = null;
  private letGo = () => {};

  press(key: TouchKey) {
    this.presses.set(key, performance.now());
  }
  /** True once per tap. */
  take(key: TouchKey) {
    const at = this.presses.get(key);
    this.presses.delete(key);
    return at !== undefined && performance.now() - at < KEEP_MS;
  }
  /** The right words for the keys or for the buttons. */
  words(text: string) {
    return this.on ? touchWords(text) : text;
  }

  setMode(mode: TouchMode) {
    if (mode === this.mode) return;
    this.mode = mode;
    if (mode !== 'walk' && mode !== 'fight') this.letGo();
    if (this.root) this.root.dataset.mode = mode;
  }

  /** Puts the controls on the page. They stay hidden until the player uses a touch screen. */
  mount(root: HTMLElement) {
    this.root = root;
    root.dataset.mode = this.mode;
    this.use(window.matchMedia('(pointer: coarse)').matches);
    window.addEventListener('pointerdown', (e) => e.pointerType === 'touch' && this.use(true), true);
    window.addEventListener('keydown', () => this.use(false));
    // Holding a finger down must not open a menu of the browser.
    window.addEventListener('contextmenu', (e) => this.on && e.preventDefault());

    this.mountStick(root.querySelector<HTMLElement>('.stick')!);
    for (const button of root.querySelectorAll<HTMLElement>('[data-key]')) {
      button.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.press(button.dataset.key as TouchKey);
        button.classList.add('down');
      });
      for (const end of ['pointerup', 'pointercancel', 'pointerleave']) button.addEventListener(end, () => button.classList.remove('down'));
    }

    const sound = root.querySelector<HTMLElement>('.sound')!;
    sound.addEventListener('click', () => audio.toggleMute());
    const full = root.querySelector<HTMLElement>('.full')!;
    full.hidden = !document.fullscreenEnabled || isInstalled(); // iPhones cannot do this
    full.addEventListener('click', async () => {
      try {
        if (document.fullscreenElement) return await document.exitFullscreen();
        await document.documentElement.requestFullscreen();
        await (screen.orientation as ScreenOrientation & { lock?: (way: string) => Promise<void> }).lock?.('landscape');
      } catch { /* not allowed here: the game still works */ }
    });
  }

  private use(on: boolean) {
    this.on = on;
    if (!on) this.letGo();
    if (this.root) this.root.hidden = !on;
  }

  private mountStick(stick: HTMLElement) {
    const knob = stick.querySelector<HTMLElement>('.knob')!;
    let finger: number | null = null;
    const move = (e: PointerEvent) => {
      if (e.pointerId !== finger) return;
      const box = stick.getBoundingClientRect();
      const [dx, dy] = [e.clientX - box.left - box.width / 2, e.clientY - box.top - box.height / 2];
      const pull = Math.min(1, STICK.radius / (Math.hypot(dx, dy) || 1));
      knob.style.transform = `translate(${dx * pull}px, ${dy * pull}px)`;
      this.direction = stickDirection(dx, dy);
    };
    this.letGo = () => {
      finger = null;
      knob.style.transform = '';
      this.direction = { x: 0, y: 0 };
    };
    const end = (e: PointerEvent) => e.pointerId === finger && this.letGo();
    stick.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (finger !== null) return;
      finger = e.pointerId;
      stick.setPointerCapture(e.pointerId); // the thumb may slide outside
      move(e);
    });
    stick.addEventListener('pointermove', move);
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) stick.addEventListener(name, end);
    window.addEventListener('blur', () => this.letGo());
  }
}

export const touch = new Touch();
