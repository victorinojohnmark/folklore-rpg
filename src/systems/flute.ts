import { SONGS, songFlag, type Note, type Song } from '../data/songs';
import type { GameState } from './GameState';

export const songsKnown = (state: GameState): Song[] => Object.values(SONGS).filter(({ id }) => state.has(songFlag(id)));

/** The song that the last notes make, if the player knows it. The time between notes does not matter. */
export const songIn = (played: Note[], songs: Song[]) =>
  songs.find(({ notes }) => played.length >= notes.length && notes.every((note, i) => played[played.length - notes.length + i] === note)) ?? null;

/** Something plays a melody, and the player plays it back. A mistake only repeats the round. */
export class Echo {
  private round = 0;
  private at = 0;
  constructor(private readonly rounds: Note[][]) {}

  get melody() {
    return this.rounds[this.round];
  }
  answer(note: Note): 'more' | 'wrong' | 'next' | 'done' {
    if (note !== this.melody[this.at]) {
      this.at = 0;
      return 'wrong';
    }
    if (++this.at < this.melody.length) return 'more';
    this.at = 0;
    if (this.round === this.rounds.length - 1) return 'done';
    this.round++;
    return 'next';
  }
  /** Forgets the notes of this round, to hear it again. */
  again() {
    this.at = 0;
  }
}
