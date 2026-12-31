/**
 * The private signal, and gaining time (docs/design/the-private-signal.md). The gun-brig, as commodore,
 * tests a stranger closing her convoy with the secret recognition signal of the day (PS1); the sloop has
 * no answer, and if none is seen within ANSWER_DUE the brig knows her for an enemy (PS2, in convoy.ts).
 * On the captain's order the signal midshipman can buy time with a ruse (PS3): wrong flags run up slowly,
 * a halyard fouled so the hoist jams half-way, flags hoisted and lowered in a muddle. Each ruse after
 * the first may be seen through, by the brig captain's own dice.
 */
import * as Maths from "../core/maths.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { Rng } from "../core/rng.ts";
import { haulDown, hoistsOf, makeHoist } from "./signals.ts";
import { ours, seedFor, type World } from "./world.ts";

/** The flag ruses, and a gun fired to leeward under French colours (the-convoy-orders.md, 6), which raises no hoist. */
export type Ruse = "wrong" | "foul" | "muddle" | "gun";
/** The ruses the signal midshipman tries in turn when none is named: his flags, not the gunner's gun. */
export const RUSES: readonly Ruse[] = ["wrong", "foul", "muddle"];

/** The brig challenges a stranger within this of her or of a merchant in her care (m; ESTIMATE). */
export const CHALLENGE_RANGE = NAUTICAL_MILE;
/** With no answer seen within this of her hoist (s), she has her answer (ESTIMATE). */
export const ANSWER_DUE = 180;
/** What each ruse buys the first time (s; ESTIMATES): wrong flags slowly, a fouled halyard, flags up and down. */
const RUSE_TIME: Record<Ruse, number> = { wrong: 90, foul: 120, muddle: 60, gun: 60 };
/** No more than this can be bought in all (s): "a couple of minutes", and a little more. */
export const MOST_BOUGHT = 300;
/** The chance a ruse is seen through grows by this with each ruse after the first. */
const SEEN_STEP = 0.2;

export interface Challenge {
  /** The vessel that made it, and when. */
  by: string;
  at: number;
  /** When she will take it as unanswered (s): ANSWER_DUE after `at`, and what the ruses have bought. */
  due: number;
  /** Time bought so far (s), and the ruses used, in order. */
  bought: number;
  ruses: Ruse[];
  /** Her serial for the hoist, and ours for each ruse's hoist. */
  hoist?: number;
  ours?: number[];
  /** It is over: she knows us. */
  ended?: boolean;
  /** A ruse was seen through: the brig keeps to the time already bought, and no more can be had (the-convoy-orders.md, 2). */
  seen?: boolean;
  /** A test's: no ruse is ever seen through; or every one after the first is. */
  never?: boolean;
  always?: boolean;
}

/** What a ruse buys, used `before` times already: half again each time. */
export const ruseTime = (ruse: Ruse, before: number): number => RUSE_TIME[ruse] / Maths.pow(2, before);
/** The chance that the `n`th ruse (from 1) is seen through. */
export const seenThroughChance = (n: number): number => Math.max(0, (n - 1) * SEEN_STEP);

/** The brig's captain's own dice for the ruses, so that they move nothing else in the world. */
function diceOf(w: World, c: Challenge): Rng {
  const k = `${c.by}:private`;
  return ((w.convoy!.dice ??= {})[k] ??= new Rng(seedFor(w.rng, k)));
}

/** The brig makes the private signal: her hoist at the main, and the challenge set. */
export function makeChallenge(w: World, by: string): Challenge {
  const v = w.ships.find((x) => x.id === by)!;
  const c: Challenge = { by, at: w.t, due: w.t + ANSWER_DUE, bought: 0, ruses: [] };
  c.hoist = makeHoist(w, v, { kind: "private", number: 100 + Math.floor(diceOf(w, c).range(0, 900)) }).serial;
  w.convoy!.challenge = c;
  return c;
}

/** The challenge ends: her hoist and our ruses' come down. */
export function endChallenge(w: World, c: Challenge): void {
  c.ended = true;
  const v = w.ships.find((x) => x.id === c.by);
  if (v) for (const h of hoistsOf(v)) if (h.serial === c.hoist && h.down === undefined) haulDown(w, h);
  for (const h of hoistsOf(ours(w))) if (h.kind === "muddle" && h.down === undefined) haulDown(w, h);
}

export type GainAnswer = { ok: true; ruse: Ruse; seconds: number; seen?: true } | { ok: false; why: "no signal" | "known" | "no more" | "seen" };

/**
 * "Gain time": a ruse against the challenge. With none named, the next not yet tried (then the one that
 * buys most). It buys its time, less each time it is used again, up to MOST_BOUGHT in all. A ruse after
 * the first may be seen through: it buys nothing, the brig keeps to the time the earlier ruses bought
 * (the user, 2026-12-11: a failed ruse no longer undoes them), and no later ruse buys more.
 */
export function gainTime(w: World, ruse?: Ruse): GainAnswer {
  const c = w.convoy?.challenge;
  if (!c) return { ok: false, why: "no signal" };
  if (c.ended) return { ok: false, why: "known" };
  if (c.seen) return { ok: false, why: "seen" };
  if (c.bought >= MOST_BOUGHT) return { ok: false, why: "no more" };
  const r = ruse ?? RUSES.find((x) => !c.ruses.includes(x)) ?? "foul";
  const before = c.ruses.filter((x) => x === r).length;
  const seconds = Math.min(ruseTime(r, before), MOST_BOUGHT - c.bought);
  c.ruses.push(r);
  const draw = diceOf(w, c).next();
  const seen = !c.never && c.ruses.length > 1 && (c.always || draw < seenThroughChance(c.ruses.length));
  if (seen) c.seen = true;
  else { c.bought += seconds; c.due += seconds; }
  if (r !== "gun") {
    const h = makeHoist(w, ours(w), { kind: "muddle", number: 100 + Math.floor(diceOf(w, c).range(0, 900)), dice: w.ships.find((x) => x.id === c.by) });
    if (r === "foul") h.fouled = true;
    (c.ours ??= []).push(h.serial);
  }
  return seen ? { ok: true, ruse: r, seconds: 0, seen: true } : { ok: true, ruse: r, seconds };
}
