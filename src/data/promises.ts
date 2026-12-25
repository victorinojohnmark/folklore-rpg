import type { ItemId } from './items';

/**
 * Side quests. The player can keep a promise because they know how this morning goes.
 * Nothing is ever missed: when the hour is wrong, the next morning is the same.
 */
export interface Step {
  /** Who to talk to, or 'find' for a thing on the ground. */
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
}
export interface PromiseQuest {
  id: string;
  name: string;
  /** The story flag that opens it. */
  when: string;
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
