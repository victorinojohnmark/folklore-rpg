/** The four holes of the bamboo flute, one for each arrow. All of them sound good together. */
export type Note = 'down' | 'left' | 'right' | 'up';
export const NOTES: Record<Note, { hz: number; color: number }> = {
  down: { hz: 392, color: 0x9ad84c }, // G4
  left: { hz: 440, color: 0xf58a72 }, // A4
  right: { hz: 523.25, color: 0x8ff0ff }, // C5
  up: { hz: 659.25, color: 0xffe08a }, // E5
};

export type SongId = 'road' | 'moon' | 'lullaby' | 'tide' | 'respect';
export interface Song { id: SongId; name: string; notes: Note[] }
/** No song may be the end of another one, or the shorter one would start too early. */
export const SONGS: Record<SongId, Song> = {
  road: { id: 'road', name: 'Song of the Road', notes: ['down', 'left', 'right', 'up', 'right'] },
  moon: { id: 'moon', name: 'Song of the Moon', notes: ['up', 'right', 'left', 'up', 'left'] },
  lullaby: { id: 'lullaby', name: 'Lullaby', notes: ['right', 'left', 'down', 'right', 'left', 'down'] },
  tide: { id: 'tide', name: 'Song of the Tide', notes: ['down', 'up', 'down', 'up', 'right'] }, // up and down, like waves
  respect: { id: 'respect', name: 'Song of Respect', notes: ['up', 'left', 'down', 'left', 'up'] }, // a bow: down, and up again
};
/** These also work in a fight, each of them once. */
export const FIGHT_SONGS: SongId[] = ['lullaby', 'respect'];
/** In a fight, one of these goes home when it is greeted with the Song of Respect. */
export const SPIRIT = 'santelmo';
/** In a fight, once: who falls asleep, and for how long. A hit wakes it up slowly. */
export const LULLABY = { sprite: 'tiyanak', sleepMs: 8000, wakeMs: 1200 };
/** Set when the player learned a song. The first song comes with the flute. */
export const songFlag = (id: SongId) => `song-${id}`;

/** What the echo stone in Baryo Ulap hums. Each round is longer. */
export const ECHO: Note[][] = [
  ['left', 'right', 'up'],
  ['up', 'up', 'left', 'down'],
  ['down', 'right', 'left', 'right', 'up'],
];
