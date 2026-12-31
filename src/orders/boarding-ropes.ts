/**
 * The fight on deck held together by the real ropes (docs/design/boarding-while-fighting.md, "B1's lashings joined to B4's holds"): what holds the two ships is
 * `holds.ts`, they are free to move, and the fight is told how they lie. Nobody throws dice for a lashing here; a rope parts by its strain, or is cut.
 *
 * Two ships that are hove to do not part when their ropes are cut: somebody must make sail. The one to leeward gets away in a minute; the one to windward is set
 * down on the other. So whoever wants to be clear fills as well as cuts.
 */
import * as Maths from "../core/maths.ts";
import type { Rng } from "../core/rng.ts";
import { placeOn } from "../contact/bowsprit.ts";
import type { HandToHand } from "./boarding.ts";
import { PART, PLACES, sideIn, standing, type FightEvent, type Place } from "./deck-fight.ts";
import { SHY } from "./boarding-mind.ts";
import { GRAPPLE } from "./grapnels.ts";
import { cutClear, cutOne, type Hold, holding, holdsOf, lash, lashNow, madeFast, stopWork, throwGrapnels } from "./holds.ts";
import { issueOrder } from "./orders.ts";
import { gapBetween } from "./solids.ts";
// world.ts imports boarding.ts, and it this; each uses the other only inside functions, so the cycle is safe.
import { ours, type Vessel, type World } from "./world.ts";

/** Nobody jumps so far (m) from a rail with a cutlass in his hand; and so far from each other the ships are apart. ESTIMATES (the plan). */
export const JUMP = 1.5, APART = 3;
/** The ship to leeward bears away so much to get clear (deg), as it was measured. */
const BEARS_AWAY = 50;
/** Hands get to a rope at so many a minute when he has ordered everything cut (boarding-mind.ts); ESTIMATE. */
const ORDERED = 6;
/** So many lashings are enough. */
const ENOUGH = 3;

export interface Ropes {
  /** What each rope is called, by its number: the forward one or the after one. */
  names: Record<number, "fore" | "after">;
  /** Who has filled to get clear, by ship. */
  filled: Record<string, true>;
}

const enemyOf = (world: World, b: HandToHand): Vessel => world.ships.find((v) => v.id === b.enemy)!;
const isRope = (h: Hold): boolean => h.kind === "lashing" || h.kind === "grapnel";
const ropesOf = (world: World, b: HandToHand): Hold[] => holdsOf(world, ours(world).id, b.enemy).filter(isRope);
const workOf = (world: World, by: string, what: "cut" | "lash" | "grapnels") => world.holds?.work.find((w) => w.by === by && w.what === what);

/** The ropes' coming and going is told by the fight on deck while there is one, and not twice; and that the yards have locked, once. */
export function toldByTheFight(world: World, e: { type: string; data?: Record<string, unknown> }): boolean {
  const b = world.handToHand;
  if (!b?.ropes || b.guns !== undefined) return false;
  if (e.type === "HoldsCut" || (/^Contact/.test(e.type) && e.data?.object === b.enemy)) return true;
  if (!/^Hold(Fast|Parted)$/.test(e.type)) return false;
  if (/^(lashing|grapnel)$/.test(String(e.data?.kind))) return true;
  const key = `${e.type}:${String(e.data?.kind)}`;
  if (b.told[key] !== undefined) return true;
  b.told[key] = world.t;
  return false;
}

/** The ships fast, by two lashings where their sides are nearest: ours if we board, hers if she does. */
export function makeFast(world: World, b: HandToHand): void {
  const me = ours(world), v = enemyOf(world, b);
  lashNow(world, b.repels ? v : me, b.repels ? me : v, 2);
  adopt(world, b);
}

/** The fight on deck goes by whatever ropes there are. */
export function adopt(world: World, b: HandToHand): void {
  b.ropes = { names: {}, filled: {} };
  b.fight.roped = true;
  names(world, b);
  b.fight.lashings = Object.values(b.ropes.names);
}

/** Name the ropes that have none, and drop those that are gone: what came and what went. */
function names(world: World, b: HandToHand): { came: number; went: ("fore" | "after")[] } {
  const r = b.ropes!, me = ours(world), v = enemyOf(world, b), ropes = ropesOf(world, b), went: ("fore" | "after")[] = [];
  for (const [id, name] of Object.entries(r.names)) if (!ropes.some((h) => h.id === Number(id))) { went.push(name); delete r.names[Number(id)]; }
  const fresh = ropes.filter((h) => !r.names[h.id]).sort((p, q) => endOn(q, me)[0] - endOn(p, me)[0]);
  for (const h of fresh) r.names[h.id] = Object.values(r.names).includes("fore") ? "after" : "fore";
  b.fight.lashedAt = Object.fromEntries(ropes.map((h) => [r.names[h.id]!, placeOn(v.cls, ...endOn(h, v)).place]));
  return { came: fresh.length, went };
}
const endOn = (h: Hold, v: Vessel): [number, number] => (h.a === v.id ? h.onA : h.onB);

/** She makes sail to get clear: away before the wind if she lies to leeward, and on her course if she does not. */
function fill(world: World, b: HandToHand, v: Vessel, other: Vessel): void {
  if (b.ropes!.filled[v.id]) return;
  b.ropes!.filled[v.id] = true;
  const to = ((world.wind.meanDir + 180) * Math.PI) / 180, leeward = (v.ship.x - other.ship.x) * Maths.sin(to) + (v.ship.y - other.ship.y) * Maths.cos(to) > 0;
  const off = (((v.ship.heading - world.wind.meanDir) % 360) + 360) % 360 < 180 ? 1 : -1;
  issueOrder(world, { kind: "steer", heading: (v.ship.heading + (leeward ? off * BEARS_AWAY : 0) + 360) % 360 }, v);
}

