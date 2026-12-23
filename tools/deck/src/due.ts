/**
 * What the game has told and the picture has not come to yet (T188). The picture runs behind the game, by a frame or, after a hitch, by some
 * seconds. A thing done to be seen, such as a hole in her side, waits here until the picture reaches its moment. Pure.
 */
export class Due {
  private waiting: { t: number; does: () => void }[] = [];
  /** To be done when the picture comes to `t` (s, the game's). */
  at(t: number, does: () => void): void { this.waiting.push({ t, does }); }
  /** The picture has come to `t`. */
  upTo(t: number): void {
    const now = this.waiting.filter((w) => w.t <= t); if (!now.length) return;
    this.waiting = this.waiting.filter((w) => w.t > t); for (const w of now) w.does();
  }
  clear(): void { this.waiting = []; }
}
