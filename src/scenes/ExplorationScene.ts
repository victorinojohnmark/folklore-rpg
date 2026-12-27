import * as Phaser from 'phaser';
import { growCamera, pin, pinnedY, shake } from '../systems/screen';
import { AREAS, type AreaId } from '../data/areas';
import { BATTLES, LIGHTS } from '../data/battles';
import { dungeonOf, keysHeld, roomFlag } from '../data/dungeon';
import { ENEMIES } from '../data/enemies';
import { ITEMS, RECIPES, type ItemId } from '../data/items';
import {
  AFTER_BATTLE, AMULET, CHESTS, EVENTS, FAN, FIRE_USED, FIRST_NIGHT, GATES, GOALS, HOOK, HORN, LANDMARKS, LEVELS, MIRROR, MIRROR_TEXT, POST_TEXT, waterLevel, LOW_TIDE, MOUND_TEXT, MOUNDS, TIDE_TEXT, LAMP_TEXT, LEVERS, LIGHT_FOUND, LOST_LIMIT, LOST_ORDER, LOST_TEXT, OUTCOMES, STONE_ROOMS, STONES_SOLVED, PLACES, TORCHES, TORCH_TEXT, VILLAGERS, type Speaker, type Talk,
} from '../data/text';
import { TILE as T } from '../data/tiles';
import { BAGS, CHARMS, FIREFLY_MAP, FIREFLY_PRICE, FORGE, type CharmId } from '../data/charms';
import { CLOTH_HEAL, CLOTHS, type ClothId } from '../data/cloths';
import { STORES, type StoreId } from '../data/shop';
import { WEAPONS, type WeaponId } from '../data/weapons';
import { addPainted, isPainted, loadPainted, nightTint, type Broken, type PaintedPlace, type PaintedThing } from '../systems/painted';
import { Sign } from '../systems/signs';
import { artKey, loadSheet } from '../systems/art';
import { Npc } from '../entities/Npc';
import { Player } from '../entities/Player';
import { audio } from '../systems/audio';
import { addToBag, cook, countOf, entries, slotsUsed, storeMaterials, takeOne } from '../systems/bag';
import { addTime, darknessAt, isNight, MORNING, NIGHTFALL } from '../systems/clock';
import { addAir, addDarkness, addFire, addFog, addGlow, addNightLight, addSky, addSmoke, type Sky } from '../systems/effects';
import { EncounterTracker } from '../systems/EncounterTracker';
import { EmberPuzzle } from '../systems/EmberPuzzle';
import { bagSlots, buyBag, buyCharm, equip, forge, hitsLeft, ownedWeapons, repairAll, repairPrice, useWorkbench, weaponOf, wearCharm, wearCloth, weaveCloth } from '../systems/gear';
import { directionTo, look, newWorld } from '../systems/exploration';
import { hookLanding } from '../systems/HookLine';
import { InputController } from '../systems/InputController';
import { targetInFront } from '../systems/interaction';
import { LostPath, type Side } from '../systems/LostPath';
import type { Direction } from '../systems/movement';
import { noteWin, pagesKnown } from '../systems/notebook';
import { greeting, nowKnows, turnBack } from '../systems/memory';
import { CHAPTERS, TURNED_BACK } from '../data/story';
import { RUMOR } from '../data/burrows';
import { ECHO, NOTES, SONGS, type Note, type SongId } from '../data/songs';
import { songsKnown } from '../systems/flute';
import { FluteStage } from './FluteStage';
import { ALL_FIXED, REPAIRS, type RepairId } from '../data/repairs';
import { isFixed, repair, ridesFor } from '../systems/repairs';
import { finish, promisesMade, turnFor, type Turn } from '../systems/promises';
import { touch } from '../systems/touch';
import { readMoonPuzzle, type MoonPuzzle } from '../systems/MoonPuzzle';
import { session } from '../systems/SaveManager';
import { addScenery, type Scenery } from '../systems/scenery';
import { StonePuzzle, type Tile } from '../systems/StonePuzzle';
import { TorchPuzzle } from '../systems/TorchPuzzle';
import { forestPlace } from '../systems/paintedForest';
import { makeWorld, type TiledMap } from '../systems/worldgen';
import { addText } from '../ui/text';
import type { BattleResult } from './BattleScene';
import type { MenuItem, UIScene } from './UIScene';

/** Something the player can use by facing it and pressing the action key. */
interface Usable extends Direction {
  use: () => void;
}
/** An area on the floor that does something when stepped on. */
interface Trigger {
  area: Phaser.Geom.Rectangle;
  run: () => void;
}
interface Gate {
  name: string;
  area: Phaser.Geom.Rectangle;
  bars: Phaser.Physics.Arcade.StaticGroup;
  collider: Phaser.Physics.Arcade.Collider;
  usable: Usable;
}
type MapObject = Phaser.Types.Tilemaps.TiledObject;

const SAVE_EVERY_MS = 3000;
/** Lands with a map that starts dark, but never change. What was seen of them is kept in the save. */
const LANDS = ['mountain', 'sea', 'coast'] as const;
const isLand = (area: AreaId): area is (typeof LANDS)[number] => (LANDS as readonly AreaId[]).includes(area);
/** How long the player leans on a stone before it moves, and how long it slides. */
const PUSH_MS = 180;
const SLIDE_MS = 220;
/** Shown on the map of the village, in pixels. */
const VILLAGE_PLACES = ([['Mountain', 23.5, 2], ['Dock', 3, 21], ['Board', 26, 17], ['Kalesa', 41, 25], ['Home', 15, 16], ['Rosa', 38.5, 18], ['Store', 31.5, 16], ['Forest', 46.5, 21]] as const)
  .map(([label, x, y]) => ({ label, x: x * 16, y: y * 16, goal: false }));
const ULAP_PLACES = ([['Mountain', 4, 17], ['Loom', 22, 15], ['Fields', 10, 28], ['Old tree', 23.5, 30]] as const)
  .map(([label, x, y]) => ({ label, x: x * 16, y: y * 16, goal: false }));
/** How close the player must be to find a place, in pixels. */
const FIND_DISTANCE = 130;
/** Campfires under the open sky. Kidlat the horse can come here. */
const CAMPFIRES = ['campfire', 'swamp-campfire'];

/** Gives a still thing a collision box that is smaller or lower than its picture. */
function setBody(thing: Phaser.GameObjects.Sprite, x: number, y: number, width: number, height: number) {
  const body = thing.body as Phaser.Physics.Arcade.StaticBody;
  body.setSize(width, height);
  body.setOffset(body.offset.x + x - body.position.x, body.offset.y + y - body.position.y); // this also tells the physics world
}

/** The painted pictures of plants, for places where the painter did not put them. */
const PLANT_PICTURES: Partial<Record<ItemId, string>> = { herbs: 'herbs', tamarind: 'pods', bamboo: 'shoots', rice: 'sheaf', coconut: 'coco', capiz: 'capiz', crab: 'crab' };
/** How each part of the village looks before it is repaired. */
const BROKEN: Record<RepairId, Broken> = { lamps: { angle: 9, tint: 0x8c8478 }, garden: { tint: 0x9a7c60 }, kalesa: { angle: -4, tint: 0x8a8078 }, fiesta: { posts: true } };

/** Runs any Tiled map: village, forest and dungeon rooms. Only the map and data change. */
export class ExplorationScene extends Phaser.Scene {
  private player!: Player;
  private controls!: InputController;
  private prompt!: Phaser.GameObjects.Text;
  private usables: Usable[] = [];
  private triggers: Trigger[] = [];
  private gates: Gate[] = [];
  /** Fixed fights that are still to be won, by battle id. */
  private fights = new Map<string, Trigger>();
  private torches = new Map<string, Phaser.GameObjects.Sprite>();
  private flames = new Map<string, Phaser.GameObjects.Sprite>();
  private puzzle!: TorchPuzzle;
  private lastFeet: Direction = { x: 0, y: 0 };
  /** Kept when changing areas, so walking in and out does not reset the safe steps. */
  private readonly encounters = new EncounterTracker();
  /** True while the scene is changing: no walking, saving or using things. */
  private leaving = false;
  private scenery!: Scenery;
  /** Not null in places with the new painted art. */
  private painted: PaintedPlace | null = null;
  private sky: Sky | null = null;
  private lantern: Phaser.GameObjects.Image | null = null;
  private darkness: Phaser.GameObjects.Image | null = null;
  /** Places in the wild land, by name. */
  /** Villagers with a mark over their head while they need the player for a promise. */
  /** Things to use, with the place where the player uses them. */
  private signs: { sign: Sign; x: number; y: number }[] = [];
  private npcs: { npc: Npc; mark: Phaser.GameObjects.Text }[] = [];
  private talkingTo: Npc | null = null;
  private marks: { who: string; mark: Phaser.GameObjects.Text }[] = [];
  private covers: { gate: string; rock: Phaser.GameObjects.Image }[] = [];
  /** The dog with the tsinelas. It is only there in the morning. */
  private thief: { usable: Usable; dog: Phaser.GameObjects.Sprite } | null = null;
  /** Things that only show while they have something for a promise. */
  private guests: { who: string; image: Phaser.GameObjects.Image }[] = [];
  private dogs: Phaser.GameObjects.Sprite[] = [];
  /** Lights of the repaired road lamps. */
  private roadLights: Phaser.GameObjects.Image[] = [];
  private landmarks = new Map<string, Direction>();
  /** Parts of the map with their own fights, music and fog. */
  private regions: { id: AreaId; area: Phaser.Geom.Rectangle }[] = [];
  private zone: AreaId = 'village';
  private setFog: ((amount: number) => void) | null = null;
  /** The seed of the forest that is in memory now. */
  private builtSeed: number | null = null;
  private lastLook = '';
  private stonePuzzle: StonePuzzle | null = null;
  private stones: { body: Phaser.GameObjects.Zone; image: Phaser.GameObjects.Image }[] = [];
  private lamps: EmberPuzzle | null = null;
  private lampFlames: Phaser.GameObjects.Sprite[] = [];
  /** Sleeping mounds that the Song of Respect can open. */
  private mounds: { x: number; y: number; name: string; wake: () => void }[] = [];
  /** Pools and rafts. Each one changes with the tide. */
  private tides: { area: Phaser.Geom.Rectangle; set: (ms: number) => void; isOpen: () => boolean }[] = [];
  /** Mirrors that bend moonlight. Null in rooms without them. */
  private moon: { puzzle: MoonPuzzle; flag: string; light: Phaser.GameObjects.Graphics; mirrors: Phaser.GameObjects.Sprite[]; eyes: Phaser.GameObjects.Image[] } | null = null;
  /** Posts for the rope hook. */
  private posts: Tile[] = [];
  private groundLayer!: Phaser.Tilemaps.TilemapLayer;
  private solidLayer!: Phaser.Tilemaps.TilemapLayer;
  private pushed = 0;
  private lostPath = new LostPath(LOST_ORDER);
  /** Not null while the player holds the flute. */
  private flute: FluteStage | null = null;

  constructor() {
    super('Exploration');
  }

  private get ui() {
    return this.scene.get('UI') as UIScene;
  }

  /** The sheets of everyone who lives in a place. The swamp is a part of the forest. */
  private folkOf(area: AreaId) {
    const map = this.cache.tilemap.get(area === 'forest' ? 'swamp' : area).data as TiledMap;
    return (map.layers.find((l) => l.name === 'things')?.objects ?? []).filter((o) => o.type === 'npc').map((o) => VILLAGERS[o.name].look ?? o.name);
  }

  preload() {
    const { area } = session.state.data;
    loadSheet(this, 'people', ...Object.keys(WEAPONS).map((id) => `hero-${id}`), ...this.folkOf(area));
    if (isPainted(area)) loadPainted(this, area);
  }

