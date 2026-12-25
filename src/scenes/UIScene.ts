import * as Phaser from 'phaser';
import { GOALS } from '../data/text';
import { WEAPONS } from '../data/weapons';
import { AMULET } from '../data/text';
import { audio } from '../systems/audio';
import { clockText } from '../systems/clock';
import { DialogueSession } from '../systems/DialogueSession';
import { hitsLeft } from '../systems/gear';
import { session } from '../systems/SaveManager';
import { addPanel, addText } from '../ui/text';
import { setView } from '../ui/view';

export interface MenuItem {
  label: string;
  /** Shown at the bottom while this row is selected. */
  about: string;
  icon?: number;
  run: () => void;
}
const MENU = { x: 70, y: 34, w: 340, row: 18 };
const BOX = { x: 8, y: 190, w: 464, h: 72 };

/** Drawn on top of the other scenes: hearts, goal, area name and dialogue. */
export class UIScene extends Phaser.Scene {
  private hearts: Phaser.GameObjects.Image[] = [];
  private coins!: Phaser.GameObjects.Text;
  private clock!: Phaser.GameObjects.Text;
  private weapon!: Phaser.GameObjects.Image;
  private amulet!: Phaser.GameObjects.Image;
  private wearBar!: Phaser.GameObjects.Graphics;
  private goal!: Phaser.GameObjects.Text;
  private banner!: Phaser.GameObjects.Text;
  private box!: Phaser.GameObjects.Container;
  private speaker!: Phaser.GameObjects.Text;
  private body!: Phaser.GameObjects.Text;
  private more!: Phaser.GameObjects.Text;
  private portrait!: Phaser.GameObjects.Image;
  private portraitFrame!: Phaser.GameObjects.Rectangle;
  private dialogue: DialogueSession | null = null;
  private onDone?: () => void;
  private menu: { title: string | (() => string); items: () => MenuItem[]; selected: number } | null = null;
  private menuParts!: Phaser.GameObjects.Container;

  constructor() {
    super('UI');
  }

  create() {
    setView(this);
    this.hearts = [];
    this.dialogue = null;
    this.menu = null;
    this.menuParts = this.add.container(0, 0);
    this.add.image(14, 30, 'items', 12);
    this.coins = addText(this, 25, 26, '').setStroke('#14141f', 4);
    this.clock = addText(this, 472, 24, '', '#c9d3ea').setOrigin(1, 0).setStroke('#14141f', 4);
    this.weapon = this.add.image(72, 30, 'items', 9);
    this.amulet = this.add.image(122, 30, 'items', 17);
    this.wearBar = this.add.graphics();
    this.goal = addText(this, 472, 8, '', '#f9dc5c').setOrigin(1, 0).setStroke('#14141f', 4);
    this.banner = addText(this, 240, 48, '', '#ffffff', 16).setOrigin(0.5).setStroke('#14141f', 6).setAlpha(0);

    this.portraitFrame = this.add.rectangle(BOX.x + 7, BOX.y + 7, 58, 58, 0xd9b566).setOrigin(0);
    this.portrait = this.add.image(BOX.x + 8, BOX.y + 8, 'portrait-nuno').setOrigin(0);
    this.speaker = addText(this, 0, BOX.y + 9, '', '#f9dc5c');
    this.body = addText(this, 0, BOX.y + 24, '');
    this.more = addText(this, BOX.x + BOX.w - 16, BOX.y + BOX.h - 14, 'v', '#f9dc5c');
    this.box = this.add.container(0, 0, [
      addPanel(this, BOX.x, BOX.y, BOX.w, BOX.h), this.portraitFrame, this.portrait, this.speaker, this.body, this.more,
    ]).setVisible(false);
    this.tweens.add({ targets: this.more, y: '+=2', duration: 300, yoyo: true, repeat: -1 });
  }

  update(_time: number, delta: number) {
    this.drawHearts();
    this.drawGear();
    this.goal.setText(session.state.pick(GOALS).text);
    if (!this.dialogue) return;
    this.dialogue.update(delta);
    this.body.setText(this.dialogue.text);
    this.more.setVisible(this.dialogue.pageDone);
  }

  get talking() {
    return this.dialogue !== null;
  }

