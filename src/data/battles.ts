import type { FightPlaceId } from './fightPlaces';

export interface BattleConfig {
  enemies: string[];
  place: FightPlaceId;
  music: 'battle' | 'boss' | 'boss-tree' | 'boss-sea' | 'boss-roots' | 'finale';
  /** The player can run away from random fights only. */
  canEscape: boolean;
  /** Four gongs in the corners. Their noise brings down a creature that flies too high. */
  gongs?: boolean;
  /** Said when the boss has half its health left. Then everyone makes noise, and it falls. */
  midway?: string[];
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

const random = (enemies: string[]): BattleConfig => ({ enemies, place: 'barrio', music: 'battle', canEscape: true });

const mountain = (enemies: string[]): BattleConfig => ({ ...random(enemies), place: 'path' });
const swamp = (enemies: string[]): BattleConfig => ({ ...random(enemies), place: 'marsh' });
const coast = (enemies: string[]): BattleConfig => ({ ...random(enemies), place: 'beach' });
const coral = (enemies: string[]): BattleConfig => ({ enemies, place: 'palace', music: 'battle', canEscape: false });
const roots = (enemies: string[]): BattleConfig => ({ enemies, place: 'roots', music: 'battle', canEscape: false });
const temple = (enemies: string[]): BattleConfig => ({ enemies, place: 'sky', music: 'battle', canEscape: false });
const light = (enemies: string[]): BattleConfig => ({ ...swamp(enemies), canEscape: false, waiting: 'santelmo', needs: 'lady-met' });

/** The three fights of the swamp quest. */
export const LIGHTS = ['light-1', 'light-2', 'light-3'];

export const BATTLES: Record<string, BattleConfig> = {
  'forest-aswang': random(['aswang']),
  'forest-tiyanak': random(['tiyanak']),
  'burrow-fight': { ...random(['tiyanak', 'aswang', 'tiyanak']), place: 'burrow', canEscape: false, intro: ['Small bones on the floor. Something in the dark stops chewing.', 'It is not alone.'] },
  'forest-pair': random(['aswang', 'aswang']),
  'swamp-santelmo': swamp(['santelmo']),
  'swamp-pair': swamp(['santelmo', 'santelmo']),
  'swamp-mixed': swamp(['santelmo', 'aswang']),
  'swamp-tiyanak': swamp(['tiyanak', 'tiyanak']),
  'mountain-sigbin': { ...mountain(['sigbin']), introOnce: true, intro: ['A Sigbin! It walks backwards, with its head low between its legs.', 'When its ears stand up, it turns and jumps at you. Twice!'] },
  'mountain-pair': mountain(['sigbin', 'sigbin']),
  'mountain-mixed': mountain(['sigbin', 'tiyanak']),
  'coast-crab': { ...coast(['alimango']), introOnce: true, intro: ['A giant Alimango! Its shell is as hard as stone.', 'Your sword cannot hurt it while it walks. Dodge its jump, then strike while it rests!'] },
  'coast-pair': coast(['alimango', 'alimango']),
  'coast-mixed': coast(['alimango', 'santelmo']),
  'coast-night': { ...coast(['manananggal']), place: 'coast' },
  'tide-fight': { ...coral(['alimango']), introOnce: true, intro: ['A giant Alimango guards the way! Strike while it rests. Its shell stops everything else.'] },
  'nets-fight': coral(['alimango', 'santelmo']),
  'shell-fight': coral(['alimango', 'alimango']),
  'garden-fight': coral(['santelmo', 'santelmo']),
  'deep-fight': coral(['alimango', 'alimango', 'santelmo']),
  siyokoy: {
    enemies: ['siyokoy'], place: 'palace', music: 'boss-sea', canEscape: false, waiting: 'siyokoy', portrait: 'siyokoy',
    intro: ['Grrlk! A dry one, in MY hall! Who let you breathe down here?', 'You want my shiny stone? With it, the sea obeys ME. Soon all the land will be sea!', 'Come closer, little fish food!'],
  },
  'wheel-fight': roots(['santelmo', 'tiyanak']),
  'well-fight': roots(['aswang', 'aswang']),
  'moss-fight': roots(['tiyanak', 'tiyanak', 'santelmo']),
  'road-fight': roots(['alimango', 'sigbin']),
  berberoka: {
    ...roots(['berberoka']), place: 'river', music: 'boss-roots', waiting: 'berberoka',
    intro: ['Glub! Fish on dry ground! Pretty fish! Come and take them, come, come...', 'Then I let ALL the water back in! Glub glub glub!'],
  },
  buwaya: {
    ...roots(['buwaya']), music: 'boss-roots', waiting: 'buwaya', portrait: 'buwaya',
    intro: ['...More of you. More iron. More pain.', 'I carried your grandfathers over this river. And you put a SPEAR in my back!', '(It dives when it moves, and nothing can reach it there. Wait until it bites!)'],
  },
  'pale-fight': temple(['shadow-aswang', 'shadow-aswang']),
  'eyes-fight': temple(['shadow-sigbin', 'santelmo', 'santelmo']),
  'stair-fight': temple(['shadow-sigbin', 'shadow-aswang']),
  'silent-shadow': {
    ...temple(['shadow-tikbalang']), music: 'boss', waiting: 'tikbalang',
    intro: ['It has the shape of the Tikbalang, but it makes no sound. Someone cut this shadow out of the night.'],
  },
  bakunawa: {
    ...temple(['bakunawa']), music: 'finale', portrait: 'bakunawa', needs: 'stones-placed', gongs: true,
    intro: [
      'You again. You fell, and still you come back, with three little lights. Shall they all forget you once more, small one?',
      'Do not be afraid, small one. The dark is quiet. It is only... very, very quiet.',
      '(It flies too high for your weapon. Strike a bright GONG! It hates noise, and falls. Dark gongs need time.)',
    ],
    midway: [
      '(The Bakunawa opens its mouth, and swallows the moon. Everything turns dark.)',
      '(You wait for the morning to come back. But then, from far away: a pot. A pan. A drum. They are awake. They REMEMBER you!)',
      '"RETURN OUR MOON! RETURN OUR MOON!" The Kapre stamps his feet. The Sirena sings. Even the old crocodile roars!',
    ],
  },
  'heart-fight': { enemies: ['sigbin', 'aswang'], place: 'balete', music: 'battle', canEscape: false },
  'hollow-fight': { enemies: ['sigbin', 'sigbin'], place: 'balete', music: 'battle', canEscape: false },
  'store-fight': { enemies: ['santelmo', 'tiyanak'], place: 'balete', music: 'battle', canEscape: false },
  'branch-fight': { enemies: ['sigbin', 'santelmo'], place: 'balete', music: 'battle', canEscape: false },
  kapre: {
    enemies: ['kapre'], place: 'balete', music: 'boss-tree', canEscape: false, waiting: 'kapre', portrait: 'kapre',
    intro: ['Hm? A small one, in my house? You put out my smoke!', 'You do not know what you are doing! If the sky sees through my smoke, all is lost!', 'Out! Before I shake you out like a dry leaf!'],
  },
  'light-1': { ...light(['santelmo']), introOnce: true, intro: ['The Santelmo burns brighter. It throws fire!', 'Move between the flames, or strike them out of the air with your weapon.'] },
  'light-2': light(['santelmo', 'tiyanak']),
  'light-3': light(['santelmo', 'santelmo']),
  'night-manananggal': {
    ...random(['manananggal']), introOnce: true,
    intro: ['A Manananggal! She left her lower half standing on the ground, and flies without it.', 'Strike her lower half and she will panic. That is your chance!'],
  },
  'first-fight': {
    enemies: ['aswang'], place: 'barrio', music: 'battle', canEscape: false,
    intro: ['Long claws scrape the stones. An Aswang hunts travelers on this road!', 'SPACE swings your sword. SHIFT dodges, and nothing can hurt you while you dodge.', 'When its eyes turn red, it is about to leap. Move aside, then strike while it is tired!'],
  },
  'hall-fight': { enemies: ['aswang', 'aswang'], place: 'shrine', music: 'battle', canEscape: false },
  'cross-fight': { enemies: ['tiyanak', 'aswang'], place: 'shrine', music: 'battle', canEscape: false },
  'nest-fight': {
    enemies: ['old-aswang'], place: 'shrine', music: 'boss', canEscape: false, waiting: 'aswang',
    intro: ['Old bones crack under your feet. Something very old stands up, very slowly.', 'It leaps three times in a row! Keep moving, and strike when it rests.'],
  },
  'treasure-fight': { enemies: ['tiyanak', 'aswang'], place: 'shrine', music: 'battle', canEscape: false },
  tikbalang: {
    enemies: ['tikbalang'], place: 'shrine', music: 'boss', canEscape: false, waiting: 'tikbalang', portrait: 'tikbalang',
    intro: ['Another human? You came to steal from me, like the others!', 'Then run in circles until you are lost forever!'],
  },
};
