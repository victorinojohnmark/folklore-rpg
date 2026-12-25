import type { ItemId } from './items';

/** One thing someone says. The last entry whose `when` flag is set is used. */
export interface Talk {
  when?: string;
  pages: string[];
  /** Flag to set when the talk ends. */
  sets?: string;
}
export interface Speaker {
  name: string;
  talks: Talk[];
  /** A picture from sprites/portraits. Villagers use their own name. */
  portrait?: string;
  /** Given for free whenever the player has none in the bag, so there is always some food. */
  gift?: { item: ItemId; page: string };
  /** Said at night instead of the usual talks. */
  night?: string[];
  /** Opens the shop after talking. */
  shop?: boolean;
}

/** Keep each page under 150 characters, so it fits the dialogue box. */
export const VILLAGERS: Record<string, Speaker> = {
  'aling-rosa': {
    name: 'Aling Rosa',
    talks: [
      {
        sets: 'quest-started',
        pages: [
          'There you are, anak. Travelers keep getting lost in the forest. They walk and walk, and end up where they began.',
          'That is the work of a Tikbalang. It guards the wild paths, but something has made it angry.',
          'Follow the road east, cross the river, and look for the cave. Find out what is wrong.',
          'And always say "tabi-tabi po" near a mound or an old tree. It means "excuse me" to those we cannot see.',
        ],
      },
      {
        when: 'quest-started',
        pages: [
          'The cave is past the river, to the northeast. Rest at the campfires when you are hurt.',
          'Pick plants in the forest and cook them at your home. Food will help you inside the cave. Press B to see your bag.',
          'If you see a small mound in the south of the forest, greet it. The Nuno remembers good manners.',
        ],
      },
      {
        when: 'won-tikbalang',
        sets: 'quest-done',
        pages: [
          'You are back! And that golden hair... The Tikbalang gave you its trust.',
          'In the old stories, whoever holds its golden hair earns its respect. The paths will be safe again.',
          'You did well, anak. Come, there is hot sinigang waiting.',
          'Fishermen see lights in the bakawan, south of the forest. The roots there will open for you now. Go when you are ready.',
        ],
      },
      { when: 'quest-done', pages: ['The swamp path is in the south of the forest. If a lady in white calls you, listen first. Not every spirit is cruel.'] },
      { when: 'anting-anting', pages: ['The boats came home last night! They followed a light in the bakawan.', 'That anting-anting suits you. You have a good heart, anak. Rest now. There will be other adventures.'] },
    ],
  },
  'aling-nena': {
    name: 'Aling Nena',
    shop: true,
    gift: { item: 'pandesal', page: 'Here, take this pandesal for the road. Come back if you run out!' },
    talks: [
      { pages: ['Welcome, suki! The carts cannot get through the forest, so I only have a few things. I buy materials too.'] },
      { when: 'won-tikbalang', pages: ['The first cart arrived this morning! What do you need today, suki?'] },
    ],
  },
  'mang-tomas': {
    name: 'Mang Tomas',
    night: ['Still outside? I put salt and garlic by my door. Go home and sleep until morning!'],
    talks: [
      { pages: ['Careful out there. If you hear a baby crying in the forest, do not run to it.', 'It could be a Tiyanak. It pretends to be a baby, then it jumps at you. Step aside, then strike.'] },
      { when: 'won-tikbalang', pages: ['No crying in the forest last night. I finally slept well!'] },
    ],
  },
  'white-lady': {
    name: 'White Lady',
    talks: [
      {
        sets: 'lady-met',
        pages: [
          'You can see me? And you did not run... Please, stay a moment.',
          'Long ago I waited here with a lantern, to guide my love\'s boat home. The storm took him, and broke my lantern.',
          'Its three lights still wander in this swamp. The Santelmo keep them, and will not let go.',
          'Bring the lights back to me. Then I can guide the lost boats home again.',
        ],
      },
      { when: 'lady-met', pages: ['Three lights: one to the west, one to the east, and one to the south. Be careful of the fire.'] },
      {
        when: 'lights-found', sets: 'anting-anting',
        pages: [
          'You found them all... Look, the lantern shines again. The fog is lifting.',
          'Take this anting-anting. He wore it at sea. It will protect you, as it could not protect him.',
          'You received the ANTING-ANTING! In every fight, it blocks the first hit.',
          'THE END of this adventure, for now. Thank you for playing! You can keep exploring.',
        ],
      },
      { when: 'anting-anting', pages: ['Three boats passed safely last night. Thank you, kind one.'] },
    ],
  },
  totoy: {
    name: 'Totoy',
    night: ['Lola says something with wings flies at night. I am not scared! ...Will you walk me home?'],
    talks: [
      { pages: ['My lola says when you are lost, wear your shirt inside out. Then the Tikbalang cannot trick you!'] },
      { when: 'won-tikbalang', pages: ['You met a real Tikbalang? Was it as tall as a coconut tree?'] },
    ],
  },
};

