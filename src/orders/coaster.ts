/**
 * The master of a French coaster running for shelter (anchoring.md, Decided here 19; T91 Q75): the anchorage's
 * chasse-marée. A commander of his own small kind (commander.ts): he stands in for a berth in the cove, and what he
 * does there turns on what his people have read of the vessel he watches, the brig already in it (his ship's book,
 * known.ts, as every commander reads, M3 rule 4):
 * - showing no colours, or French, she is taken for French, as a stranger in home waters was until English colours
 *   went up (docs/references/merchant-masters.md, SOURCED): he comes to an anchor at his berth (`comeTo`, as our
 *   master does), lets go his second bower if the first comes home, and rides out the gale; he weighs when the wind
 *   and the sea have gone down (WEIGH_FORCE, WEIGH_SEA), one anchor at a time with all hands, and stands out;
 * - English colours read, he bears away for the offing: before he is in, or, at anchor, by slipping his cable.
 * She is the convoy's one merchant (convoy.ts, state "sheltering"; Decided here 20): what she makes of us, the alarm,
 * running, striking when fired on and being taken are the convoy's, as for the first command's merchants. He has her
 * only while she shelters, and hands her to the convoy as a merchant running for the offing once she is weighed.
 * Orders go through the order system and the anchors' own work (rule 2); in a forecast he gives none (rule 3).
 */
import * as Maths from "../core/maths.ts";
import { bearingTo, type Pt } from "../core/relative.ts";
import { CABLE, toKnots } from "../core/units.ts";
import { norm180, norm360 } from "../core/angles.ts";
import { groundVelocity } from "../sailing/apparent.ts";
import { streamAt } from "../coast/streams.ts";
import { beaufortForce } from "../weather/beaufort.ts";
import { comeTo, LONG_SCOPE, letGo, partyIdOf, tackleOf, veerTo, weigh } from "./anchors.ts";
import { drawParty } from "./parties.ts";
import { depthAt } from "../coast/coast.ts";
import { FATHOM } from "../ship/ground-tackle.ts";
import { issueOrder } from "./orders.ts";
import type { Vessel, World } from "./world.ts";

export interface Coaster {
  kind: "coaster";
  /** The vessel he watches, whose colours decide him (id). */
  watch: string;
  /** Where he means to anchor, the mark to windward of it he stands in by, and where he runs for to seaward. */
  berth: Pt;
  via?: Pt;
  offing: Pt;
  phase: "standing-in" | "lowering" | "anchoring" | "anchored" | "weighing" | "bearing-away";
  /** The heading last ordered, so an order is given only when it changes. */
  steering?: number;
  nextLook: number;
}

/** He looks about him this often (s). */
const LOOK_S = 10;
/** Within this of his berth he rounds to and lets go (m). */
export const ARRIVE = 1.5 * CABLE;
/**
 * He weighs once the wind has fallen to this force and the sea to this height (m), where one anchor holds her
 * while he weighs the other and his five men can heave against the sea (ESTIMATE, Decided here 19).
 */
export const WEIGH_FORCE = 5, WEIGH_SEA = 2;
/** A new heading is ordered only when it moves this far (deg). */
const STEER_STEP = 5;

export function coasterOf(v: Vessel): Coaster | null {
  const c = v.officer;
  return c?.kind === "coaster" ? c : null;
}

/** A coaster's master for her: standing in for `berth`, watching `watch`. Her cables are bent as she runs for shelter. */
export function makeCoaster(v: Vessel, o: { watch: string; berth: Pt; via?: Pt; offing: Pt }): Coaster {
  for (const a of tackleOf(v)) a.bent = true;
  return (v.officer = { kind: "coaster", ...o, phase: "standing-in", nextLook: 0 });
}

/** The most he allows for leeway and the stream in steering for a mark (deg). */
const MOST_ALLOWED = 30;

/** He steers for a mark allowing for what sets her off it: the angle between her head and her track over the ground. */
function steerFor(world: World, v: Vessel, c: Coaster, to: Pt): void {
  const g = groundVelocity(v.ship, streamAt(world, v.ship));
  const made = Maths.hypot(g.east, g.north) > 0.5 ? (Maths.atan2(g.east, g.north) * 180) / Math.PI : v.ship.heading;
  const allow = Math.max(-MOST_ALLOWED, Math.min(MOST_ALLOWED, norm180(v.ship.heading - made)));
  const h = Math.round(norm360(bearingTo(v.ship, to) + allow));
  if (c.steering !== undefined && Math.abs(norm180(h - c.steering)) < STEER_STEP) return;
  c.steering = h;
  issueOrder(world, { kind: "steer", heading: h }, v);
}

/** From this force he handles her as in a gale: his lugs double-reefed, and lowered before he rounds to. */
const GALE_FORCE = 7;

/** He lowers his lugs in a gale with the wind at least this far round, steering to bring it this far round (deg off her bow). */
const RUNNING = 145, BEFORE_IT = 165;
/**
 * The room she takes while they are lowered (m), measured in force 8, so that she lets go where she would have with no
 * lugs to lower: her run to leeward, and the way she makes on her course before her head is off.
 */
const LOWERING_RUN = 150, LOWERING_WAY = 110;
const LUGS = ["fore-lug", "main-lug"];

const inGale = (world: World): boolean => beaufortForce(toKnots(world.wind.meanSpeed)) >= GALE_FORCE;
/** Her fore and main lugs still up (one split is furled with the plan at her anchor). */
const lugsUp = (v: Vessel): string[] => LUGS.filter((id) => { const s = v.ship.sails[id]; return !!s && !s.split && (s.stage === "set" || s.stage === "flying"); });

