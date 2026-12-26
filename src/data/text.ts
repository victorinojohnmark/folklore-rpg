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
  /** The story is over. Shows the ending. */
  ending?: boolean;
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
  /** Said first when the moon turned back and they forgot the player. Another one is used each time. */
  forgets?: string[][];
  /** The flag of the Moon Stone that gives their memory back for good, and what they say then. */
  remembers?: string;
  recalls?: string[];
  /** Opens this shop after talking. */
  shop?: 'store' | 'forge' | 'charms' | 'weaver' | 'loom' | 'trade';
}

/** One of the three children. Only one of them is real. */
function totoyInGarden(line: string, result = 'wrong-totoy'): Speaker {
  return {
    name: 'Totoy?', look: 'totoy', away: ['totoy-home', 'never'],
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
    forgets: [
      ['Good morning! A new face? Welcome, anak... Why do you look so sad? Did I say something wrong?', '(You hold out the mutya. It glows.) "...Oh. You were here before. I do not remember it, but I believe you."'],
      ['Hello, traveler! You look hungry. I was just making... how did you know it is sinigang?', '(The mutya glows.) "...How many times have we met, anak? No. Do not tell me. Just eat."'],
      ['Good morning! Have we met? No. But today I set one more plate on the table, and I do not know why.', '(The mutya glows.) "...It was for you."'],
    ],
    remembers: 'won-kapre',
    recalls: ['Anak. ANAK! I remember! All those mornings you came to my door, and I called you a stranger.', 'Never again. While you carry that stone, I will know your face. Come here. Let me look at you.'],
    talks: [
      {
        sets: 'quest-started',
        pages: [
          'Good morning! A new face? You slept in the old empty house? Keep it, anak. ...Why do you look at me like that? Have we met?',
          'Be careful in the forest. Travelers walk and walk, and end up where they began. That is the work of an angry Tikbalang.',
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
          'And that golden hair in your hand... The Tikbalang gave you its trust!',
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
      {
        when: 'buwaya-done', sets: 'moon-called',
        pages: [
          'Three Moon Stones! The seven moons kept our memories, anak. The Bakunawa ate six of them, and we forgot so much. We even forgot you.',
          'But I remember now how our grandparents saved the last one. With noise! They took pots, pans and gongs, and shouted at the sky.',
          'Tonight the moon hangs low, and the sea is too quiet. Go to the stone circle in the forest. The old road to the Moon Temple begins there.',
          'You fought it alone the first time. Not tonight. We all remember you now, and we will be awake, with every pot in the village!',
        ],
      },
      { when: 'moon-called', pages: ['The stone circle in the forest, anak. The mark on your map shows the way. When it gets dark up there, listen for us!'] },
      { when: 'the-end', pages: ['Look at that moon! All of it, and all of us. There is hot sinigang, anak. There will always be hot sinigang.'] },
    ],
  },
  'aling-nena': {
    name: 'Aling Nena',
    forgets: [
      ['A new customer! Welcome, suki! ...Strange. We never met. Why did I call you suki?'],
      ['Welcome! Is this your first time here? Then why did my hands already pack your pandesal?'],
    ],
    remembers: 'won-buwaya',
    recalls: ['Suki! MY SUKI! I asked for your name on so many mornings. How embarrassing! I will never forget my best customer again.'],
    shop: 'store',
    gift: { item: 'pandesal', page: 'Here, take this pandesal for the road. Come back if you run out!' },
    talks: [
      { pages: ['Welcome, suki! The carts cannot get through the forest, so I only have a few things. I buy materials too.'] },
      { when: 'won-tikbalang', pages: ['The first cart arrived this morning! What do you need today, suki?'] },
    ],
  },
  'mang-tomas': {
    name: 'Mang Tomas',
    forgets: [
      ['Who goes there? I do not know you. But the dog does. Look at that tail!', '(The mutya glows.) "Hm. That light. Fine, I trust the dog."'],
      ['New here? You walk like someone who knows every stone of this road.', '(The mutya glows.) "...So you do. Then listen."'],
    ],
    remembers: 'won-siyokoy',
    recalls: ['You! I dreamed of you for weeks. Now I know they were not dreams. Thank you for coming back, every time.'],
    night: ['Still outside? I put salt and garlic by my door. Go home and sleep until morning!'],
    talks: [
      { pages: ['Careful out there. If you hear a baby crying in the forest, do not run to it.', 'It could be a Tiyanak. It pretends to be a baby, then it jumps at you. Step aside, then strike.'] },
      { when: 'won-tikbalang', pages: ['No crying in the forest last night. I finally slept well!'] },
      {
        when: 'kapre-done', sets: 'boat-ready',
        pages: [
          'Ines sent you? Hah! I still owe her a sack of rice. So you want my bangka.',
          'I cannot fish anyway. The tide does what it wants these days. High when it should be low, and low when it should be high!',
          'My brother Isko lives on Shell Island, far to the west. If anyone understands the sea, he does.',
          'Take the red bangka at the dock. Keep away from the reefs, and look for the gaps between them!',
        ],
      },
      { when: 'boat-ready', pages: ['The bangka waits at the dock, west of the plaza. Sail west to Shell Island, and say hello to my brother Isko!'] },
      { when: 'siyokoy-done', pages: ['The tide is back to normal! I caught so many fish this morning. Keep the bangka, you sail better than I do!'] },
    ],
  },
  'white-lady': {
    name: 'White Lady',
    talks: [
      {
        sets: 'lady-met',
        pages: [
          'You again. The moon turned back, and the living forgot you. But the dead do not forget. Please, stay a moment.',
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
      {
        when: 'siyokoy-done', sets: 'roots-open',
        pages: [
          'You came back. Good. Listen... Do you hear it? Someone under the swamp is crying, and it is not a ghost.',
          'It is the Old One, a crocodile older than the village. People called it "Nono", grandfather, and gave it rice.',
          'Now nobody remembers. Hunters came. It pulled its door shut, and let the water rise.',
          'I asked the roots to open for you. The door is on the south island. If you must fight, remember: it is in pain.',
        ],
      },
      { when: 'roots-open', pages: ['The door is on the south island, among the oldest roots. The wheels inside move the water: LOW, MIDDLE and HIGH.'] },
      { when: 'hook', pages: ['A rope hook! There is a post on a small island south of here. I always wondered what is in that chest.'] },
      {
        when: 'won-buwaya', sets: 'buwaya-done',
        pages: [
          'The crying stopped. You did not only win. You pulled out the spear. I saw it float by.',
          'Three stones now. The old people said the seventh moon hangs over a temple, deep in the wild land.',
          'If the Bakunawa comes, it will come there. I am not afraid of much, but I am afraid of that.',
          'Go home first. Aling Rosa is old enough to remember what people did, the last time.',
        ],
      },
      { when: 'buwaya-done', pages: ['Someone left rice on the south island this morning. And this evening, the plate was clean.'] },
      { when: 'the-end', pages: ['It passed over the swamp on its way home. It looked at me, and it looked happy. I did not know it could.'] },
    ],
  },
  'apo-ines': {
    name: 'Apo Ines',
    forgets: [
      ['A visitor? Your stone glows, child. My grandmother told me about such stones. Sit. I will trust it, and you.'],
    ],
    remembers: 'won-kapre',
    recalls: ['Now I see it. You sat here before, on that same mat. And you never once complained that I forgot you.'],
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
          'You did well, child. We will leave rice and tobacco by his roots every harvest.',
          'Mang Tomas in your village has a bangka. Ask him to lend it to you. Tell him Ines sent you!',
        ],
      },
      { when: 'kapre-done', pages: ['Every night now, the fireflies come down to the rice fields. Or are they his embers?'] },
    ],
  },
  'lolo-isko': {
    name: 'Lolo Isko',
    forgets: [
      ['Welcome to Shell Island! Your first visit? Hm. There are already footprints of your size at my door.', '(The mutya glows.) "...Then you know the way better than I thought."'],
    ],
    remembers: 'won-siyokoy',
    recalls: ['The tide carried my memories out, and today it brought them back. Welcome, old friend!'],
    talks: [
      {
        sets: 'coast-started',
        pages: [
          'Tomas lent you his bangka? Then it must be serious. Welcome to Shell Island!',
          'The moon pulls the sea. That is the tide. But now something under the island pulls it too, and our homes flood at night.',
          'The Sirena in the lagoon used to sing for us, and the nets were full. Now she only cries.',
          'Talk to her. She waits in the south of the island. Be polite, and do not splash!',
        ],
      },
      { when: 'coast-started', pages: ['The Sirena is in the lagoon, in the south of the island. She will not hurt you. She is only sad.'] },
      { when: 'sirena-met', pages: ['The Siyokoy has scales, claws and a bad temper. My father told me: when he roars, look where he looks. Then step aside!'] },
      { when: 'won-siyokoy', pages: ['Did you feel that? The sea took a deep breath, and then it was calm. Go and tell the Sirena!'] },
      { when: 'siyokoy-done', pages: ['Listen! She is singing again. Tomorrow the nets will be full.'] },
    ],
  },
  maya: {
    name: 'Maya',
    forgets: [
      ['Hi! My name is... hey! How did you know it is Maya? Are you a spirit? Can I tell everyone?'],
    ],
    remembers: 'won-siyokoy',
    recalls: ['I put a shell on the roof every time you came. I did not know what I was counting. Now I know!'],
    night: ['The water comes up to our stairs at night! I put my shells on the roof.'],
    talks: [
      { pages: ['Watch out for the giant Alimango! Hit it when it is tired. When it walks, its shell is too hard.'] },
      { when: 'horn', pages: ['That is a budyong! Lolo blows one when the boats come home. Blow it next to the giant shells, they will open!'] },
      { when: 'won-siyokoy', pages: ['The water went down! I found eleven shells. Do you want the ugly one?'] },
    ],
  },
  sirena: {
    name: 'Sirena',
    talks: [
      {
        sets: 'sirena-met',
        pages: [
          'You again. The land forgets, but the sea knows every face. Please, listen. I guarded something here, for longer than your village is old.',
          'A piece of a broken moon. It pulls the sea, as the moon does. In my hands it was gentle.',
          'The Siyokoy stole it! Now he plays with the tide in his Coral Cave, in the north of this island.',
          'He threw away my shell horn, somewhere in his cave. The giant shells obey its call. Find it, and the tide will obey you too.',
        ],
      },
      { when: 'sirena-met', pages: ['The Coral Cave is in the north. LOW tide opens the pools. HIGH tide lifts the rafts. You need both to reach him.'] },
      { when: 'horn', pages: ['You found my horn! Blow it next to any giant shell. There is one on this beach too, and one near your village.'] },
      {
        when: 'won-siyokoy', sets: 'siyokoy-done',
        pages: [
          'You have it! No, do not give it back. I could not keep it safe. You did.',
          'Two stones now. Can you feel it? They are warm when they are close together. They want to be one moon again.',
          'The Siyokoy is only a bully. But something much bigger swims under the deep water. I hear it turning in its sleep.',
          'Keep my horn. Now go to the swamp in your forest. A lady in white waits there. She hears everything that cries.',
        ],
      },
      { when: 'siyokoy-done', pages: ['The next stone smells of mud and old roots. That is all the river told me. Ask the lady in white, in the swamp.'] },
      { when: 'won-buwaya', pages: ['Three stones... The water under the island is awake. It listens to them. Be careful, brave one.'] },
      { when: 'the-end', pages: ['Three small lights are moving at the bottom of the sea. I sing to them at night. Someone down there hums along.'] },
    ],
  },
  dalisay: {
    name: 'Dalisay',
    forgets: [
      ['Are you a friend of the big tree? There are leaves in your hair. Only his friends have that!'],
    ],
    remembers: 'won-kapre',
    recalls: ['I knew it! I told Lola you were here before! The tree told me, but nobody listens to children.'],
    night: ['Shh! Count the lights in the tree. One of them is his cigar.'],
    talks: [
      { pages: ['I leave rice cakes at the big tree, and in the morning they are gone. He leaves me shiny stones. We are friends!'] },
      { when: 'fan', pages: ['You have his fan! Stand next to a burning lamp and wave it. The fire will fly the way you look!'] },
      { when: 'won-kapre', pages: ['He waved at me this morning! His hand is bigger than our door!'] },
    ],
  },
  totoy: {
    name: 'Totoy',
    forgets: [
      ['Who are you? Want to hear a secret? ...What? How do you already know it?!'],
      ['I never saw you before! ...But why did I save you the bigger mango?'],
    ],
    remembers: 'won-buwaya',
    recalls: ['I remember! You let me win at hide and seek. Every single time! That was YOU!'],
    away: ['anting-anting', 'totoy-home'],
    night: ['Lola says something with wings flies at night. I am not scared! ...Will you walk me home?'],
    talks: [
      { pages: ['My lola says when you are lost, wear your shirt inside out. Then the Tikbalang cannot trick you!'] },
      { when: 'won-tikbalang', pages: ['You met a real Tikbalang? Was it as tall as a coconut tree?'] },
      { when: 'totoy-home', pages: ['The palace was all gold! But the rice had no taste, so I knew. Lola always says: no salt, no eating!'] },
    ],
  },
  'mang-berting': {
    name: 'Mang Berting',
    forgets: [
      ['A customer! First time at my forge? Watch your toes, and your eyebrows.', '(The mutya glows.) "...Wait. That edge on your blade. That is MY work. When did I do that?"'],
      ['New face! Hm. Your sword has my mark on it, and I have never seen you. Strange morning.'],
    ],
    remembers: 'won-siyokoy',
    recalls: ['Ha! I knew it. I never forget a blade, and this one I fixed again and again. For you!'],
    night: ['I work at night too. The fire keeps bad things away. What do you need?'],
    shop: 'forge',
    talks: [
      { pages: ['I am Berting, the panday. Bring me iron from the cave and some coins, and I will improve your blade.', 'My work never wears off. Not even when the sun rises twice, as they say.'] },
      { when: 'won-tikbalang', pages: ['Still in one piece, you and your blade! Come, let us make it better.'] },
      { when: 'the-end', pages: ['They say a small one stood before the Bakunawa, with a blade from MY forge. I cried into the fire. Sssss!'] },
    ],
  },
  'lola-sinag': {
    name: 'Lola Sinag',
    forgets: [
      ['A visitor, up here? The road is long, child. Sit down. Your feet must be... hm. Your feet know where the mat is.', '(The mutya glows.) "...I see. Then this is not the first time."'],
    ],
    remembers: 'won-siyokoy',
    recalls: ['Oh! I counted wrong all this time. I thought I met seven travelers. It was you, seven times!'],
    night: ['The threads are asleep, and I should be too. But I can still open the chest for you.'],
    shop: 'loom',
    talks: [
      { pages: ['Welcome to Baryo Ulap, child. Below us there are only clouds. We are weavers, all of us.', 'Bring me abaca, and I will weave for you. It grows around the village. A good cloth is worth more than armor.'] },
      { when: 'promise-dream-3', pages: ['I dreamed again last night! Goats, only goats. But what a pattern they made!'] },
      { when: 'the-end', pages: ['I am weaving the big one now. The serpent, the moon, and a very small person with a very loud pot.'] },
    ],
  },
  banog: {
    name: 'Banog',
    forgets: [
      ['Halt! Who goes... why is my goat so happy to see you? He hates strangers. He hates ME.', '(The mutya glows.) "...Fine. The goat is never wrong."'],
    ],
    remembers: 'won-siyokoy',
    recalls: ['The goat was right! I do know you! Do not tell him, please.'],
    shop: 'trade',
    night: ['Listen. No monsters here at night. It is the big cloth on the line. They look at the pattern, get dizzy, and go home.'],
    talks: [
      { pages: ['Do you see the black and white cloth on the line? That is binakol. The squares turn and turn.', 'Spirits with bad plans look at it and forget what they came for. We hang one where we sleep.', 'I also trade. Up here, nobody has a sea. Bring me shells and crabs, and I will pay well.'] },
      { when: 'promise-bird-3', pages: ['I walked to the next mountain and back. Nothing happened at all. The best trip of my life!'] },
    ],
  },
  tala: {
    name: 'Tala',
    forgets: [
      ['Hello! I am Tala! I know every person in the whole world. All eleven! You are number twelve!'],
    ],
    remembers: 'won-siyokoy',
    recalls: ['You are not number twelve! You were ALWAYS number twelve! ...That sounds the same, but it is different.'],
    night: ['Lola says that a star is a hole in the big cloth. Who is holding the lamp behind it?'],
    talks: [
      { pages: ['If you drop something over the edge, it falls into the clouds. I dropped a spoon. I am still waiting for the sound.'] },
      { when: 'won-siyokoy', pages: ['On a clear day you can see the sea from here! It looks like a blue cloth that somebody shakes.'] },
      { when: 'song-road', pages: ['You have a flute! There is a tall stone behind the first house. When I shout at it, it hums back.', 'I think it wants to talk, but I do not know its words. Maybe your flute does.'] },
      { when: 'the-end', pages: ['The moon came so close that I could count its spots! I waved, and something under the clouds waved back.'] },
    ],
  },
  'ambo': {
    name: 'Ambo the Duwende', shop: 'charms',
    talks: [{ pages: ['Psst! Down here. Welcome to the night market. It is always night enough, in this city.', 'I sell charms. Old words, small stones. Wear one at a time, or they will argue.'] }],
  },
  'lira': {
    name: 'Lira the Weaver', shop: 'weaver',
    talks: [{ pages: ['I weave bayong from leaves that never dry, and maps from the light of fireflies.', 'I take human coins. They are so round and pretty. We do not know what you use them for.'] }],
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
      { when: 'totoy-home', pages: ['You came back, and nobody called you! Guests like you are rare. Walk around. The market is open for friends.', 'But the old rule still stands, small one. Do not eat here, if you want to go home.'] },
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
  'visit-city': { name: 'Old Balete', pages: ['You close your eyes and step into the light...'], goes: { to: 'hidden-city', at: 'from-balete' } },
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
  boat: { name: 'Bangka', talks: [{ pages: ['A small wooden bangka. The sea is too rough for travel today.'] }, { when: 'boat-ready', pages: ['The bangka is ready. Walk to the end of the dock to sail.'] }] },
  wreck: { name: 'Old wreck', talks: [{ pages: ['A fishing boat, broken by the reef. In the cabin is a note:', '"The tide fell under us, like a floor. The sea is not itself. Isko, if you read this: we swam home, all of us."'] }] },
  'mural-croc': { name: 'Mural', talks: [{ pages: ['A crocodile carries people over a river. On the other side, they put rice in front of it, and bow.'] }] },
  'mural-ogre': { name: 'Mural', talks: [{ pages: ['A fat ogre drinks a whole pond. Fish lie on the mud, and people run to pick them up. The next picture is only water.', 'Someone scratched below: "It is big, but it screams when it sees a CRAB!"'] }] },
  'mural-levels': { name: 'Mural', talks: [{ pages: ['Three wheels, three lines of water. "HIGH lifts the high logs. MIDDLE lifts the middle logs. LOW empties the deepest pools."', '"A log only helps when the water is as high as the ground. Not more, not less."'] }] },
  'roots-campfire': {
    name: 'Campfire', effect: 'rest-once',
    talks: [
      { pages: ['A dry corner with warm ash. You rest and feel fully healed.', 'The flame is getting weak. It can only help you once each trip.'] },
      { when: FIRE_USED, pages: ['The flame is too weak to warm you now. It will be strong again on your next trip.'] },
    ],
  },
  'coast-sign': { name: 'Sign', talks: [{ pages: ['NORTH: Coral Cave. Do not enter!  SOUTH: Lagoon. Be quiet, please.  EAST: The dock.'] }] },
  'tide-sign': { name: 'Old sign', talks: [{ pages: ['LOW to come here. HIGH to go on. There is no shell on this island, so bring your own voice.'] }] },
  'mural-tide': { name: 'Mural', talks: [{ pages: ['Two pictures. In one, the moon is far, and people walk on the sand.', 'In the other, the moon is close, and rafts float up to a door.'] }] },
  'mural-crab': { name: 'Mural', talks: [{ pages: ['A crab as big as an island sits in a hole in the sea. When it goes in, the water rises. When it goes out, the water falls.', 'An old story from the south. Here, someone drew a small moon stone inside the hole instead.'] }] },
  'nets-look': { name: 'Torn nets', talks: [{ pages: ['Nets, hooks and a slipper. The Siyokoy steals from every boat, but he does not know what to do with it all.'] }] },
  'coral-campfire': {
    name: 'Campfire', effect: 'rest-once',
    talks: [
      { pages: ['A fire on a dry rock. You rest and feel fully healed.', 'The flame is getting weak. It can only help you once each trip.'] },
      { when: FIRE_USED, pages: ['The flame is too weak to warm you now. It will be strong again on your next trip.'] },
    ],
  },
  'village-board': { name: 'Village Board', talks: [{ pages: ['"HELP WANTED: many things in our village are broken."'] }] },
  kalesa: { name: 'Old Kalesa', talks: [{ pages: ['An old horse carriage. One wheel is gone. The village board may know who can fix it.'] }] },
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
      {
        when: 'totoy-home', pages: ['"Tabi-tabi po." The leaves shake softly, and the hollow fills with golden light. The night market is open.'],
        choices: [{ label: 'Stay here', about: 'Not now.' }, { label: 'Step inside', about: 'Visit the Hidden City and its night market.', result: 'visit-city' }],
      },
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
  'stone-circle': {
    name: 'Stone circle',
    talks: [
      { pages: ['Old stones stand around a crystal. It is warm, as if someone was just here.', 'You say "tabi-tabi po", just in case.'] },
      {
        when: 'moon-called',
        pages: ['"Tabi-tabi po." The three Moon Stones shine in your bag, and the crystal answers. A road of light opens between the trees...'],
        goes: { to: 'ruins', at: 'from-forest' },
      },
      { when: 'stones-placed', pages: ['"Tabi-tabi po." Far away, three Moon Stones shine on the altar, and the crystal answers. The road of light opens again...'], goes: { to: 'ruins', at: 'from-forest' } },
      { when: 'the-end', pages: ['"Tabi-tabi po." The crystal glows softly, like an old friend. The road of light opens between the trees...'], goes: { to: 'ruins', at: 'from-forest' } },
    ],
  },
  'ruins-stone': { name: 'Old stone', talks: [{ pages: ['"We built this to be close to the last moon, and to thank it for staying."', '"If you hear the sea on the mountain wind, do not hide. Make noise."'] }] },
  'temple-campfire': {
    name: 'Campfire', effect: 'rest-once',
    talks: [
      { pages: ['Someone left dry wood here, a very long time ago. You rest and feel fully healed.', 'The flame is getting weak. It can only help you once each trip.'] },
      { when: FIRE_USED, pages: ['The flame is too weak to warm you now. It will be strong again on your next trip.'] },
    ],
  },
  'mural-seven': { name: 'Mural', talks: [{ pages: ['Seven moons over the sea, and a serpent looking up at them. The painter gave it big, round eyes. It looks like a child at a feast.'] }] },
  'mural-noise': { name: 'Mural', talks: [{ pages: ['People with pots, pans and gongs. The serpent covers its ears and falls from the sky. The moon jumps out of its mouth.'] }] },
  'mural-mirror': { name: 'Mural', talks: [{ pages: ['Light falls from a window onto a mirror, and turns the corner. At the end, a stone eye opens, and so does a door.'] }] },
  'mural-gifts': { name: 'Mural', talks: [{ pages: ['Four pictures: a fan, a shell, a hook and a mirror. "Wind clears the way. The sea steps back. The rope crosses. The light arrives."'] }] },
  'moon-altar': {
    name: 'Moon altar',
    talks: [
      {
        sets: 'stones-placed',
        pages: ['Three round holes, and three Moon Stones. You put them in, one by one. The low moon grows bright...', '...and the wind stops. It smells like the sea.'],
      },
      { when: 'stones-placed', pages: ['The stones shine on the altar. The wind is still.'] },
      { when: 'the-end', pages: ['The three holes are empty. The moon looks bigger from here. You wave at the sea, just in case.'] },
    ],
  },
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
  'ulap-sign': { name: 'Sign', talks: [{ pages: ['EAST: Baryo Ulap, the weavers. "Come in, sit down, do not cut the thread."'] }] },
  'echo-stone': {
    name: 'Echo stone',
    talks: [
      { pages: ['A tall stone with four colored marks. It hums three notes, and then it waits.', 'You hum back, but it only waits. Maybe it wants a real instrument.'] },
      { when: 'echo-open', pages: ['The stone hums the whole melody by itself now. It sounds happy.'] },
    ],
  },
  'old-loom': { name: 'Old loom', talks: [{ pages: ['A very old loom. The cloth on it was never finished, but there is no dust on the threads.'] }, { when: 'promise-dream-3', pages: ['Lola Sinag works here again. Seven moons, and one small person. It is almost done.'] }] },
  'omen-tree': { name: 'Old tree', talks: [{ pages: ['An old tree at the edge of the clouds, with a red cloth around it. You say "tabi-tabi po", just in case.'] }] },
  'cloud-view': { name: 'The edge', talks: [{ pages: ['White clouds, as far as you can see. Somewhere below are the forest, the baryo and the sea.', 'It is so quiet that you can hear the looms.'] }] },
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
  'burrow-marks': { name: 'Scratches', talks: [{ pages: ['Someone scratched a line on the wall for each day. Below it: "There is nothing here. So why do I feel the wind?"'] }] },
  'old-bones': { name: 'Old carving', talks: [{ pages: ['"I was lost here for nine days. Then I stopped running, and I listened."'] }] },
  'mural-story': { name: 'Mural', talks: [{ pages: ['A tall figure with a horse head leads travelers home by moonlight. It looks kind, not cruel.'] }] },
  'mural-order': { name: 'Mural', talks: [{ pages: ['Three pictures in a row: BAMBOO, then the MOON, then a MOUNTAIN.', 'Below, old words: "Wake the flames in this order, and the stone will open."'] }] },
};

/** Flag for the fan of the Kapre. It clears smoke and carries flames. */
export const FAN = 'fan';
/** Flag for the shell horn. Giant shells answer it, and the tide turns. */
export const HORN = 'horn';
/** Set while the tide is low, everywhere. Without it, the tide is high. */
export const LOW_TIDE = 'low-tide';
/** Flag for the rope hook. It pulls the player to a post, over water. */
export const HOOK = 'hook';
export const POST_TEXT = 'A strong post with an iron ring. With a hook and a long rope, you could pull yourself to posts like this one, even over water.';
/** The water in the Sunken Roots. It starts high. A pool is empty below its level; a log can be crossed only at its level. */
export const LEVELS = [
  { flag: 'water-low', mark: 'LOW', page: 'The water is low' },
  { flag: 'water-middle', mark: 'MIDDLE', page: 'The water is in the middle' },
  { flag: '', mark: 'HIGH', page: 'The water is high' },
];
export const waterLevel = (has: (flag: string) => boolean) => (has('water-low') ? 0 : has('water-middle') ? 1 : 2);
/** Flag for the moon mirror. It lets the player turn the old mirrors. */
export const MIRROR = 'moon-mirror';
export const MIRROR_TEXT = {
  asleep: 'An old silver mirror. It will not move. Its light is asleep, and only another mirror could wake it.',
  solved: 'The stone eye fills with moonlight, and something heavy moves!',
};
export const TIDE_TEXT = {
  noHorn: 'A giant shell with a small moon inside. It hums, as if it waits for a call. Your voice is too quiet.',
  low: 'The tide goes out',
  high: 'The tide comes in',
  far: 'The song asks for the sea, but the sea is too far away.',
  cave: 'The water in here does not listen to a flute. It only knows the giant shells.',
  inWater: 'The sand is wet under your feet. Better not call the sea while you stand in its bed!',
};
/** Hidden mounds. Each one opens once, for the Song of Respect. */
export const MOUND_TEXT = {
  asleep: 'You bow your head and say, "Tabi-tabi po." Nothing moves. Someone sleeps in this small mound, very deeply.',
  open: '"Tabi-tabi po." Two small eyes blink at you from the warm light, and close again, happy.',
  nobody: 'The song bows, down and up again. The wind is polite, and waits until you finish. But no sleeping mound is near.',
};
export const MOUNDS: Record<string, { pages: string[]; coins?: number; item?: ItemId; heart?: boolean }> = {
  'mound-mountain': { coins: 70, pages: ['A small door opens in the earth. "Who sings? Is the smoke gone? Did I miss the harvest?"', '"I sat on these for a hundred years, and they are not even soft. Take them!" You got 70 coins!'] },
  'mound-ulap': { heart: true, pages: ['A small door opens in the earth. "That song... The weavers sang it when they built the first house here."', '"You remembered us. So now we will remember you." You gained one more heart!'] },
  'mound-coast': { item: 'star-iron', pages: ['A small door opens, and sand falls out. "Quietly, please! I came to the sea to sleep. ...But you sang it well."', '"This fell from the sky and nearly broke my roof. You can have it." You got STAR IRON!'] },
};
export const CHESTS: Record<string, { pages: string[]; gives: string; /** Goes in the bag, or home if the bag is full. */ item?: ItemId; smallKey?: boolean; heart?: boolean; coins?: number }> = {
  'burrow-bamboo-chest': { gives: 'burrow-bamboo-done', item: 'star-iron', pages: ['Under the last plate, something hums. You found STAR IRON!', 'A piece of a star that fell long ago. Mang Berting can wake up a finished weapon with it.'] },
  'burrow-cogon-chest': { gives: 'burrow-cogon-done', item: 'star-iron', pages: ['They kept it because it shines. You found STAR IRON!', 'A piece of a star that fell long ago. Mang Berting can wake up a finished weapon with it.'] },
  'burrow-palms-chest': { gives: 'burrow-palms-done', item: 'star-iron', pages: ['The smoke left black marks on everything but this. You found STAR IRON!', 'A piece of a star that fell long ago. Mang Berting can wake up a finished weapon with it.'] },
  'burrow-deep-chest': { gives: 'burrow-deep-done', item: 'star-iron', pages: ['So it was not empty at all. You found STAR IRON!', 'A piece of a star that fell long ago. Mang Berting can wake up a finished weapon with it.'] },
  'echo-chest': { gives: 'echo-coins', coins: 120, pages: ['Someone hid this where only music could find it. You found 120 coins!', 'There is a small paper, too: "If you can read this, come and play with us." It is very, very old.'] },
  'mirror-chest': { gives: MIRROR, pages: ['You found the MOON MIRROR! Even in the dark, it shows a small, bright moon.', 'Stand next to an old mirror and press SPACE to turn it. Bend the moonlight until it reaches a stone eye.'] },
  'lens-chest': { gives: 'lens-key', smallKey: true, pages: ['You found a SMALL KEY! It is as pale as bone, but it is only silver.'] },
  'eyes-chest': { gives: 'eyes-key', smallKey: true, pages: ['You found a SMALL KEY! It is still warm from the light.'] },
  'pools-chest': { gives: 'pools-coins', coins: 80, pages: ['People threw coins in these pools, and wished for the moon to stay. You found 80 coins. It stayed, after all.'] },
  'quiet-chest': { gives: 'temple-heart', heart: true, pages: ['A red stone on white sand. The room is so quiet that you can hear it beat.', 'You gained one more heart!'] },
  'ruins-chest': { gives: 'ruins-coins', coins: 60, pages: ['The purse of the last visitor. The coins have a hole in the middle. You found 60 coins!'] },
  'shrine-chest': { gives: 'shrine-heart', heart: true, pages: ['A red stone, wrapped in golden horse hair. So the Tikbalang had a secret, too.', 'You gained one more heart!'] },
  'hook-chest': { gives: HOOK, pages: ['You found the ROPE HOOK! It is old, but the rope is strong.', 'Stand in line with a post, look at it, and press SPACE. The hook pulls you there, even over deep water.'] },
  'well-chest': { gives: 'well-key', smallKey: true, pages: ['You found a SMALL KEY! It is green from the water.'] },
  'posts-chest': { gives: 'posts-key', smallKey: true, pages: ['You found a SMALL KEY! There are teeth marks on it.'] },
  'moss-chest': { gives: 'moss-coins', coins: 45, pages: ['Coins, thrown in the water for luck long ago. You found 45 coins!'] },
  'spring-chest': { gives: 'roots-heart', heart: true, pages: ['A red stone in clean water. Small fish swim around it.', 'You gained one more heart!'] },
  'islet-chest': { gives: 'islet-coins', coins: 60, pages: ['A letter, too wet to read, and a small purse. You found 60 coins!'] },
  'branch-chest': { gives: 'branch-coins', coins: 50, pages: ['A bird built its nest on this chest, and moved away. You found 50 coins!'] },
  'horn-chest': { gives: HORN, pages: ['You found the SHELL HORN! Fishermen call it a budyong. Its sound travels far over the sea.', 'Stand next to a giant shell and press SPACE to blow it. LOW tide opens the pools. HIGH tide lifts the rafts.'] },
  'nets-chest': { gives: 'nets-key', smallKey: true, pages: ['You found a SMALL KEY! It was tied to a fishing net.'] },
  'wreck-chest': { gives: 'wreck-key', smallKey: true, pages: ['You found a SMALL KEY! A tiny crab lets go of it, and looks offended.'] },
  'garden-chest': { gives: 'garden-coins', coins: 40, pages: ['Coins from many lost boats. You found 40 coins!'] },
  'pearl-chest': { gives: 'coral-heart', heart: true, pages: ['A large pink pearl. It is warm, and beats like a heart.', 'You gained one more heart!'] },
  'isle-chest': { gives: 'isle-coins', coins: 35, pages: ['Someone hid this on the smallest island in the sea. You found 35 coins!'] },
  'beach-chest': { gives: 'beach-coins', coins: 30, pages: ['Wet, but all there. You found 30 coins!'] },
  'tide-chest': { gives: 'tide-coins', coins: 90, pages: ['Dry as a bone, after all these years of waves. You found 90 coins!', 'Under the coins lies a small bamboo flute, green with age. You leave it here. The sea may want it back.'] },
  'shore-chest': { gives: 'shore-heart', heart: true, pages: ['All this time, it was here under the water, so close to home! A red stone, smooth from the sea.', 'You gained one more heart!'] },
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
  /** Baskets and jars in the way. */
  jars?: boolean;
  /** Thick smoke. The fan blows it away. */
  smoke?: boolean;
  locked: string;
  opened: string;
}
export const GATES: Record<string, GateText> = {
  'echo-rocks': { needs: 'echo-open', rocks: true, locked: 'Heavy rocks. They shake a little when the stone next to them hums.', opened: '' },
  'burrow-stones': { needs: 'burrow-stones-set', locked: 'No keyhole. There are two plates on the floor of this room...', opened: '' },
  'burrow-smoke': { needs: 'burrow-smoke-gone', key: FAN, smoke: true, locked: 'Old smoke fills this corner. It smells sweet, like tobacco. Only a strong wind could clear it.', opened: 'You wave the fan. The smoke rolls away!' },
  'burrow-crack': { needs: 'burrow-wall-broken', crack: true, locked: '', opened: 'The old wall falls down. There is something behind it!' },
  'north-rocks': { needs: 'story-done', rocks: true, locked: 'Large rocks fell on the north road. The men of the village are clearing it. It will take some time.', opened: '' },
  'dock-jars': { needs: 'boat-ready', jars: true, locked: 'Mang Tomas keeps his fishing jars here. The bangka behind them is his. Better not touch it without asking.', opened: '' },
  'hall-gate': { needs: 'hall-light', locked: 'Heavy bars. A stone eye next to them is closed. It is waiting for light.', opened: '' },
  'lens-gate': { needs: 'lens-light', locked: 'Bars. The stone eye in this room is closed.', opened: '' },
  'eyes-gate': { needs: 'eyes-light', locked: 'Bars. There are two stone eyes in this room, and both must see the moon.', opened: '' },
  'trial-gate': { needs: 'trial-light', locked: 'Heavy bars. The stone eye next to them is closed.', opened: '' },
  'trial-smoke': { needs: 'trial-smoke-gone', key: FAN, smoke: true, locked: 'Thick smoke from old incense. Light cannot pass through it, and neither can you.', opened: 'You wave the fan. The air is clear!' },
  'eyes-lock': { needs: 'eyes-lock-open', smallKey: true, locked: 'A door with a small lock. You need a SMALL KEY.', opened: 'The small key turns, and breaks. The door is open!' },
  'top-lock': { needs: 'top-lock-open', smallKey: true, locked: 'The last door. It has a small lock. Cold moonlight shines under it. You need a SMALL KEY.', opened: 'The small key turns, and breaks. You smell the sea...' },
  'cracked-moon': { needs: 'moon-broken', crack: true, locked: '', opened: 'The old stones fall. Behind them, everything is white and quiet.' },
  'temple-bars': { needs: 'lever-temple', locked: 'These bars only open from the other side.', opened: '' },
  'shrine-bars': { needs: 'shrine-light', locked: 'Old bars. A stone eye in this room is closed, as if it sleeps.', opened: '' },
  'sunken-gate': { needs: 'roots-open', roots: true, locked: 'Old roots hold this door shut. Behind them, water moves. And something breathes.', opened: '' },
  'cracked-root': { needs: 'root-broken', crack: true, locked: '', opened: 'The dry bark breaks. Clean water runs behind it!' },
  'road-lock': { needs: 'road-lock-open', smallKey: true, locked: 'A door with a small lock. You need a SMALL KEY.', opened: 'The small key turns, and breaks. The door is open!' },
  'den-lock': { needs: 'den-lock-open', smallKey: true, locked: 'A door with a small lock. Something very big breathes behind it. You need a SMALL KEY.', opened: 'The small key turns, and breaks. The breathing stops...' },
  'drain-gate': { needs: 'lever-road', locked: 'An old drain. The bars only open from the other side.', opened: '' },
  'den-gate': { needs: 'won-buwaya', locked: 'You smell grass and rain behind this gate, but it will not move.', opened: '' },
  'cracked-coral': { needs: 'coral-broken', crack: true, locked: '', opened: 'The dry coral breaks. You smell clean water behind it!' },
  'deep-lock': { needs: 'deep-lock-open', smallKey: true, locked: 'A door with a small lock. Cold water drips behind it. You need a SMALL KEY.', opened: 'The small key turns, and breaks. The door is open!' },
  'throne-lock': { needs: 'throne-lock-open', smallKey: true, locked: 'A door with a small lock. Something behind it is laughing in bubbles. You need a SMALL KEY.', opened: 'The small key turns, and breaks. The laughing stops...' },
  'current-gate': { needs: 'lever-deep', locked: 'Water rushes behind these bars. They only open from the other side.', opened: '' },
  'throne-gate': { needs: 'won-siyokoy', locked: 'You hear waves behind this gate, but it will not move.', opened: '' },
  'ulap-smoke': { needs: 'ulap-road-open', key: FAN, smoke: true, locked: 'Smoke from the giant tree fills the east road. You hear a soft, wooden sound behind it: tok, tok, tok.', opened: 'You wave the fan. The smoke rolls down the mountain, and there is a road above the clouds!' },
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
  'lever-temple': { sets: 'lever-temple', page: 'The bars slide open. Now this stair leads straight down to the gate!' },
  'lever-road': { sets: 'lever-road', page: 'The bars of the old drain slide open. Now this way leads straight to the first room!' },
  'lever-deep': { sets: 'lever-deep', page: 'The water behind the bars runs out. Now this way leads straight to the start of the cave!' },
  'lever-wind': { sets: 'lever-wind', page: 'Bars slide open. This way leads down to the hollow.' },
  'lever-branch': { sets: 'lever-branch', page: 'A long rope falls all the way down. Now you can climb straight up from the roots!' },
  'lever-stones': { sets: 'lever-stones', page: 'Bars slide open. This way leads back to the Room of Three Flames.' },
  'lever-shrine': { sets: 'lever-shrine', page: 'Far below, bars slide open. These stairs lead straight to the start of the cave!' },
};
export const STONES_SOLVED = 'The three plates sink into the floor. The bars slide open!';
/** Flag that each room with stones sets when it is solved. */
export const STONE_ROOMS: Partial<Record<AreaId, string>> = { 'lungga-bamboo': 'burrow-stones-set', 'cave-stones': 'stones-set', 'tree-wind': 'wind-set' };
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
  'silent-shadow': { name: 'Shadow', talks: [{ pages: ['The shadow bows, just like the real Tikbalang. Then the light from the window touches it, and it is only a shadow.'] }] },
  bakunawa: {
    name: 'Bakunawa',
    portrait: 'bakunawa',
    talks: [{
      sets: 'the-end', ending: true,
      pages: [
        'It coughs. The moon rolls out of its mouth and floats back up, a little wet.',
        '...Too loud. Too loud. Whenever I come near a light, everyone screams.',
        'Do you know how dark it is, at the bottom of the sea? I ate six moons because they were beautiful. Then I had nothing left to look at.',
        'I kept their voices too. Names, songs, birthdays. I thought they would be company. But they were never for me.',
        'It breathes out. Thousands of small lights rise from its mouth, and fly home to every village.',
        'You take the three Moon Stones from the altar. They are all that is left of those moons. They are small, but they still shine.',
        '...For me? To keep? Oh. They are warm.',
        'Then keep your moon, small one, and all your mornings. If it hides on some nights, that is only me, saying hello.',
      ],
    }],
  },
  berberoka: { name: 'Berberoka', talks: [{ pages: ['Glub... glub... You broke my belly! My poor fish!', 'All the water runs out, and the ogre is now as small as a frog. It hops away, very offended.'] }] },
  buwaya: {
    name: 'The Old One',
    portrait: 'buwaya',
    talks: [{
      pages: [
        'You climb on its back, hold the spear with both hands, and pull. It comes out.',
        '...Oh. Oh, that is better. A hundred rainy seasons, I had that in my back. I forgot what quiet feels like.',
        'You could have run away. Your grandfathers were like you. They called me Nono, and asked before they crossed.',
        'Here, small one. I kept this under my tongue, where no hunter would look. You received the third MOON STONE!',
        'It is a bit wet. Tell the lady in white: the river is open again, for those who ask.',
      ],
    }],
  },
  siyokoy: {
    name: 'Siyokoy',
    portrait: 'siyokoy',
    talks: [{
      pages: [
        'Grrblk... stop, stop! My fins! You fight like a storm.',
        'Take the stone! It is too loud anyway. All night it calls for the moon. And at night, something big answers.',
        'You received the second MOON STONE! The water in the cave grows quiet.',
        'Tell the Sirena I am... tell her nothing! Go! And leave my slippers here!',
      ],
    }],
  },
  kapre: {
    name: 'Kapre',
    portrait: 'kapre',
    talks: [{
      pages: [
        'Hah... hah... Enough. You hit hard, for a small one. Sit. I will explain.',
        'I do not smoke to hurt your rice. I smoke to hide the moon! The Bakunawa is awake, and it is hungry.',
        'It swallowed six moons. When each one broke, a piece fell to the ground. I guard one of them.',
        'You are brave, and I am tired. Take this MOON STONE. While you carry it, the serpent will look for you, not for the moon.',
        'Put it to your ear. Voices, hm? The moons kept what people remember. Take it home. Someone there will know you again.',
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
  roots: { title: 'Door of Old Roots', label: 'Roots' },
  island: { title: 'Shell Island', label: 'Island' },
  wreck: { title: 'Broken Reef', label: 'Wreck' },
  fishers: { title: 'House of Lolo Isko', label: 'Lolo Isko' },
  lagoon: { title: 'Quiet Lagoon', label: 'Lagoon' },
  coral: { title: 'Coral Cave', label: 'Coral Cave' },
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
  { when: 'kapre-done', text: 'Ask Mang Tomas for a boat', at: 'village' },
  { when: 'boat-ready', text: 'Sail west to Lolo Isko', at: 'island' },
  { when: 'coast-started', text: 'Meet the Sirena', at: 'lagoon' },
  { when: 'sirena-met', text: 'Enter the Coral Cave', at: 'coral' },
  { when: 'horn', text: 'Use the tide to go deeper', at: 'coral' },
  { when: 'won-siyokoy', text: 'Return to the Sirena', at: 'lagoon' },
  { when: 'siyokoy-done', text: 'Find the White Lady', at: 'swamp' },
  { when: 'roots-open', text: 'Enter the Sunken Roots', at: 'roots' },
  { when: 'hook', text: 'Use the hook and the wheels', at: 'roots' },
  { when: 'won-buwaya', text: 'Return to the White Lady', at: 'swamp' },
  { when: 'buwaya-done', text: 'Go home to Aling Rosa', at: 'village' },
  { when: 'moon-called', text: 'Go to the stone circle', at: 'stones' },
  { when: 'room-temple-gate', text: 'Climb the Moon Temple', at: 'stones' },
  { when: 'moon-mirror', text: 'Bend the moonlight', at: 'stones' },
  { when: 'stones-placed', text: 'Bring down the Bakunawa', at: 'stones' },
  { when: 'the-end', text: '' },
];