/** What a place does besides showing text. */
export type PlaceEffect = 'home' | 'rest' | 'rest-once' | 'bless';
/** Set when the fire inside the cave was used. Cleared when the player leaves the cave. */
export const FIRE_USED = 'cave-fire-used';

export const PLACES: Record<string, Speaker & { effect?: PlaceEffect }> = {
  home: { name: 'Home', effect: 'home', talks: [{ pages: ['You take a short rest at home. You feel fully healed.'] }] },
  campfire: { name: 'Campfire', effect: 'rest', talks: [{ pages: ['You warm your hands and rest. You feel fully healed.'] }] },
  'cave-campfire': {
    name: 'Campfire', effect: 'rest-once',
    talks: [
      { pages: ['Someone left this fire burning. You rest and feel fully healed.', 'The flame is getting weak. It can only help you once each trip.'] },
      { when: FIRE_USED, pages: ['The flame is too weak to warm you now. It will be strong again on your next trip.'] },
    ],
  },
  well: { name: 'Well', talks: [{ pages: ['The water is cool and clear. You can see your face in it.'] }] },
  boat: { name: 'Bangka', talks: [{ pages: ['A small wooden bangka. The sea is too rough for travel today.'] }] },
  'village-sign': { name: 'Sign', talks: [{ pages: ['EAST: Whispering Forest. Travelers, please be careful.'] }] },
  'forest-sign': { name: 'Sign', talks: [{ pages: ['WEST: Baryo.  EAST: bridge and cave.', 'Someone wrote below: "Be polite to the mound in the south."'] }] },
  'cave-sign': { name: 'Old sign', talks: [{ pages: ['The words are faded. You can only read "...paths" and "...lost".'] }] },
  'swamp-sign': { name: 'Sign', talks: [{ pages: ['SOUTH: the bakawan. Fishermen, do not follow the lights!'] }] },
  'swamp-post': { name: 'Old sign', talks: [{ pages: ['Stay on the walkways. The water is deeper than it looks.'] }] },
  'swamp-campfire': { name: 'Campfire', effect: 'rest', talks: [{ pages: ['A fisherman left this fire. You rest and feel fully healed.'] }] },
  nuno: {
    name: 'Nuno sa Punso',
    portrait: 'nuno',
    effect: 'bless',
    talks: [
      { sets: 'nuno-blessing', pages: ['You bow your head and say, "Tabi-tabi po."', 'Two small eyes blink inside the mound. "Hm! A polite one. Take my blessing."', 'You gained one more heart, and you are fully healed.'] },
      { when: 'nuno-blessing', pages: ['"Tabi-tabi po." The mound hums softly. You are fully healed.'] },
    ],
  },
  'mural-story': { name: 'Mural', talks: [{ pages: ['A tall figure with a horse head leads travelers home by moonlight. It looks kind, not cruel.'] }] },
  'mural-order': { name: 'Mural', talks: [{ pages: ['Three pictures in a row: BAMBOO, then the MOON, then a MOUNTAIN.', 'Below, old words: "Wake the flames in this order, and the stone will open."'] }] },
};