  /** `at` is the name of a point on the map. Without it, the saved position is used. */
  create({ at, fainted, fixed }: { at?: string; fainted?: boolean; fixed?: { id: RepairId; all: boolean } } = {}) {
    const state = session.state;
    const area = state.data.area;
    if (!AREAS[area].dungeon) state.clear(FIRE_USED);
    if (area === 'village') state.data.picked = [];
    this.usables = [];
    this.triggers = [];
    this.gates = [];
    this.fights.clear();
    this.torches.clear();
    this.flames.clear();
    this.puzzle = new TorchPuzzle(Object.keys(TORCHES).sort((a, b) => TORCHES[a].order - TORCHES[b].order));
    this.leaving = false;
    this.roadLights = [];
    this.marks = [];
    this.npcs = [];
    this.signs = [];
    this.talkingTo = null;
    this.covers = [];
    this.dogs = [];
    this.guests = [];
    this.thief = null;
    this.landmarks.clear();
    this.regions = [];
    this.zone = area;
    this.setFog = null;
    this.lastLook = '';
    this.stonePuzzle = null;
    this.stones = [];
    this.lamps = null;
    this.lampFlames = [];
    this.tides = [];
    this.mounds = [];
    this.posts = [];
    this.moon = null;
    this.flute = null;
    if (area !== 'cave-lost') this.lostPath = new LostPath(LOST_ORDER);
    if (area === 'forest') this.prepareWorld(at === 'from-village');
    if (isLand(area)) state.data[area] ??= newWorld();

    const map = this.make.tilemap({ key: area });
    const tiles = map.addTilesetImage('placeholder', 'tiles');
    if (!tiles) throw new Error(`Map "${area}" has no "placeholder" tileset`);
    const layer = (name: string, depth: number) => {
      const result = map.createLayer(name, tiles) as Phaser.Tilemaps.TilemapLayer | null;
      if (!result) throw new Error(`Map "${area}" has no "${name}" layer`);
      return result.setDepth(depth);
    };
    const ground = layer('ground', 0);
    const solid = layer('solid', 1);
    this.groundLayer = ground;
    this.solidLayer = solid;
    const above = layer('above', 20); // drawn over the player
    this.painted = isPainted(area) ? addPainted(this, area, area === 'forest' ? forestPlace(this, this.cache.tilemap.get('forest').data as TiledMap) : undefined) : null;
    if (this.painted) for (const l of [ground, solid, above]) l.setVisible(false); // only their walls are needed
    this.scenery = this.painted ?? addScenery(this, ground, solid, above);
    if (!this.painted) addAir(this, AREAS[area].mood);
    this.darkness = AREAS[area].dungeon ? addDarkness(this) : null;
    this.sky = AREAS[area].dungeon || this.painted ? null : addSky(this);
    this.lantern = AREAS[area].dungeon || this.painted ? null : addNightLight(this, 0, 0, 1);

    const objects = map.getObjectLayer('things')?.objects ?? [];
    const pointAt = (name: string) => {
      const point = objects.find((o) => o.type === 'point' && o.name === name);
      return point ? { x: point.x!, y: point.y! } : null;
    };
    const blocked = (p: Direction) =>
      [ground, solid].some((l) => l.getTileAtWorldXY(p.x, p.y, true)?.properties?.collides);
    const saved = state.data.position;
    const start = (at ? pointAt(at) : saved && !blocked(saved) ? saved : null)
      ?? pointAt('spawn') ?? objects.filter((o) => o.type === 'point').map((o) => ({ x: o.x!, y: o.y! }))[0];
    if (!start) throw new Error(`Map "${area}" has no starting point`);

    this.controls = new InputController(this);
    this.player = new Player(this, 0, 0, () => session.state.data.weapon);
    if (AREAS[area].boat) this.player.sail(this.painted!);
    this.player.placeFeet(start);
    this.lastFeet = start;
    this.prompt = addText(this, 0, 0, '', '#16213a').setOrigin(0.5, 1).setDepth(30)
      .setPadding(3, 3, 3, 2).setBackgroundColor('#f9dc5c').setVisible(false);

    for (const l of [ground, solid]) {
      l.setCollisionByProperty({ collides: true });
      this.physics.add.collider(this.player, l);
    }
    for (const { x, y, w, h } of this.painted?.blocks ?? []) {
      const block = this.add.zone(x + w / 2, y + h / 2, w, h);
      this.physics.add.existing(block, true);
      this.physics.add.collider(this.player, block);
    }
    for (const object of objects) this.addObject(object);
    this.addStones(objects, solid);
    this.addLamps(objects, solid);
    this.addMoonlight(objects, solid);
    if (AREAS[area].dungeon) state.set(roomFlag(area));
    this.ui.setDungeon(dungeonOf(area) ?? null, area);
    const hasMap = area === 'village' || area === 'ulap' || this.land;
    this.ui.setMap(hasMap ? { tiles: this.cache.tilemap.get(area).data as TiledMap, world: this.land, title: this.land ? 'The land you know' : AREAS[area].title } : null);
    const { haze, fogClears } = AREAS[area];
    if (this.regions.length && this.painted) this.setFog = (amount) => this.painted!.setFog(1 + amount); // the swamp has more mist
    else if (this.regions.length) this.setFog = addFog(this, 0);
    else if (this.painted) this.painted.setFog(fogClears && state.has(fogClears) ? 0.5 : 1);
    else if (AREAS[area].fog) addFog(this, this.fogOf(area), 0xd6cfe2); // gray smoke
    if (haze && !this.painted && !(fogClears && state.has(fogClears))) pin(this.add.rectangle(-4, -4, 490, 282, 0x857d92, haze).setOrigin(0).setDepth(21));

    this.physics.world.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
    growCamera(this)
      .setBounds(0, 0, map.widthInPixels, map.heightInPixels)
      .setRoundPixels(true)
      .startFollow(this.focus(), true)
      .fadeIn(250);

    this.events.off('postupdate', this.moveLights, this).on('postupdate', this.moveLights, this);
    this.events.off('wake', this.onBattleEnd, this).on('wake', this.onBattleEnd, this);

    this.playMusic();
    this.drawTime();
    if (fainted) {
      this.showTurnedBack();
    } else if (fixed) {
      audio.sfx.find();
      this.ui.say('Village', [...REPAIRS[fixed.id].pages, ...(fixed.all ? ALL_FIXED : [])]);
    } else {
      if (!at?.startsWith('at-')) this.ui.showAreaName(AREAS[area].title);
      this.warnAboutWeapon(at);
      if (state.has('won-bakunawa') && !state.has('the-end')) this.talk(AFTER_BATTLE.bakunawa); // the game was closed before the ending
    }
    if (!this.painted) for (const { x, y } of AREAS[area].dogs ?? []) this.dogs.push(this.add.sprite(x, y, 'dog').setOrigin(0.5, 0.94).setDepth(10 + y * 0.001).play('dog'));
    this.showPromises();
    if (area === 'cave-entrance') state.set('found-cave');
    if (area === 'ulap') state.set('found-ulap');
    this.saveNow();
    this.time.addEvent({ delay: SAVE_EVERY_MS, loop: true, callback: () => this.saveNow() });
  }

  /** The camera follows whole pixels only. With fractions, things next to each other would round differently and shake. */
  private focus() {
    const { player } = this;
    return { get x() { return Math.round(player.x); }, get y() { return Math.round(player.y); } };
  }

  /** Runs after movement, so the light stays exactly on the player. */
  private moveLights() {
    const [x, y] = [Math.round(this.player.x), Math.round(this.player.y)];
    this.lantern?.setPosition(x, y);
    this.darkness?.setPosition(x, y);
    this.ui.followOnMap(this.player.feet);
  }

  /** Villagers do not walk through walls, or into the player or each other. */
  private readonly free = (x: number, y: number) => {
    for (const [dx, dy] of [[-6, -3], [6, -3], [-6, 3], [6, 3]]) if ([this.groundLayer, this.solidLayer].some((l) => l.getTileAtWorldXY(x + dx, y + dy, true)?.properties?.collides)) return false;
    if (this.painted?.blocks.some((b) => x > b.x - 7 && x < b.x + b.w + 7 && y > b.y - 5 && y < b.y + b.h + 5)) return false;
    return [this.player.feet, ...this.npcs.map(({ npc }) => npc.feet)].filter((one) => Math.hypot(one.x - x, (one.y - y) * 1.5) < 16).length < 2;
  };
  private liveVillage(ms: number) {
    if (!this.ui.talking) this.talkingTo = null;
    for (const { npc, mark } of this.npcs) {
      npc.live(ms, this.player.feet, npc === this.talkingTo, (x, y) => this.free(x, y) && !this.painted?.covered(x, y));
      mark.setPosition(Math.round(npc.feet.x), Math.round(npc.feet.y - npc.tall));
    }
  }

  update(_time: number, delta: number) {
    if (this.painted) this.painted.update(this.player.feet, delta, this.free);
    else this.scenery.update(this.player.feet, delta);
    this.liveVillage(Math.min(delta, 100));
    if (this.leaving) return this.player.move({ x: 0, y: 0 });
    const action = this.controls.actionPressed();
    if (this.ui.talking) {
      this.player.move({ x: 0, y: 0 });
      this.prompt.setVisible(false);
      if (action) this.ui.advance();
      return;
    }
    if (this.ui.menuOpen) {
      this.player.move({ x: 0, y: 0 });
      this.prompt.setVisible(false);
      return this.ui.menuInput(this.controls.verticalPressed(), action, this.controls.cancelPressed(), this.controls.horizontalPressed());
    }
    if (this.flute) {
      this.player.move({ x: 0, y: 0 });
      this.prompt.setVisible(false);
      const [note, put, cancel] = [this.controls.notePressed(), this.controls.flutePressed(), this.controls.cancelPressed()];
      return this.flute.update(Math.min(delta, 100), note, action, put || cancel);
    }
    if (this.startChapter()) return;
    if (this.controls.pausePressed()) return this.openPause();
    if (this.controls.bagPressed()) return this.openBag();
    if (this.controls.mapPressed()) return this.openMap();
    if (this.controls.flutePressed() && songsKnown(session.state).length) return this.playFlute();

    if (this.passTime(Math.min(delta, 100))) return;
    const direction = this.controls.direction();
    this.player.move(direction);
    if (this.pushStone(direction, delta)) return;
    const { x, y } = this.player.feet;
    const target = targetInFront({ x, y }, this.player.facing, this.usables);
    const landing = target ? null : this.hookTarget();
    this.showSigns(target);
    this.prompt.setText(touch.on ? 'A' : 'Space').setVisible(!!target || !!landing).setPosition(Math.round(this.player.x), Math.round(this.player.y) - 38);
    if (target && action) return target.use();
    if (landing && action) return this.flyTo(landing);
    const trigger = this.triggers.find((t) => t.area.contains(x, y));
    const walked = Math.hypot(x - this.lastFeet.x, y - this.lastFeet.y);
    this.lastFeet = { x, y };
    this.explore();
    if (trigger) return trigger.run();

    const { encounters, nightEncounters } = AREAS[this.zone];
    const safe = this.zone === 'village' && isFixed(session.state, 'lamps'); // monsters stay away from the light
    const danger = safe ? undefined : isNight(session.state.data.time) ? nightEncounters ?? encounters : encounters;
    const battle = danger && this.encounters.walk(walked, session.state.data.charm === 'tagabulag' ? { ...danger, chance: danger.chance / 2 } : danger);
    if (battle) this.startBattle(battle);
  }

  // ---- Day and night. Time stops inside the cave, in menus and in fights. ----

  private playMusic() {
    const { dungeon, timeless, night, mood, music } = AREAS[this.zone];
    const dark = !dungeon && !timeless && isNight(session.state.data.time);
    audio.music(dark ? 'night' : music, (flag) => session.state.has(flag));
    audio.ambience(night ? 'forest' : mood, dark || night ? 'night' : 'day');
  }

  private drawTime() {
    const { timeless, night } = AREAS[session.state.data.area];
    const dark = night ? 1 : timeless ? 0.8 : darknessAt(session.state.data.time);
    this.sky?.set(dark, timeless ? (night ? 0.9 : 0.45) : undefined);
    this.scenery.setNight(dark);
    if (this.painted) {
      this.player.setTint(nightTint(this.painted.dark));
      for (const { npc } of this.npcs) npc.setTint(nightTint(this.painted.dark, true));
    }
    for (const light of this.roadLights) light.setAlpha(dark);
    this.showPromises();
    this.lantern?.setAlpha(dark * 0.5);
  }

  /** Returns true if something opened because of the time. */
  private passTime(ms: number): boolean {
    const { state } = session;
    if (AREAS[state.data.area].dungeon || AREAS[state.data.area].timeless) return false;
    const before = isNight(state.data.time);
    state.data.time = addTime(state.data.time, ms);
    this.drawTime();
    return isNight(state.data.time) !== before && this.skyChanged();
  }

  /** Day became night, or night became day. Returns true if something opened. */
  private skyChanged(): boolean {
    const { state } = session, night = isNight(state.data.time);
    this.encounters.reset(); // some safe steps to get home
    this.playMusic();
    this.ui.showAreaName(night ? 'Night falls' : 'Morning');
    if (!night || state.has('first-night')) return false;
    state.set('first-night');
    this.ui.say('Night', FIRST_NIGHT);
    return true;
  }

