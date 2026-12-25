import * as Phaser from 'phaser';
import { GOALS } from '../data/text';
import { WEAPONS } from '../data/weapons';
import { AMULET } from '../data/text';
import { audio } from '../systems/audio';
import { timeLeft } from '../systems/clock';
import { DialogueSession } from '../systems/DialogueSession';
import { hitsLeft } from '../systems/gear';
import { session } from '../systems/SaveManager';
import { addPanel, addText, drawLabel, drawPanel } from '../ui/text';

export interface MenuItem {
  label: string;
  /** Shown at the bottom while this row is selected. */
  about: string;
  icon?: number;
  /** Small number in the corner of a bag slot. */
  count?: string;
  run: () => void;
}
const MENU = { x: 12, y: 66, w: 250, row: 18 };
const CARD = { x: 268, w: 200, h: 132 };
const GRID = { columns: 4, rows: 3, slot: 38 };
const BOX = { x: 8, y: 188, w: 464, h: 76 };

/** Drawn on top of the other scenes: hearts, goal, area name and dialogue. */
export class UIScene extends Phaser.Scene {
  private hearts: Phaser.GameObjects.Image[] = [];
  private coins!: Phaser.GameObjects.Text;
  private clock!: Phaser.GameObjects.Image;
  private weapon!: Phaser.GameObjects.Image;
  private amulet!: Phaser.GameObjects.Image;
  private wearBar!: Phaser.GameObjects.Graphics;
  private goal!: Phaser.GameObjects.Text;
  private labels!: Phaser.GameObjects.Graphics;
  private bannerLabel!: Phaser.GameObjects.Graphics;
  private banner!: Phaser.GameObjects.Text;
  private box!: Phaser.GameObjects.Container;
  private speaker!: Phaser.GameObjects.Text;
  private body!: Phaser.GameObjects.Text;
  private more!: Phaser.GameObjects.Text;
  private portrait!: Phaser.GameObjects.Image;
  private portraitFrame!: Phaser.GameObjects.Rectangle;
  private dialogue: DialogueSession | null = null;
  private onDone?: () => void;
  private menu: { title: string | (() => string); items: () => MenuItem[]; selected: number; grid: boolean } | null = null;
  private menuParts!: Phaser.GameObjects.Container;

  constructor() {
    super('UI');
  }

