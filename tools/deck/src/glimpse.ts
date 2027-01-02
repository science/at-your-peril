/**
 * What the captain sees through the glass at the moment when the game stops to tell him of it, painted (docs/design/level-3-the-fight.md): a round of glass
 * over the middle of the deck, between the slate and the words. It stops nothing and asks nothing. It is there only while the clock stands still; a click, Escape
 * or the next order puts it away, and it does not come back.
 */
import { onSite } from "../../../src/present/place.ts";
import { pictureOf } from "./paper.ts";

/** The painting to be up now: what the frame has, the clock standing still, if he has not put it away. */
export const upNow = (painting: string | undefined, paused: boolean, away: string | null): string | null => (painting && paused && painting !== away ? painting : null);

export class Glimpse {
  private now: string | null = null;
  private away: string | null = null;
  constructor(private readonly box: HTMLElement) { box.addEventListener("click", () => this.putAway()); }
  get shown(): string | null { return this.box.hidden ? null : this.now; }

  frame(painting: string | undefined, paused: boolean): void {
    // Gone from the frame, it is done with: in a morning begun again it may come up again.
    if (!painting) this.away = null;
    this.show(painting, paused);
  }
  private show(painting: string | undefined, paused: boolean): void {
    const up = upNow(painting, paused, this.away);
    if (up === this.now) return;
    this.now = up;
    this.box.hidden = true;
    this.box.replaceChildren();
    const at = up && pictureOf({ shows: up });
    if (!at) return;
    const img = document.createElement("img");
    img.alt = "What you see through the glass";
    // Nothing is seen of it until the whole of it is there.
    img.addEventListener("load", () => { if (this.now === up) this.box.hidden = false; });
    img.src = onSite(at, location.pathname);
    const words = document.createElement("span");
    words.textContent = "That sail, through the glass";
    this.box.replaceChildren(img, words);
  }
  /** True if there was one to put away. */
  putAway(): boolean {
    if (!this.now) return false;
    this.away = this.now;
    this.show(undefined, true);
    return true;
  }
}
