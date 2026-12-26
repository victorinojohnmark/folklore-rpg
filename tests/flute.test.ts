import { expect, it } from 'vitest';
import { ECHO, SONGS, songFlag, type Note } from '../src/data/songs';
import { Echo, songIn, songsKnown } from '../src/systems/flute';
import { GameState } from '../src/systems/GameState';
import { turnBack } from '../src/systems/memory';

const all = Object.values(SONGS);
it('hears a song in the last notes, also after wrong ones', () => {
  for (const song of all) {
    expect(songIn(song.notes, all)).toBe(song);
    expect(songIn(['up', 'down', 'down', ...song.notes], all)).toBe(song);
    expect(songIn(song.notes.slice(1), all)).toBe(null);
    expect(songIn(song.notes, [])).toBe(null); // not learned yet
  }
});
it('has no song that ends another song too early', () => {
  for (const song of all) for (let i = 1; i < song.notes.length; i++) expect(songIn(song.notes.slice(0, i), all)).toBe(null);
  for (const song of all) expect(song.notes.length).toBeLessThanOrEqual(8); // all of them are shown
});
it('remembers songs when the moon turns back', () => {
  const state = new GameState();
  expect(songsKnown(state)).toEqual([]);
  state.set(songFlag('moon'));
  turnBack(state);
  expect(songsKnown(state)).toEqual([SONGS.moon]);
});
it('an echo repeats the round after a mistake, and never goes back further', () => {
  const echo = new Echo(ECHO), good = () => echo.melody.map((note) => echo.answer(note)).at(-1);
  expect(good()).toBe('next');
  const wrong = (['up', 'down'] as Note[]).find((n) => n !== echo.melody[0])!;
  expect(echo.answer(wrong)).toBe('wrong');
  expect(echo.melody).toBe(ECHO[1]);
  echo.answer(echo.melody[0]);
  echo.again();
  expect(good()).toBe('next');
  expect(good()).toBe('done');
});