  create() {
    this.hearts = [];
    this.dialogue = null;
    this.menu = null;
    this.menuParts = this.add.container(0, 0);
    addPanel(this, 4, 6, 142, 36, { inner: false });
    this.add.image(7, 39, 'hud-head').setOrigin(0, 1);
    this.add.image(54, 31, 'items', 12);
    this.coins = addText(this, 64, 27, '');
    this.weapon = this.add.image(104, 31, 'items', 9);
    this.amulet = this.add.image(156, 24, 'items', 17);
    this.wearBar = this.add.graphics();
    this.labels = this.add.graphics();
    this.goal = addText(this, 466, 11, '', '#ffe08a').setOrigin(1, 0);
    this.clock = this.add.image(457, 42, 'clock');
    this.bannerLabel = this.add.graphics().setAlpha(0);
    this.banner = addText(this, 240, 66, '', '#ffffff', 16).setOrigin(0.5).setAlpha(0);

    this.portraitFrame = this.add.rectangle(BOX.x + 9, BOX.y + 9, 58, 58, 0x4c628f).setOrigin(0);
    this.portrait = this.add.image(BOX.x + 10, BOX.y + 10, 'portrait-nuno').setOrigin(0);
    this.speaker = addText(this, 0, BOX.y + 12, '', '#f9dc5c');
    this.body = addText(this, 0, BOX.y + 26, '');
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
    this.labels.clear();
    if (this.goal.text) drawLabel(this.labels, 459 - this.goal.width, 6, this.goal.width + 13, 17);
    drawLabel(this.labels, 442, 27, 30, 30);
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
    const left = BOX.x + (portrait ? 78 : 14);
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
  openMenu(title: string | (() => string), items: () => MenuItem[], { grid = false } = {}) {
    this.tweens.killTweensOf([this.banner, this.bannerLabel]);
    this.banner.setAlpha(0);
    this.bannerLabel.setAlpha(0);
    this.menu = { title, items, selected: 0, grid };
    this.drawMenu();
  }
  closeMenu() {
    this.menu = null;
    this.menuParts.removeAll(true);
  }
  /** Call once per frame while the menu is open. */
  menuInput(move: number, choose: boolean, cancel: boolean, side = 0) {
    if (!this.menu) return;
    if (cancel) return this.closeMenu();
    const items = this.menu.items();
    const step = this.menu.grid ? move * GRID.columns + side : move;
    if (step && items.length) {
      const next = this.menu.selected + step;
      if (!this.menu.grid) this.menu.selected = (next + items.length) % items.length;
      else if (next >= 0 && next < items.length) this.menu.selected = next;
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
    const { x, y, row } = MENU;
    const { grid } = this.menu;
    const slots = GRID.slot * GRID.columns;
    const w = grid ? slots + 16 : MENU.w;
    const h = grid ? GRID.slot * GRID.rows + 42 : 26 + Math.max(1, items.length) * row;
    const title = typeof this.menu.title === 'string' ? this.menu.title : this.menu.title();
    const g = this.add.graphics();
    this.menuParts.add([this.add.rectangle(0, 0, 480, 270, 0x080c18, 0.45).setOrigin(0), g]);
    drawPanel(g, x, y, w, h, { warm: grid, inner: false });
    const heading = addText(this, x + 14, y - 10, title);
    drawPanel(g, x + 4, y - 18, heading.width + 20, 24, { inner: false }); // the tab with the title
    this.menuParts.add(heading);
    if (grid) this.drawSlots(g, items, x + 8, y + 10);
    else items.forEach((item, i) => {
      const on = i === this.menu!.selected, top = y + 14 + i * row;
      if (on) g.fillStyle(0x33466e).fillRect(x + 6, top - 1, w - 12, row - 1);
      if (item.icon !== undefined) this.menuParts.add(this.add.image(x + 20, top + 7, 'items', item.icon));
      this.menuParts.add(addText(this, x + (item.icon === undefined ? 14 : 34), top + 4, item.label, on ? '#ffe08a' : '#ffffff'));
    });
    this.drawCard(g, items[this.menu.selected], grid ? x + w + 6 : CARD.x, y);
  }

  private drawSlots(g: Phaser.GameObjects.Graphics, items: MenuItem[], left: number, top: number) {
    const { columns, rows, slot } = GRID;
    for (let i = 0; i < columns * rows; i++) {
      const x = left + (i % columns) * slot + 1, y = top + Math.floor(i / columns) * slot;
      const on = i === this.menu!.selected && i < items.length;
      g.fillStyle(0x0b1020).fillRect(x, y, slot - 2, slot - 2);
      g.fillStyle(on ? 0xffe08a : 0x4c628f).fillRect(x + 1, y + 1, slot - 4, slot - 4);
      g.fillStyle(on ? 0x33466e : 0x22335a).fillRect(x + 2, y + 2, slot - 6, slot - 6);
      const item = items[i];
      if (item?.icon === undefined) continue;
      this.menuParts.add(this.add.image(x + slot / 2 - 1, y + slot / 2 - 1, 'items-big', item.icon));
      if (item.count) this.menuParts.add(addText(this, x + slot - 4, y + slot - 12, item.count).setOrigin(1, 0).setStroke('#0b1020', 4));
    }
    const y = top + rows * slot + 5;
    g.fillStyle(0x0b1020).fillRect(left + 80, y, 68, 18);
    this.menuParts.add([this.add.image(left + 92, y + 9, 'items', 12), addText(this, left + 140, y + 5, String(session.state.data.coins)).setOrigin(1, 0)]);
  }

  /** Shows the selected row with a large picture. */
  private drawCard(g: Phaser.GameObjects.Graphics, item: MenuItem | undefined, x: number, y: number) {
    const { w, h } = CARD;
    drawPanel(g, x, y, w, h);
    const picture = item?.icon !== undefined;
    if (picture) {
      g.fillStyle(0x6e4c36).fillRect(x + 12, y + 12, 38, 38).fillStyle(0x2a2430).fillRect(x + 13, y + 13, 36, 36);
      this.menuParts.add(this.add.image(x + 31, y + 31, 'items-big', item!.icon));
    }
    this.menuParts.add(addText(this, x + (picture ? 58 : 14), y + 16, item?.label ?? 'Empty', '#ffe08a').setWordWrapWidth(w - (picture ? 68 : 26)));
    this.menuParts.add(addText(this, x + 14, y + (picture ? 58 : 44), item?.about ?? 'Nothing here yet.', '#c9d3ea').setWordWrapWidth(w - 26));
  }

  showAreaName(title: string) {
    this.tweens.killTweensOf([this.banner, this.bannerLabel]);
    this.banner.setText(title).setAlpha(0);
    const w = Math.round(this.banner.width) + 28;
    drawLabel(this.bannerLabel.clear().setAlpha(0), 240 - w / 2, 50, w, 31);
    this.tweens.add({ targets: [this.banner, this.bannerLabel], alpha: 1, duration: 300, hold: 1500, yoyo: true });
  }

  private drawGear() {
    const { data } = session.state;
    const { icon, durability } = WEAPONS[data.weapon];
    this.coins.setText(String(data.coins));
    const { night, eighths } = timeLeft(data.time);
    this.clock.setFrame((night ? 8 : 0) + eighths - 1);
    this.weapon.setFrame(icon);
    this.amulet.setVisible(session.state.has(AMULET));
    this.wearBar.clear();
    if (!durability) return;
    const part = hitsLeft(data, data.weapon) / durability;
    this.wearBar.fillStyle(0x14141f).fillRect(114, 28, 26, 6);
    this.wearBar.fillStyle(part > 0.25 ? 0x7dbb58 : 0xe8505b).fillRect(115, 29, Math.ceil(24 * part), 4);
  }

  private drawHearts() {
    const { hp, maxHp } = session.state.data;
    while (this.hearts.length < maxHp / 2) {
      this.hearts.push(this.add.image(54 + this.hearts.length * 13, 17, 'things', 8));
    }
    this.hearts.forEach((heart, i) => {
      heart.setVisible(i < maxHp / 2).setFrame(hp >= i * 2 + 2 ? 6 : hp === i * 2 + 1 ? 7 : 8);
    });
  }
}
