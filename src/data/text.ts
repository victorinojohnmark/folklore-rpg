import type { Side } from '../systems/LostPath';
import type { AreaId } from './areas';
import type { ItemId } from './items';

/** One thing someone says. The last entry whose `when` flag is set is used. */
export interface Talk {
  when?: string;
  pages: string[];
  /** Flag to set when the talk ends. */
  sets?: string;
  /** Moves the player when the talk ends. */
  goes?: { to: AreaId; at: string };
  /** Asked when the talk ends. `result` is a key in OUTCOMES; leave it out to do nothing. */
  choices?: { label: string; about: string; result?: string }[];
}
export interface Speaker {
  name: string;
  talks: Talk[];
  /** A picture from sprites/portraits. Villagers use their own name. */
  portrait?: string;
  /** Uses another villager's pictures. */
  look?: string;
  /** Not here from the first flag until the second one. */
  away?: [from: string, until: string];
  /** Given for free whenever the player has none in the bag, so there is always some food. */
  gift?: { item: ItemId; page: string };
  /** Said at night instead of the usual talks. */
  night?: string[];
  /** Opens the shop after talking. */
  shop?: boolean;
}

/** One of the three children. Only one of them is real. */
function totoyInGarden(line: string, result = 'wrong-totoy'): Speaker {
  return {
    name: 'Totoy?', look: 'totoy',
    talks: [
      { pages: ['He is chasing fireflies, and does not hear you. Maybe the lady at the palace can help.'] },
      {
        when: 'met-engkantada', pages: [line],
        choices: [
          { label: 'Keep looking', about: 'You are not sure yet.' },
          { label: 'You are the real Totoy!', about: 'Take his hand and bring him home.', result },
        ],
      },
    ],
  };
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
          'Now the forest moves! Each time you leave the village, its places have changed. Look for the cave, and find out what is wrong.',
          'And always say "tabi-tabi po" near a mound or an old tree. It means "excuse me" to those we cannot see.',
        ],
      },
      {
        when: 'quest-started',
        pages: [
          'Read the sign where the forest begins. It says where the cave is today. Your map (TAB) shows only what you have seen.',
          'Pick plants in the forest and cook them at your home. Food will help you inside the cave. Press B to see your bag.',
          'If you find a small mound in the forest, greet it. The Nuno remembers good manners. And rest at the campfires.',
        ],
      },
      {
        when: 'won-tikbalang',
        sets: 'quest-done',
        pages: [
          'You are back! And that golden hair... The Tikbalang gave you its trust.',
          'The forest will always move. It is alive. But with its golden hair, you will not be lost: your map will show where to go.',
          'You did well, anak. Come, there is hot sinigang waiting.',
          'Fishermen see lights in the bakawan, the swamp in the forest. The roots there will open for you now. Go when you are ready.',
        ],
      },
      { when: 'quest-done', pages: ['Follow the mark on your map to the swamp. If a lady in white calls you, listen first. Not every spirit is cruel.'] },
      {
        when: 'anting-anting', sets: 'totoy-taken',
        pages: [
          'The boats came home! But anak, Totoy is gone. He was playing by the old balete in the forest.',
          'The engkanto live in such trees. We see a tree, but to them it is a palace. Sometimes they take people into their world.',
          'Greet the balete, and it may let you in. But listen: do NOT eat their black rice. Whoever eats it forgets the way home.',
          'You will know their food. It is never salted. Bring our Totoy back!',
        ],
      },
      { when: 'totoy-taken', pages: ['Totoy is inside the old balete. The mark on your map shows the way. Do not eat the black rice! And remember, their food has no salt.'] },
      {
        when: 'totoy-home', sets: 'story-done',
        pages: [
          'Totoy! You are home! Oh, anak, thank you.',
          'The engkanto are not all cruel. But their world is theirs, and ours is ours. Come, eat with us. With plenty of salt!',
          'And one more thing. The men have cleared the north road. Smoke has covered the mountain for weeks, and the rice there is dying.',
          'My old friend Apo Ines lives there. Please, see if she is well. Eat first, and pack some food!',
        ],
      },
      { when: 'story-done', pages: ['Take the north road to the mountain, and look for Apo Ines. Totoy tells everyone about the golden palace. Nobody believes him, except us.'] },
      { when: 'won-kapre', pages: ['The sky over the mountain is blue again! A Kapre, guarding the moon... The old stories were true, then.', 'The Bakunawa is waking up. We must be ready. But tonight, rest. You are home.'] },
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
          'Now go home. I hear someone crying in the village.',
        ],
      },
      { when: 'anting-anting', pages: ['Three boats passed safely last night. Thank you, kind one.'] },
    ],
  },
  'apo-ines': {
    name: 'Apo Ines',
    talks: [
      {
        sets: 'mountain-started',
        pages: [
          'Rosa sent you? She always worries. Sit, child. Mind the smoke, it gets in your eyes.',
          'You see that giant balete above us? A Kapre lives in it. He smoked there since I was a girl, and he never hurt anyone.',
          'But now he smokes day and night. The sun cannot reach our rice. When we call to him, he throws embers at us.',
          'Something is wrong. Go up and ask him. Somewhere in his tree he keeps a woven fan. I think you will need it.',
        ],
      },
      { when: 'mountain-started', pages: ['The door is in the roots of the giant tree, up the last stairs. Smoke does not hear reason. It only hears the wind.'] },
      {
        when: 'won-kapre', sets: 'kapre-done',
        pages: [
          'I can see the sun! And he was hiding the moon from the Bakunawa all this time? Oh, that old giant. He could have told us!',
          'My grandmother said there were once seven moons. The great serpent swallowed six of them. Only ours is left.',
          'If it is hungry again, one stone will not be enough. Others must be guarding the rest. The sea, perhaps...',
          'You did well, child. We will leave rice and tobacco by his roots every harvest. THE END of this part, for now. Thank you for playing!',
        ],
      },
      { when: 'kapre-done', pages: ['Every night now, the fireflies come down to the rice fields. Or are they his embers?'] },
    ],
  },
  dalisay: {
    name: 'Dalisay',
    night: ['Shh! Count the lights in the tree. One of them is his cigar.'],
    talks: [
      { pages: ['I leave rice cakes at the big tree, and in the morning they are gone. He leaves me shiny stones. We are friends!'] },
      { when: 'fan', pages: ['You have his fan! Stand next to a burning lamp and wave it. The fire will fly the way you look!'] },
      { when: 'won-kapre', pages: ['He waved at me this morning! His hand is bigger than our door!'] },
    ],
  },
  totoy: {
    name: 'Totoy',
    away: ['anting-anting', 'totoy-home'],
    night: ['Lola says something with wings flies at night. I am not scared! ...Will you walk me home?'],
    talks: [
      { pages: ['My lola says when you are lost, wear your shirt inside out. Then the Tikbalang cannot trick you!'] },
      { when: 'won-tikbalang', pages: ['You met a real Tikbalang? Was it as tall as a coconut tree?'] },
      { when: 'totoy-home', pages: ['The palace was all gold! But the rice had no taste, so I knew. Lola always says: no salt, no eating!'] },
    ],
  },
  engkantada: {
    name: 'Engkantada',
    talks: [
      {
        sets: 'met-engkantada',
        pages: [
          'A visitor who said "tabi-tabi po"! How rare. Welcome to our city. Humans see only a tree.',
          'You came for the boy? He laughed so brightly that I invited him in. I did not think anyone would miss him.',
          'Three children play in my garden. Two are only dreams of mine. Find the real one, and I will let him go.',
          'Choose a dream, and you will wake up outside. Now, are you hungry? The table is ready...',
        ],
      },
      { when: 'met-engkantada', pages: ['Three children: two in the west, one in the east. Listen to what they say about home, and about food.'] },
    ],
  },
  'totoy-west': totoyInGarden('This black rice is the best thing I ever ate! Did you try it? You should eat too. Eat, eat!'),
  'totoy-south': totoyInGarden('Home? What home? I have always lived here, in the garden. Come and play with me forever!'),
  'totoy-east': totoyInGarden('You came! I am so hungry, but I did not eat. The rice smelled wrong. No salt! And see, my shirt is inside out.', 'found-totoy'),
};

