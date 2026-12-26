import type { Note, Song } from '../data/songs';
import { NOTES } from '../data/songs';
import { audio } from '../systems/audio';
import { Echo, songIn } from '../systems/flute';
import type { UIScene } from './UIScene';

const NOTE_MS = 430;
interface Options {
  songs: Song[];
  /** Melodies to repeat. Without them, the player plays freely. */
  echo?: Note[][];
  title: string;
  onNote: (note: Note, mine: boolean) => void;
  /** Free play: the player played a song they know. */
  onSong?: (song: Song) => void;
  /** Every melody was repeated. */
  onEcho?: () => void;
  onClose: () => void;
}

/** What happens while the flute is out. The rest of the game waits. */
export class FluteStage {
  private played: Note[] = [];
  private readonly echo: Echo | null;
  /** What happens next, and when. The player cannot play until then. */
  private next: { ms: number; run: () => void } | null = null;

  constructor(private readonly ui: UIScene, private readonly options: Options) {
    this.echo = options.echo ? new Echo(options.echo) : null;
    audio.music(''); // only the flute
    if (this.echo) this.wait(500, () => this.listen(0));
    this.show(this.echo ? 'Listen...' : options.title);
  }

  update(ms: number, note: Note | null, again: boolean, close: boolean) {
    if (close) return this.close();
    if (this.next) {
      this.next.ms -= ms;
      if (this.next.ms > 0) return;
      const { run } = this.next;
      this.next = null;
      return run();
    }
    if (note) return this.play(note);
    if (again && this.echo) this.repeat('Listen...', 200);
  }

  private wait(ms: number, run: () => void) {
    this.next = { ms, run };
  }
  private show(title: string) {
    this.ui.showFlute({ title, notes: this.played, songs: this.options.songs, mode: !this.echo ? 'free' : this.next ? 'listen' : 'turn' });
  }
  private close() {
    this.ui.hideFlute();
    this.options.onClose();
  }

  /** The other side plays its melody, one note at a time. */
  private listen(index: number) {
    const { melody } = this.echo!;
    if (index === melody.length) {
      this.played = [];
      return this.show('Your turn!');
    }
    this.played = melody.slice(0, index + 1);
    audio.note('kulintang', NOTES[melody[index]].hz);
    this.options.onNote(melody[index], false);
    this.wait(index === melody.length - 1 ? NOTE_MS * 2 : NOTE_MS, () => this.listen(index + 1));
    this.show('Listen...');
  }
  private repeat(title: string, ms: number) {
    this.echo!.again();
    this.wait(ms, () => { this.played = []; this.listen(0); });
    this.show(title);
  }

  private play(note: Note) {
    this.played = [...this.played, note].slice(-8);
    audio.note('flute', NOTES[note].hz);
    this.options.onNote(note, true);
    if (!this.echo) {
      const song = songIn(this.played, this.options.songs);
      if (song) this.wait(700, () => {
        audio.sfx.find();
        this.wait(900, () => { this.close(); this.options.onSong?.(song); });
        this.show(song.name);
      });
      return this.show(song?.name ?? this.options.title);
    }
    const result = this.echo.answer(note);
    if (result === 'more') return this.show('Your turn!');
    if (result === 'wrong') {
      this.wait(350, () => { audio.sfx.wrong(); this.repeat('Not yet. Listen again...', 1100); });
      return this.show('Hm...');
    }
    this.wait(600, () => {
      audio.sfx.pick();
      if (result === 'next') return this.repeat('Good! One more...', 900);
      this.wait(500, () => { this.close(); this.options.onEcho?.(); });
      this.show('Beautiful!');
    });
    this.show('Your turn!');
  }
}