/** Before the fight on deck is stepped: what holds, who is at the ropes, and whether there is water between them. */
export function stepRopes(world: World, b: HandToHand, dt: number, rng: Rng): FightEvent[] {
  const f = b.fight, me = ours(world), v = enemyOf(world, b), gap = gapBetween(me, v), ev: FightEvent[] = [], cutting = !!workOf(world, me.id, "cut");
  const { came, went } = names(world, b), fast = madeFast(world, me.id, v.id);
  f.lashings = Object.values(b.ropes!.names);
  if (workOf(world, me.id, "lash") || workOf(world, v.id, "lash")) f.lashing ??= { side: "ours", left: 1 }; else delete f.lashing;
  // What we cut ourselves is no news.
  if (!cutting && !b.ropes!.filled[me.id]) for (const lashing of went) ev.push({ type: "lashing-parted", lashing, left: f.lashings.length, ...(fast ? { fast } : {}) });
  if (came) ev.push({ type: "lashed", side: "ours" });
  // She is in, and held: whoever was throwing grapnels leaves off, and no more are thrown without the word.
  if (gap <= JUMP) for (const x of [me, v]) if (workOf(world, x.id, "grapnels") && holdsOf(world, me.id, v.id).some((h) => h.kind === "grapnel")) stopWork(world, x.id, "grapnels");
  if (f.over) return ev;
  hers(world, b, v, me, fast, gap, dt, rng);
  if (gap <= JUMP) { delete f.parting; delete f.apart; } else if (!f.apart && !fast) f.parting = gap >= APART ? 0 : 1;
  return ev;
}

/** Her people at the ropes, and what her captain does with her sails. */
function hers(world: World, b: HandToHand, v: Vessel, me: Vessel, fast: boolean, gap: number, dt: number, rng: Rng): void {
  const f = b.fight;
  if (!f.coded.includes("hers")) return;
  // Her wheel is on her quarterdeck: while we hold it nobody makes sail in her.
  const hands = PLACES.reduce((n, place) => n + sideIn(f, "hers", { deck: "hers", place }), 0) >= PART.lashMen, free = (place: Place) => hands && sideIn(f, "ours", { deck: "hers", place }) === 0;
  const steers = free("quarterdeck");
  // In an open-sea fight he has weighed it: he keeps us, while he has the people for it, or he is rid of us as soon as he can be (boarding-mind.ts).
  const his = b.open?.hers;
  if (his?.keeps && standing(f, "hers") < SHY * (standing(f, "ours") + (f.hands?.ours ?? 0))) { delete his.keeps; his.cuts = true; delete f.cuts; }
  const enough = f.cuts === "hard", keeps = !!his?.keeps && !enough, clear = enough || (!b.repels && !keeps);
  if (enough && fast) cutClear(world, v, me);
  if (steers && clear && (enough || !fast || his?.cuts)) fill(world, b, v, me);
  if (!clear && !fast && gap <= GRAPPLE.reach && !workOf(world, v.id, "grapnels")) throwGrapnels(world, v, me);
  if (keeps && hands && !workOf(world, v.id, "lash") && ropesOf(world, b).filter((h) => h.kind === "lashing").length < 2) lash(world, v, me, { what: "side" });
  if (enough || f.cuts === "not") return;
  const there = (h: Hold) => { const { place } = placeOn(v.cls, ...endOn(h, v)); return { place, may: free(place) }; }; // hands are sent to it, wherever it is made fast
  const at = workOf(world, v.id, "cut"), inHand = at && world.holds!.list.find((h) => h.id === at.hold);
  if (inHand && !there(inHand).may) stopWork(world, v.id, "cut");
  for (const h of holdsOf(world, me.id, v.id).filter(holding)) {
    const x = there(h);
    if (!x.may || workOf(world, v.id, "cut")) continue;
    if (rng.next() < 1 - Maths.exp((-(his?.cuts ? ORDERED : PART.cut) * (f.aim.ours?.muskets === x.place ? PART.covered : 1) * dt) / 60)) cutOne(world, v, h);
  }
}

/** "Keep her fast": a lashing passed where the sides touch, or grapnels thrown to haul her in again. */
export function holdHer(world: World, b: HandToHand): "passing" | "already" | "apart" | "enough" | "grapnels" | "no-hands" {
  const me = ours(world), v = enemyOf(world, b);
  if (workOf(world, me.id, "lash")) return "already";
  if (ropesOf(world, b).length >= ENOUGH) return "enough";
  if (b.trimmers + standing(b.fight, "ours") < PART.lashMen) return "no-hands";
  const near = gapBetween(me, v) <= GRAPPLE.reach;
  if (near && b.ropes!.filled[me.id]) { delete b.ropes!.filled[me.id]; issueOrder(world, { kind: "heave-to" }); }
  if (lash(world, me, v, { what: "side" }).ok) return "passing";
  if (!near) return "apart";
  if (workOf(world, me.id, "grapnels")) return "already";
  return throwGrapnels(world, me, v).ok ? "grapnels" : "apart";
}

/** "Cut her clear": axes to everything, and our topsails filled. */
export function cutHer(world: World, b: HandToHand): void {
  if (b.open?.lash === ours(world).id) delete b.open.lash; // the lashing they were to pass is not wanted now
  const me = ours(world), v = enemyOf(world, b);
  cutClear(world, me, v);
  fill(world, b, me, v);
}
