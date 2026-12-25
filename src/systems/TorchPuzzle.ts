/** Light the torches in the right order. A mistake only puts them out, so it can always be solved. */
export class TorchPuzzle {
  readonly lit: string[] = [];

  constructor(private readonly order: string[]) {}

  light(name: string): 'lit' | 'wrong' | 'solved' | 'already' {
    if (this.lit.includes(name)) return 'already';
    if (this.order[this.lit.length] !== name) {
      this.lit.length = 0;
      return 'wrong';
    }
    this.lit.push(name);
    return this.lit.length === this.order.length ? 'solved' : 'lit';
  }
}
