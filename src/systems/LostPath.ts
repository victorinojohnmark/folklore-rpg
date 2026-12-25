export type Side = 'north' | 'south' | 'west' | 'east';

/** The endless hall: every way leads back to the same room, unless the ways are taken in the right order. */
export class LostPath {
  /** Right turns taken so far. */
  steps = 0;
  mistakes = 0;

  constructor(private readonly order: Side[]) {}

  get next() {
    return this.order[this.steps];
  }
  take(side: Side): 'right' | 'wrong' | 'out' {
    if (side !== this.next) {
      this.steps = 0;
      this.mistakes++;
      return 'wrong';
    }
    this.steps++;
    return this.steps === this.order.length ? 'out' : 'right';
  }
}
