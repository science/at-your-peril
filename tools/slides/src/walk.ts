/**
 * How a small flame's light comes and goes (tools/slides): a slow wandering about its own strength with a little unrest on it, and
 * now and then a draught. Chance, and never a beat: an eye finds a sine at once. Pure; the page has its own dice, not the game's.
 */
import { rolls } from "../../scene/src/pen.ts";

export class Walk {
  private readonly r: () => number;
  private slow = 0;
  private quick = 0;
  private draught = 0;
  private blows = 0;
  private x = 0;

  constructor(seed: number) { this.r = rolls(seed); }

  /** Between two bells of the page's clock; the light's departure from its own strength, -1 to 1. */
  step(dt: number): number {
    for (let left = Math.min(dt, 2); left > 1e-9; left -= 1 / 60) this.tick(Math.min(left, 1 / 60));
    return this.x;
  }

  private gauss(): number { return this.r() + this.r() + this.r() + this.r() - 2; }

  private tick(dt: number): void {
    const wander = (v: number, tau: number, size: number) => v - (v * dt) / tau + size * Math.sqrt((6 * dt) / tau) * this.gauss();
    this.slow = wander(this.slow, 1.9, 0.24);
    this.quick = wander(this.quick, 0.22, 0.07);
    if (this.r() < dt / 14) this.blows = 0.3 + 0.35 * this.r();
    this.draught += (this.blows - this.draught) * Math.min(1, dt / 0.25);
    this.blows *= Math.exp(-dt / 0.7);
    const want = Math.max(-1, Math.min(1, this.slow + this.quick - this.draught));
    this.x += (want - this.x) * Math.min(1, dt / 0.07);
  }
}