/** What happens after a choice. */
export const OUTCOMES: Record<string, { name: string; portrait?: string; pages: string[]; sets?: string; heart?: boolean; goes: { to: AreaId; at: string } }> = {
  'wrong-totoy': {
    name: 'Engkantada', portrait: 'engkantada',
    pages: ['The boy laughs, and breaks into a cloud of fireflies.', '"That was only a dream," says a soft voice. "Wake up, and try again."'],
    goes: { to: 'forest', at: 'from-balete' },
  },
  'ate-rice': {
    name: 'Feast',
    pages: ['The rice is soft and sweet, but it has no salt at all. Your eyes feel heavy...', 'Your head clears in time. You wake up under the balete, with leaves in your hair.'],
    goes: { to: 'forest', at: 'from-balete' },
  },
  'found-totoy': {
    name: 'Engkantada', portrait: 'engkantada', sets: 'totoy-home', heart: true,
    pages: [
      'You listened well. Yes, this is the real boy. A promise is a promise.',
      'I was lonely, and I forgot that he has a family. Forgive me. I will not call him again.',
      'Take my blessing for the road. You gained one more heart!',
    ],
    goes: { to: 'forest', at: 'from-balete' },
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
  'forest-sign': { name: 'Sign', talks: [{ pages: ['WEST: Baryo. The rest was painted over many times.', 'Someone made fresh marks today: "The cave is {cave}. The bakawan is {swamp}."', 'And below: "Lost? Follow the roads. They all lead somewhere."'] }] },
  'cave-sign': { name: 'Old sign', talks: [{ pages: ['The words are faded. You can only read "...paths" and "...lost".'] }] },
  'old-balete': {
    name: 'Old Balete',
    talks: [
      { pages: ['"Tabi-tabi po." This balete is older than the village. For a moment, you hear music from inside.'] },
      {
        when: 'totoy-taken', sets: 'entered-city',
        pages: ['"Tabi-tabi po. I am looking for a boy."', 'The music grows louder. The hollow fills with golden light, and you step inside...'],
        goes: { to: 'hidden-city', at: 'from-balete' },
      },
      { when: 'totoy-home', pages: ['"Tabi-tabi po." The leaves shake softly, as if someone waved at you.'] },
    ],
  },
  feast: {
    name: 'Feast',
    talks: [{
      pages: ['A table of golden plates. In the middle is a tall bowl of BLACK RICE. It smells wonderful.'],
      choices: [
        { label: 'Do not eat', about: 'Aling Rosa warned you about this.' },
        { label: 'Eat the black rice', about: 'Just one spoon...', result: 'ate-rice' },
      ],
    }],
  },
  'swamp-sign': { name: 'Sign', talks: [{ pages: ['The bakawan. Fishermen, do not follow the lights!'] }] },
  'stone-circle': { name: 'Stone circle', talks: [{ pages: ['Old stones stand around a crystal. It is warm, as if someone was just here.', 'You say "tabi-tabi po", just in case.'] }] },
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
  'mountain-sign': { name: 'Sign', talks: [{ pages: ['UP: Terraces, and the house of Apo Ines.  DOWN: Baryo.', 'Someone wrote below: "Cover your nose!"'] }] },
  'tree-sign': { name: 'Rice cakes', talks: [{ pages: ['Small rice cakes on a leaf. A big thumb print is on one of them.'] }] },
  'tree-carving': { name: 'Carving', talks: [{ pages: ['Seven circles are carved into the wood. Six of them are scratched out.', 'Under the last one, very large letters: "NOT THIS ONE."'] }] },
  'big-bed': { name: 'Giant bed', talks: [{ pages: ['A bed of leaves, as long as a boat. He has not slept in it for a long time.'] }] },
  'mural-lost': { name: 'Mural', talks: [{ pages: ['A traveler walks in circles in a dark hall. Under it, old words:', '"Follow the setting sun. Then turn to where it rises, and again. Last, walk into the cold north."'] }] },
  'mural-stones': { name: 'Mural', talks: [{ pages: ['Three people push three stones onto three plates.', 'Someone wrote below: "Stuck? Leave the room and come back. The stones return to their places."'] }] },
  'broken-shrine': {
    name: 'Broken shrine',
    talks: [
      { pages: ['A stone horse, broken in two. Axes and torn sacks lie around it. This was done by people, not by time.', 'You put the pieces together as well as you can, and say "tabi-tabi po."'] },
      { when: 'won-tikbalang', pages: ['Someone put fresh flowers here. There are hoof marks around the stone.'] },
    ],
  },
  'old-bones': { name: 'Old carving', talks: [{ pages: ['"I was lost here for nine days. Then I stopped running, and I listened."'] }] },
  'mural-story': { name: 'Mural', talks: [{ pages: ['A tall figure with a horse head leads travelers home by moonlight. It looks kind, not cruel.'] }] },
  'mural-order': { name: 'Mural', talks: [{ pages: ['Three pictures in a row: BAMBOO, then the MOON, then a MOUNTAIN.', 'Below, old words: "Wake the flames in this order, and the stone will open."'] }] },
};

/** Flag for the fan of the Kapre. It clears smoke and carries flames. */
export const FAN = 'fan';
export const CHESTS: Record<string, { pages: string[]; gives: string; smallKey?: boolean; heart?: boolean; coins?: number }> = {
  'fan-chest': { gives: FAN, pages: ['You found the WOVEN FAN! It is as big as a door mat, but light as a leaf.', 'Face thick smoke and press SPACE to blow it away. Next to a burning lamp, it sends the flame the way you look.'] },
  'wind-chest': { gives: 'wind-key', smallKey: true, pages: ['You found a SMALL KEY! It smells like tobacco.'] },
  'firefly-chest': { gives: 'tree-heart', heart: true, pages: ['A warm red stone, with fireflies sleeping on it.', 'You gained one more heart!'] },
  'hollow-chest': { gives: 'hollow-coins', coins: 25, pages: ['Shiny things that the Sigbin collected. You found 25 coins!'] },
  'ash-chest': { gives: 'ash-coins', coins: 60, pages: ['An old travel sack, full of coins. You found 60 coins!'] },
  'terrace-chest': { gives: 'terrace-coins', coins: 40, pages: ['Someone kept their harvest money here. A note says: "For whoever brings back the sun." You found 40 coins!'] },
  'moon-chest': { gives: 'moon-key', pages: ['You found the MOON KEY! It is cold, and glows a little.'] },
  'stones-chest': { gives: 'stones-key', smallKey: true, pages: ['You found a SMALL KEY! It can open any one door with a lock.'] },
  'nest-chest': { gives: 'nest-key', smallKey: true, pages: ['You found a SMALL KEY! It was hidden under old feathers.'] },
  'heart-chest': { gives: 'cave-heart', heart: true, pages: ['A warm red stone. It beats once, and melts into your hand.', 'You gained one more heart!'] },
};

/** `needs` is the flag that opens the gate. With `key`, having that flag lets you open it by hand. */
interface GateText {
  /** The gate is open when this flag is set. */
  needs: string;
  /** Flag of the special key that opens it. */
  key?: string;
  /** Uses up one small key. */
  smallKey?: boolean;
  /** Looks like a wall, and breaks when the player strikes it. */
  crack?: boolean;
  roots?: boolean;
  /** Large rocks on a road. */
  rocks?: boolean;
  /** Thick smoke. The fan blows it away. */
  smoke?: boolean;
  locked: string;
  opened: string;
}
export const GATES: Record<string, GateText> = {
  'north-rocks': { needs: 'story-done', rocks: true, locked: 'Large rocks fell on the north road. The men of the village are clearing it. It will take some time.', opened: '' },
  'terrace-smoke': { needs: 'terrace-smoke-gone', key: FAN, smoke: true, locked: 'Thick smoke. You cannot breathe in there. If only you had a strong wind...', opened: 'You wave the fan. The smoke rolls away!' },
  'ash-smoke': { needs: 'ash-smoke-gone', key: FAN, smoke: true, locked: 'Old smoke that does not move. It smells sweet, like tobacco. Only a strong wind could clear it.', opened: 'You wave the fan. The old smoke rolls away!' },
  'heart-smoke': { needs: 'heart-smoke-gone', key: FAN, smoke: true, locked: 'Thick smoke fills the way up. You need a strong wind.', opened: 'You wave the fan. The smoke rolls away!' },
  'lamps-smoke': { needs: 'lamps-smoke-gone', key: FAN, smoke: true, locked: 'Thick smoke fills the way.', opened: 'You wave the fan. The smoke rolls away!' },
  'lamps-gate': { needs: 'lamps-lit', locked: 'Bars made of living roots. Six lamps stand in this room, but only one is burning...', opened: '' },
  'hollow-gate': { needs: 'lever-wind', locked: 'It only opens from the other side.', opened: '' },
  'rope-gate': { needs: 'lever-branch', locked: 'A rope hangs behind these bars, going up and up. They only open from above.', opened: '' },
  'crown-lock': { needs: 'crown-lock-open', smallKey: true, locked: 'A door with a small lock. Someone is humming behind it. You need a SMALL KEY.', opened: 'The small key turns, and breaks. The humming stops...' },
  'crown-gate': { needs: 'won-kapre', locked: 'You feel fresh wind behind this gate, but it will not move.', opened: '' },
  'cracked-bark': { needs: 'bark-broken', crack: true, locked: '', opened: 'The thin bark breaks. Small lights fly out!' },
  'cross-lock': { needs: 'cross-lock-open', smallKey: true, locked: 'A door with a small lock. You need a SMALL KEY.', opened: 'The small key turns, and breaks. The door is open!' },
  'shrine-lock': { needs: 'shrine-lock-open', smallKey: true, locked: 'A door with a small lock. Heavy hooves walk behind it. You need a SMALL KEY.', opened: 'The small key turns, and breaks. The ground shakes under heavy hooves...' },
  'wind-gate': { needs: 'wind-set', locked: 'No keyhole. There are three plates on the floor of this room...', opened: '' },
  'plate-gate': { needs: 'stones-set', locked: 'No keyhole. There are three plates on the floor of this room...', opened: '' },
  'lever-gate': { needs: 'lever-stones', locked: 'It only opens from the other side.', opened: '' },
  'stairs-gate': { needs: 'lever-shrine', locked: 'Old stairs go up behind these bars. They only open from the other side.', opened: '' },
  'cracked-wall': { needs: 'wall-broken', crack: true, locked: '', opened: 'The old wall falls down. There is a room behind it!' },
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
/** Each lever sets one flag, which opens a gate. */
export const LEVERS: Record<string, { sets: string; page: string }> = {
  'lever-wind': { sets: 'lever-wind', page: 'Bars slide open. This way leads down to the hollow.' },
  'lever-branch': { sets: 'lever-branch', page: 'A long rope falls all the way down. Now you can climb straight up from the roots!' },
  'lever-stones': { sets: 'lever-stones', page: 'Bars slide open. This way leads back to the Room of Three Flames.' },
  'lever-shrine': { sets: 'lever-shrine', page: 'Far below, bars slide open. These stairs lead straight to the start of the cave!' },
};
export const STONES_SOLVED = 'The three plates sink into the floor. The bars slide open!';
/** Flag that each room with stones sets when it is solved. */
export const STONE_ROOMS: Partial<Record<AreaId, string>> = { 'cave-stones': 'stones-set', 'tree-wind': 'wind-set' };
export const LAMP_TEXT = {
  unlit: 'A cold lamp. It needs a flame.',
  noFan: 'The lamp burns quietly. If you had a fan, you could move its flame.',
  solved: 'All the lamps are awake! The living roots let go of the way up.',
};
/** The right way through the endless hall. The mural in the crossing tells it as a riddle. */
export const LOST_ORDER: Side[] = ['west', 'east', 'east', 'north'];
export const LOST_TEXT = {
  wrong: 'You walk through the dark... and come back to the same hall. All the flames are out.',
  shirt: ['The Tikbalang laughs somewhere. You remember what Totoy said about being lost.', 'You wear your shirt inside out. The laughing stops! Now a small light shows you the way.'],
  out: 'The echo stops. For the first time, you smell fresh air. This is the real way!',
};
/** Mistakes before the player remembers the shirt trick, so nobody stays lost forever. */
export const LOST_LIMIT = 3;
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
  kapre: {
    name: 'Kapre',
    portrait: 'kapre',
    talks: [{
      pages: [
        'Hah... hah... Enough. You hit hard, for a small one. Sit. I will explain.',
        'I do not smoke to hurt your rice. I smoke to hide the moon! The Bakunawa is awake, and it is hungry.',
        'It swallowed six moons. When each one broke, a piece fell to the ground. I guard one of them.',
        'You are brave, and I am tired. Take this MOON STONE. While you carry it, the serpent will look for you, not for the moon.',
        'Find the others who guard the stones. And tell the little girl thank you for the rice cakes.',
      ],
    }],
  },
  tikbalang: {
    name: 'Tikbalang',
    portrait: 'tikbalang',
    talks: [{
      pages: [
        'Enough... You are strong, and you did not run.',
        'Greedy men broke my shrine and cut my trees. In my anger, I made everyone lose their way.',
        'You I will trust. Take this golden hair from my mane. It will always show you the way.',
        'You received a GOLDEN HAIR. The way out is open. Go tell Aling Rosa!',
      ],
    }],
  },
};

/** Places in the wild land. `title` is shown when the player finds one, `label` on the map. */
export const LANDMARKS: Record<string, { title: string; label: string }> = {
  village: { title: 'Baryo', label: 'Home' },
  cave: { title: 'Cave of Lost Paths', label: 'Cave' },
  swamp: { title: 'Sleeping Bakawan', label: 'Swamp' },
  balete: { title: 'The Old Balete', label: 'Balete' },
  nuno: { title: 'A Small Mound', label: 'Mound' },
  rice: { title: 'Lost Rice Fields', label: 'Rice' },
  bamboo: { title: 'Singing Bamboo', label: 'Bamboo' },
  lake: { title: 'Quiet Lake', label: 'Lake' },
  cogon: { title: 'Tall Cogon', label: 'Cogon' },
  stones: { title: 'Stone Circle', label: 'Stones' },
  palms: { title: 'Coconut Grove', label: 'Palms' },
  deep: { title: 'Deep Woods', label: 'Woods' },
  terraces: { title: 'Rice Terraces', label: 'Terraces' },
  hamlet: { title: 'House of Apo Ines', label: 'Apo Ines' },
  tree: { title: 'The Giant Balete', label: 'Tree' },
};

/** Short hint at the top of the screen. The last goal whose flag is set is shown. `at` is the place it leads to. */
export const GOALS: { when?: string; text: string; at?: string }[] = [
  { text: 'Talk to Aling Rosa' },
  { when: 'quest-started', text: 'Find the cave', at: 'cave' },
  { when: 'found-cave', text: 'Explore the cave', at: 'cave' },
  { when: 'torches-lit', text: 'Pass the open stone gate', at: 'cave' },
  { when: 'moon-key', text: 'Use the Moon Key', at: 'cave' },
  { when: 'moon-gate-open', text: 'Find a way deeper', at: 'cave' },
  { when: 'cross-lock-open', text: 'Escape the endless hall', at: 'cave' },
  { when: 'path-found', text: 'Use the last small key', at: 'cave' },
  { when: 'shrine-lock-open', text: 'Face the Tikbalang', at: 'cave' },
  { when: 'won-tikbalang', text: 'Return to Aling Rosa', at: 'village' },
  { when: 'quest-done', text: 'Go to the swamp', at: 'swamp' },
  { when: 'lady-met', text: 'Find the three lights', at: 'swamp' },
  { when: 'lights-found', text: 'Return to the White Lady', at: 'swamp' },
  { when: 'anting-anting', text: 'Go home to Aling Rosa', at: 'village' },
  { when: 'totoy-taken', text: 'Greet the old balete', at: 'balete' },
  { when: 'entered-city', text: 'Talk to the lady at the palace', at: 'balete' },
  { when: 'met-engkantada', text: 'Find the real Totoy', at: 'balete' },
  { when: 'totoy-home', text: 'Return to Aling Rosa', at: 'village' },
  { when: 'story-done', text: 'Take the north road', at: 'hamlet' },
  { when: 'mountain-started', text: 'Enter the giant tree', at: 'tree' },
  { when: 'fan', text: 'Climb to the crown', at: 'tree' },
  { when: 'won-kapre', text: 'Return to Apo Ines', at: 'hamlet' },
  { when: 'kapre-done', text: '' },
];