  private addObject(object: MapObject) {
    const { type, name, x = 0, y = 0, width = 0, height = 0 } = object;
    const area = new Phaser.Geom.Rectangle(x, y, width, height);
    const prop = <T>(key: string) =>
      (object.properties as { name: string; value: T }[] | undefined)?.find((p) => p.name === key)?.value;

    if (type === 'exit') {
      this.triggers.push({ area, run: () => this.goTo(prop<AreaId>('to')!, prop<string>('at')!) });
    } else if (type === 'npc') {
      const { away, look = name } = VILLAGERS[name];
      if (away && session.state.has(away[0]) && !session.state.has(away[1])) return;
      const npc = new Npc(this, x, y, look);
      this.physics.add.collider(this.player, npc);
      this.marks.push({ who: name, mark: addText(this, x, y - npc.tall, '!', '#16213a').setOrigin(0.5, 1).setDepth(27).setPadding(3, 3, 2, 2).setBackgroundColor('#f9dc5c').setVisible(false) });
      this.npcs.push({ npc, mark: this.marks[this.marks.length - 1].mark });
      this.usables.push({
        get x() { return npc.feet.x; },
        get y() { return npc.feet.y; },
        use: () => {
          this.talkingTo = npc;
          npc.lookAt(this.player.feet);
          this.talk(VILLAGERS[name], look, this.takeGift(VILLAGERS[name]), name);
        },
      });
    } else if (type === 'look') {
      this.usables.push({ x, y, use: () => this.usePlace(name) });
    } else if (type === 'gather') {
      this.addPlant(name as ItemId, x, y);
    } else if (type === 'crop') {
      if (isFixed(session.state, 'garden')) this.addPlant(name as ItemId, x, y);
    } else if (type === 'cover') {
      this.addCover(name, area);
    } else if (type === 'find') {
      const dog = this.add.sprite(x, y, 'dog').setOrigin(0.5, 0.94).setDepth(10 + y * 0.001).play('dog').setVisible(false);
      this.thief = { dog, usable: { x, y, use: () => this.takeTsinelas() } };
    } else if (type === 'guest') {
      const image = this.add.image(x, y - prop<number>('up')!, name).setDepth(10 + (y + 16) * 0.001).setVisible(false);
      if (prop<boolean>('glows')) image.setDepth(26).setBlendMode(Phaser.BlendModes.ADD); // over the dark of the night
      this.guests.push({ who: prop<string>('who')!, image });
    } else if (type === 'repair') {
      this.addRepair(prop<RepairId>('repair')!, name, x, y);
    } else if (type === 'fight') {
      this.addFight(name, area);
    } else if (type === 'gate') {
      this.addGate(name, area);
    } else if (type === 'torch') {
      this.addTorch(name, x, y);
    } else if (type === 'lever') {
      this.addLever(name, x, y);
    } else if (type === 'lost') {
      this.triggers.push({ area, run: () => this.takeLostWay(name as Side) });
    } else if (type === 'step') {
      this.addStepFlame(Number(name.split('-')[1]), x, y);
    } else if (type === 'tide') {
      this.addTide(name as 'low' | 'high', area);
    } else if (type === 'water') {
      const [kind, level] = name.split('-');
      this.addCrossing(area, kind === 'pool', [T.bog, T.bog2, T.bog3], () => waterLevel((f) => session.state.has(f)), Number(level));
    } else if (type === 'wheel') {
      this.addWheel(Number(name.split('-')[1]), x, y);
    } else if (type === 'post') {
      this.addHookPost(name, x, y);
    } else if (type === 'tidestone') {
      this.addTideShell(name, x, y);
    } else if (type === 'mound') {
      this.addMound(name, x, y);
    } else if (type === 'chest') {
      this.addChest(name, x, y);
    } else if (type === 'place') {
      this.landmarks.set(name, { x, y });
    } else if (type === 'region') {
      this.regions.push({ id: name as AreaId, area });
    } else if (type === 'treasure') {
      this.addTreasure(x, y, prop<number>('coins')!);
    } else if (type === 'event' && !session.state.has(name) && !session.state.has('won-tikbalang')) {
      this.addEventTrigger(name, area, { x: prop<number>('showX')!, y: prop<number>('showY')! });
    }
  }

  private talk(speaker: Speaker, portrait?: string, extraPages: string[] = [], villager?: string) {
    const first = villager ? greeting(session.state, villager, speaker) : [];
    const usual = session.state.pick(speaker.talks);
    const news = usual.sets && !session.state.has(usual.sets); // the story does not wait until morning
    const turn = villager && !news ? turnFor(session.state, villager) : null;
    const talk = turn ? { pages: turn.step.pages } as typeof usual : speaker.night && !news && isNight(session.state.data.time) ? { pages: speaker.night } as typeof usual : usual;
    this.ui.say(speaker.name, [...first, ...talk.pages, ...extraPages].map((page) => this.fillDirections(page)), {
      portrait: portrait ?? speaker.portrait,
      onDone: () => {
        if (villager) nowKnows(session.state, villager, speaker);
        if (turn) this.finishTurn(turn);
        if (talk.sets === 'quest-done' || talk.sets === AMULET) audio.sfx.find();
        if (talk.sets) {
          session.state.set(talk.sets);
          this.openGates(); // some roads open because of a talk
        }
        this.saveNow();
        if (speaker.shop && !turn) this.openShop(speaker.shop);
        if (talk.choices) this.choose(speaker.name, talk.choices);
        if (talk.goes) this.goTo(talk.goes.to, talk.goes.at);
        if (talk.ending) this.end();
      },
    });
  }

  /** One more step of a promise is done. */
  private finishTurn(turn: Turn) {
    if (!finish(session.state, turn)) return;
    (turn.step.hint ? audio.sfx.pick : audio.sfx.find)();
    this.floatText(turn.step.hint ? 'New promise note' : 'Promise kept!');
    this.showPromises();
    this.saveNow();
    if (turn.step.teaches) this.learnSong(turn.step.teaches);
  }

  private choose(title: string, choices: NonNullable<Talk['choices']>) {
    this.ui.openMenu(title, () => choices.map(({ label, about, result }) => ({
      label, about,
      run: () => {
        this.ui.closeMenu();
        if (!result) return;
        const { name, portrait, pages, sets, heart, goes } = OUTCOMES[result];
        if (sets) session.state.set(sets);
        if (heart) session.state.addHeart();
        if (sets) audio.sfx.find();
        else if (result !== 'visit-city') audio.sfx.wrong();
        this.ui.say(name, pages, { portrait, onDone: () => this.goTo(goes.to, goes.at) });
      },
    })));
  }

  private usePlace(name: string) {
    const place = PLACES[name], turn = turnFor(session.state, name);
    if (turn) return this.ui.say(place.name, turn.step.pages, { portrait: place.portrait, onDone: () => this.finishTurn(turn) });
    if (name === 'echo-stone' && songsKnown(session.state).length && !session.state.has('echo-open')) return this.playEcho();
    if (place.effect === 'home') return this.openHome();
    if (name === 'village-board') return this.openBoard();
    if (isFixed(session.state, 'kalesa')) {
      if (name === 'kalesa') return this.openRides();
      if (CAMPFIRES.includes(name)) return this.openCampfire(place);
    }
    this.useSimplePlace(place);
  }

  private useSimplePlace(place: (typeof PLACES)[string]) {
    if (place.effect === 'rest-once' && session.state.has(FIRE_USED)) return this.talk(place);
    const blessed = session.state.has('nuno-blessing');
    this.talk(place);
    if (place.effect) audio.sfx.rest();
    if (place.effect === 'bless' && !blessed) {
      session.state.set('nuno-blessing');
      session.state.addHeart();
    } else if (place.effect) {
      session.state.heal();
    }
    if (place.effect === 'rest-once') session.state.set(FIRE_USED);
  }

  /** A creature appears for a moment, then fades away. Happens once. */
  private addEventTrigger(name: string, area: Phaser.Geom.Rectangle, show: Direction) {
    const event = EVENTS[name];
    const creature = this.add.sprite(show.x, show.y, event.sprite, 0).setDepth(10 + show.y * 0.001);
    creature.setFlipX(true);
    const trigger: Trigger = {
      area,
      run: () => {
        Phaser.Utils.Array.Remove(this.triggers, trigger);
        session.state.set(name);
        this.ui.say(event.name, event.pages, {
          onDone: () => this.tweens.add({ targets: creature, alpha: 0, duration: 700, onComplete: () => creature.destroy() }),
        });
      },
    };
    this.triggers.push(trigger);
  }

  // ---- The wild land: a new one for every trip, and a map that starts dark ----

  /** Makes the forest, or keeps the one already in memory. */
  private prepareWorld(fresh: boolean) {
    const { data } = session.state;
    if (fresh || !data.world) {
      data.world = newWorld();
      data.picked = [];
    }
    if (this.builtSeed === data.world.seed) return;
    const swamp = this.cache.tilemap.get('swamp').data as TiledMap;
    this.cache.tilemap.add('forest', { format: Phaser.Tilemaps.Formats.TILED_JSON, data: makeWorld(data.world.seed, swamp) });
    this.builtSeed = data.world.seed;
  }

  /** What the player has seen of the land they are in, or null for places without a dark map. */
  private get land() {
    const { data } = session.state, { area } = data;
    return area === 'forest' ? data.world : isLand(area) ? data[area] : null;
  }

  private fogOf(area: AreaId) {
    const { fog = 0, fogClears } = AREAS[area];
    return fogClears && session.state.has(fogClears) ? fog * 0.25 : fog;
  }

  /** Remembers what the player has seen, and tells them when they find a place. */
  private explore() {
    const { area } = session.state.data, world = this.land;
    if (!world) return;
    const { x, y } = this.player.feet;
    const [tx, ty] = [Math.floor(x / 16), Math.floor(y / 16)];
    if (this.lastLook === `${tx},${ty}`) return;
    this.lastLook = `${tx},${ty}`;
    if (look(world, tx, ty)) this.ui.repaintMap();

    const zone = this.regions.find((r) => r.area.contains(x, y))?.id ?? area;
    if (zone !== this.zone) {
      this.zone = zone;
      this.setFog?.(this.fogOf(zone));
      this.playMusic();
    }
    for (const [name, place] of this.landmarks) {
      if (world.found.includes(name) || Math.hypot(place.x - x, place.y - y) > FIND_DISTANCE) continue;
      world.found.push(name);
      if (name !== 'village') this.ui.showAreaName(LANDMARKS[name].title);
    }
  }

  private openMap() {
    const { state } = session;
    const { area } = state.data, world = this.land;
    if (dungeonOf(area)) return this.ui.openDungeonMap();
    if (area === 'village') return this.ui.openMap({ player: this.player.feet, places: VILLAGE_PLACES });
    if (area === 'ulap') return this.ui.openMap({ player: this.player.feet, places: ULAP_PLACES });
    if (!world) return this.ui.say('Map', ['You have no map of this place.']);
    const goal = state.pick(GOALS).at;
    // The golden hair of the Tikbalang shows the way, even to places not found yet.
    const known = [...this.landmarks].filter(([name]) => name === 'village' || world.found.includes(name) || (name === goal && state.has('won-tikbalang')));
    this.ui.openMap({
      player: this.player.feet,
      places: known.map(([name, { x, y }]) => ({ label: LANDMARKS[name].label, x, y, goal: name === goal })),
    });
  }

  /** Puts today's directions in a text: "{cave}" becomes "far to the east". */
  private fillDirections(page: string) {
    return page.replace(/\{(\w+)\}/g, (_, name: string) => {
      const place = this.landmarks.get(name);
      return place ? directionTo(this.player.feet, place) : 'somewhere';
    });
  }

  /** A chest with coins. Its place changes with the forest. */
  private addTreasure(x: number, y: number, coins: number) {
    const { data } = session.state;
    const id = `treasure:${x},${y}`;
    const chest = this.addSolid(x, y, data.picked.includes(id) ? 1 : 0), sign = this.boxSign('treasure', '', x, y, chest, () => data.picked.includes(id));
    this.usables.push({
      x, y,
      use: () => {
        if (data.picked.includes(id)) return this.ui.say('Chest', ['It is empty now.']);
        chest.setFrame(1);
        data.picked.push(id);
        sign?.();
        data.coins += coins;
        audio.sfx.find();
        this.floatText(`+${coins} coins`);
        this.saveNow();
      },
    });
  }

  // ---- Plants, bag and cooking ----

