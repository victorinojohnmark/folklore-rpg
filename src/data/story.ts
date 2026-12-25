// The main story: the opening, the chapters, and what happens when the player falls.

export interface Tale { picture: 'moons' | 'fall' | 'dawn' | 'sea' | 'feast'; page: string }

/** Shown when a new game starts. */
export const OPENING: Tale[] = [
  { picture: 'moons', page: 'Seven moons once lit these islands. They did not only shine. They kept every name, every song and every promise.' },
  { picture: 'moons', page: 'Then the Bakunawa rose from the sea. It swallowed six of them, one by one, and people began to forget.' },
  { picture: 'fall', page: 'When it came for the last moon, you stood in its way. You were not ready. You fell.' },
  { picture: 'fall', page: 'But the last moon cracked, and its light turned everything back, to one quiet morning.' },
  { picture: 'dawn', page: 'Nobody remembers that night. Nobody but you. In your hand is a small white stone, still warm: a MUTYA.' },
  { picture: 'dawn', page: 'You remember only pieces. A temple. Three small moons. And a voice: "Come back. As many times as you need."' },
];
/** The last pictures of the story. */
export const ENDING: Tale[] = [
  { picture: 'sea', page: 'The Bakunawa went home to the bottom of the sea, with three small lights in its coils.' },
  { picture: 'sea', page: 'It is not dark there anymore. On quiet nights, fishermen see a glow far below, and row a little softer.' },
  { picture: 'feast', page: 'In the baryo, nobody slept. There was sinigang, pandesal and adobo. A tall guest smoked by the coconut trees, where the wind was kind.' },
  { picture: 'feast', page: 'Then the sun came up. It was not the same morning. It was a new one, and everyone still knew your name.' },
  { picture: 'feast', page: 'When the moon goes dark some nights, the children run out with pots and pans. Not to scare it away. Only to say hello.' },
];

/** The last chapter whose flag is set is the current one. */
export const CHAPTERS: { when?: string; title: string; about: string }[] = [
  { title: 'The Same Morning', about: 'You fell to the Bakunawa, and the moon turned back time. Only you remember.' },
  { when: 'quest-started', title: 'The Moving Forest', about: 'Something made the Tikbalang angry. Find its cave, and learn why the forest moves.' },
  { when: 'quest-done', title: 'Lights in the Bakawan', about: 'A lady in white waits in the swamp. Bring back the three lights of her lantern.' },
  { when: 'totoy-taken', title: 'The Golden Palace', about: 'The engkanto took Totoy into the old balete. Bring him home. Do not eat!' },
  { when: 'story-done', title: 'Smoke on the Mountain', about: 'A Kapre hides the sky in smoke. The first Moon Stone is near.' },
  { when: 'kapre-done', title: 'The Pull of the Sea', about: 'The tide has gone wild around Shell Island. Look for the second Moon Stone.' },
  { when: 'siyokoy-done', title: 'The Old One Below', about: 'Someone cries under the swamp. The third Moon Stone smells of mud and roots.' },
  { when: 'buwaya-done', title: 'The Seventh Moon', about: 'Three stones, one temple. This time, you are ready. This time, they remember you.' },
  { when: 'the-end', title: 'A New Morning', about: 'The moon is whole, and tomorrow is a new day.' },
];

/** What the player reads after falling. The first time explains it. */
export const TURNED_BACK = {
  first: [
    'You fall. The cracked moon shines, and everything turns back...',
    'You wake up at home. It is the same morning again. The mutya is warm in your hand.',
    'You still have your things, and all that you opened is still open. But outside, nobody knows you.',
  ],
  /** The first fall, when some villagers already have their memory back. */
  firstLate: [
    'You fall. The cracked moon shines, and everything turns back...',
    'You wake up at home. It is the same morning again. The mutya is warm in your hand.',
    'You still have all that you found and opened. Those whose memory came back still know you. The others do not.',
  ],
  again: ['The moon turns back. The same morning, for the {count} time. You still have everything you found.'],
  /** Once all the Moon Stones are found. */
  remembered: ['The moon turns back. The same morning. But today, someone waves from the road: "Welcome back! We remember!"'],
  /** After the ending there is no more turning back. */
  after: ['You wake up at home. Someone carried you back, and left a warm blanket.'],
};
