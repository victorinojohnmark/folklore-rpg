import { FIREFLY_MAP } from '../data/charms';
import * as Phaser from 'phaser';
import { fixCamera, tapped } from '../systems/screen';
import type { AreaId } from '../data/areas';
import { keysHeld, roomFlag, type Dungeon, type Link } from '../data/dungeon';
import { GOALS } from '../data/text';
import { TILE as T } from '../data/tiles';
import { WEAPONS } from '../data/weapons';
import { FIGHT_SONGS, NOTES, songFlag, type Note, type Song } from '../data/songs';
import { AMULET, CHESTS, GATES } from '../data/text';
import { audio } from '../systems/audio';
import { timeLeft } from '../systems/clock';
import { DialogueSession } from '../systems/DialogueSession';
import { hitsLeft } from '../systems/gear';
import { session } from '../systems/SaveManager';
import { hasSeen, type WorldData } from '../systems/exploration';
import { touch } from '../systems/touch';
import type { TiledMap } from '../systems/worldgen';
import { volumeRows } from '../ui/volume';
import { addPanel, addText, drawLabel, drawPanel } from '../ui/text';

export interface MenuItem {
  label: string;
  /** Shown at the bottom while this row is selected. */
  about: string;
  icon?: number;
  /** Small number in the corner of a bag slot. */
  count?: string;
  run: () => void;
  /** Left and right change this row, by -1 or 1. */
  adjust?: (step: number) => void;
}
/** The land to draw. Without `world`, all of it is known. */
export interface MapSource {
  tiles: TiledMap;
  world: WorldData | null;
}
/** What the large map shows on top of the land. Places are in pixels. */
export interface MapMarks {
  player: { x: number; y: number };
  places: { label: string; x: number; y: number; goal: boolean }[];
}
/** The small map under the clock: one pixel for each tile. */
const MINI = { x: 414, y: 64, w: 56, h: 40 };
/** Longer lists scroll. `most` is how many rows fit on the screen. */
const MENU = { x: 12, y: 66, w: 250, row: 18, most: 9 };
const CARD = { x: 268, w: 200, h: 132 };
const SCROLL = { y: 222, h: 26 };
const GRID = { columns: 4, rows: 4, slot: 38 };
/** The pause button, next to the hearts. Taps a little outside it count too. */
const PAUSE = { x: 170, y: 7, size: 20, around: 9 };
/** The flute panel. It leaves room on the right for the four buttons of a touch screen. */
const FLUTE = { x: 8, w: 270, bottom: 264, slots: 8 };
const TURN: Record<Note, number> = { up: 0, right: 90, down: 180, left: -90 };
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
  private menu: { title: string | (() => string); items: () => MenuItem[]; selected: number; grid: boolean; top: number } | null = null;
  private mapOpen = false;
  private mapSource: MapSource | null = null;
  private mini!: Phaser.GameObjects.Image;
  private miniFrame!: Phaser.GameObjects.Graphics;
  private miniDot!: Phaser.GameObjects.Graphics;
  /** The dungeon the player is in, and the room. */
  private dungeon: { plan: Dungeon; room: AreaId } | null = null;
  private miniRooms!: Phaser.GameObjects.Graphics;
  private keys!: Phaser.GameObjects.Container;
  private keyCount!: Phaser.GameObjects.Text;
  private menuParts!: Phaser.GameObjects.Container;
  private fluteParts!: Phaser.GameObjects.Container;
  private fluteOpen = false;
  private pauseButton!: Phaser.GameObjects.Graphics;
  private chapter: Phaser.GameObjects.GameObject[] = [];

  constructor() {
    super('UI');
  }

  create() {
    fixCamera(this);
    this.hearts = [];
    this.dialogue = null;
    this.chapter = [];
    this.menu = null;
    this.mapOpen = false;
    this.fluteOpen = false;
    this.fluteParts = this.add.container(0, 0);
    this.menuParts = this.add.container(0, 0);
    addPanel(this, 4, 6, 142, 36, { inner: false });
    this.add.image(7, 39, 'hud-head').setOrigin(0, 1);
    this.add.image(54, 31, 'items', 12);
    this.coins = addText(this, 64, 27, '');
    this.weapon = this.add.image(104, 31, 'items', 9);
    this.amulet = this.add.image(156, 24, 'items', 17);
    this.pauseButton = this.add.graphics();
    drawLabel(this.pauseButton, PAUSE.x, PAUSE.y, PAUSE.size, PAUSE.size);
    this.pauseButton.fillStyle(0xffffff).fillRect(PAUSE.x + 6, PAUSE.y + 6, 3, 8).fillRect(PAUSE.x + 11, PAUSE.y + 6, 3, 8);
    this.wearBar = this.add.graphics();
    this.labels = this.add.graphics();
    this.goal = addText(this, 466, 11, '', '#ffe08a').setOrigin(1, 0);
    this.clock = this.add.image(457, 42, 'clock');
    this.mapSource = null;
    this.miniFrame = this.add.graphics();
    drawLabel(this.miniFrame, MINI.x - 3, MINI.y - 3, MINI.w + 6, MINI.h + 6);
    this.mini = this.add.image(0, 0, 'clock').setOrigin(0);
    this.miniDot = this.add.graphics();
    this.miniDot.fillStyle(0x0b1020).fillRect(-2, -2, 5, 5).fillStyle(0xe8505b).fillRect(-1, -1, 3, 3);
    this.dungeon = null;
    this.miniRooms = this.add.graphics();
    this.keyCount = addText(this, 36, 53, '');
    const keyLabel = this.add.graphics();
    drawLabel(keyLabel, 5, 46, 58, 22);
    this.keys = this.add.container(0, 0, [keyLabel, this.add.image(21, 57, 'furniture', 8), this.keyCount]).setVisible(false);
    this.showMini(false);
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
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => this.tap(pointer));
    this.events.once('shutdown', () => touch.setMode('none'));
  }

  /** A tap on the game: turns the page, closes the map, or picks from a menu. The second tap on the same row chooses it. */
  private tap(pointer: Phaser.Input.Pointer) {
    const { x, y } = tapped(pointer);
    if (this.talking || this.mapOpen || this.fluteOpen) return touch.press('action');
    if (!this.menu) {
      const near = (at: number, from: number) => at > from - PAUSE.around && at < from + PAUSE.size + PAUSE.around;
      if (near(x, PAUSE.x) && near(y, PAUSE.y)) touch.press('pause');
      return;
    }
    if (this.tapScroll(x, y)) return;
    const index = this.itemAt(x, y);
    if (index < 0 || index >= this.menu.items().length) return;
    const { adjust } = this.menu.items()[index];
    if (adjust && !this.menu.grid) { // the left half is less, the right half is more
      this.menu.selected = index;
      adjust(x < MENU.x + MENU.w / 2 ? -1 : 1);
      return this.drawMenu();
    }
    if (index === this.menu.selected) return touch.press('action');
    this.menu.selected = index;
    audio.sfx.blip();
    this.drawMenu();
  }
  /** The first row that is shown. It only moves when it must, so a second tap on a row hits the same row. */
  private firstRow() {
    const menu = this.menu!, last = Math.max(0, menu.items().length - MENU.most);
    menu.top = Math.max(0, Math.min(last, Math.max(menu.selected - MENU.most + 1, Math.min(menu.selected, menu.top))));
    return menu.top;
  }
  /** On a touch screen, long lists have two buttons under the card. Returns true if one was tapped. */
  private tapScroll(x: number, y: number) {
    const menu = this.menu!, count = menu.items().length;
    if (menu.grid || count <= MENU.most || y < SCROLL.y || y > SCROLL.y + SCROLL.h || x < CARD.x || x > CARD.x + CARD.w) return false;
    const down = x > CARD.x + CARD.w / 2;
    menu.top = Math.max(0, Math.min(count - MENU.most, menu.top + (down ? 1 : -1) * (MENU.most - 1)));
    menu.selected = down ? menu.top + MENU.most - 1 : menu.top;
    audio.sfx.blip();
    this.drawMenu();
    return true;
  }
  private itemAt(x: number, y: number) {
    if (!this.menu!.grid) {
      const row = Math.floor((y - MENU.y - 13) / MENU.row);
      return x < MENU.x || x > MENU.x + MENU.w || row < 0 || row >= MENU.most ? -1 : row + this.firstRow();
    }
    const [column, row] = [Math.floor((x - MENU.x - 8) / GRID.slot), Math.floor((y - MENU.y - 10) / GRID.slot)];
    return column < 0 || column >= GRID.columns || row < 0 || row >= GRID.rows ? -1 : row * GRID.columns + column;
  }

  update(_time: number, delta: number) {
    this.pauseButton.setVisible(!this.talking && !this.menuOpen && !this.fluteOpen);
    touch.showFlute((this.scene.isActive('Battle') ? FIGHT_SONGS : ['road' as const]).some((id) => session.state.has(songFlag(id))));
    touch.setMode(this.talking || this.mapOpen ? 'none' : this.fluteOpen ? 'flute' : this.menu ? 'menu' : this.scene.isActive('Battle') ? 'fight' : 'walk');
    this.drawHearts();
    this.drawGear();
    this.keys.setVisible(!!this.dungeon && !this.menuOpen && !this.scene.isActive('Battle'));
    if (this.dungeon) this.keyCount.setText(`x${keysHeld(this.dungeon.plan, (f) => session.state.has(f))}`);
    if (this.scene.isActive('Battle')) this.showMini(false); // it comes back when the player walks again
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
    this.hideChapter();
    const left = BOX.x + (portrait ? 78 : 14);
    this.portrait.setVisible(!!portrait);
    this.portraitFrame.setVisible(!!portrait);
    if (portrait) this.portrait.setTexture(`portrait-${portrait}`);
    this.speaker.setText(name).setX(left);
    this.body.setX(left).setWordWrapWidth(BOX.x + BOX.w - left - 14);
    // Wrap first, so words do not jump to the next line while being typed.
    this.dialogue = new DialogueSession(pages.map((page) => this.body.getWrappedText(touch.words(page)).join('\n')));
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

  /** Draws the notes that were played, and the songs the player knows. */
  showFlute({ title, notes, songs, mode }: { title: string; notes: Note[]; songs: Song[]; mode: 'free' | 'listen' | 'turn' }) {
    this.hideBanner();
    this.fluteOpen = true;
    this.fluteParts.removeAll(true);
    const { x, w, bottom, slots } = FLUTE, h = 68 + songs.length * 16, y = bottom - h;
    const g = this.add.graphics();
    drawPanel(g, x, y, w, h);
    const heading = addText(this, x + 14, y - 10, title, '#ffe08a');
    drawPanel(g, x + 4, y - 18, heading.width + 20, 24, { inner: false });
    this.fluteParts.add([g, heading]);
    for (let i = 0; i < slots; i++) {
      const left = x + 13 + i * 31, last = i === notes.length - 1;
      g.fillStyle(last ? 0xffe08a : 0x4c628f).fillRect(left, y + 12, 27, 27).fillStyle(last ? 0x33466e : 0x14213d).fillRect(left + 1, y + 13, 25, 25);
      if (notes[i]) this.arrow(g, notes[i], left + 13.5, y + 25.5, 8);
    }
    songs.forEach((song, row) => {
      const top = y + 49 + row * 16;
      this.fluteParts.add(addText(this, x + 14, top, song.name, '#c9d3ea'));
      song.notes.forEach((note, i) => this.arrow(g, note, x + 162 + i * 15, top + 4, 5));
    });
    const hint = mode === 'turn' ? (touch.on ? 'Tap here: listen again' : 'Space: listen again') : mode === 'free' && !touch.on ? 'Arrows: play   Esc: stop' : '';
    this.fluteParts.add(addText(this, x + 14, bottom - 19, hint, '#7f92b8'));
  }
  hideFlute() {
    this.fluteOpen = false;
    this.fluteParts.removeAll(true);
  }
  private arrow(g: Phaser.GameObjects.Graphics, note: Note, x: number, y: number, size: number) {
    const turn = Phaser.Math.DegToRad(TURN[note]), [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    const at = ([dx, dy]: number[]) => new Phaser.Math.Vector2(x + (dx * cos - dy * sin) * size, y + (dx * sin + dy * cos) * size);
    g.fillStyle(NOTES[note].color).fillPoints([[0, -1], [1, 0.1], [0.4, 0.1], [0.4, 1], [-0.4, 1], [-0.4, 0.1], [-1, 0.1]].map(at), true);
  }

  get menuOpen() {
    return this.menu !== null || this.mapOpen;
  }

  /** Opens a list. `items` is asked again after every choice, so the numbers stay correct. */
  openMenu(title: string | (() => string), items: () => MenuItem[], { grid = false, selected = 0 } = {}) {
    this.hideBanner();
    this.menu = { title, items, selected, grid, top: 0 };
    this.drawMenu();
  }
  /** Stops the game for a moment. `extra` rows come after the volume. */
  openPause(extra: MenuItem[] = []) {
    this.openMenu('Paused', () => [{ label: 'Keep playing', about: 'The game waits for you.', run: () => this.closeMenu() }, ...volumeRows(), ...extra]);
  }
  closeMenu() {
    this.menu = null;
    this.mapOpen = false;
    this.children.sendToBack(this.menuParts);
    this.menuParts.removeAll(true);
  }
  /** Call once per frame while the menu is open. */
  menuInput(move: number, choose: boolean, cancel: boolean, side = 0) {
    if (this.mapOpen && (cancel || choose)) return this.closeMenu();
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
    const adjust = this.menu.grid ? undefined : items[this.menu.selected]?.adjust;
    if (side && adjust) {
      adjust(side);
      this.drawMenu();
    }
    if (choose) {
      items[this.menu.selected]?.run();
      this.drawMenu();
    }
  }

  /** Chooses the land for the maps, or null for places without one. */
  setMap(source: MapSource | null) {
    this.mapSource = source;
    this.showMini(false);
    if (!source) return;
    const { width, height } = source.tiles;
    const old = this.textures.exists('world-map') ? this.textures.get('world-map') as Phaser.Textures.CanvasTexture : null;
    if (old && (old.width !== width || old.height !== height)) {
      this.mini.setTexture('clock');
      this.textures.remove('world-map');
    }
    if (!this.textures.exists('world-map')) this.textures.createCanvas('world-map', width, height);
    this.mini.setTexture('world-map');
    this.repaintMap();
  }
  /** Call after the player has seen something new. */
  repaintMap() {
    if (!this.mapSource) return;
    const texture = this.textures.get('world-map') as Phaser.Textures.CanvasTexture;
    paintMap(texture.getContext(), this.mapSource);
    texture.refresh();
  }
  private showMini(on: boolean) {
    this.miniFrame.setVisible(on);
    this.mini.setVisible(on && !this.dungeon);
    this.miniDot.setVisible(on && !this.dungeon);
    this.miniRooms.setVisible(on && !!this.dungeon);
  }
  /** Keeps the player in the middle of the small map, except near the edges of the land. */
  followOnMap(player: { x: number; y: number }) {
    const on = (!!this.mapSource || !!this.dungeon) && !this.menuOpen;
    this.showMini(on);
    if (on && this.dungeon) this.drawMiniRooms();
    if (!on || !this.mapSource) return;
    const { width, height } = this.mapSource!.tiles;
    const [px, py] = [Math.floor(player.x / 16), Math.floor(player.y / 16)];
    const left = Math.max(0, Math.min(width - MINI.w, px - MINI.w / 2)), top = Math.max(0, Math.min(height - MINI.h, py - MINI.h / 2));
    this.mini.setCrop(left, top, MINI.w, MINI.h).setPosition(MINI.x - left, MINI.y - top);
    this.miniDot.setPosition(MINI.x + px - left, MINI.y + py - top);
  }

  /** Chooses the dungeon for the map, or null outside of dungeons. */
  setDungeon(plan: Dungeon | null, room: AreaId) {
    this.dungeon = plan && { plan, room };
  }

  /** What the player knows: rooms they entered, and doors seen from those rooms. */
  private knownRooms() {
    const { plan, room } = this.dungeon!, has = (flag: string) => session.state.has(flag);
    const been = (id: AreaId) => has(roomFlag(id)), all = has(FIREFLY_MAP);
    const open = ({ gate }: Link) => !gate || has(GATES[gate].needs);
    const links = plan.links.filter((link) => (been(link.rooms[0]) || been(link.rooms[1]) || (all && !link.rooms.some((id) => plan.rooms[id]!.secret))) && (open(link) || !GATES[link.gate!].crack));
    const next = new Set(links.flatMap((link) => link.rooms));
    const rooms = (Object.entries(plan.rooms) as [AreaId, NonNullable<Dungeon['rooms'][AreaId]>][])
      .filter(([id, { secret }]) => been(id) || (next.has(id) && !secret))
      .map(([id, { x, y, label, chests = [] }]) => ({ id, x, y, label, been: been(id), named: been(id) || all, here: id === room, chest: (been(id) || all) && chests.some((c) => !has(CHESTS[c].gives)) }));
    return { rooms, links: links.map((link) => ({ ...link, open: open(link) })), at: (id: AreaId) => plan.rooms[id]! };
  }

  private drawMiniRooms() {
    const { rooms, links, at } = this.knownRooms(), g = this.miniRooms.clear();
    const [left, top, stepX, stepY] = [MINI.x + 4, MINI.y + 1, 17, 6.5];
    const middle = (id: AreaId) => ({ x: left + at(id).x * stepX + 7, y: top + Math.round(at(id).y * stepY) + 2 });
    for (const { rooms: [a, b], open, stairs } of links) {
      if (stairs) continue;
      const [p, q] = [middle(a), middle(b)];
      g.fillStyle(open ? 0x9fb2d4 : 0xe8a23c).fillRect(Math.min(p.x, q.x), Math.min(p.y, q.y), Math.abs(p.x - q.x) + 1, Math.abs(p.y - q.y) + 1);
    }
    for (const { id, been, here, chest } of rooms) {
      const { x, y } = middle(id);
      g.fillStyle(here ? 0xe8505b : been ? 0x7f8fc0 : 0x39405e).fillRect(x - 6, y - 2, 13, 5);
      if (chest) g.fillStyle(0xffe08a).fillRect(x - 1, y - 1, 3, 3);
    }
  }

  /** The large map of a dungeon: rooms, doors, chests that are left, and the player. */
  openDungeonMap() {
    if (!this.dungeon) return;
    this.hideBanner();
    this.mapOpen = true;
    this.showMini(false);
    this.children.bringToTop(this.menuParts);
    const { rooms, links, at } = this.knownRooms();
    const g = this.add.graphics();
    this.menuParts.add([this.add.rectangle(0, 0, 480, 270, 0x080c18, 0.7).setOrigin(0), g]);
    drawPanel(g, 60, 8, 360, 254, { warm: true, inner: false });
    this.menuParts.add(addText(this, 240, 18, this.dungeon.plan.title, '#ffe08a').setOrigin(0.5, 0));
    const [w, h] = [72, 24], middle = (id: AreaId) => ({ x: 140 + at(id).x * 100, y: 50 + at(id).y * 34 });
    const icon = (x: number, y: number, frame: number) => this.menuParts.add(this.add.image(x, y, 'furniture', frame));
    const locks: [number, number, boolean][] = [];
    for (const { rooms: [a, b], open, stairs, gate } of links) {
      const [p, q] = [middle(a), middle(b)];
      g.fillStyle(open ? 0x9fb2d4 : 0x5c6484);
      if (stairs) {
        // Stairs go around the other rooms, on the right side.
        const side = 404;
        g.fillRect(p.x, p.y - 1, side - p.x, 3).fillRect(q.x, q.y - 1, side - q.x, 3).fillRect(side - 1, Math.min(p.y, q.y) - 1, 3, Math.abs(p.y - q.y) + 3);
        if (!open) locks.push([side, (p.y + q.y) / 2, false]);
        continue;
      }
      g.fillRect(Math.min(p.x, q.x) - 2, Math.min(p.y, q.y) - 2, Math.abs(p.x - q.x) + 4, Math.abs(p.y - q.y) + 4);
      if (!open) locks.push([(p.x + q.x) / 2, (p.y + q.y) / 2, !!GATES[gate!].smallKey]);
    }
    for (const { id, label, been, named, here, chest } of rooms) {
      const { x, y } = middle(id);
      g.fillStyle(0x0b1020).fillRect(x - w / 2 - 1, y - h / 2 - 1, w + 2, h + 2);
      g.fillStyle(here ? 0xffe08a : been ? 0x9fb2d4 : 0x39405e).fillRect(x - w / 2, y - h / 2, w, h);
      g.fillStyle(been ? 0x4c5a8c : 0x1b2036).fillRect(x - w / 2 + 2, y - h / 2 + 2, w - 4, h - 4);
      this.menuParts.add(addText(this, x, y - 3, named ? label : '?', here ? '#ffe08a' : been ? '#ffffff' : '#7f8fc0').setOrigin(0.5, 0));
      if (chest) icon(x + w / 2, y - 6, 0);
      if (here) this.menuParts.add(this.add.image(x - w / 2 - 4, y - 2, 'hud-head').setScale(0.5));
    }
    for (const [x, y, small] of locks) {
      if (small) icon(x, y, 9);
      else g.fillStyle(0x0b1020).fillRect(x - 6, y - 4, 13, 9).fillStyle(0xe8a23c).fillRect(x - 5, y - 3, 3, 7).fillRect(x - 1, y - 3, 3, 7).fillRect(x + 3, y - 3, 3, 7);
    }
  }
  private hideBanner() {
    this.hideChapter();
    this.tweens.killTweensOf([this.banner, this.bannerLabel]);
    this.banner.setAlpha(0);
    this.bannerLabel.setAlpha(0);
  }

  /** Shows the whole land. Parts not seen yet stay dark. */
  openMap({ player, places }: MapMarks) {
    if (!this.mapSource) return;
    const { width, height } = this.mapSource.tiles;
    this.hideBanner();
    this.mapOpen = true;
    this.children.bringToTop(this.menuParts); // the map needs the whole screen
    this.showMini(false);

    // As large as fits on the screen, in whole pixels.
    const zoom = Math.floor(Math.min(400 / width, 244 / height)), [w, h] = [width * zoom, height * zoom];
    const [left, top] = [Math.round(240 - w / 2), Math.round(138 - h / 2)];
    const at = (p: { x: number; y: number }) => ({ x: left + Math.round((p.x / 16) * zoom), y: top + Math.round((p.y / 16) * zoom) });
    const g = this.add.graphics();
    drawPanel(g, left - 8, top - 8, w + 16, h + 16, { warm: true, inner: false });
    const marks = this.add.graphics();
    this.menuParts.add([this.add.rectangle(0, 0, 480, 270, 0x080c18, 0.7).setOrigin(0), g, this.add.image(left, top, 'world-map').setOrigin(0).setScale(zoom), marks]);
    for (const place of places) {
      const { x, y } = at(place), color = place.goal ? 0xffe08a : 0xffffff;
      marks.fillStyle(0x0b1020).fillRect(x - 4, y - 4, 8, 8).fillStyle(color).fillRect(x - 3, y - 3, 6, 6);
      if (place.goal) {
        const ring = this.add.rectangle(x, y, 14, 14).setStrokeStyle(2, 0xffe08a);
        this.menuParts.add(ring);
        this.tweens.add({ targets: ring, scale: 1.5, alpha: 0.2, duration: 700, repeat: -1 });
      }
      const label = addText(this, 0, y + (y > top + h - 24 ? -15 : 7), place.label, place.goal ? '#ffe08a' : '#ffffff').setStroke('#0b1020', 4);
      label.setX(Math.round(Math.max(left + 2, Math.min(x - label.width / 2, left + w - label.width - 2))));
      this.menuParts.add(label);
    }
    const me = at(player);
    const dot = this.add.image(me.x, me.y, 'hud-head').setScale(0.5);
    this.menuParts.add(dot);
    this.tweens.add({ targets: dot, alpha: 0.45, duration: 450, yoyo: true, repeat: -1 });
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
    const h = grid ? GRID.slot * GRID.rows + 42 : 26 + Math.max(1, Math.min(MENU.most, items.length)) * row;
    const title = typeof this.menu.title === 'string' ? this.menu.title : this.menu.title();
    const g = this.add.graphics();
    this.menuParts.add([this.add.rectangle(0, 0, 480, 270, 0x080c18, 0.45).setOrigin(0), g]);
    drawPanel(g, x, y, w, h, { warm: grid, inner: false });
    const heading = addText(this, x + 14, y - 10, title);
    drawPanel(g, x + 4, y - 18, heading.width + 20, 24, { inner: false }); // the tab with the title
    this.menuParts.add(heading);
    if (grid) this.drawSlots(g, items, x + 8, y + 10);
    const first = grid ? 0 : this.firstRow();
    if (!grid && items.length > MENU.most) { // how far down the list is
      const tall = h - 28, bar = Math.round((tall * MENU.most) / items.length);
      if (touch.on) ['Up', 'Down'].forEach((label, i) => {
        const half = CARD.w / 2, left = CARD.x + i * half;
        drawPanel(g, left, SCROLL.y, half - 6, SCROLL.h, { inner: false });
        this.menuParts.add(addText(this, left + half / 2 - 3, SCROLL.y + SCROLL.h / 2, label, '#ffe08a').setOrigin(0.5));
      });
      g.fillStyle(0x0b1020).fillRect(x + w - 5, y + 14, 2, tall).fillStyle(0xe6c37c).fillRect(x + w - 5, y + 14 + Math.round(((tall - bar) * first) / (items.length - MENU.most)), 2, bar);
    }
    if (!grid) items.slice(first, first + MENU.most).forEach((item, i) => {
      const on = i + first === this.menu!.selected, top = y + 14 + i * row;
      if (on) g.fillStyle(0x33466e).fillRect(x + 6, top - 1, w - 12, row - 1);
      if (item.icon !== undefined) this.menuParts.add(this.add.image(x + 20, top + 7, 'items', item.icon));
      this.menuParts.add(addText(this, x + (item.icon === undefined ? 14 : 34), top + 4, item.label, on ? '#ffe08a' : '#ffffff'));
    });
    this.drawCard(g, items[this.menu.selected], grid ? x + w + 6 : CARD.x, y);
    if (touch.on && items.length && !items[this.menu.selected].adjust) this.menuParts.add(addText(this, (grid ? x + w + 6 : CARD.x) + 4, y + CARD.h + 8, 'Tap again to choose', '#ffe08a'));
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

  /** A dark band over the screen with the number and title of a new chapter. */
  showChapter(number: number, title: string) {
    this.hideBanner();
    const parts = this.chapter = [
      this.add.rectangle(0, 92, 480, 74, 0x080c18, 0.88).setOrigin(0), this.add.rectangle(0, 94, 480, 1, 0xe6c37c).setOrigin(0), this.add.rectangle(0, 163, 480, 1, 0xe6c37c).setOrigin(0),
      addText(this, 240, 110, `CHAPTER ${number}`, '#ffe08a').setOrigin(0.5), addText(this, 240, 138, title, '#ffffff', 16).setOrigin(0.5),
    ];
    audio.sfx.find();
    for (const part of parts) part.setAlpha(0);
    this.tweens.add({ targets: parts, alpha: 1, duration: 450, hold: 2300, yoyo: true, onComplete: () => this.hideChapter() });
  }

  private hideChapter() {
    this.tweens.killTweensOf(this.chapter);
    for (const part of this.chapter) part.destroy();
    this.chapter = [];
  }

  showAreaName(title: string) {
    this.hideChapter();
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
      this.hearts.push(this.add.image(0, 17, 'things', 8));
    }
    this.hearts.forEach((heart, i) => {
      heart.setX(54 + Math.round(i * Math.min(13, 84 / (maxHp / 2 - 1)))); // closer together when there are many
      heart.setVisible(i < maxHp / 2).setFrame(hp >= i * 2 + 2 ? 6 : hp === i * 2 + 1 ? 7 : 8);
    });
  }
}

/** One pixel for each tile. Land not seen yet is dark paper with a faint pattern. */
function paintMap(c: CanvasRenderingContext2D, { tiles, world }: MapSource) {
  const { width: w, height: h, layers } = tiles;
  const data = (name: string) => layers.find((l) => l.name === name)!.data!;
  const [ground, solid] = [data('ground'), data('solid')];
  const picture = c.createImageData(w, h), pixels = new Uint32Array(picture.data.buffer);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (world && !hasSeen(world, x, y)) pixels[i] = (x + y) % 8 && (x - y + 800) % 8 ? UNKNOWN : UNKNOWN_LINE;
    else if (solid[i] === T.wall && ground[i] === T.sand) pixels[i] = MAP_COLORS.get(T.sand)!;
    else pixels[i] = (!world && solid[i] === T.wall ? HOUSE : MAP_COLORS.get(solid[i])) ?? MAP_COLORS.get(ground[i]) ?? OTHER;
  }
  c.putImageData(picture, 0, 0);
}
/** "#rrggbb" as one number in the order that a canvas uses. */
const packed = (color: string) => {
  const n = parseInt(color.slice(1), 16);
  return (0xff000000 | ((n & 0xff) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
};
const [UNKNOWN, UNKNOWN_LINE, OTHER, HOUSE] = ['#1d1a26', '#262230', '#3f7a45', '#8a5a34'].map(packed);
const colors = (color: string, ...tiles: number[]) => tiles.map((tile): [number, number] => [tile, packed(color)]);
const MAP_COLORS = new Map<number, number>([
  ...colors('#6fae4e', T.grass, T.grass2, T.flowers), ...colors('#4c8a49', T.forest, T.forest2, T.forestFlowers), ...colors('#5f9a3f', T.tallGrass),
  ...colors('#d8b47a', T.path, T.path2), ...colors('#a8743f', T.bridge, T.dock), ...colors('#e6d49a', T.sand), ...colors('#c9c24e', T.rice),
  ...colors('#3f86c4', T.water, T.water2, T.water3), ...colors('#2f6f70', T.bog, T.bog2, T.bog3, T.shallow, T.lily, T.reeds), ...colors('#6d5a44', T.mud, T.mud2),
  ...colors('#3579b8', T.sea, T.sea2, T.sea3), ...colors('#b8a27a', T.wetSand, T.dryMud),
  ...colors('#9a8c72', T.terrace), ...colors('#e0d3b4', T.stairs), ...colors('#5a3524', T.woodFloor),
  ...colors('#2c5c38', T.trunk, T.wall, T.bush, T.palmTrunk), ...colors('#7fa83c', T.bamboo), ...colors('#23513f', T.mangrove),
  ...colors('#1f5246', T.pine), ...colors('#dfe8f6', T.cloud), ...colors('#5d5470', T.caveWall, T.rock), ...colors('#40394f', T.caveTop), ...colors('#17131f', T.caveDoor),
]);
