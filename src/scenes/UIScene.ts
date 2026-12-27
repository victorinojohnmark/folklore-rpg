import { FIREFLY_MAP } from '../data/charms';
import * as Phaser from 'phaser';
import { DETAIL, fixCamera, tapped } from '../systems/screen';
import type { AreaId } from '../data/areas';
import { keysHeld, roomFlag, type Dungeon, type Link } from '../data/dungeon';
import { WEAPONS } from '../data/weapons';
import { FIGHT_SONGS, songFlag, type Note, type Song } from '../data/songs';
import { AMULET, CHESTS, GATES, GOALS } from '../data/text';
import { audio } from '../systems/audio';
import { calm } from '../systems/calm';
import { timeLeft } from '../systems/clock';
import { DialogueSession } from '../systems/DialogueSession';
import { hitsLeft } from '../systems/gear';
import { session } from '../systems/SaveManager';
import { hasSeen, type WorldData } from '../systems/exploration';
import { touch } from '../systems/touch';
import type { TiledMap } from '../systems/worldgen';
import { hasFace, Sheet, wrap } from '../ui/brush';
import { DOTS, PaperMap } from '../ui/paperMap';
import {
  BAND, CARD, drawChapter, drawDay, drawDungeon, drawFlute, drawGear, drawLand, drawMenu, drawMiniRooms, drawName, drawTalk,
  GRID, H, LEFT, LIST, MINI, NAME, PAUSE, RIGHT, SCROLL, TALK, talkRoom, W, type Playing, type Rooms,
} from '../ui/screens';
import { volumeRows } from '../ui/volume';

export interface MenuItem {
  label: string;
  /** Shown at the bottom while this row is selected. */
  about: string;
  icon?: number;
  /** Small number in the corner of a bag slot. */
  count?: string;
  /** The weapon in your hand gets a green sign. */
  held?: boolean;
  /** Shows ten blocks, this many of them full. */
  level?: number;
  run: () => void;
  /** Left and right change this row, by -1 or 1. */
  adjust?: (step: number) => void;
}
/** The land to draw. Without `world`, all of it is known. */
export interface MapSource {
  tiles: TiledMap;
  world: WorldData | null;
  title: string;
}
/** What the large map shows on top of the land. Places are in pixels. */
export interface MapMarks {
  player: { x: number; y: number };
  places: { label: string; x: number; y: number; goal: boolean }[];
}
/** Taps this far from the middle of the pause button count, in dots. */
const PAUSE_TAP = 40;

/** Drawn on top of the other scenes: hearts, goal, names of places, dialogue, menus and maps. How they look is in ui/screens.ts. */
export class UIScene extends Phaser.Scene {
  private left!: Sheet;
  private right!: Sheet;
  private hat!: Sheet;
  /** Menus, maps and the flute. Only one of them is open. */
  private full!: Sheet;
  private talk!: Sheet;
  private band!: Sheet;
  private name!: Sheet;
  private dialogue: { session: DialogueSession; name: string; face: string; number: number } | null = null;
  private onDone?: () => void;
  private menu: { title: string | (() => string); items: () => MenuItem[]; selected: number; grid: boolean; top: number } | null = null;
  private marks: MapMarks | null = null;
  private dungeonOpen = false;
  private flute: Playing | null = null;
  private mapSource: MapSource | null = null;
  private paper: PaperMap | null = null;
  private mini!: Phaser.GameObjects.Image;
  private miniOn = false;
  /** Where the player is, in tiles. That part of the map is painted first. */
  private near = { x: 0, y: 0 };
  /** The dungeon the player is in, and the room. */
  private dungeon: { plan: Dungeon; room: AreaId } | null = null;
  private chapter: { number: number; title: string; open: number } | null = null;
  /** Counts everything that was opened, so each one is painted at least once. */
  private count = 0;

  constructor() {
    super('UI');
  }

