const LETTERS_PER_SECOND = 45;

/** Shows pages of text letter by letter. Knows nothing about drawing. */
export class DialogueSession {
  private page = 0;
  private letters = 0;

  constructor(private readonly pages: string[]) {}

  get text() {
    return (this.pages[this.page] ?? '').slice(0, Math.floor(this.letters));
  }
  get pageDone() {
    return this.letters >= (this.pages[this.page] ?? '').length;
  }
  get finished() {
    return this.page >= this.pages.length;
  }
  update(ms: number) {
    if (!this.pageDone) this.letters += (ms / 1000) * LETTERS_PER_SECOND;
  }
  /** First press shows the whole page, the next one turns it. */
  advance() {
    if (!this.pageDone) {
      this.letters = Infinity;
    } else {
      this.page++;
      this.letters = 0;
    }
  }
}
