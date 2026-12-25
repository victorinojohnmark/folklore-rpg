import type { EncounterConfig } from '../data/areas';

const STEP = 16; // one step is one tile

/** Counts steps and decides when a random fight starts. Standing still never counts. */
export class EncounterTracker {
  private distance = 0;
  private steps = 0;

  constructor(private readonly random: () => number = Math.random) {}

  /** Call with the pixels walked. Returns a battle id, or null for no fight. */
  walk(pixels: number, config: EncounterConfig): string | null {
    this.distance += pixels;
    while (this.distance >= STEP) {
      this.distance -= STEP;
      this.steps++;
      if (this.steps > config.graceSteps && this.random() < config.chance) {
        this.reset();
        return config.battles[Math.floor(this.random() * config.battles.length)];
      }
    }
    return null;
  }
  /** Starts the safe steps again. */
  reset() {
    this.distance = 0;
    this.steps = 0;
  }
}
