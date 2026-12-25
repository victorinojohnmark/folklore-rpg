export interface BattleConfig {
  enemies: string[];
  arena: 'forest' | 'cave' | 'swamp';
  music: 'battle' | 'boss';
  /** The player can run away from random fights only. */
  canEscape: boolean;
  /** Shown before the fight starts. */
  intro?: string[];
  /** Show the intro only the first time. */
  introOnce?: boolean;
  /** Picture for the intro. */
  portrait?: string;
  /** This creature waits in the room before the fight. */
  waiting?: string;
  /** The fight only starts once this flag is set. */
  needs?: string;
}

const random = (enemies: string[]): BattleConfig => ({ enemies, arena: 'forest', music: 'battle', canEscape: true });

const swamp = (enemies: string[]): BattleConfig => ({ ...random(enemies), arena: 'swamp' });
const light = (enemies: string[]): BattleConfig => ({ ...swamp(enemies), canEscape: false, waiting: 'santelmo', needs: 'lady-met' });

/** The three fights of the swamp quest. */
export const LIGHTS = ['light-1', 'light-2', 'light-3'];

export const BATTLES: Record<string, BattleConfig> = {
  'forest-aswang': random(['aswang']),
  'forest-tiyanak': random(['tiyanak']),
  'forest-pair': random(['aswang', 'aswang']),
  'swamp-santelmo': swamp(['santelmo']),
  'swamp-pair': swamp(['santelmo', 'santelmo']),
  'swamp-mixed': swamp(['santelmo', 'aswang']),
  'swamp-tiyanak': swamp(['tiyanak', 'tiyanak']),
  'light-1': { ...light(['santelmo']), introOnce: true, intro: ['The Santelmo burns brighter. It throws fire!', 'Move between the flames, or strike them out of the air with your weapon.'] },
  'light-2': light(['santelmo', 'tiyanak']),
  'light-3': light(['santelmo', 'santelmo']),
  'night-manananggal': {
    ...random(['manananggal']), introOnce: true,
    intro: ['A Manananggal! She left her lower half standing on the ground, and flies without it.', 'Strike her lower half and she will panic. That is your chance!'],
  },
  'first-fight': {
    enemies: ['aswang'], arena: 'forest', music: 'battle', canEscape: false,
    intro: ['Wings beat above you. An Aswang dives at travelers on this road!', 'SPACE swings your sword. SHIFT dodges, and nothing can hurt you while you dodge.', 'When its eyes turn red, it is about to leap. Move aside, then strike while it is tired!'],
  },
  'hall-fight': { enemies: ['aswang', 'aswang'], arena: 'cave', music: 'battle', canEscape: false },
  'cross-fight': { enemies: ['tiyanak', 'aswang'], arena: 'cave', music: 'battle', canEscape: false },
  'nest-fight': {
    enemies: ['old-aswang'], arena: 'cave', music: 'boss', canEscape: false, waiting: 'aswang',
    intro: ['Old bones crack under your feet. Something very old opens its wings.', 'It leaps three times in a row! Keep moving, and strike when it rests.'],
  },
  'treasure-fight': { enemies: ['tiyanak', 'aswang'], arena: 'cave', music: 'battle', canEscape: false },
  tikbalang: {
    enemies: ['tikbalang'], arena: 'cave', music: 'boss', canEscape: false, waiting: 'tikbalang', portrait: 'tikbalang',
    intro: ['Another human? You came to steal from me, like the others!', 'Then run in circles until you are lost forever!'],
  },
};