  private addPlant(item: ItemId, x: number, y: number) {
    const id = `${session.state.data.area}:${x},${y}`;
    if (session.state.data.picked.includes(id)) return;
    const painted = this.painted?.thing('gather', item, x, y);
    const sign = painted ? this.signFor(painted, x, y) : this.painted ? this.addSign(artKey('common'), PLANT_PICTURES[item]!, x, y + 5, [0.5, 0.78], x, y) : null;
    const plant = this.add.image(x, y, 'items', ITEMS[item].icon).setDepth(19); // in front of trees, so it is never hidden
    // A pale spot on the ground makes plants easy to notice.
    const spot = this.add.image(x, y + 2, 'glow').setDepth(18).setName(id).setScale(0.24).setTint(0xffffff).setTintMode(Phaser.TintModes.FILL).setAlpha(0.8);
    if (sign) for (const one of [plant, spot]) one.setVisible(false);
    this.tweens.add({ targets: plant, y: y - 2, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const usable: Usable = {
      x, y,
      use: () => {
        if (!addToBag(session.state.data.bag, item, bagSlots(session.state.data))) {
          return this.ui.say('Bag', ['Your bag is full. Store materials at home, or eat some food in the cave.']);
        }
        session.state.data.picked.push(id);
        Phaser.Utils.Array.Remove(this.usables, usable);
        this.tweens.killTweensOf(plant);
        plant.destroy();
        this.children.getByName(id)?.destroy();
        this.dropSign(sign);
        audio.sfx.pick();
        this.floatText(`+1 ${ITEMS[item].name}`);
        if (!session.state.has('learned-gathering')) {
          session.state.set('learned-gathering');
          this.ui.say('Bag', [`You picked ${ITEMS[item].name}! Press B to open your bag.`, 'You can cook at home. Plants grow back when you return to the village.']);
        }
      },
    };
    this.usables.push(usable);
  }

  /** Something the player can use. `ux` and `uy` are where the player uses it. */
  private addSign(key: string, frame: string, x: number, y: number, origin: [number, number], ux: number, uy: number, wide?: number) {
    const sign = new Sign(this, key, frame, x, y, origin, undefined, wide);
    this.signs.push({ sign, x: ux, y: uy });
    return sign;
  }
  /** Takes a painted thing off the map and puts it back with the signs. */
  private signFor(thing: PaintedThing, x: number, y: number) {
    thing.hide();
    return this.addSign(thing.frame.key, thing.frame.name, thing.x, thing.y, thing.origin, x, y, thing.wide);
  }
  private dropSign(sign: Sign | null) {
    this.signs = this.signs.filter((one) => one.sign !== sign);
    sign?.destroy();
  }
  private showSigns(target: Direction | null) {
    const time = this.time.now / 1000, tint = this.painted ? nightTint(this.painted.dark, true) : 0xffffff;
    for (const { sign, x, y } of this.signs) {
      sign.tint = tint;
      sign.update(!!target && target.x === x && target.y === y, time);
    }
  }

  private floatText(text: string) {
    const label = addText(this, Math.round(this.player.x), Math.round(this.player.y) - 42, text)
      .setOrigin(0.5, 1).setStroke('#14141f', 4).setDepth(31);
    const half = label.width / 2 + 2; // never cut off at the edge of the map
    label.setX(Math.round(Math.max(half, Math.min(this.physics.world.bounds.width - half, label.x))));
    this.tweens.add({ targets: label, y: label.y - 16, alpha: 0, duration: 1100, onComplete: () => label.destroy() });
  }

  /** Free food for a player who has none. Returns the page to show, if any. */
  private takeGift({ gift }: Speaker): string[] {
    const { bag } = session.state.data;
    if (!gift || bag[gift.item] || !addToBag(bag, gift.item, bagSlots(session.state.data))) return [];
    return [gift.page];
  }

  /** The big moon turns backwards over the village, and people forget. */
  private showTurnedBack() {
    const { state } = session, { loops } = state.data;
    const ending = loops % 100 > 10 && loops % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][loops % 10] ?? 'th';
    const pages = state.has('the-end') ? TURNED_BACK.after : state.has('won-buwaya') ? TURNED_BACK.remembered : loops <= 1 ? (state.has('won-kapre') ? TURNED_BACK.firstLate : TURNED_BACK.first) : TURNED_BACK.again;
    let sky: Phaser.GameObjects.GameObject[] = [];
    if (!state.has('the-end')) {
      const night = pin(this.add.rectangle(-4, -4, 490, 282, 0x0a1030).setOrigin(0).setDepth(60));
      const halo = pin(this.add.image(240, 92, 'glow').setBlendMode(Phaser.BlendModes.ADD).setDepth(61).setScale(3));
      const moon = pin(this.add.image(240, 92, 'big-moon').setDepth(62));
      this.tweens.add({ targets: moon, angle: -360, duration: 1800, ease: 'Cubic.easeInOut' });
      this.tweens.add({ targets: [night, halo, moon], alpha: 0, delay: 1700, duration: 900 });
      sky = [night, halo, moon];
    }
    this.ui.say('Morning', pages.map((page) => page.replace('{count}', `${loops}${ending}`)), { onDone: () => {
      this.tweens.killTweensOf(sky);
      for (const one of sky) one.destroy();
    } });
  }

  /** Shows the title of a chapter once, as soon as the player is free to read it. */
  private startChapter() {
    const { state } = session, now = CHAPTERS.indexOf(state.pick(CHAPTERS)) + 1;
    if (state.data.chapter >= now) return false;
    state.data.chapter = now;
    this.saveNow();
    this.encounters.reset(); // no fight while the title is on the screen
    this.ui.showChapter(now, CHAPTERS[now - 1].title);
    return true;
  }

  /** The story so far, newest first. */
  private openJournal() {
    const now = CHAPTERS.indexOf(session.state.pick(CHAPTERS));
    this.ui.openMenu('Your story', () => CHAPTERS.slice(0, now + 1).map(({ title, about }, i) => ({ label: `${i + 1}. ${title}`, about, run: () => {} })).reverse());
  }

  private openPromises() {
    const made = promisesMade(session.state).sort((a, b) => Number(a.kept) - Number(b.kept));
    this.ui.openMenu('Promises', () => made.map(({ name, kept, hint }) => ({ label: `${name}${kept ? ': kept' : ''}`, about: kept ? 'You kept this promise.' : hint, run: () => {} })));
  }

  /** Creatures the player met: how to handle them, and what people tell about them. */
  private openNotebook(selected = 0) {
    this.ui.openMenu('Creatures', () => pagesKnown(session.state).map(({ name, tip, tale, portrait }, i): MenuItem => ({
      label: name, about: `${tip}\n\nChoose to read.`,
      run: () => { this.ui.closeMenu(); this.ui.say(name, tale, { portrait, onDone: () => this.openNotebook(i) }); },
    })), { selected });
  }

  private openPause() {
    this.ui.openPause([
      { label: 'Your story', about: 'Read the chapters so far.', run: () => this.openJournal() },
      ...(promisesMade(session.state).length ? [{ label: 'Promises', about: 'Small things you said you would do for people.', run: () => this.openPromises() }] : []),
      ...(pagesKnown(session.state).length ? [{ label: 'Creatures', about: 'Who you met, and what people tell about them.', run: () => this.openNotebook() }] : []),
      { label: 'Save and quit', about: 'Back to the title. You continue from here.', run: () => this.quit() },
    ]);
  }
  private quit() {
    this.ui.closeMenu();
    this.leaving = true;
    this.saveNow();
    audio.ambience('');
    this.cameras.main.fadeOut(300);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.stop('UI');
      this.scene.start('MainMenu');
    });
  }

  private openBag() {
    const { data } = session.state;
    this.ui.openMenu(() => `Bag  ${slotsUsed(data.bag)}/${bagSlots(data)} slots`, () => [
      ...ownedWeapons(data).map((id): MenuItem => {
        const { name, icon, about, durability } = weaponOf(data, id);
        const left = hitsLeft(data, id);
        const condition = !durability ? '' : left ? ` ${Math.ceil((left / durability) * 100)}%` : ' (broken)';
        return {
          label: `${name}${condition}${data.weapon === id ? ' - in use' : ''}`, icon, held: data.weapon === id,
          about: left ? about : 'Broken. Repair it at home, or ask Mang Berting.',
          run: () => {
            if (equip(data, id)) audio.sfx.swing();
            else audio.sfx.wrong();
          },
        };
      }),
      ...entries(data.bag).map(([id, count]): MenuItem => ({
        label: ITEMS[id].name, count: String(count), icon: ITEMS[id].icon, about: ITEMS[id].about,
        run: () => this.eat(id),
      })),
      ...(data.charms.length ? [{ label: 'Charms', icon: CHARMS[data.charm ?? data.charms[0]].icon, about: data.charm ? `You wear: ${CHARMS[data.charm].name}.` : 'You wear none.', run: () => this.openCharms() }] : []),
      ...(data.cloths.length ? [{ label: 'Cloths', icon: CLOTHS[data.cloth ?? data.cloths[0]].icon, about: data.cloth ? `You wear: ${CLOTHS[data.cloth].name}.` : 'You wear none.', run: () => this.openCloths() }] : []),
      ...(songsKnown(session.state).length ? [{ label: 'Flute', icon: 31, about: 'A bamboo flute from Apo Ines. Play a song you know.', run: () => { this.ui.closeMenu(); this.playFlute(); } }] : []),
      { label: 'Journal', icon: 18, about: `Now: ${session.state.pick(GOALS).text || 'Enjoy the new morning.'}`, run: () => this.openJournal() },
      ...(promisesMade(session.state).length ? [{ label: 'Promises', icon: 18, about: 'Small things you said you would do for people.', run: () => this.openPromises() }] : []),
    ], { grid: true });
  }

  /** Reminds the player before a dungeon trip. */
  private warnAboutWeapon(at?: string) {
    const { data } = session.state;
    const { durability, name } = WEAPONS[data.weapon];
    if ((at !== 'from-forest' && at !== 'from-mountain' && at !== 'from-sea') || !AREAS[data.area].dungeon || !durability) return;
    if (hitsLeft(data, data.weapon) > durability / 4) return;
    this.ui.say(name, ['Your weapon is almost broken. You can repair it at home before going deeper.']);
  }

  private needsText(needs: Partial<Record<ItemId, number>>) {
    const { bag, storage } = session.state.data;
    return entries(needs).map(([id, need]) => `${ITEMS[id].name} ${countOf(id, bag, storage)}/${need}`).join(', ');
  }

  private openWorkbench() {
    const { data } = session.state;
    const ids = (Object.keys(WEAPONS) as WeaponId[]).filter((id) => WEAPONS[id].craft);
    this.ui.openMenu('Workbench', () => ids.map((id): MenuItem => {
      const { name, icon, about, durability, craft, repair } = WEAPONS[id];
      const owned = data.weapons[id] !== undefined;
      const perfect = data.weapons[id] === durability;
      return {
        label: `${perfect ? 'Ready:' : owned ? 'Repair' : 'Make'} ${name}`, icon,
        about: `${perfect ? 'In perfect condition.' : this.needsText((owned ? repair : craft)!)}\n${about}`,
        run: () => {
          const result = useWorkbench(data, id);
          if (result === 'made' || result === 'repaired') {
            audio.sfx.find();
            this.saveNow();
          } else if (result === 'missing') {
            audio.sfx.wrong();
          }
        },
      };
    }));
  }

  /** The sound of buying, or of not being able to. */
  private trade(ok: boolean, sound: () => void = audio.sfx.pick) {
    if (!ok) return audio.sfx.wrong();
    sound();
    this.saveNow();
  }

  private openShop(shop: NonNullable<Speaker['shop']>) {
    if (shop === 'forge') this.openForge();
    else if (shop === 'charms') this.openCharmShop();
    else if (shop === 'loom') this.openLoom();
    else if (shop === 'weaver') this.openWeaver();
    else this.openStore(shop === 'trade' ? 'ulap' : 'baryo');
  }

  /** The blacksmith: better weapons that stay better, and repairs for coins. */
  private openForge() {
    const { data } = session.state;
    this.ui.openMenu(() => `Forge  (${data.coins} coins)`, () => [
      ...ownedWeapons(data).map((id): MenuItem => {
        const { name, icon } = weaponOf(data, id), next = FORGE[data.forged[id] ?? 0];
        if (!next) return { label: `${name}: finished`, icon, about: 'Berting looks at it for a long time. "I cannot make it better. Nobody can."', run: () => audio.sfx.wrong() };
        return {
          label: `${next.name} ${name}: ${next.coins}`, icon, about: `${next.about} It never wears off.\n${this.needsText(next.needs)}`,
          run: () => this.trade(forge(data, id) === 'done', audio.sfx.find),
        };
      }),
      ...(repairPrice(data) ? [{ label: `Repair everything: ${repairPrice(data)}`, about: 'All your weapons, as good as new. No materials needed.', run: () => this.trade(repairAll(data)) }] : []),
    ]);
  }

  private openCharmShop() {
    const { data } = session.state;
    this.ui.openMenu(() => `Charms  (${data.coins} coins)`, () => (Object.keys(CHARMS) as CharmId[]).map((id): MenuItem => {
      const { name, icon, price, about } = CHARMS[id], owned = data.charms.includes(id);
      return { label: owned ? `${name}: yours` : `${name}: ${price}`, icon, about: owned ? `${about}\nChange charms in your bag.` : about, run: () => this.trade(buyCharm(data, id), audio.sfx.find) };
    }));
  }

  private openWeaver() {
    const { data } = session.state;
    this.ui.openMenu(() => `Weaver  (${data.coins} coins)`, () => {
      const next = BAGS[data.bagSize + 1], map = session.state.has(FIREFLY_MAP);
      return [
        next ? { label: `${next.name}: ${next.price}`, icon: 22, about: `A bigger bag, with ${next.slots} slots. Now you have ${bagSlots(data)}.`, run: () => this.trade(buyBag(data), audio.sfx.find) }
          : { label: 'Great Bayong: yours', icon: 22, about: 'The biggest bag she can weave.', run: () => audio.sfx.wrong() },
        {
          label: map ? 'Firefly Map: yours' : `Firefly Map: ${FIREFLY_PRICE}`, icon: 23, about: 'Shows the rooms and chests of every dungeon. Secret rooms stay secret.',
          run: () => {
            const ok = !map && data.coins >= FIREFLY_PRICE;
            if (ok) { data.coins -= FIREFLY_PRICE; session.state.set(FIREFLY_MAP); }
            this.trade(ok, audio.sfx.find);
          },
        },
      ];
    });
  }

  /** Lola Sinag: cloths that help in fights and in dungeons. */
  private openLoom() {
    const { data } = session.state;
    this.ui.openMenu(() => `Loom  (${data.coins} coins)`, () => (Object.keys(CLOTHS) as ClothId[]).map((id): MenuItem => {
      const { name, icon, coins, needs, about } = CLOTHS[id];
      if (data.cloths.includes(id)) return { label: `${name}: yours`, icon, about: `${about}\nWear it from your bag.`, run: () => audio.sfx.wrong() };
      return { label: `${name}: ${coins}`, icon, about: `${this.needsText(needs)}\n${about}`, run: () => this.trade(weaveCloth(data, id), audio.sfx.find) };
    }));
  }

  private openCloths() {
    const { data } = session.state;
    this.ui.openMenu('Wear one cloth', () => data.cloths.map((id): MenuItem => ({
      label: `${CLOTHS[id].name}${data.cloth === id ? ' - worn' : ''}`, icon: CLOTHS[id].icon, about: CLOTHS[id].about,
      run: () => { wearCloth(data, id); this.trade(true); },
    })));
  }

  /** In the bag: choose the one charm to wear. */
  private openCharms() {
    const { data } = session.state;
    this.ui.openMenu('Wear one charm', () => data.charms.map((id): MenuItem => ({
      label: `${CHARMS[id].name}${data.charm === id ? ' - worn' : ''}`, icon: CHARMS[id].icon, about: CHARMS[id].about,
      run: () => { wearCharm(data, id); this.trade(true); },
    })));
  }

  private openStore(id: StoreId) {
    const { data } = session.state, { title, hint, sells, buys } = STORES[id];
    const trade = (ok: boolean) => this.trade(ok);
    const sell = () => this.ui.openMenu(() => `Sell  (${data.coins} coins)`, () =>
      entries(data.bag).filter(([id]) => buys[id]).map(([id, count]) => ({
        label: `${ITEMS[id].name} x${count}: +${buys[id]}`, icon: ITEMS[id].icon, about: 'Sell one.',
        run: () => {
          takeOne(data.bag, id);
          data.coins += buys[id]!;
          trade(true);
        },
      })));
    this.ui.openMenu(() => `${title}  (${data.coins} coins)`, () => [
      { label: 'Sell materials', about: hint, run: sell },
      ...entries(sells).map(([id, price]): MenuItem => ({
        label: `${ITEMS[id].name}: ${price}`, icon: ITEMS[id].icon, about: `${ITEMS[id].about}\nYou have ${countOf(id, data.bag, data.storage)}.`,
        run: () => {
          const ok = data.coins >= price && addToBag(data.bag, id, bagSlots(data));
          if (ok) data.coins -= price;
          trade(ok);
        },
      })),
    ]);
  }

  private eat(id: ItemId) {
    const { data } = session.state;
    const { food, name } = ITEMS[id];
    if (!food) return;
    this.ui.closeMenu();
    if (!AREAS[data.area].dungeon) return this.ui.say(name, ['Save it for a dungeon, like the cave. You will need it there!']);
    const helps = data.hp < data.maxHp || (food.strong && !data.strong);
    if (!helps) return this.ui.say(name, ['You are not hungry right now.']);
    takeOne(data.bag, id);
    session.state.heal(food.heal + (data.cloth === 'terrace' ? CLOTH_HEAL : 0));
    if (food.strong) data.strong = true;
    audio.sfx.rest();
    this.saveNow();
    this.ui.say(name, [food.strong ? 'Sweet and filling! Your sword will hit twice as hard in the next fight.' : 'Delicious! You feel better.']);
  }

  private openHome() {
    const { bag, storage } = session.state.data;
    this.ui.openMenu('Home', () => [
      {
        label: isNight(session.state.data.time) ? 'Sleep until morning' : 'Rest', about: 'Heal all your hearts.',
        run: () => {
          this.ui.closeMenu();
          this.sleepIfNight();
          session.state.heal();
          audio.sfx.rest();
          this.talk(PLACES.home);
        },
      },
      { label: 'Workbench', about: 'Make and repair weapons.', run: () => this.openWorkbench() },
      { label: 'Cook', about: 'Make food for the cave.', run: () => this.openCooking() },
      {
        label: 'Store materials', about: 'Frees your bag. You can still cook with stored materials.',
        run: () => {
          const moved = storeMaterials(bag, storage);
          this.ui.closeMenu();
          this.saveNow();
          this.ui.say('Home', [moved ? `You stored ${moved} materials at home.` : 'You have no materials in your bag.']);
        },
      },
      ...(session.state.data.loops && !session.state.has('the-end') ? [{ label: 'Hold the mutya', about: 'The moon turns back, and this morning starts again. You keep everything you have.', run: () => this.repeatMorning() }] : []),
    ]);
  }

  private sleepIfNight() {
    if (!isNight(session.state.data.time)) return;
    session.state.data.time = MORNING;
    this.encounters.reset();
    this.cameras.main.fadeIn(900);
    this.drawTime();
    this.playMusic();
  }

  private openCooking() {
    const { bag, storage } = session.state.data;
    this.ui.openMenu('Cook', () => RECIPES.map((recipe): MenuItem => {
      const food = ITEMS[recipe.makes];
      return {
        label: `${food.name} (have ${bag[recipe.makes] ?? 0})`, icon: food.icon, about: `${this.needsText(recipe.needs)}\n${food.about}`,
        run: () => {
          const result = cook(recipe, bag, storage, bagSlots(session.state.data));
          if (result === 'cooked') {
            audio.sfx.find();
            return this.saveNow();
          }
          audio.sfx.wrong();
          if (result === 'missing') return;
          this.ui.closeMenu();
          this.ui.say('Cook', ['Your bag is full. Store some materials first.']);
        },
      };
    }));
  }

  // ---- Dungeon parts ----

  /** Chest (0 closed, 1 open) or torch stand (2). */
  private addSolid(x: number, y: number, frame: number) {
    const sprite = this.physics.add.staticSprite(x, y - 4, 'furniture', frame).setDepth(10 + (y + 8) * 0.001);
    (sprite.body as Phaser.Physics.Arcade.StaticBody).setSize(16, 14).setOffset(4, 9);
    this.physics.add.collider(this.player, sprite);
    return sprite;
  }

  /** The new picture of a chest. It gives back a way to show it open. */
  private boxSign(type: string, name: string, x: number, y: number, old: Phaser.GameObjects.Sprite, isOpen: () => boolean) {
    if (!this.painted) return null;
    const thing = this.painted.thing(type, name, x, y);
    thing?.hide(); // it can open, so the game draws it
    old.setVisible(false);
    const sign = this.addSign(artKey('common'), 'box', x, thing?.y ?? y + 6, [0.5, 28 / 36], x, y);
    const show = () => { sign.show(artKey('common'), isOpen() ? 'boxopen' : 'box'); sign.used = isOpen(); };
    show();
    return show;
  }

  private addChest(name: string, x: number, y: number) {
    const flag = `opened-${name}`;
    const chest = this.addSolid(x, y, session.state.has(flag) ? 1 : 0);
    const showOpen = this.boxSign('chest', name, x, y, chest, () => session.state.has(flag));
    this.usables.push({
      x, y,
      use: () => {
        if (session.state.has(flag)) return this.ui.say('Chest', ['It is empty now.']);
        chest.setFrame(1);
        audio.sfx.find();
        session.state.set(flag);
        showOpen?.();
        session.state.set(CHESTS[name].gives);
        this.receive(CHESTS[name]);
        this.saveNow();
        this.ui.say('Chest', CHESTS[name].pages);
      },
    });
  }

  private receive({ item, coins = 0, heart }: { item?: ItemId; coins?: number; heart?: boolean }) {
    const { data } = session.state;
    if (heart) session.state.addHeart();
    data.coins += coins;
    if (item && !addToBag(data.bag, item, bagSlots(data))) data.storage[item] = (data.storage[item] ?? 0) + 1;
  }

  private addMound(name: string, x: number, y: number) {
    const { state } = session, picture = () => (state.has(name) ? 'small-mound-open' : 'small-mound');
    const mound = this.addPost(picture(), x, y), thing = this.painted?.thing('mound', name, x, y), sign = thing ? this.signFor(thing, x, y) : null;
    if (sign) {
      sign.used = state.has(name);
      mound.setVisible(false);
      if (state.has(name)) addGlow(this, x, y - 2, 0.5, 0.5);
    }
    this.usables.push({ x, y, use: () => this.ui.say('Small mound', [state.has(name) ? MOUND_TEXT.open : MOUND_TEXT.asleep]) });
    this.mounds.push({
      x, y, name,
      wake: () => {
        state.set(name);
        this.receive(MOUNDS[name]);
        this.saveNow();
        mound.setTexture(picture());
        if (sign) sign.used = true;
        audio.sfx.find();
        addGlow(this, x, y - 2, 0.5, 0.5);
        this.ui.say('Small mound', MOUNDS[name].pages);
      },
    });
  }

  private addLever(name: string, x: number, y: number) {
    const { sets, page } = LEVERS[name];
    const lever = this.addSolid(x, y, session.state.has(sets) ? 4 : 3);
    this.usables.push({
      x, y,
      use: () => {
        if (session.state.has(sets)) return this.ui.say('Lever', ['It will not move back.']);
        session.state.set(sets);
        lever.setFrame(4);
        this.openGates();
        this.saveNow();
        this.ui.say('Lever', [page]);
      },
    });
  }

  // ---- Stones to push. They return to their places when the player leaves the room. ----

  private addStones(objects: MapObject[], solid: Phaser.Tilemaps.TilemapLayer) {
    const tiles = (type: string): Tile[] => objects.filter((o) => o.type === type).map((o) => ({ x: Math.floor(o.x! / 16), y: Math.floor(o.y! / 16) }));
    const plates = tiles('plate');
    if (!plates.length) return;
    const solved = session.state.has(STONE_ROOMS[session.state.data.area]!);
    this.stonePuzzle = new StonePuzzle(solved ? [...plates] : tiles('stone'), plates, ({ x, y }) => !solid.getTileAt(x, y));
    for (const { x, y } of plates) this.add.image(x * 16 + 8, y * 16 + 8, 'furniture', 5).setDepth(2);
    this.stones = this.stonePuzzle.stones.map(({ x, y }) => {
      const body = this.add.zone(x * 16 + 8, y * 16 + 8, 16, 16);
      this.physics.add.existing(body, true);
      this.physics.add.collider(this.player, body);
      return { body, image: this.add.image(body.x, body.y - 3, 'furniture', 6).setDepth(10 + (body.y + 6) * 0.001) };
    });
  }

  /** Call every frame. Leaning on a stone for a moment moves it one tile. Returns true if that solved the puzzle. */
  private pushStone({ x: dx, y: dy }: Direction, ms: number): boolean {
    const puzzle = this.stonePuzzle, { feet } = this.player;
    const index = !puzzle || puzzle.solved || (dx !== 0) === (dy !== 0) ? -1
      : puzzle.at({ x: Math.floor((feet.x + dx * 14) / 16), y: Math.floor((feet.y + dy * 13) / 16) });
    if (!puzzle || index < 0) {
      this.pushed = 0;
      return false;
    }
    this.pushed += ms;
    if (this.pushed < PUSH_MS) return false;
    this.pushed = 0;
    if (!puzzle.push(index, dx, dy)) return false;
    this.pushed = PUSH_MS - SLIDE_MS; // the next push waits until this one ends
    const { body, image } = this.stones[index], tile = puzzle.stones[index];
    body.setPosition(tile.x * 16 + 8, tile.y * 16 + 8);
    (body.body as Phaser.Physics.Arcade.StaticBody).updateFromGameObject();
    this.tweens.add({
      targets: image, x: body.x, y: body.y - 3, duration: SLIDE_MS,
      onUpdate: () => image.setPosition(Math.round(image.x), Math.round(image.y)).setDepth(10 + (image.y + 9) * 0.001),
    });
    if (puzzle.plates.some((p) => puzzle.at(p) === index)) audio.sfx.crash();
    else audio.sfx.block();
    if (!puzzle.solved) return false;
    session.state.set(STONE_ROOMS[session.state.data.area]!);
    this.openGates();
    this.saveNow();
    this.player.move({ x: 0, y: 0 });
    this.ui.say('Stones', [STONES_SOLVED]);
    return true;
  }

  // ---- The tide: low tide empties the pools, high tide lifts the rafts ----

  /** A pool that can be crossed at low tide, or a raft that can be crossed at high tide. */
  private addTide(open: 'low' | 'high', area: Phaser.Geom.Rectangle) {
    const water = AREAS[session.state.data.area].dungeon ? [T.sea, T.sea2, T.sea3] : [T.water, T.water2, T.water3]; // the same color as the sea around it
    this.addCrossing(area, open === 'low', water, () => (session.state.has(LOW_TIDE) ? 0 : 1), 1);
  }

  /**
   * Water that can sometimes be crossed. A pool is empty when the water is lower than `level`.
   * A log or raft works only when the water is exactly at `level`.
   */
  private addCrossing(area: Phaser.Geom.Rectangle, pool: boolean, water: number[], waterNow: () => number, level: number) {
    const { x, y, width, height, centerX, centerY } = area;
    const wall = this.add.zone(centerX, centerY, width, height);
    this.physics.add.existing(wall, true);
    this.physics.add.collider(this.player, wall);
    const body = wall.body as Phaser.Physics.Arcade.StaticBody;
    if (this.painted) return this.addPaintedCrossing(area, body, pool, waterNow, level);
    const cover = (tile: number, depth: number) => this.add.tileSprite(x, y, width, height, 'tile', tile - 1).setOrigin(0).setDepth(depth);
    const top = cover(pool ? water[0] : T.dock, 2);
    const hole = pool ? null : this.add.rectangle(x, y, width, height, 0x06142c, 0.6).setOrigin(0).setDepth(1.9);
    if (pool) {
      let frame = 0;
      this.time.addEvent({ delay: 380, loop: true, callback: () => top.setFrame(water[(frame = (frame + 1) % water.length)] - 1) });
    }
    const isOpen = () => (pool ? waterNow() < level : waterNow() === level);
    const set = (ms: number) => {
      const open = isOpen(), sunk = !pool && waterNow() > level;
      body.enable = !open;
      if (!pool) top.setTint(open ? 0xffffff : sunk ? 0x5a9a98 : 0x4c6480);
      this.tweens.add({ targets: top, alpha: pool ? (open ? 0 : 1) : sunk ? 0.3 : 1, y: pool || open || sunk ? y : y + 6, duration: ms });
      if (hole) this.tweens.add({ targets: hole, alpha: open || sunk ? 0 : 1, duration: ms });
    };
    set(0);
    this.tides.push({ area, set, isOpen });
  }

  /** The coast has a picture for high and for low tide. In the village only a small part of the shore dries up. */
  private addPaintedCrossing(area: Phaser.Geom.Rectangle, body: Phaser.Physics.Arcade.StaticBody, pool: boolean, waterNow: () => number, level: number) {
    const sand = session.state.data.area === 'coast' ? null : this.add.image(area.centerX, area.centerY, artKey('common'), 'lowsand').setDepth(1.55);
    const isOpen = () => (pool ? waterNow() < level : waterNow() === level);
    const set = (ms: number) => {
      body.enable = !isOpen();
      if (!sand) return this.painted!.setTide(waterNow(), ms);
      sand.setTint(nightTint(this.painted!.dark, true));
      this.tweens.add({ targets: sand, alpha: isOpen() ? 1 : 0, duration: ms });
    };
    set(0);
    this.tides.push({ area, set, isOpen });
  }

  /** Stand still while the water moves. */
  private moveWater(title: string) {
    this.leaving = true;
    shake(this, 700, 0.002);
    for (const tide of this.tides) tide.set(800);
    this.time.delayedCall(850, () => {
      this.leaving = false;
      this.saveNow();
    });
    this.ui.showAreaName(title);
  }

  /** A wheel that sets the water of the Sunken Roots to one level. */
  private addWheel(level: number, x: number, y: number) {
    const { state } = session, { flag, mark, page } = LEVELS[level];
    const wheel = this.addPost('water-wheel', x, y);
    addText(this, x, y - 36, mark, '#a8f4dc').setOrigin(0.5).setDepth(29);
    this.usables.push({
      x, y,
      use: () => {
        if (waterLevel((f) => state.has(f)) === level) return this.ui.say('Wheel', [`${page} already.`]);
        for (const other of LEVELS) if (other.flag) state.clear(other.flag);
        if (flag) state.set(flag);
        audio.sfx.gate();
        this.tweens.add({ targets: wheel, x: wheel.x + 1, duration: 60, yoyo: true, repeat: 5 });
        this.moveWater(page);
      },
    });
  }

  // ---- Moonlight and mirrors ----

  private addMoonlight(objects: MapObject[], solid: Phaser.Tilemaps.TilemapLayer) {
    const eyes = objects.filter((o) => o.type === 'eye');
    if (!eyes.length) return;
    const flag = eyes[0].name;
    // Light passes over water, but not through walls or smoke.
    const isFree = ({ x, y }: Tile) => {
      const tile = solid.getTileAt(x, y);
      return (!tile || !tile.properties?.collides) && x > 0 && y > 0 && x < solid.layer.width && y < solid.layer.height && !this.gates.some((g) => g.area.contains(x * 16 + 8, y * 16 + 8));
    };
    const puzzle = readMoonPuzzle(objects as { type: string; name: string }[], session.state.has(flag), isFree);
    for (const b of puzzle.beams) {
      this.add.image(b.x * 16 + 8, b.y * 16 + 8, 'moon-window').setDepth(6);
      addGlow(this, b.x * 16 + 8, b.y * 16 + 12, 0.7, 0.6);
    }
    this.moon = {
      puzzle, flag, light: this.add.graphics().setDepth(25).setBlendMode(Phaser.BlendModes.ADD),
      mirrors: puzzle.mirrors.map((m, i) => {
        const [x, y] = [m.x * 16 + 8, m.y * 16 + 8];
        this.usables.push({ x, y, use: () => this.turnMirror(i) });
        return this.addPost('mirror-a', x, y);
      }),
      eyes: puzzle.eyes.map((e) => {
        const [x, y] = [e.x * 16 + 8, e.y * 16 + 8];
        this.addPost('moon-eye', x, y);
        return this.add.image(x, y - 18, 'glow').setBlendMode(Phaser.BlendModes.ADD).setTint(0xbcd8ff).setDepth(26).setScale(0.6);
      }),
    };
    this.drawMoonlight();
  }

  private drawMoonlight() {
    if (!this.moon) return;
    const { puzzle, light, mirrors, eyes } = this.moon;
    const at = (t: Tile) => [t.x * 16 + 8, t.y * 16 - 6] as const; // the height of the mirrors
    light.clear();
    for (const beam of puzzle.beams) {
      const { path } = puzzle.trace(beam);
      for (const [width, color, alpha] of [[9, 0x4a78d8, 0.22], [5, 0x8cb8ff, 0.35], [2, 0xf4faff, 0.9]]) {
        light.lineStyle(width, color, alpha);
        path.slice(1).forEach((to, i) => light.lineBetween(...at(path[i]), ...at(to)));
      }
    }
    mirrors.forEach((mirror, i) => mirror.setTexture(puzzle.mirrors[i].lean === '/' ? 'mirror-a' : 'mirror-b'));
    const { lit } = puzzle;
    eyes.forEach((eye, i) => eye.setVisible(lit.has(i)));
  }

  private turnMirror(index: number) {
    const { puzzle, flag } = this.moon!;
    if (!session.state.has(MIRROR)) return this.ui.say('Mirror', [MIRROR_TEXT.asleep]);
    if (session.state.has(flag)) return;
    puzzle.turn(index);
    audio.sfx.pick();
    this.drawMoonlight();
    this.checkMoonlight();
  }

  private checkMoonlight() {
    if (!this.moon || session.state.has(this.moon.flag) || !this.moon.puzzle.solved) return;
    session.state.set(this.moon.flag);
    this.openGates();
    this.saveNow();
    audio.sfx.find();
    this.ui.say('Stone eye', [MIRROR_TEXT.solved]);
  }

  // ---- The rope hook ----

  private addPost(picture: string, x: number, y: number) {
    const post = this.physics.add.staticSprite(x, y + 8, picture).setOrigin(0.5, 1).setDepth(10 + (y + 8) * 0.001);
    setBody(post, x - 8, y - 6, 16, 14);
    this.physics.add.collider(this.player, post);
    return post;
  }

  private addHookPost(name: string, x: number, y: number) {
    const post = this.addPost('hook-post', x, y), thing = this.painted?.thing('post', name, x, y);
    if (thing) {
      this.signFor(thing, x, y).used = true;
      post.setVisible(false);
    }
    this.posts.push({ x: Math.floor(x / 16), y: Math.floor(y / 16) });
    this.usables.push({ x, y, use: () => this.ui.say('Post', [POST_TEXT]) });
  }

  /** The tile where the hook would bring the player now, or null. */
  private hookTarget(): Tile | null {
    if (!this.posts.length || !session.state.has(HOOK)) return null;
    const { x, y } = this.player.feet, middle = (t: Tile) => [t.x * 16 + 8, t.y * 16 + 8] as const;
    const wall = (t: Tile) => {
      const tile = this.solidLayer.getTileAt(t.x, t.y);
      return !!tile && tile.index !== T.sky && !!tile.properties?.collides;
    };
    const shut = (t: Tile) => this.gates.some((g) => g.area.contains(...middle(t)));
    const canStand = (t: Tile) => !this.solidLayer.getTileAt(t.x, t.y)?.properties?.collides && !this.groundLayer.getTileAt(t.x, t.y, true)?.properties?.collides
      && !shut(t) && this.tides.every((w) => w.isOpen() || !w.area.contains(...middle(t)));
    return hookLanding({ x: Math.floor(x / 16), y: Math.floor(y / 16) }, this.player.facing, this.posts, (t) => wall(t) || shut(t), canStand);
  }

  /** Throws the hook, then flies along the rope. */
  private flyTo(tile: Tile) {
    const { feet, facing } = this.player;
    const [dx, dy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[facing];
    const [x, y] = [tile.x * 16 + 8, tile.y * 16 + 10];
    const post = { x: x + dx * 16, y: y + dy * 16 - 14 };
    const rope = this.add.graphics().setDepth(27), tip = { x: feet.x, y: feet.y - 14 };
    const draw = () => rope.clear().lineStyle(3, 0x2e1a20).lineBetween(this.player.x, this.player.feet.y - 14, tip.x, tip.y)
      .lineStyle(1, 0xe6c37c).lineBetween(this.player.x, this.player.feet.y - 14, tip.x, tip.y).fillStyle(0xd8dcec).fillCircle(tip.x, tip.y, 3);
    const far = Math.hypot(post.x - tip.x, post.y - tip.y);
    this.leaving = true;
    this.prompt.setVisible(false);
    this.player.setVelocity(0, 0);
    this.player.body!.enable = false;
    audio.sfx.swing();
    this.tweens.add({
      targets: tip, x: post.x, y: post.y, duration: far * 1.6, onUpdate: draw,
      onComplete: () => {
        audio.sfx.block();
        const at = { ...feet };
        this.tweens.add({
          targets: at, x, y, duration: 120 + far * 2.6, ease: 'Quad.easeIn',
          onUpdate: () => {
            this.player.placeFeet(at);
            draw();
          },
          onComplete: () => {
            rope.destroy();
            this.player.placeFeet({ x, y });
            this.player.body!.enable = true;
            (this.player.body as Phaser.Physics.Arcade.Body).reset(this.player.x, this.player.y);
            this.lastFeet = { x, y };
            this.leaving = false;
            this.saveNow();
          },
        });
      },
    });
  }

  private turnTide() {
    const { state } = session, low = !state.has(LOW_TIDE);
    if (low) state.set(LOW_TIDE);
    else state.clear(LOW_TIDE);
    this.moveWater(low ? TIDE_TEXT.low : TIDE_TEXT.high);
  }

  /** A giant shell. The horn wakes it, and the tide turns everywhere. */
  private addTideShell(name: string, x: number, y: number) {
    const shell = this.physics.add.staticSprite(x, y - 8, 'tide-shell').setDepth(10 + (y + 8) * 0.001);
    setBody(shell, x - 10, y - 8, 20, 16);
    this.physics.add.collider(this.player, shell);
    const thing = this.painted?.thing('tidestone', name, x, y);
    if (this.painted) {
      if (thing) this.signFor(thing, x, y); else this.addSign(artKey('common'), 'tideshell', x, y + 6, [0.5, 0.792], x, y);
      shell.setVisible(false);
    }
    addGlow(this, x, y - 6, 0.5, 0.5);
    this.usables.push({
      x, y,
      use: () => {
        const { state } = session;
        if (!state.has(HORN)) return this.ui.say('Giant shell', [TIDE_TEXT.noHorn]);
        audio.sfx.horn();
        const horn = this.add.image(Math.round(this.player.x), Math.round(this.player.y) - 26, 'furniture', 13).setDepth(28);
        this.tweens.add({ targets: horn, scale: 1.25, duration: 200, yoyo: true, repeat: 1, onComplete: () => horn.destroy() });
        this.turnTide();
      },
    });
  }

  // ---- Lamps that are lit with the fan ----

  private addLamps(objects: MapObject[], solid: Phaser.Tilemaps.TilemapLayer) {
    const spots = objects.filter((o) => o.type === 'lamp').sort((a, b) => a.name.localeCompare(b.name));
    if (!spots.length) return;
    const puzzle = this.lamps = new EmberPuzzle(spots.map((o) => ({ x: Math.floor(o.x! / 16), y: Math.floor(o.y! / 16) })), ({ x, y }) => !solid.getTileAt(x, y));
    if (session.state.has('lamps-lit')) puzzle.lamps.forEach((_, i) => puzzle.lit.add(i));
    spots.forEach((o, i) => {
      const [x, y] = [o.x!, o.y!];
      this.addSolid(x, y, 2);
      this.lampFlames.push(this.add.sprite(x, y - 14, 'fire').play('fire').setDepth(10 + (y + 8.5) * 0.001));
      this.usables.push({ x, y, use: () => this.fanLamp(i) });
    });
    this.showLamps();
  }
  private showLamps() {
    this.lampFlames.forEach((flame, i) => flame.setVisible(this.lamps!.lit.has(i)));
  }

  private fanLamp(index: number) {
    const puzzle = this.lamps!;
    if (puzzle.solved) return;
    if (!puzzle.lit.has(index)) return this.ui.say('Lamp', [LAMP_TEXT.unlit]);
    if (!session.state.has(FAN)) return this.ui.say('Lamp', [LAMP_TEXT.noFan]);
    const [dx, dy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[this.player.facing];
    const { lamp, end } = puzzle.blow(index, dx, dy);
    this.waveFan(this.player.x + dx * 14, this.player.y + 6 + dy * 14);
    const from = this.lampFlames[index];
    const spark = this.add.sprite(from.x, from.y, 'fire').play('fire').setDepth(27);
    const [x, y] = [end.x * 16 + 8, end.y * 16 - 6];
    this.leaving = true; // wait until the flame arrives
    this.tweens.add({
      targets: spark, x, y, duration: 80 + Math.hypot(x - from.x, y - from.y) * 4,
      onComplete: () => {
        spark.destroy();
        this.leaving = false;
        if (lamp === null) return audio.sfx.block();
        audio.sfx.flame();
        this.showLamps();
        if (!puzzle.solved || session.state.has('lamps-lit')) return;
        session.state.set('lamps-lit');
        this.openGates();
        this.saveNow();
        this.ui.say('Lamps', [LAMP_TEXT.solved]);
      },
    });
  }

  private waveFan(x: number, y: number) {
    audio.sfx.dodge();
    const fan = this.add.image(Math.round(x), Math.round(y), 'furniture', 12).setDepth(28).setAngle(-35);
    this.tweens.add({ targets: fan, angle: 35, duration: 130, yoyo: true, repeat: 1, onComplete: () => fan.destroy() });
  }

  // ---- The endless hall: the Tikbalang's trick ----

  private addStepFlame(step: number, x: number, y: number) {
    this.addSolid(x, y, 2);
    if (session.state.has('path-found') || step < this.lostPath.steps) addFire(this, x, y - 14, 11);
    // After too many mistakes, a light shows the right way.
    if (step !== 0 || this.lostPath.mistakes < LOST_LIMIT || session.state.has('path-found')) return;
    const [lightX, lightY] = { north: [240, 40], south: [240, 250], west: [24, 144], east: [456, 144] }[this.lostPath.next];
    addFire(this, lightX, lightY, 11, 1.4);
  }

  private takeLostWay(side: Side) {
    if (session.state.has('path-found')) {
      if (side === 'north') return this.goTo('cave-shrine', 'from-cave-lost');
      return this.goTo('cave-lost', `at-${side === 'west' ? 'east' : 'west'}`);
    }
    const result = this.lostPath.take(side);
    const { mistakes } = this.lostPath;
    const back = { north: 'from-cave-cross', south: 'at-north', west: 'at-east', east: 'at-west' }[side];
    this.player.move({ x: 0, y: 0 });
    if (result === 'right') {
      audio.sfx.flame();
      return this.goTo('cave-lost', back);
    }
    if (result === 'out') {
      session.state.set('path-found');
      audio.sfx.find();
      return this.ui.say('Echo', [LOST_TEXT.out], { onDone: () => this.goTo('cave-shrine', 'from-cave-lost') });
    }
    audio.sfx.wrong();
    this.ui.say('Echo', mistakes === LOST_LIMIT ? [LOST_TEXT.wrong, ...LOST_TEXT.shirt] : [LOST_TEXT.wrong], { onDone: () => this.goTo('cave-lost', back) });
  }

  private addTorch(name: string, x: number, y: number) {
    const solved = session.state.has('torches-lit');
    const torch = this.addSolid(x, y, 2);
    this.torches.set(name, torch);
    if (solved) addFire(this, x, y - 14, 11);
    else this.flames.set(name, this.add.sprite(x, y - 14, 'fire').play('fire').setDepth(10 + (y + 8.5) * 0.001).setVisible(false));
    addText(this, x, y - 28, TORCHES[name].mark, '#c9b8e6').setOrigin(0.5).setDepth(29);
    if (solved) return;
    this.usables.push({ x, y, use: () => this.lightTorch(name) });
  }

  private lightTorch(name: string) {
    if (session.state.has('torches-lit')) return;
    const result = this.puzzle.light(name);
    this.flames.forEach((flame, key) => flame.setVisible(this.puzzle.lit.includes(key)));
    if (result === 'wrong') {
      audio.sfx.wrong();
      this.ui.say('Torch', [TORCH_TEXT.wrong]);
    } else if (result !== 'already') {
      audio.sfx.flame();
    }
    if (result === 'solved') {
      session.state.set('torches-lit');
      audio.sfx.gate();
      this.torches.forEach((lit) => addFire(this, lit.x, lit.y - 10, 11));
      this.ui.say('Torch', [TORCH_TEXT.solved]);
    }
  }

  private addGate(name: string, area: Phaser.Geom.Rectangle) {
    const { needs, key, smallKey, crack, rocks, jars, smoke, locked, opened } = GATES[name];
    const wasThere = this.painted?.thing('gate', name, area.x, area.y);
    if (session.state.has(needs)) return wasThere?.hide();
    const bars = this.physics.add.staticGroup();
    if (crack) this.addCrackedWall(bars, area);
    else if (rocks || jars || smoke) this.addObstacle(bars, area, !!smoke, jars ? 'pot' : 'rock');
    else for (let x = area.left; x < area.right; x += 16) {
      for (let y = area.top; y < area.bottom; y += 16) bars.create(x + 8, y + 8, 'things', GATES[name].roots ? 11 : 5).setDepth(GATES[name].roots ? 10 + y * 0.001 + 0.016 : 5).setScale(GATES[name].roots ? 1.5 : 1);
    }
    if (smallKey) bars.create(area.centerX, area.centerY + 2, 'furniture', 9).setDepth(5.1);
    if (wasThere) for (const bar of bars.getChildren()) (bar as Phaser.GameObjects.Sprite).setVisible(false).once('destroy', () => wasThere.hide());
    else if (this.painted && !smoke) this.paintGate(bars, area, jars ? 'jars' : rocks ? 'rock' : 'rootdoor');
    const collider = this.physics.add.collider(this.player, bars);
    const usable: Usable = {
      x: area.centerX, y: crack && area.width > 16 ? area.bottom - 4 : area.centerY,
      use: () => {
        const dungeon = dungeonOf(session.state.data.area);
        const canOpen = crack || (key && session.state.has(key)) || (smallKey && dungeon && keysHeld(dungeon, (f) => session.state.has(f)) > 0);
        if (!canOpen) return this.ui.say('Gate', [locked]);
        session.state.set(needs);
        if (smoke) this.waveFan(this.player.x, this.player.y);
        if (crack) {
          audio.sfx.crash();
          shake(this, 250, 0.006);
        }
        this.openGates();
        this.saveNow();
        this.ui.say('Gate', [opened], { onDone: () => this.checkMoonlight() });
      },
    };
    this.usables.push(usable);
    this.gates.push({ name, area, bars, collider, usable });
  }

  /** Shows painted things in place of the old bars. The door of roots is already on the map. */
  private paintGate(bars: Phaser.Physics.Arcade.StaticGroup, area: Phaser.Geom.Rectangle, kind: string) {
    const all = bars.getChildren() as Phaser.GameObjects.Sprite[], picture = kind === 'rootdoor' ? null : this.painted!.picture(kind);
    for (const bar of all) bar.setVisible(false);
    if (!picture) return;
    const spots = kind === 'jars' ? [[area.centerX, area.bottom - 14], [area.centerX - 3, area.bottom]] : [[area.left + 6, area.bottom], [area.right - 5, area.bottom - 1], [area.centerX, area.bottom + 3]];
    for (const [x, y] of spots) {
      const image = this.add.image(x, y, picture.key, picture.name).setOrigin(...picture.origin).setDepth(10 + y * 0.001).setTint(nightTint(this.painted!.dark, true));
      all[0].once('destroy', () => image.destroy());
    }
  }

  /** Rocks on a road, or smoke that moves slowly. */
  private addObstacle(bars: Phaser.Physics.Arcade.StaticGroup, area: Phaser.Geom.Rectangle, smoke: boolean, picture: string) {
    for (let x = area.left; x < area.right; x += 16) for (let y = area.top; y < area.bottom; y += 16) {
      const image: Phaser.GameObjects.Sprite = smoke ? bars.create(x + 8, y + 8, 'furniture', 10) : bars.create(x + 8, y + 6, picture);
      image.setDepth(10 + (y + 14) * 0.001);
      setBody(image, x, y, 16, 16); // the picture is wider than its tile
      if (!smoke) continue;
      const blowAway = addSmoke(this, x + 8, y + 8, image.depth + 0.002);
      image.setVisible(false).once('destroy', blowAway); // only its body is needed
    }
  }

  /** Looks like the wall around it, except for thin cracks. */
  private addCrackedWall(bars: Phaser.Physics.Arcade.StaticGroup, area: Phaser.Geom.Rectangle) {
    if (area.width === 16) { // a side wall
      const top = AREAS[session.state.data.area].mood === 'tree' ? T.barkTop : T.caveTop;
      for (let y = area.top; y < area.bottom; y += 16) bars.create(area.centerX, y + 8, 'tile', top - 1).setDepth(5);
      bars.create(area.centerX, area.centerY, 'furniture', 7).setDepth(5.1).setTint(0xffc27a);
      return;
    }
    const { mood } = AREAS[session.state.data.area];
    const look = mood === 'coral' ? [T.coralTop, T.coralWall] : mood === 'roots' ? [T.barkTop, T.barkWall] : mood === 'temple' ? [T.moonTop, T.moonWall] : null;
    for (let x = area.left; x < area.right; x += 16) {
      bars.create(x + 8, area.top + 8, 'tile', (look?.[0] ?? T.caveTop) - 1).setDepth(5);
      bars.create(x + 8, area.top + 24, look ? 'tile' : 'cliff', look ? look[1] - 1 : 6 + ((x / 16) % 6)).setDepth(5);
    }
    bars.create(area.centerX, area.top + 22, 'furniture', 7).setDepth(5.1);
  }

  /** Opens every gate in this room whose flag is now set. */
  /** Solid rock painted over a secret room, until its gate is open. */
  private addCover(gate: string, area: Phaser.Geom.Rectangle) {
    if (session.state.has(GATES[gate].needs)) return;
    for (let x = area.left; x < area.right; x += 16) for (let y = area.top; y < area.bottom; y += 16) this.covers.push({ gate, rock: this.add.image(x + 8, y + 8, 'tile', T.caveTop - 1).setDepth(20.5) });
  }

  private openGates() {
    this.covers = this.covers.filter(({ gate, rock }) => {
      if (!session.state.has(GATES[gate].needs)) return true;
      this.tweens.add({ targets: rock, alpha: 0, duration: 500, onComplete: () => rock.destroy() });
      return false;
    });
    for (const gate of this.gates.filter((g) => session.state.has(GATES[g.name].needs))) {
      Phaser.Utils.Array.Remove(this.gates, gate);
      Phaser.Utils.Array.Remove(this.usables, gate.usable);
      gate.collider.destroy(); // first, or it keeps checking bars that are gone
      gate.bars.destroy(true);
      audio.sfx.gate();
    }
    this.drawMoonlight(); // it may shine through now
  }

  // ---- Fights ----

  private addFight(id: string, area: Phaser.Geom.Rectangle) {
    if (session.state.has(`won-${id}`)) return this.painted?.lightNear(area.centerX, area.centerY, false);
    const { waiting, needs } = BATTLES[id];
    if (waiting && !(this.painted && LIGHTS.includes(id))) { // the lost lights are painted already
      // Behind the line that starts the fight: above a wide one, to the right of a tall one.
      const [wx, wy] = area.height > area.width ? [area.centerX + 90, area.centerY] : [area.centerX, area.top - 45];
      const creature = this.add.sprite(wx, wy, waiting, 0).setDepth(5).setName(`waiting-${id}`);
      const tint = ENEMIES[BATTLES[id].enemies[0]].tint;
      if (tint) creature.setTint(tint);
    }
    const trigger = { area, run: () => { if (!needs || session.state.has(needs)) this.startBattle(id); } };
    this.triggers.push(trigger);
    this.fights.set(id, trigger);
  }

  /** This scene only sleeps during a fight, so the player's place and the world stay the same. */
  private startBattle(id: string) {
    this.leaving = true;
    this.prompt.setVisible(false);
    this.player.move({ x: 0, y: 0 });
    audio.music('');
    audio.ambience('');
    audio.sfx.encounter();
    this.cameras.main.flash(180, 255, 255, 255);
    this.time.delayedCall(260, () => this.cameras.main.flash(180, 255, 255, 255));
    this.time.delayedCall(560, () => {
      this.scene.launch('Battle', { id });
      this.scene.bringToTop('UI');
      this.scene.sleep();
    });
  }

  private startMorningAgain() {
    const { state } = session;
    state.heal();
    state.data.time = MORNING;
    state.data.world = null; // the forest forgets its shape too
    if (!state.has('the-end')) turnBack(state);
    state.data.area = 'village';
    state.data.position = null;
    session.save();
    this.scene.restart({ at: 'home', fainted: true });
  }

  private onBattleEnd(_systems: unknown, { id, outcome }: BattleResult) {
    this.controls.reset();
    this.encounters.reset();
    if (outcome === 'faint') {
      return this.startMorningAgain();
    }
    this.leaving = false;
    this.cameras.main.fadeIn(250);
    this.playMusic();
    const fight = this.fights.get(id);
    if (outcome === 'win' && noteWin(session.state, id).length) this.floatText('New page: Creatures');
    if (outcome === 'win' && fight) {
      this.fights.delete(id);
      this.painted?.lightNear(this.player.feet.x, this.player.feet.y, false);
      Phaser.Utils.Array.Remove(this.triggers, fight);
      session.state.set(`won-${id}`);
      this.children.getByName(`waiting-${id}`)?.destroy();
      this.openGates();
      if (LIGHTS.includes(id)) {
        const found = LIGHTS.filter((l) => session.state.has(`won-${l}`)).length;
        if (found === LIGHTS.length) session.state.set('lights-found');
        audio.sfx.find();
        this.ui.say('Light', [`${LIGHT_FOUND} (${found} of ${LIGHTS.length})`]);
      }
      if (AFTER_BATTLE[id]) this.talk(AFTER_BATTLE[id]);
    }
    this.saveNow();
  }

  // ---- The village: repairs and the kalesa ----

  /** Marks who needs the player now, and shows the dog in the garden while it is there. */
  private showPromises() {
    const { state } = session;
    for (const { who, mark } of this.marks) mark.setVisible(!!turnFor(state, who));
    for (const { who, image } of this.guests) image.setVisible(!!turnFor(state, who));
    if (!this.thief) return;
    const { dog, usable } = this.thief, here = !!turnFor(state, 'find');
    for (const other of this.dogs) other.setVisible(!here); // there is only one dog
    if (dog.visible === here) return;
    dog.setVisible(here);
    if (here) this.usables.push(usable);
    else Phaser.Utils.Array.Remove(this.usables, usable);
  }

  private takeTsinelas() {
    const turn = turnFor(session.state, 'find');
    if (!turn) return;
    this.ui.say('Dog', turn.step.pages, { onDone: () => this.finishTurn(turn) });
  }

  /** The same as falling, but by choice. Nobody has to lose a fight to see the morning again. */
  private repeatMorning() {
    this.ui.closeMenu();
    this.leaving = true;
    this.cameras.main.fadeOut(500);
    this.cameras.main.once('camerafadeoutcomplete', () => this.startMorningAgain());
  }

  private addRepair(id: RepairId, picture: string, x: number, y: number) {
    const done = isFixed(session.state, id), flat = id === 'garden', thing = this.painted?.thing('repair', picture, x, y);
    if (thing) {
      if (done) return;
      thing.breakIt(BROKEN[id]);
      return;
    }
    this.add.image(Math.round(x), Math.round(y), done ? picture : `${picture}-old`).setOrigin(0.5, 1).setDepth(flat ? 2 : 10 + (y - 4) * 0.001);
    if (done && id === 'lamps') this.roadLights.push(addNightLight(this, x, y - 38, 1));
  }

  private openBoard() {
    const { state } = session;
    this.ui.openMenu(() => `Village board  (${state.data.coins} coins)`, () => [...(Object.keys(REPAIRS) as RepairId[]).map((id): MenuItem => {
      const { name, price, about, done } = REPAIRS[id];
      if (isFixed(state, id)) return { label: `${name}: fixed`, about: done, run: () => audio.sfx.blip() };
      return {
        label: `${name}: ${price}`, about,
        run: () => {
          const result = repair(state, id);
          if (result === 'no') return audio.sfx.wrong();
          this.ui.closeMenu();
          this.saveNow();
          this.leaving = true;
          audio.sfx.block(); // hammers
          this.cameras.main.fadeOut(400);
          this.cameras.main.once('camerafadeoutcomplete', () => this.scene.restart({ fixed: { id, all: result === 'all' } }));
        },
      };
    }), { label: 'A rumor', about: RUMOR, run: () => audio.sfx.blip() }]);
  }

  // ---- The flute ----

  private takeFlute(options: Omit<ConstructorParameters<typeof FluteStage>[1], 'songs' | 'onNote' | 'onClose'>, other?: Direction) {
    this.player.move({ x: 0, y: 0 });
    this.flute = new FluteStage(this.ui, {
      ...options, songs: songsKnown(session.state),
      onNote: (note, mine) => this.floatNote(note, mine || !other ? { x: this.player.x, y: this.player.y - 26 } : other),
      onClose: () => { this.flute = null; this.playMusic(); },
    });
  }
  private playFlute() {
    this.takeFlute({ title: 'Bamboo flute', onSong: ({ id }) => {
      if (id === 'road') return this.songOfTheRoad();
      if (id === 'moon') return this.songOfTheMoon();
      if (id === 'tide') return this.songOfTheTide();
      if (id === 'respect') return this.songOfRespect();
      this.ui.say('Lullaby', ['Everything around you becomes a little quieter. Somewhere, something yawns.', 'In a fight, a Tiyanak falls asleep when it hears this.']);
    } });
  }
  private learnSong(id: SongId) {
    this.takeFlute({ title: '', echo: [SONGS[id].notes], onEcho: () => this.floatText(`Learned: ${SONGS[id].name}`) });
  }
  private playEcho() {
    const { feet } = this.player, stone = this.usables.filter((u) => Math.hypot(u.x - feet.x, u.y - feet.y) < 48).sort((a, b) => Math.hypot(a.x - feet.x, a.y - feet.y) - Math.hypot(b.x - feet.x, b.y - feet.y))[0];
    this.takeFlute({ title: '', echo: ECHO, onEcho: () => {
      session.state.set('echo-open');
      shake(this, 250, 0.004);
      this.openGates();
      this.saveNow();
      this.ui.say('Echo stone', ['The stone hums your melody back, louder and louder. Next to it, the rocks roll away!']);
    } }, stone && { x: stone.x, y: stone.y - 40 });
  }
  /** A small light in the color of the note floats up. */
  private floatNote(note: Note, { x, y }: Direction) {
    const light = this.add.image(Math.round(x), Math.round(y), 'glow').setScale(0.3).setTint(NOTES[note].color).setBlendMode(Phaser.BlendModes.ADD).setDepth(31);
    this.tweens.add({ targets: light, x: x + Phaser.Math.Between(-14, 14), y: y - 26, alpha: 0, duration: 1000, onComplete: () => light.destroy() });
  }

  /** Songs only work under the open sky. */
  private get openSky() {
    const { dungeon, timeless, boat } = AREAS[this.zone];
    return !dungeon && !timeless && !boat;
  }
  private songOfTheRoad() {
    if (!this.openSky) return this.ui.say('Song of the Road', ['The song sounds small here. No horse can hear it.']);
    if (!isFixed(session.state, 'kalesa')) return this.ui.say('Song of the Road', ['Far away, a little horse answers! But its kalesa is still broken. The village board says what it needs.']);
    this.openRides(session.state.data.area !== 'village');
  }
  /** The moon runs over the sky, and night becomes day, or day becomes night. */
  private songOfTheMoon() {
    const { state } = session;
    if (!this.openSky) return this.ui.say('Song of the Moon', ['The song sounds small here. The moon cannot hear it.']);
    this.leaving = true;
    const night = isNight(state.data.time);
    const shade = pin(this.add.rectangle(-4, -4, 490, 282, 0x0a1030).setOrigin(0).setDepth(60).setAlpha(0));
    const moon = pin(this.add.image(240, night ? 80 : 320, 'big-moon').setDepth(61));
    if (night) moon.setAlpha(0);
    this.tweens.add({ targets: shade, alpha: 0.85, duration: 600, yoyo: true, hold: 900 });
    this.tweens.add({ targets: moon, y: pinnedY(night ? 320 : 80), alpha: { from: 1, to: 1 }, angle: night ? 90 : -90, delay: 300, duration: 1300, ease: 'Sine.easeInOut' });
    this.time.delayedCall(1200, () => {
      state.data.time = night ? MORNING : NIGHTFALL;
      this.drawTime();
    });
    this.time.delayedCall(2100, () => {
      shade.destroy();
      moon.destroy();
      this.leaving = false;
      this.skyChanged();
      this.saveNow();
    });
  }

  /** Turns the tide without a giant shell. Not in the caves: their puzzles need the shells. */
  private songOfTheTide() {
    const { feet } = this.player, no = (page: string) => this.ui.say('Song of the Tide', [page]);
    if (!this.openSky) return no(TIDE_TEXT.cave);
    if (!this.tides.length) return no(TIDE_TEXT.far);
    // A little wider than the water, so it can never close over the player.
    if (this.tides.some(({ area: a }) => feet.x > a.x - 8 && feet.x < a.right + 8 && feet.y > a.y - 8 && feet.y < a.bottom + 8)) return no(TIDE_TEXT.inWater);
    this.turnTide();
  }

  /** Greets the nearest sleeping mound. */
  private songOfRespect() {
    const { feet } = this.player, near = this.mounds.find(({ x, y, name }) => !session.state.has(name) && Math.hypot(x - feet.x, y - feet.y) < 56);
    if (near) near.wake();
    else this.ui.say('Song of Respect', [MOUND_TEXT.nobody]);
  }

  /** `home`: the player is somewhere else, so the village is on the list too. */
  private openRides(home = false) {
    const village = { label: 'Home', about: 'Ride home to the village.', to: 'village' as AreaId, at: session.state.data.area === 'coast' ? 'from-sea' : 'kalesa' };
    const rides = [...(home ? [village] : []), ...ridesFor(session.state)];
    if (!rides.length) return this.ui.say('Kalesa', ['Kidlat shakes his head. He only goes to places you already reached.']);
    this.ui.openMenu('Where to?', () => rides.map(({ label, about, to, at }): MenuItem => ({
      label, about,
      run: () => {
        this.ui.closeMenu();
        if (to === 'forest') session.state.data.world = null; // a new trip, so a new forest
        audio.sfx.block();
        this.goTo(to, at);
      },
    })));
  }

  private openCampfire(place: (typeof PLACES)[string]) {
    this.ui.openMenu('Campfire', () => [
      { label: 'Rest', about: 'Heal all your hearts.', run: () => { this.ui.closeMenu(); this.useSimplePlace(place); } },
      {
        label: 'Whistle for the kalesa', about: 'Ride home to the village.',
        run: () => {
          this.ui.closeMenu();
          audio.sfx.dodge();
          this.goTo('village', session.state.data.area === 'coast' ? 'from-sea' : 'kalesa');
        },
      },
    ]);
  }

  private goTo(area: AreaId, at: string) {
    this.leaving = true;
    this.cameras.main.fadeOut(200);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      session.state.data.area = area;
      this.scene.restart({ at });
    });
  }

  /** Saves the player at home on a new morning, then shows the ending. */
  private end() {
    const { data } = session.state;
    this.leaving = true;
    data.area = 'village';
    data.position = null;
    data.time = MORNING;
    session.state.heal();
    session.save();
    this.cameras.main.fadeOut(900, 255, 255, 255);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.stop('UI');
      this.scene.start('Story', { opening: false }); // without this, Phaser gives the old value again
    });
  }

  private saveNow() {
    if (this.leaving) return;
    session.state.data.position = this.player.feet;
    session.save();
  }
}
