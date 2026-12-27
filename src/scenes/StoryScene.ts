import * as Phaser from 'phaser';
import { ENDING, OPENING, type Tale } from '../data/story';
import { audio } from '../systems/audio';
import { calm } from '../systems/calm';
import { InputController } from '../systems/InputController';
import { DETAIL, fixCamera, tapped } from '../systems/screen';
import { touch } from '../systems/touch';
import { GOLD, pieces, Sheet, WHITE, wrap } from '../ui/brush';
import { forgetPictures, loadPictures, preparePictures, type Part } from './storyPictures';

/** A press this soon after a new page does nothing, so nobody skips a page by accident. */
const LINE_MS = 550;
const LETTERS = 42; // in a second
const CANVAS = 'story-canvas';
/** Where the words are, in dots. */
const TALK = { x: 16, y: 418, w: 928, h: 110 };

/** Tells the opening or the ending with moving pictures and a few words. Space goes on. */
export class StoryScene extends Phaser.Scene {
  private controls!: InputController;
  private step = -1;
  private pages: Tale[] = [];
  private part: Part = 'ending';
  private pictures!: ReturnType<typeof preparePictures>;
  private canvas!: Phaser.Textures.CanvasTexture;
  private talk!: Sheet;
  private lines = '';
  private letters = 0;
  private readyAt = 0;
  private dark!: Phaser.GameObjects.Rectangle;
  private waiting = 0;
  /** True while the picture goes dark for the next one. */
  private turning = false;

  constructor() {
    super('Story');
  }

  init({ opening = false }: { opening?: boolean } = {}) {
    this.part = opening ? 'opening' : 'ending';
    this.pages = opening ? OPENING : ENDING;
  }

  preload() {
    loadPictures(this, this.part);
  }

  create() {
    const { part } = this, opening = part === 'opening';
    this.controls = new InputController(this);
    this.step = -1;
    this.waiting = 0;
    this.turning = false;
    fixCamera(this);
    if (this.textures.exists(CANVAS)) this.textures.remove(CANVAS);
    this.canvas = this.textures.createCanvas(CANVAS, 960, 540)!;
    this.pictures = preparePictures(this, part, this.canvas.getContext());
    this.add.image(0, 0, CANVAS).setOrigin(0).setScale(1 / DETAIL);
    this.dark = this.add.rectangle(0, 0, 480, 270, 0x05060f).setOrigin(0).setDepth(5);
    this.talk = new Sheet(this, 'story', TALK.x, TALK.y, TALK.w, TALK.h);
    this.talk.image.setDepth(6);
    if (opening) {
      const skip = new Sheet(this, 'story-skip', 760, 12, 190, 24);
      skip.image.setDepth(6);
      skip.paint('skip', (b) => b.text(touch.on ? 'Skip >' : 'Esc: skip', 186, 4, '#b8c4e4', { align: 'right' }));
    }
    this.cameras.main.fadeIn(900);
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      const { x, y } = tapped(pointer);
      touch.press(opening && x > 400 && y < 40 ? 'pause' : 'action');
    });
    this.events.once('shutdown', () => forgetPictures(this, part));
    audio.music(part, () => true);
    audio.ambience('');
    this.open(0);
  }

  update(time: number, delta: number) {
    if (this.part === 'opening' && this.controls.pausePressed()) return this.leave();
    if (this.controls.actionPressed() && time > this.readyAt && !this.turning) this.next();
    // Drawing takes time. Phones draw every second picture.
    this.waiting += Math.min(50, delta);
    if (!touch.on || this.waiting > 30) {
      this.pictures.draw(this.waiting);
      this.canvas.refresh();
      this.waiting = 0;
    }
    const before = this.letters, whole = this.lines.length;
    if (!this.turning) this.letters = calm() ? whole : Math.min(whole, before + (delta / 1000) * LETTERS);
    const done = this.letters >= whole, bob = done && !calm() ? Math.round(Math.sin(time / 200) * 2) : 0;
    this.write(this.lines.slice(0, Math.floor(this.letters)), done, bob);
  }

  private write(text: string, done: boolean, bob: number) {
    const { w, h } = TALK;
    this.talk.paint(JSON.stringify([text, done, bob]), (b) => {
      b.frame(0, 0, w, h);
      text.split('\n').forEach((line, i) => b.text(line, 30, 20 + i * 26, i && this.step === this.pages.length ? GOLD : WHITE));
      if (!done) return;
      const { c } = b;
      c.save(); c.translate(w - 34, h - 28 + bob); c.rotate(Math.PI / 2); b.put(pieces.point[0], 0, 0); c.restore();
    });
  }

  /** The first press shows all the words, the next one turns the page. */
  private next() {
    if (this.letters < this.lines.length) {
      this.letters = this.lines.length;
      return;
    }
    const { step, pages } = this, to = step + 1;
    if (step === pages.length || (this.part === 'opening' && to === pages.length)) return this.leave();
    if (pages[to]?.picture === pages[step]?.picture) return this.open(to);
    this.turning = true;
    this.tweens.add({ targets: this.dark, alpha: 1, duration: 450, onComplete: () => this.open(to) });
  }

  private open(to: number) {
    const { pages } = this, page = pages[to], fresh = !page || page.picture !== pages[this.step]?.picture;
    this.step = to;
    this.turning = false;
    this.readyAt = this.time.now + LINE_MS;
    this.letters = 0;
    this.lines = wrap(page?.page ?? touch.words('Thank you for playing!\nPress Space for the title.'), TALK.w - 60).join('\n');
    this.pictures.open(page?.picture ?? 'end', page ? pages.slice(0, to).filter((p) => p.picture === page.picture).length : 0);
    if (!fresh) return;
    this.dark.setAlpha(1);
    this.tweens.add({ targets: this.dark, alpha: 0, duration: 770 });
    if (page?.picture === 'fall') audio.sfx.crash();
  }

  private leave() {
    if (this.readyAt === Infinity) return; // already leaving
    this.readyAt = Infinity;
    this.cameras.main.fadeOut(700);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      if (this.part === 'ending') return this.scene.start('MainMenu');
      this.scene.launch('UI');
      this.scene.start('Exploration');
    });
  }
}