/** Where he stands in for: his berth, or in a gale as far to windward of it as she will run while her lugs are lowered. */
function roundingMark(world: World, v: Vessel, berth: Pt): Pt {
  if (!inGale(world) || !lugsUp(v).length) return berth;
  const from = ((world.wind.meanDir + world.wind.veer) * Math.PI) / 180;
  return { x: berth.x + LOWERING_RUN * Maths.sin(from), y: berth.y + LOWERING_RUN * Maths.cos(from) };
}

/**
 * To come to an anchor in a gale he bears away before the wind, lowers his fore and main lugs there, and then rounds
 * to under the mizzen (T179). Hove to under all three, the main let fly and the fore spilled by turns, they flog for
 * minutes until her way is off, and in force 8 one or both split: she carries no spare of either, and without a fore
 * lug nothing will cast her head when she slips. Running, her own way comes off the wind they flog in as they are
 * lowered: lowered with it abeam, the fore lug still split at three seeds of sixteen. True once they are down.
 */
function lugsLowered(world: World, v: Vessel, c: Coaster): boolean {
  const up = inGale(world) ? lugsUp(v) : [];
  if (!up.length) return true;
  const from = world.wind.meanDir + world.wind.veer, off = norm180(from - v.ship.heading);
  const before = Math.round(norm360(from - (off >= 0 ? 1 : -1) * BEFORE_IT));
  if (c.steering === undefined || Math.abs(norm180(before - c.steering)) >= STEER_STEP) {
    c.steering = before;
    issueOrder(world, { kind: "steer", heading: before }, v);
  }
  const lowering = v.sailOrder?.status === "active" && v.sailOrder.spec.kind === "handle-sail";
  if (!lowering && Math.abs(off) >= RUNNING) issueOrder(world, { kind: "handle-sail", work: "furl", sails: up, name: "the fore and main lugs" }, v);
  return false;
}

/** The sail he carries standing out, by the wind's force (ESTIMATE: a coaster's master's, not the sail table's). */
export function coasterSail(force: number): string {
  return force >= GALE_FORCE ? "double-reefed lugs" : force >= 5 ? "reefed lugs" : "plain sail";
}

/** Weighed, he stands out for the offing under sail for the wind, and she is the convoy's, a merchant running. */
function standOut(world: World, v: Vessel, c: Coaster): void {
  c.phase = "bearing-away";
  delete c.steering;
  issueOrder(world, { kind: "make-sail", preset: coasterSail(beaufortForce(toKnots(world.wind.meanSpeed))) }, v);
  steerFor(world, v, c, c.offing);
  const cv = world.convoy?.vessels.find((x) => x.id === v.id);
  if (cv?.state === "sheltering") cv.state = "running";
}

/** Her first anchor coming home, he lets go the other at the long scope, as any master would. True if he did. */
function secondBower(world: World, v: Vessel): boolean {
  const [first, second] = tackleOf(v);
  if (!first?.dragging || !second || second.where === "down" || !second.bent) return false;
  const depth = Math.max(0, depthAt(world, v.ship));
  if (!letGo(world, v, second.id, depth + 5).ok) return false;
  veerTo(world, v, second.id, Math.round((LONG_SCOPE * depth) / FATHOM) * FATHOM);
  return true;
}

/** One step of his work, before she is stepped. He says nothing to our captain. */
export function commandCoaster(world: World, v: Vessel): void {
  const c = coasterOf(v);
  if (!c || world.forecast || world.t + 1e-9 < c.nextLook) return;
  c.nextLook = world.t + LOOK_S;
  // Once she is the convoy's (knowing us, running, struck), he has her no longer.
  const cv = world.convoy?.vessels.find((x) => x.id === v.id);
  if (cv && cv.state !== "sheltering") return;
  const down = tackleOf(v).some((a) => a.where === "down");
  switch (c.phase) {
    case "standing-in": {
      // By the mark to windward first, then down to the berth.
      if (c.via && Maths.hypot(v.ship.x - c.via.x, v.ship.y - c.via.y) <= 2 * ARRIVE) delete c.via;
      if (c.via) return steerFor(world, v, c, c.via);
      const mark = roundingMark(world, v, c.berth);
      const within = mark === c.berth ? ARRIVE : ARRIVE + LOWERING_WAY;
      if (Maths.hypot(v.ship.x - mark.x, v.ship.y - mark.y) > within) return steerFor(world, v, c, mark);
      c.phase = "lowering";
      return;
    }
    case "lowering":
      if (!lugsLowered(world, v, c)) return;
      delete c.steering;
      if (comeTo(world, v, { anchor: "best-bower" }).ok) c.phase = "anchoring";
      return;
    case "anchoring":
      if (down && !v.comingTo) c.phase = "anchored";
      return;
    case "anchored":
      if (secondBower(world, v)) return;
      if (beaufortForce(toKnots(world.wind.meanSpeed)) > WEIGH_FORCE || world.sea.waveHeight > WEIGH_SEA) return;
      c.phase = "weighing";
      return;
    case "weighing": {
      // One anchor at a time, with all hands at the windlass but the man at the helm.
      if (tackleOf(v).some((a) => a.work)) return;
      const next = tackleOf(v).find((a) => a.where === "down");
      if (next) {
        drawParty(world, v, partyIdOf(next.id), Math.max(1, v.cls.complement - 1), "trimmers");
        weigh(world, v, next.id);
        return;
      }
      return standOut(world, v, c);
    }
    case "bearing-away":
      return steerFor(world, v, c, c.offing);
  }
}
