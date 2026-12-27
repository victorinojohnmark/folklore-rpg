import type { ItemId } from './items';

export interface AttackConfig {
  /** Walking speed, pixels per second. */
  speed: number;
  /** Warning time before a dash. */
  windupMs: number;
  dashSpeed: number;
  dashMs: number;
  /** How many dashes in a row. */
  dashes: number;
  /** Rest after the dashes. This is the player's chance to strike. */
  tiredMs: number;
}
export type ShotLook = 'ember' | 'drop' | 'moon-stone';
export interface EnemyConfig extends AttackConfig {
  name: string;
  sprite: string;
  hp: number;
  /** In half hearts. */
  damage: number;
  /** Dropped when it is driven away. */
  coins: number;
  /** Size of its body, in pixels from the middle. */
  radius: number;
  /** circle: moves around you. lure: sits and waits. stalk: walks toward you. dive: swims under the water or flies too high, where nothing can hit it. */
  approach: 'circle' | 'lure' | 'stalk' | 'dive';
  /** Shortest time between attacks. */
  approachMs: number;
  /** Throws fire instead of dashing. `spread` is the angle between shots, in degrees. */
  shots?: { count: number; speed: number; spread: number; image?: ShotLook };
  /** Throws shots first, then dashes, and so on. */
  mixed?: boolean;
  /** Its shell stops every hit, except while it rests. */
  shell?: boolean;
  /** Her lower half stands in the arena. Hitting it makes her panic. */
  legs?: boolean;
  /** A color over the picture, for a special one of its kind. */
  tint?: number;
  /** Walks with its back to the player, and turns only to attack. */
  backward?: boolean;
  /** An item it is scared of. One in the bag gives the player a good start. */
  fears?: ItemId;
  /** Grows when it is angry. */
  swells?: boolean;
  /** A wide attack, before every second normal one. `warnMs` is the warning, `ms` the attack, `at` (0 to 1) when it begins to hurt. */
  wide?: { warnMs: number; ms: number; at: number };
  /** Bosses only: changes at half health. */
  enraged?: Partial<AttackConfig> & { rocks: number };
}