  create() {
    fixCamera(this);
    this.dialogue = this.menu = this.marks = this.flute = this.mapSource = this.paper = this.dungeon = this.chapter = null;
    this.dungeonOpen = this.miniOn = false;
    this.left = new Sheet(this, 'left', 0, 0, LEFT.w, LEFT.h);
    this.right = new Sheet(this, 'right', RIGHT.x, 0, RIGHT.w, RIGHT.h);
    this.mini = this.add.image(0, 0, '__DEFAULT').setOrigin(0).setScale(1 / DETAIL).setVisible(false);
    this.hat = new Sheet(this, 'hat', 0, 0, 20, 16);
    this.hat.paint('hat', (b) => b.hat(9, 8));
    this.hat.hide();
    this.full = new Sheet(this, 'full', 0, 0, W, H);
    this.name = new Sheet(this, 'name', 0, NAME.y, W, NAME.h);
    this.band = new Sheet(this, 'band', 0, BAND.y, W, BAND.h);
    this.talk = new Sheet(this, 'talk', 0, TALK.y, W, TALK.h);
    for (const sheet of [this.full, this.name, this.band, this.talk]) sheet.hide();
    this.name.image.setAlpha(0);
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => this.tap(pointer));
    this.events.once('shutdown', () => touch.setMode('none'));
  }

  /** A small movement up and down, in whole dots. */
  private bob(size: number, speed: number) {
    return calm() ? 0 : Math.round(Math.sin((this.time.now / 1000) * speed) * size);
  }

  /** A tap on the game: turns the page, closes the map, or picks from a menu. The second tap on the same row chooses it. */
  private tap(pointer: Phaser.Input.Pointer) {
    const at = tapped(pointer), [x, y] = [at.x * DETAIL, at.y * DETAIL];
    if (this.talking || this.mapOpen || this.flute) return touch.press('action');
    if (!this.menu) {
      if (Math.hypot(x - PAUSE.x, y - PAUSE.y) < PAUSE_TAP) touch.press('pause');
      return;
    }
    if (this.tapScroll(x, y)) return;
    const index = this.itemAt(x, y), item = this.menu.items()[index];
    if (!item) return;
    if (item.adjust && !this.menu.grid) { // the left half of the blocks is less, the right half is more
      this.menu.selected = index;
      return item.adjust(x < LIST.x + LIST.level + 130 ? -1 : 1);
    }
    if (index === this.menu.selected) return touch.press('action');
    this.menu.selected = index;
    audio.sfx.blip();
  }
  /** The first row that is shown. It only moves when it must, so a second tap on a row hits the same row. */
  private firstRow() {
    const menu = this.menu!, last = Math.max(0, menu.items().length - LIST.most);
    menu.top = Math.max(0, Math.min(last, Math.max(menu.selected - LIST.most + 1, Math.min(menu.selected, menu.top))));
    return menu.top;
  }
  /** On a touch screen, long lists have two buttons under the card. Returns true if one was tapped. */
  private tapScroll(x: number, y: number) {
    const menu = this.menu!, count = menu.items().length;
    if (menu.grid || count <= LIST.most || y < SCROLL.y || y > SCROLL.y + SCROLL.h || x < CARD.x || x > CARD.x + CARD.w) return false;
    const down = x > CARD.x + CARD.w / 2;
    menu.top = Math.max(0, Math.min(count - LIST.most, menu.top + (down ? 1 : -1) * (LIST.most - 1)));
    menu.selected = down ? menu.top + LIST.most - 1 : menu.top;
    audio.sfx.blip();
    return true;
  }
  private itemAt(x: number, y: number) {
    if (!this.menu!.grid) {
      const row = Math.floor((y - LIST.y - 32) / LIST.row);
      return x < LIST.x || x > LIST.x + LIST.w || row < 0 || row >= LIST.most ? -1 : row + this.firstRow();
    }
    const [column, row] = [Math.floor((x - GRID.x) / GRID.cell), Math.floor((y - GRID.y) / GRID.cell)];
    return column < 0 || column >= GRID.columns || row < 0 || row >= GRID.rows ? -1 : row * GRID.columns + column;
  }

  update(_time: number, delta: number) {
    const fight = this.scene.isActive('Battle');
    touch.showFlute((fight ? FIGHT_SONGS : ['road' as const]).some((id) => session.state.has(songFlag(id))));
    touch.setMode(this.talking || this.mapOpen ? 'none' : this.flute ? 'flute' : this.menu ? 'menu' : fight ? 'fight' : 'walk');
    if (fight) this.showMini(false); // it comes back when the player walks again
    if (this.paper?.work(this.marks ? 8 : 3, this.near)) this.paperTexture()?.refresh();
    this.drawCorners(fight);
    this.drawFull();
    if (!this.dialogue) return this.talk.hide();
    const { session: words, name, face, number } = this.dialogue;
    words.update(delta);
    const talking = { name, face, text: words.text, done: words.pageDone, shut: !calm() && (this.time.now / 1000) % 3.4 > 3.25, nod: words.pageDone ? 0 : this.bob(1, 14), bob: words.pageDone ? this.bob(3, 6) : 0 };
    this.talk.paint([number, talking.text, talking.done, face && talking.shut, face && talking.nod, talking.bob].join('|'), (b) => drawTalk(b, talking));
  }

  private drawCorners(fight: boolean) {
    const { data } = session.state, { icon, durability } = WEAPONS[data.weapon], busy = this.menuOpen;
    const gear = {
      hp: data.hp, maxHp: data.maxHp, coins: data.coins, weapon: icon, wear: durability ? hitsLeft(data, data.weapon) / durability : null, amulet: session.state.has(AMULET),
      pause: !this.talking && !busy && !this.flute, keys: this.dungeon && !busy && !fight ? keysHeld(this.dungeon.plan, (f) => session.state.has(f)) : null,
      head: calm() ? 0 : Math.floor(this.time.now / 110) % 12, beat: data.hp <= 4 ? this.bob(2, 9) : 0,
    };
    this.left.paint(Object.values(gear).join(), (b) => drawGear(b, gear));
    const day = { goal: busy ? '' : session.state.pick(GOALS).text, ...timeLeft(data.time), mini: this.miniOn }, rooms = this.miniOn && this.dungeon ? this.knownRooms() : null;
    this.right.paint([...Object.values(day), rooms && JSON.stringify([rooms.title, rooms.rooms, rooms.links])].join('|'), (b) => { drawDay(b, day); if (rooms) drawMiniRooms(b, rooms); });
  }

  private drawFull() {
    const { menu, marks, flute } = this, { count } = this;
    if (menu) {
      const items = menu.items();
      menu.selected = Math.max(0, Math.min(menu.selected, items.length - 1));
      const shown = { title: typeof menu.title === 'string' ? menu.title : menu.title(), items, selected: menu.selected, top: menu.grid ? 0 : this.firstRow(), grid: menu.grid, touch: touch.on, coins: session.state.data.coins }, bob = this.bob(2, 5);
      const words = items.map(({ label, about, icon, count: many, held, level }) => [label, about, icon, many, held, level]);
      this.full.paint(JSON.stringify([count, shown.title, words, shown.selected, shown.top, shown.touch, shown.coins, bob]), (b) => drawMenu(b, shown, bob));
    } else if (marks && this.paper && this.mapSource) {
      const land = { title: this.mapSource.title, picture: this.paper.canvas, dots: DOTS, ...marks }, step = calm() ? 0 : Math.floor(this.time.now / 80) % 14, bob = this.bob(1, 5);
      this.full.paint([count, step, bob].join(), (b) => drawLand(b, land, step / 14, bob));
    } else if (this.dungeonOpen && this.dungeon) {
      const bob = this.bob(2, 4);
      this.full.paint([count, bob].join(), (b) => drawDungeon(b, this.knownRooms(), bob));
    } else if (flute) {
      const bob = Math.max(0, this.bob(3, 8));
      this.full.paint([count, bob].join(), (b) => drawFlute(b, flute, bob));
    } else this.full.hide();
  }

  get talking() {
    return this.dialogue !== null;
  }

  /** Opens the dialogue box. `portrait` is a name from assets/art/ui/pieces.json. */
  say(name: string, pages: string[], { portrait = '', onDone }: { portrait?: string; onDone?: () => void } = {}) {
    this.hideChapter();
    const face = hasFace(portrait) ? portrait : '', { w } = talkRoom(!!face);
    // Wrap first, so words do not jump to the next line while being typed. What does not fit goes to one more page.
    const fitting = pages.flatMap((page) => {
      const lines = wrap(touch.words(page), w);
      return Array.from({ length: Math.ceil(lines.length / TALK.lines) }, (_, i) => lines.slice(i * TALK.lines, (i + 1) * TALK.lines).join('\n'));
    });
    this.dialogue = { session: new DialogueSession(fitting), name, face, number: ++this.count };
    this.onDone = onDone;
  }

  /** Call when the player presses the action key during dialogue. */
  advance() {
    if (!this.dialogue) return;
    this.dialogue.session.advance();
    audio.sfx.blip();
    if (!this.dialogue.session.finished) return;
    this.dialogue = null;
    this.onDone?.();
  }

  /** Shows the notes that were played, and the songs the player knows. */
  showFlute({ title, notes, songs, mode }: { title: string; notes: Note[]; songs: Song[]; mode: 'free' | 'listen' | 'turn' }) {
    this.hideBanner();
    this.count++;
    const hint = mode === 'turn' ? (touch.on ? 'Tap here: listen again' : 'Space: listen again') : mode === 'free' && !touch.on ? 'Arrows: play   Esc: stop' : '';
    this.flute = { title, notes, songs, hint };
  }
  hideFlute() {
    this.flute = null;
  }

  private get mapOpen() {
    return this.marks !== null || this.dungeonOpen;
  }
  get menuOpen() {
    return this.menu !== null || this.mapOpen;
  }

  /** Opens a list. `items` is asked again after every choice, so the numbers stay correct. */
  openMenu(title: string | (() => string), items: () => MenuItem[], { grid = false, selected = 0 } = {}) {
    this.hideBanner();
    this.menu = { title, items, selected, grid, top: 0 };
    this.count++;
  }
  /** Stops the game for a moment. `extra` rows come after the volume. */
  openPause(extra: MenuItem[] = []) {
    this.openMenu('Paused', () => [{ label: 'Keep playing', about: 'The game waits for you.', run: () => this.closeMenu() }, ...volumeRows(), ...extra]);
  }
  closeMenu() {
    this.menu = this.marks = null;
    this.dungeonOpen = false;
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
    }
    const adjust = this.menu.grid ? undefined : items[this.menu.selected]?.adjust;
    if (side && adjust) {
      adjust(side);
    }
    if (choose) {
      items[this.menu.selected]?.run();
    }
  }

  /** Chooses the land for the maps, or null for places without one. */
  setMap(source: MapSource | null) {
    this.mapSource = source;
    this.showMini(false);
    this.mini.setTexture('__DEFAULT');
    if (this.textures.exists('world-map')) this.textures.remove('world-map');
    this.paper = source && new PaperMap(source.tiles, source.world && ((x, y) => hasSeen(source.world!, x, y)));
    if (!this.paper) return;
    this.textures.addCanvas('world-map', this.paper.canvas);
    this.mini.setTexture('world-map');
  }
  private paperTexture() {
    return this.textures.exists('world-map') ? this.textures.get('world-map') as Phaser.Textures.CanvasTexture : null;
  }
  /** Call after the player has seen something new. */
  repaintMap() {
    this.paper?.look();
  }
  private showMini(on: boolean) {
    this.miniOn = on;
    this.mini.setVisible(on && !this.dungeon);
    this.hat.image.setVisible(on && !this.dungeon);
  }
  /** Keeps the player in the middle of the small map, except near the edges of the land. */
  followOnMap(player: { x: number; y: number }) {
    const on = (!!this.paper || !!this.dungeon) && !this.menuOpen;
    this.near = { x: player.x / 16, y: player.y / 16 };
    this.showMini(on);
    if (!on || !this.paper || this.dungeon) return;
    const { width, height } = this.paper.canvas, [px, py] = [Math.round(this.near.x * DOTS), Math.round(this.near.y * DOTS)];
    const left = Math.max(0, Math.min(width - MINI.w, px - MINI.w / 2)), top = Math.max(0, Math.min(height - MINI.h, py - MINI.h / 2));
    this.mini.setCrop(left, top, MINI.w, MINI.h).setPosition((MINI.x - left) / DETAIL, (MINI.y - top) / DETAIL);
    this.hat.image.setPosition((MINI.x + px - left - 9) / DETAIL, (MINI.y + py - top - 8) / DETAIL);
  }

  /** Chooses the dungeon for the map, or null outside of dungeons. */
  setDungeon(plan: Dungeon | null, room: AreaId) {
    this.dungeon = plan && { plan, room };
  }

  /** What the player knows: rooms they entered, and doors seen from those rooms. */
  private knownRooms(): Rooms {
    const { plan, room } = this.dungeon!, has = (flag: string) => session.state.has(flag);
    const been = (id: AreaId) => has(roomFlag(id)), all = has(FIREFLY_MAP);
    const open = ({ gate }: Link) => !gate || has(GATES[gate].needs);
    const links = plan.links.filter((link) => (been(link.rooms[0]) || been(link.rooms[1]) || (all && !link.rooms.some((id) => plan.rooms[id]!.secret))) && (open(link) || !GATES[link.gate!].crack));
    const next = new Set(links.flatMap((link) => link.rooms));
    const rooms = (Object.entries(plan.rooms) as [AreaId, NonNullable<Dungeon['rooms'][AreaId]>][])
      .filter(([id, { secret }]) => been(id) || (next.has(id) && !secret))
      .map(([id, { label, chests = [] }]) => ({ id, label, been: been(id), named: been(id) || all, here: id === room, chest: (been(id) || all) && chests.some((c) => !has(CHESTS[c].gives)) }));
    return { title: plan.title, keys: keysHeld(plan, has), rooms, links: links.map((link) => ({ rooms: link.rooms, stairs: link.stairs, open: open(link), small: !!link.gate && !!GATES[link.gate].smallKey })), at: (id: AreaId) => plan.rooms[id]! };
  }

  /** The large map of a dungeon. */
  openDungeonMap() {
    if (!this.dungeon) return;
    this.hideBanner();
    this.count++;
    this.dungeonOpen = true;
    this.showMini(false);
  }
  /** Shows the whole land. Parts not seen yet stay empty paper. */
  openMap(marks: MapMarks) {
    if (!this.paper) return;
    this.hideBanner();
    this.count++;
    this.marks = marks;
    this.showMini(false);
  }

  private hideBanner() {
    this.hideChapter();
    this.tweens.killTweensOf(this.name.image);
    this.name.image.setAlpha(0);
  }

  /** A dark band over the screen with the number and title of a new chapter. */
  showChapter(number: number, title: string) {
    this.hideBanner();
    audio.sfx.find();
    const chapter = this.chapter = { number, title, open: calm() ? 1 : 0 }, { image } = this.band;
    const paint = () => this.band.paint([number, title, Math.round(chapter.open * 60)].join('|'), (b) => drawChapter(b, number, title, chapter.open));
    paint();
    this.tweens.add({ targets: chapter, open: 1, duration: 800, ease: 'Sine.easeOut', onUpdate: paint });
    this.tweens.add({ targets: image.setAlpha(0), alpha: 1, duration: 450, hold: 2300, yoyo: true, onComplete: () => this.hideChapter() });
  }
  private hideChapter() {
    if (!this.chapter) return;
    this.tweens.killTweensOf([this.chapter, this.band.image]);
    this.chapter = null;
    this.band.hide();
  }

  showAreaName(title: string) {
    this.hideChapter();
    const { image } = this.name;
    this.tweens.killTweensOf(image);
    this.name.paint(title, (b) => drawName(b, title));
    this.tweens.add({ targets: image.setAlpha(0), alpha: 1, duration: 300, hold: 1500, yoyo: true });
  }
}
