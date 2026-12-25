export interface BattleConfig {
  enemies: string[];
  arena: 'forest' | 'cave';
  music: 'battle' | 'boss';
  /** The player can run away from random fights only. */
  canEscape: boolean;
  /** Shown before the fight starts. */
  intro?: string[];
  /** Show the intro only the first time. */
  introOnce?: boolean;
  /** This creature waits in the room before the fight. */
  waiting?: string;
}

const random = (enemies: string[]): BattleConfig => ({ enemies, arena: 'forest', music: 'battle', canEscape: true });

export const BATTLES: Record<string, BattleConfig> = {
  'forest-aswang': random(['aswang']),
  'forest-tiyanak': random(['tiyanak']),
  'forest-pair': random(['aswang', 'aswang']),
  'night-manananggal': {
    ...random(['manananggal']), introOnce: true,
    intro: ['A Manananggal! She left her lower half standing on the ground, and flies without it.', 'Strike her lower half and she will panic. That is your chance!'],
  },
  'first-fight': {
    enemies: ['aswang'], arena: 'forest', music: 'battle', canEscape: false,
    intro: ['Wings beat above you. An Aswang dives at travelers near the bridge!', 'SPACE swings your sword. SHIFT dodges, and nothing can hurt you while you dodge.', 'When its eyes turn red, it is about to swoop. Move aside, then strike while it is tired!'],
  },
  'hall-fight': { enemies: ['aswang', 'aswang'], arena: 'cave', music: 'battle', canEscape: false },
  'treasure-fight': { enemies: ['tiyanak', 'aswang'], arena: 'cave', music: 'battle', canEscape: false },
  tikbalang: {
    enemies: ['tikbalang'], arena: 'cave', music: 'boss', canEscape: false, waiting: 'tikbalang',
    intro: ['Another human? You came to steal from me, like the others!', 'Then run in circles until you are lost forever!'],
  },
};
