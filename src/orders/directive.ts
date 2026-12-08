/**
 * The Directive: an order as the game understands it, whatever words the captain used.
 * Every interpreter (the lexicon, Jev, the language model) produces one of these, and the
 * engine compiles it into the `OrderSpec`s the crew executes. See docs/design/command-system.md.
 *
 * Only things the captain perceives can be referred to: marks are named by their object id.
 */
import type { Hand } from "../core/marks.ts";
import type { SailChange } from "../ship/plans.ts";
import type { SailWork } from "../ship/groups.ts";
import type { StationMode } from "../crew/station.ts";

/** A station on a vessel as the captain names it: her quarter, her lee beam, two cables astern. */
export type StationPart = "astern" | "ahead" | "bow" | "beam" | "quarter";
export interface StationPosition { part: StationPart; side?: Hand | "lee" | "weather"; range?: number }

/** Who the order is addressed to. Defaulted by the order when the captain names no one. */
export type Role = "master" | "first-lieutenant" | "officer-of-the-watch" | "helmsman";

/**
 * A course to steer.
 * - absolute: degrees true.
 * - relative: degrees off the present heading, + = to starboard ("two points to starboard").
 * - wind: degrees off the present heading relative to the wind, + = towards it ("luff a point"),
 *   - = away from it ("keep her away two points"). Resolved against the wind when compiled.
 */
export type Course =
  | { kind: "absolute"; deg: number }
  | { kind: "relative"; deg: number }
  | { kind: "wind"; deg: number };

export type Intent =
  /** With a distance, hold the course until the log shows it run, then ask for orders. */
  | { kind: "steer"; course: Course; distanceNm?: number }
  | { kind: "full-and-by"; tack?: Hand }
  | { kind: "tack" }
  | { kind: "wear" }
  | { kind: "heave-to" }
  | { kind: "make-sail"; preset: string }
  /** "Make all sail she can carry": a standing order; the master keeps the sail he judges best set. */
  | { kind: "carry-sail" }
  /**
   * A step from the sail she carries: "shorten sail" (less), "make more sail" (more), "take
   * another reef" (reef), "shake out a reef" (unreef). Resolved to a plan when compiled, against
   * the plan she is making or has set, as a relative course is against her heading.
   */
  | { kind: "shift-sail"; by: SailChange }
  /**
   * Work on named sails, not a whole plan: "clew up the topgallants", "furl the courses", "set the
   * courses", "let fly the topgallant sheets", "reef the fore topsail". `sails` is the canonical
   * name of a kind or a single sail (ship/groups.ts), resolved against her sails when compiled.
   */
  | { kind: "handle-sail"; work: SailWork; sails: string }
  | { kind: "beat-to"; bearing: number; distanceNm: number }
  | { kind: "sail-course" }
  | { kind: "round"; mark: string; side?: Hand }
  | { kind: "make-for"; target: string }
  | { kind: "bring-to"; target: string }
  /** Lay her aboard a vessel under way: "lay her aboard", "lay alongside the hoy, larboard side to". */
  /** `side` is the side of HER the ship is laid on; `of`, that side named by the wind ("on her weather side"), settled when compiled. */
  | { kind: "lay-aboard"; target: string; side?: Hand; of?: "lee" | "weather" }
  /**
   * Keep station on a vessel: "match speed with the hoy", "keep station two cables astern of her",
   * "close on the hoy at a knot until a cable off", "separate from her until three cables off".
   * Distances in metres; `rateKn` none: as best he can. `position` is the station as named ("on her
   * lee beam"), resolved against the wind and where we lie when compiled.
   */
  | { kind: "keep-station"; target: string; mode: StationMode; position?: StationPosition; rateKn?: number; until?: number;
      /** "Follow her motions": a station astern in her wake, the helm the officer of the watch's. */
      follow?: true;
      /** Matching her speed with so much over (or under, less than 0), in knots: "give us a knot on the hoy". No distance is held. */
      gainKn?: number }
  /** A speed of our own through the water, held by the master with the sails: "make four knots". */
  | { kind: "keep-speed"; kn: number }
  /**
   * Steer a vessel's course: "match course with the hoy", "steer her course". With `speed`, match her
   * speed as well ("match course and speed with the hoy"): the two orders together.
   */
  | { kind: "match-course"; target: string; speed?: true }
  | { kind: "belay" }
  /**
   * A question to the master about who has the ship (docs/design/the-con.md, C2 and C4): "who has the
   * helm?" (`con`) or "what are your intentions?" (`intentions`). Answered at once; it changes nothing.
   */
  | { kind: "ask"; about: "con" | "intentions" };

export type IntentKind = Intent["kind"];

export interface Directive {
  to?: Role;
  intent: Intent;
  /** The next order in a sequence: "tack, then make for No. 1". */
  then?: Directive;
}