  /** Opens the dialogue box. `portrait` is a name from sprites/portraits. */
  say(name: string, pages: string[], { portrait, onDone }: { portrait?: string; onDone?: () => void } = {}) {
    const left = BOX.x + (portrait ? 76 : 12);
    this.portrait.setVisible(!!portrait);
    this.portraitFrame.setVisible(!!portrait);
    if (portrait) this.portrait.setTexture(`portrait-${portrait}`);
    this.speaker.setText(name).setX(left);
    this.body.setX(left).setWordWrapWidth(BOX.x + BOX.w - left - 14);
    // Wrap first, so words do not jump to the next line while being typed.
    this.dialogue = new DialogueSession(pages.map((page) => this.body.getWrappedText(page).join('\n')));
    this.body.setText('');
    this.onDone = onDone;
    this.box.setVisible(true);
  }

  /** Call when the player presses the action key during dialogue. */
  advance() {
    if (!this.dialogue) return;
    this.dialogue.advance();
    audio.sfx.blip();
    if (!this.dialogue.finished) return;
    this.dialogue = null;
    this.box.setVisible(false);
    this.onDone?.();
  }

  get menuOpen() {
    return this.menu !== null;
  }

  /** Opens a list. `items` is asked again after every choice, so the numbers stay correct. */
  openMenu(title: string | (() => string), items: () => MenuItem[]) {
    this.tweens.killTweensOf(this.banner);
    this.banner.setAlpha(0);
    this.menu = { title, items, selected: 0 };
    this.drawMenu();
  }
  closeMenu() {
    this.menu = null;
    this.menuParts.removeAll(true);
  }
  /** Call once per frame while the menu is open. */
  menuInput(move: number, choose: boolean, cancel: boolean) {
    if (!this.menu) return;
    if (cancel) return this.closeMenu();
    const items = this.menu.items();
    if (move && items.length) {
      this.menu.selected = (this.menu.selected + move + items.length) % items.length;
      audio.sfx.blip();
      this.drawMenu();
    }
    if (choose) {
      items[this.menu.selected]?.run();
      this.drawMenu();
    }
  }

  private drawMenu() {
    this.menuParts.removeAll(true);
    if (!this.menu) return;
    const items = this.menu.items();
    this.menu.selected = Math.max(0, Math.min(this.menu.selected, items.length - 1));
    const { x, y, w, row } = MENU;
    const h = 88 + Math.max(1, items.length) * row;
    const left = x + 12;
    const title = typeof this.menu.title === 'string' ? this.menu.title : this.menu.title();
    this.menuParts.add([addPanel(this, x, y, w, h), addText(this, left, y + 10, title, '#f9dc5c')]);
    items.forEach((item, i) => {
      const on = i === this.menu!.selected;
      const top = y + 28 + i * row;
      this.menuParts.add(addText(this, left, top + 4, on ? '>' : '', '#f9dc5c'));
      if (item.icon !== undefined) this.menuParts.add(this.add.image(left + 22, top + 8, 'items', item.icon));
      this.menuParts.add(addText(this, left + (item.icon === undefined ? 14 : 36), top + 4, item.label, on ? '#f9dc5c' : '#ffffff'));
    });
    const about = items[this.menu.selected]?.about ?? 'Nothing here yet.';
    this.menuParts.add(addText(this, left, y + h - 52, about, '#c9d3ea').setWordWrapWidth(w - 24));
  }

  showAreaName(title: string) {
    this.tweens.killTweensOf(this.banner);
    this.banner.setText(title).setAlpha(0);
    this.tweens.add({ targets: this.banner, alpha: 1, duration: 300, hold: 1500, yoyo: true });
  }

  private drawGear() {
    const { data } = session.state;
    const { icon, durability } = WEAPONS[data.weapon];
    this.coins.setText(String(data.coins));
    this.clock.setText(clockText(data.time));
    this.weapon.setFrame(icon);
    this.amulet.setVisible(session.state.has(AMULET));
    this.wearBar.clear();
    if (!durability) return;
    const part = hitsLeft(data, data.weapon) / durability;
    this.wearBar.fillStyle(0x14141f).fillRect(83, 28, 26, 5);
    this.wearBar.fillStyle(part > 0.25 ? 0x7dbb58 : 0xe8505b).fillRect(84, 29, Math.ceil(24 * part), 3);
  }

  private drawHearts() {
    const { hp, maxHp } = session.state.data;
    while (this.hearts.length < maxHp / 2) {
      this.hearts.push(this.add.image(14 + this.hearts.length * 14, 13, 'things', 8));
    }
    this.hearts.forEach((heart, i) => {
      heart.setVisible(i < maxHp / 2).setFrame(hp >= i * 2 + 2 ? 6 : hp === i * 2 + 1 ? 7 : 8);
    });
  }
}