export const ENEMIES: Record<string, EnemyConfig> = {
  aswang: {
    name: 'Aswang', sprite: 'aswang', hp: 3, damage: 1, coins: 4, radius: 15,
    approach: 'circle', speed: 65, approachMs: 1300,
    windupMs: 600, dashSpeed: 230, dashMs: 650, dashes: 1, tiredMs: 1000,
  },
  'old-aswang': {
    name: 'Old Aswang', sprite: 'aswang', tint: 0xff9c8c, hp: 10, damage: 2, coins: 20, radius: 15,
    approach: 'circle', speed: 80, approachMs: 1000,
    windupMs: 520, dashSpeed: 250, dashMs: 600, dashes: 3, tiredMs: 1500,
  },
  tiyanak: {
    name: 'Tiyanak', sprite: 'tiyanak', hp: 4, damage: 2, coins: 6, radius: 12,
    approach: 'lure', speed: 0, approachMs: 500,
    windupMs: 450, dashSpeed: 260, dashMs: 330, dashes: 2, tiredMs: 1300,
  },
  sigbin: {
    name: 'Sigbin', sprite: 'sigbin', hp: 5, damage: 1, coins: 8, radius: 15, backward: true,
    approach: 'circle', speed: 80, approachMs: 1100,
    windupMs: 550, dashSpeed: 260, dashMs: 480, dashes: 2, tiredMs: 1000,
  },
  kapre: {
    name: 'Kapre', sprite: 'kapre', hp: 24, damage: 2, coins: 50, radius: 24,
    approach: 'stalk', speed: 30, approachMs: 1200,
    windupMs: 800, dashSpeed: 0, dashMs: 700, dashes: 2, tiredMs: 1900,
    mixed: true, shots: { count: 0, speed: 0, spread: 0 }, // he throws nothing: his fists hit the ground, then he jumps
    enraged: { speed: 42, windupMs: 650, dashes: 3, rocks: 0 },
  },
  alimango: {
    name: 'Giant Alimango', sprite: 'alimango', hp: 4, damage: 1, coins: 9, radius: 15, shell: true,
    approach: 'circle', speed: 70, approachMs: 900,
    windupMs: 600, dashSpeed: 250, dashMs: 480, dashes: 1, tiredMs: 1900,
  },
  siyokoy: {
    name: 'Siyokoy', sprite: 'siyokoy', hp: 28, damage: 2, coins: 60, radius: 22, mixed: true,
    approach: 'stalk', speed: 38, approachMs: 1100,
    windupMs: 750, dashSpeed: 280, dashMs: 800, dashes: 2, tiredMs: 1900,
    shots: { count: 7, speed: 120, spread: 20, image: 'drop' },
    wide: { warnMs: 850, ms: 950, at: 0.3 },
    enraged: { speed: 48, windupMs: 600, dashes: 3, rocks: 3 },
  },
  berberoka: {
    name: 'Berberoka', sprite: 'berberoka', hp: 16, damage: 2, coins: 30, radius: 24, fears: 'crab', swells: true,
    approach: 'stalk', speed: 32, approachMs: 1200,
    windupMs: 800, dashSpeed: 0, dashMs: 300, dashes: 2, tiredMs: 1900,
    shots: { count: 6, speed: 105, spread: 17, image: 'drop' },
    wide: { warnMs: 800, ms: 1500, at: 0.15 },
    enraged: { speed: 40, windupMs: 650, dashes: 3, rocks: 0 },
  },
  buwaya: {
    name: 'The Old One', sprite: 'buwaya', hp: 30, damage: 2, coins: 70, radius: 24,
    approach: 'dive', speed: 85, approachMs: 1500,
    windupMs: 700, dashSpeed: 300, dashMs: 620, dashes: 1, tiredMs: 2100,
    wide: { warnMs: 1500, ms: 1000, at: 0.1 },
    enraged: { speed: 105, windupMs: 560, dashes: 2, rocks: 3 },
  },
  'shadow-aswang': {
    name: 'Shadow', sprite: 'aswang', tint: 0x7868d0, hp: 6, damage: 2, coins: 12, radius: 15,
    approach: 'circle', speed: 80, approachMs: 1000,
    windupMs: 520, dashSpeed: 250, dashMs: 600, dashes: 2, tiredMs: 1100,
  },
  'shadow-sigbin': {
    name: 'Shadow', sprite: 'sigbin', tint: 0x7868d0, hp: 7, damage: 2, coins: 12, radius: 15, backward: true,
    approach: 'circle', speed: 85, approachMs: 1000,
    windupMs: 500, dashSpeed: 270, dashMs: 480, dashes: 2, tiredMs: 1000,
  },
  'shadow-tikbalang': {
    name: 'Silent Shadow', sprite: 'tikbalang', tint: 0x7868d0, hp: 20, damage: 2, coins: 40, radius: 22,
    approach: 'stalk', speed: 48, approachMs: 1100,
    windupMs: 700, dashSpeed: 310, dashMs: 1300, dashes: 2, tiredMs: 1700,
    wide: { warnMs: 750, ms: 950, at: 0.3 },
    enraged: { speed: 60, windupMs: 560, dashes: 3, rocks: 2 },
  },
  bakunawa: {
    name: 'Bakunawa', sprite: 'bakunawa', hp: 40, damage: 2, coins: 100, radius: 26, mixed: true,
    approach: 'dive', speed: 80, approachMs: 1500,
    windupMs: 750, dashSpeed: 300, dashMs: 800, dashes: 2, tiredMs: 1900, // his own attacks are in entities/Serpent.ts
    shots: { count: 9, speed: 125, spread: 14, image: 'moon-stone' },
    enraged: { speed: 100, windupMs: 620, dashes: 3, rocks: 0 },
  },
  santelmo: {
    name: 'Santelmo', sprite: 'santelmo', hp: 4, damage: 1, coins: 8, radius: 12,
    approach: 'circle', speed: 45, approachMs: 1100,
    windupMs: 700, dashSpeed: 0, dashMs: 250, dashes: 2, tiredMs: 1300,
    shots: { count: 3, speed: 125, spread: 24 },
  },
  manananggal: {
    name: 'Manananggal', sprite: 'manananggal', hp: 8, damage: 2, coins: 12, radius: 15, legs: true,
    approach: 'circle', speed: 75, approachMs: 1200,
    windupMs: 550, dashSpeed: 240, dashMs: 600, dashes: 2, tiredMs: 1000,
  },
  tikbalang: {
    name: 'Tikbalang', sprite: 'tikbalang', hp: 16, damage: 2, coins: 30, radius: 22,
    approach: 'stalk', speed: 35, approachMs: 1300,
    windupMs: 800, dashSpeed: 290, dashMs: 1500, dashes: 1, tiredMs: 1700,
    wide: { warnMs: 750, ms: 950, at: 0.3 },
    enraged: { speed: 50, windupMs: 600, dashes: 2, rocks: 4 },
  },
};
