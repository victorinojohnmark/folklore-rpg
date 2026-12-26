import type { ItemId } from './items';
import type { SongId } from './songs';

/**
 * Side quests. The player can keep a promise because they know how this morning goes.
 * Nothing is ever missed: when the hour is wrong, the next morning is the same.
 */
export interface Step {
  /** Who to talk to, a place from PLACES, or 'find' for a thing on the ground. */
  who: string;
  /** Only from the first hour until the second one. */
  hours?: [from: number, until: number];
  /** Taken from the bag. */
  needs?: ItemId;
  pages: string[];
  /** What the journal says after this step. The last step does not need one. */
  hint?: string;
  coins?: number;
  heart?: boolean;
  /** The player learns this song. */
  teaches?: SongId;
}
export interface PromiseQuest {
  id: string;
  name: string;
  /** The story flag that opens it. */
  when: string;
  /** One more flag that must be set. */
  also?: string;
  steps: Step[];
}
export const PROMISES: PromiseQuest[] = [
  {
    id: 'jar', name: 'Nine O\'Clock', when: 'won-first-fight',
    steps: [
      {
        who: 'aling-nena', hours: [9, 24], hint: 'A cat breaks a jar at the store at nine every morning. Talk to Aling Nena before nine.',
        pages: ['Ay, suki! Another jar in pieces! That cat jumps on my shelf at nine, every single morning.', 'By the time I hear it, it is too late. If only someone knew before it happened...'],
      },
      {
        who: 'aling-nena', hours: [5, 9], coins: 50,
        pages: ['(You reach over the shelf and catch the cat, just before it jumps.)', 'My jar! But... how did you know? Nobody could know that!', 'Take this, suki. A jar full of coins is worth more than an empty shelf. You get 50 coins!'],
      },
    ],
  },
  {
    id: 'tsinelas', name: 'One Tsinelas', when: 'won-tikbalang',
    steps: [
      {
        who: 'totoy', hint: 'One of Totoy\'s tsinelas is gone. Mang Berting starts work early. Maybe he saw something.',
        pages: ['I have only ONE tsinelas! I left two by the well. Lola will be so angry!', 'Mang Berting wakes up before everyone. Can you ask him? He is a bit scary.'],
      },
      {
        who: 'mang-berting', hint: 'Every morning the dog runs to the garden behind the store. Be there before ten.',
        pages: ['A thief? Hah! The thief has four legs and a tail.', 'Every morning that dog runs to the garden behind the store, with something in its mouth. By ten it is back, very proud.'],
      },
      {
        who: 'find', hours: [5, 10], hint: 'You have the tsinelas. Bring it back to Totoy.',
        pages: ['The dog looks at you. You look at the dog. Slowly, it lets go of a small, wet tsinelas.'],
      },
      {
        who: 'totoy', coins: 40,
        pages: ['My tsinelas! Eww, it is all wet! ...It was the DOG?', 'Lola says you must pay back a kind deed. This is all my savings. You get 40 coins!'],
      },
    ],
  },
  {
    id: 'birthday', name: 'Always Tomorrow', when: 'story-done',
    steps: [
      {
        who: 'aling-nena', hours: [17, 24], hint: 'Aling Rosa\'s birthday is always tomorrow. Bring her puto bumbong today. You can cook it at home.',
        pages: ['Almost closing time, suki. Oh! Tomorrow is Aling Rosa\'s birthday!', 'She loves puto bumbong, but I always remember too late to cook. Well. There is always tomorrow.', '(In this morning, tomorrow never comes. How many birthdays did she miss?)'],
      },
      {
        who: 'aling-rosa', needs: 'puto-bumbong', heart: true,
        pages: ['For me? But my birthday is tomorrow, anak. It feels like it has been tomorrow for a very long time.', '(She eats slowly, and says nothing for a while. Then she holds your hand.)', 'Then today is the day. Thank you for not waiting. You gain one more heart!'],
      },
    ],
  },
  {
    id: 'flute', name: 'A Quiet Mountain', when: 'kapre-done',
    steps: [
      {
        who: 'apo-ines', hint: 'Bring one bamboo to Apo Ines on the mountain. She wants to make something with it.',
        pages: ['You walk so far, child, and always so quietly. When I was young, nobody walked this mountain without a song.', 'Bring me one good piece of bamboo. My hands are old, but they still know how to make a flute.'],
      },
      {
        who: 'apo-ines', needs: 'bamboo', teaches: 'road',
        pages: ['(She cuts, and burns small holes with a hot wire. It takes a long time, and no time at all.)', 'Seven holes are for people who practice. You are busy, so I made four. You received the BAMBOO FLUTE!', 'Press F to play it. My father called his horse with this song, from three hills away. Listen, then play it back to me.'],
      },
    ],
  },
  {
    id: 'moonsong', name: 'What He Whistled', when: 'song-road',
    steps: [
      {
        who: 'white-lady', hint: 'The White Lady remembers a song about the moon, but only at night. Visit her after dark.',
        pages: ['You carry a flute. He used to whistle when he rowed home, so that I would know his boat in the dark.', 'He said that the moon listened, too. I want to remember how it went... It only comes back to me at night.'],
      },
      {
        who: 'white-lady', hours: [19, 24], teaches: 'moon',
        pages: ['There. Do you hear the water? He always started high, like a gull, and then came down to the waves.', 'When he whistled it, the evening came sooner, or the morning did. Listen, and play it back to me.'],
      },
    ],
  },
  {
    id: 'dream', name: 'A Dream to Weave', when: 'won-kapre',
    steps: [
      {
        who: 'lola-sinag', hint: 'Someone works at the old loom in Baryo Ulap at night. Look at it after dark.',
        pages: ['My patterns come to me in dreams. One night, long ago, the dreams stopped. I still have thread, but nothing to weave.', 'And now the old loom moves at night, when we are all asleep. I am too old to be afraid, but also too old to stay awake.'],
      },
      {
        who: 'old-loom', hours: [19, 24], hint: 'Tell Lola Sinag about the pattern of light. Bring one abaca from the bushes near her village.',
        pages: ['(Nobody sits here. But threads of moonlight run through the loom, over and under, over and under.)', '(It is a pattern: seven round moons, and one small person under them. You look until you know it by heart.)', '"...tell her... I kept it warm for her..." The light is gone.'],
      },
      {
        who: 'lola-sinag', needs: 'abaca', heart: true,
        pages: ['Seven moons, and one small person? Wait. Wait! That was my last dream! The Bakunawa took it before I woke up!', '(She takes the abaca. Her hands move fast now, as if they never stopped.)', 'My grandmother worked at that loom. So she kept my dream warm for me... Here, this thread is for you. You gain one more heart!'],
      },
    ],
  },
  {
    id: 'lullaby', name: 'The Crying Pines', when: 'song-road',
    steps: [
      {
        who: 'lola-sinag', hint: 'Lola Sinag forgot the end of an old lullaby. Tala hums something when she thinks nobody hears.',
        pages: ['You have a flute! Then listen. Some nights a baby cries under the pines. We do not go out. We know it is not a baby.', 'My mother had a song for it. It cried less, and we slept. But I only remember how it starts...', 'Ask Tala. She hums all day, and says that it is nothing.'],
      },
      {
        who: 'tala', hint: 'Tala knows the end of the lullaby. Go back to Lola Sinag with your flute.',
        pages: ['I do NOT hum! ...Fine. I hum. It goes down, like steps in the rice field, and then down again.', 'I learned it from the thing in the pines. It was singing to itself. I think nobody ever sang for it.'],
      },
      {
        who: 'lola-sinag', teaches: 'lullaby',
        pages: ['Down, and down again. Yes. YES! That is how my mother sang it. And the little one in the pines remembered it all this time?', 'In a fight, press F and play this. A Tiyanak will fall asleep. It works once, so choose your moment. Now, play it back to me.'],
      },
    ],
  },
  {
    id: 'bird', name: 'The Blue Omen', when: 'won-kapre',
    steps: [
      {
        who: 'banog', hint: 'The omen bird sings on the old tree in Baryo Ulap before sunset, from four to seven.',
        pages: ['Before a long road, we ask the blue bird. My father taught me that. But I waited all morning, and no bird!', 'I cannot leave without a sign. And I cannot stay at the tree all day, my goats eat the laundry.'],
      },
      {
        who: 'omen-tree', hours: [16, 19], hint: 'The bird sang, then flew over the clouds. Tell Banog.',
        pages: ['A small blue bird sits on the highest branch. It looks at you with one eye, then with the other one.', 'It sings three notes, flies one round over your head, and disappears over the sea of clouds.'],
      },
      {
        who: 'banog', coins: 100,
        pages: ['It sang? And it flew AROUND you? My father says one side is lucky. My uncle says the other side. Nobody ever said "around"!', 'Hah! Then I choose. I go tomorrow, and I will come home again. That is my sign.', 'Hunters pay for good news. Take these 100 coins, friend of birds!'],
      },
    ],
  },
  {
    id: 'tide', name: 'Ask the Sea', when: 'siyokoy-done', also: 'song-road',
    steps: [
      {
        who: 'sirena', hint: 'Bring the Sirena one capiz shell. You can find them on the beaches of Shell Island.',
        pages: ['A flute! My horn only shouts at the shells. But long ago, we did not shout. We asked the sea itself, with a song.', 'I was small, and I forgot how it goes. A capiz shell remembers every wave that rolled over it. Bring me one, please.'],
      },
      {
        who: 'sirena', needs: 'capiz', teaches: 'tide', hint: 'Play the Song of the Tide near the sea. Two small islands south of Shell Island have no giant shell.',
        pages: ['(She holds the shell to her ear, and closes her eyes.) Down, up. Down, up. Of course! It goes like the waves.', 'Play it near the sea, and the tide will turn. In the caves, the water still listens only to the giant shells.', 'South of here are two small islands without a shell. Nobody walked there since I was a child. Now, play it back to me.'],
      },
    ],
  },
  {
    id: 'respect', name: 'Tabi-Tabi Po', when: 'song-road', also: 'nuno-blessing',
    steps: [
      {
        who: 'nuno', hint: 'The Nuno misses an old greeting that was sung. Ask Aling Rosa about it.',
        pages: ['"Hm! The polite one, and with a flute. Long ago, people did not only say it to us. They sang it."', '"Three of my cousins fell asleep in their mounds, waiting for that song. Ask the old woman who taught you to say tabi-tabi po."'],
      },
      {
        who: 'aling-rosa', hint: 'Aling Rosa remembers the sung greeting. Go back to the Nuno in the forest.',
        pages: ['Sung? Ay, anak... My lola did that! She bowed, and the song bowed with her. Down, and then up again.', 'I only taught you the words. The song was too old-fashioned, I thought. Go and sing it to him. Say sorry from me.'],
      },
      {
        who: 'nuno', teaches: 'respect', hint: 'Play the Song of Respect next to three sleeping mounds: on the mountain, in Baryo Ulap and on Shell Island.',
        pages: ['"Down, and up again. Yes. That is a bow! Tell her that I am not angry. I was only... waiting."', '"My cousins sleep on the smoky mountain, above the clouds, and on the island of shells. Greet them for me."', '"A lost Santelmo will listen too. In a fight, one of them will bow and go home. Now, play it back to me."'],
      },
    ],
  },
  {
    id: 'song', name: 'Half a Song', when: 'siyokoy-done',
    steps: [
      {
        who: 'mang-tomas', hint: 'Mang Tomas forgot how his song ends. His brother Isko on Shell Island may know.',
        pages: ['Isko and I made a song when we were boys. "Row softly, brother, the sea is asleep..."', 'And then? I woke up one day and the end was gone, like a boat without its rope. Maybe Isko still has it.'],
      },
      {
        who: 'lolo-isko', hint: 'The song ends: "...and the moon will hold the oars." Tell Mang Tomas.',
        pages: ['"Row softly, brother, the sea is asleep..." So that is how it starts! I only had the end, all these years.', '"...and if you are tired, the moon will hold the oars." Go and sing it to him. Sing it badly, he will feel at home.'],
      },
      {
        who: 'mang-tomas', coins: 120,
        pages: ['"...and the moon will hold the oars." That is it! That is all of it!', 'The Bakunawa ate our songs too, you know. Today you took one back.', 'I was saving for a new net. But tonight I will row over and sing with my brother. You take it: 120 coins!'],
      },
    ],
  },
];
