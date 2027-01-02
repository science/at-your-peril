/**
 * A captain who gets it wrong (docs/review/lessons-stranger.md): at each step of a lesson he does the plausible wrong thing, or the next thing first, or nothing at
 * all, and is brought on or told something true. Nothing may stand still for ever, as the strange sail did.
 */
import { pageOf } from "../../src/cli/learning.ts";
import { execute, tick, type Session } from "../../src/cli/session.ts";
import { byTheBook, lesson, type Sailed } from "./by-the-book.ts";

/** What a person might well do in each lesson that is not what the book says: each tried at every step of it. */
export const WRONG: Readonly<Record<string, readonly string[]>> = {
  talk: ["steer north", "set all sail", "no", "heave to"],
  buoy: ["steer north", "wear", "heave to", "set all sail"],
  sail: ["set all sail", "take in all sail", "steer south", "heave to"],
  tack: ["steer north", "tack", "wear", "steer south", "make for the mark boat"],
  stop: ["bring to by the mark boat", "take in all sail", "make for the mark boat", "steer south", "get her under way"],
  chart: ["mark a waypoint a mile north of the mark boat", "make for the mark boat", "steer south", "come on deck", "how far is it to the mark boat?", "make for the waypoint"],
  strange: ["hoist French colours", "hoist our colours", "beat to quarters", "steer south", "heave to", "steer north east"],
  guns: ["run out the larboard guns", "fire a broadside", "fire as they bear", "make for the cask", "steer east", "steer west", "house the guns", "cease firing", "steer north"],
  alongside: ["boarders away", "lay the hoy aboard to windward", "beat the retreat", "heave to", "steer north east", "cast off"],
  boarding: ["boarders away", "steer north", "cease firing", "cut her clear", "haul off and refit"],
};

/** The lesson as he comes to its step `n` (the aims before it met), by the book. */
export function atStep(id: string, n: number, seed = 1): Session {
  const s = lesson(id, seed);
  if (n) byTheBook(s, { turns: 90, done: () => s.learn!.met.size >= n || s.learn!.over });
  return s;
}
/** He lets her run on for so many seconds of his, at twenty times; a clock that stops for him he starts again and does nothing else. */
export function runOn(s: Session, wall: number): void {
  for (let i = 0; i < wall && !s.learn!.over; i++) { if (s.clock.paused || s.clock.rate < 5) execute(s, "x20"); tick(s, 1); }
}

export interface Astray extends Sailed {
  /** He was sent back to the beginning, having left the thing far behind. */
  again: boolean;
  /** The longest that the book had nothing for him to do, and nothing came of it (game s). */
  stood: number;
  page: string;
}
/** From there by the book to the end, watching how long it has nothing for him. */
export function broughtOn(s: Session, turns = 120): Astray {
  let stood = 0, since = s.clock.world.t, n = s.learn!.met.size;
  const idle = () => {
    const p = pageOf(s.learn!, s.clock), t = s.clock.world.t;
    if ((p.line && !/^(?:x\d+|resume)$/.test(p.line)) || s.learn!.met.size > n) { since = t; n = s.learn!.met.size; }
    stood = Math.max(stood, t - since);
    return s.learn!.over || s.quit;
  };
  const r = byTheBook(s, { turns, done: idle });
  return { ...r, over: s.learn!.over, again: s.quit, stood, page: pageOf(s.learn!, s.clock).say };
}