export const CHESTS: Record<string, { pages: string[]; gives: string }> = {
  'moon-chest': { gives: 'moon-key', pages: ['You found the MOON KEY! It is cold, and glows a little.'] },
};

/** `needs` is the flag that opens the gate. With `key`, having that flag lets you open it by hand. */
export const GATES: Record<string, { needs: string; key?: string; locked: string; opened: string; roots?: boolean }> = {
  'stone-gate': { needs: 'torches-lit', locked: 'Heavy stone bars. There is no keyhole. Something else must open them.', opened: '' },
  'moon-gate': { needs: 'moon-gate-open', key: 'moon-key', locked: 'A locked gate with a moon-shaped keyhole.', opened: 'The Moon Key turns. The gate slides open.' },
  'root-gate': { needs: 'won-tikbalang', locked: 'Living roots block the path. They tighten when you touch them. Something in this forest does not trust you yet.', opened: '', roots: true },
  'forest-gate': { needs: 'won-tikbalang', locked: 'You feel fresh air behind this gate, but it will not move.', opened: '' },
};

/** `mark` is the small symbol written above the torch. */
export const TORCHES: Record<string, { mark: string; order: number }> = {
  bamboo: { mark: 'BAMBOO', order: 0 },
  moon: { mark: 'MOON', order: 1 },
  mountain: { mark: 'MOUNTAIN', order: 2 },
};
export const TORCH_TEXT = {
  wrong: 'A cold wind blows. All the flames go out.',
  solved: 'The flames burn bright. Somewhere close, stone bars slide open!',
};

export const EVENTS: Record<string, { name: string; sprite: string; pages: string[] }> = {
  'tikbalang-sighting': { name: 'Tikbalang', sprite: 'tikbalang', pages: ['...watches you from the rice field.', 'Then it turns, and is gone.'] },
};

export const FIRST_NIGHT = ['The sun is down. At night, even the village is not safe.', 'Rest at your home to sleep until morning, or be ready to fight.'];

/** Shown after winning a light. The number of lights found is added. */
export const LIGHT_FOUND = 'The Santelmo lets go. A small, warm light floats into your hands.';
/** Flag for the amulet that blocks the first hit in every fight. */
export const AMULET = 'anting-anting';

/** Shown after winning these battles. */
export const AFTER_BATTLE: Record<string, Speaker> = {
  tikbalang: {
    name: 'Tikbalang',
    portrait: 'tikbalang',
    talks: [{
      pages: [
        'Enough... You are strong, and you did not run.',
        'Greedy men broke my shrine and cut my trees. In my anger, I made everyone lose their way.',
        'You I will trust. Take this golden hair from my mane. The paths are open again.',
        'You received a GOLDEN HAIR. The gate to the forest is open. Go tell Aling Rosa!',
      ],
    }],
  },
};

/** Short hint at the top of the screen. The last goal whose flag is set is shown. */
export const GOALS: { when?: string; text: string }[] = [
  { text: 'Talk to Aling Rosa' },
  { when: 'quest-started', text: 'Find the cave' },
  { when: 'found-cave', text: 'Explore the cave' },
  { when: 'torches-lit', text: 'Pass the open stone gate' },
  { when: 'moon-key', text: 'Use the Moon Key' },
  { when: 'moon-gate-open', text: 'Face the Tikbalang' },
  { when: 'won-tikbalang', text: 'Return to Aling Rosa' },
  { when: 'quest-done', text: 'Go south, to the swamp' },
  { when: 'lady-met', text: 'Find the three lights' },
  { when: 'lights-found', text: 'Return to the White Lady' },
  { when: 'anting-anting', text: '' },
];
