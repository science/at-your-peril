/**
 * The launch laying an anchor out, a boat on the water (anchoring.md, Decided here 23; A8b): the anchor slung or in
 * her, its hawser or cable paid out over her stern as she goes, she clears the ship's side, pulls to the spot at the
 * laden pace, lets it go, and comes back as a recalled boat does. Swamped on the way, her people let it go where she
 * is. The anchor's side of it (when she takes it, where it went down) is anchors.ts's `launchLayOut`.
 */
import type { Pt } from "../core/relative.ts";
import { toKnots } from "../core/units.ts";
import { makeSail } from "../crew/master.ts";
import type { AnchorId } from "../ship/ground-tackle.ts";
import { tackleOf } from "./anchors.ts";
import { obeyRecall, planFor, pull, pullOff, waterBetween, SIDE_CLEAR, type BoatOfficer, type Said } from "./boat-officer.ts";
import { ours, type Vessel, type World } from "./world.ts";

/** The errand: whose anchor, where to, the pace laden (m/s), and how far on she is. */
export interface LayingOut {
  ship: string;
  anchor: AnchorId;
  to: Pt;
  pace: number;
  stage: "clearing" | "pulling";
}

/** Within this of the spot (m) she lets the anchor go. */
const ARRIVE = 5;

/** The launch, lying alongside, takes the anchor and goes: her officer's errand begun. */
export function startLayingOut(world: World, v: Vessel, boat: Vessel, anchor: AnchorId, to: Pt, pace: number): void {
  boat.officer = {
    kind: "boat", duty: "laying-out", since: world.t, course: [], leg: 0, plan: "bare poles", clear: false, sheer: 0,
    standingOff: false, runIn: false, say: [], oars: true,
    layingOut: { ship: v.id, anchor, to: { ...to }, pace, stage: "clearing" },
  };
}

/** One step of the errand. */
export function stepLayingOut(world: World, boat: Vessel, o: BoatOfficer): Said[] {
  const l = o.layingOut!, me = ours(world), s = boat.ship;
  // Swamped (T42): her people bail, and the anchor is let go where she is.
  if (o.bailing !== undefined) { letGoHere(world, boat, o); return []; }
  if (l.stage === "clearing") {
    if (me.boatRope?.vessel === boat.id) me.boatRope = null;
    if (waterBetween(me, boat) < SIDE_CLEAR) { pullOff(world, boat, o, me); return []; }
    l.stage = "pulling";
  }
  const off = Math.hypot(l.to.x - s.x, l.to.y - s.y);
  if (off <= ARRIVE) { letGoHere(world, boat, o); return []; }
  pull(world, boat, o, l.to, off);
  // Laden, she goes no faster than the anchor and its cable let her (LAY_OUT).
  if (s.u > l.pace) s.u = l.pace;
  return [];
}

/** The anchor let go where she is: the ship's anchor told so, and she comes back as a recalled boat does. */
function letGoHere(world: World, boat: Vessel, o: BoatOfficer): void {
  const l = o.layingOut!, v = world.ships.find((x) => x.id === l.ship);
  const a = v ? tackleOf(v).find((x) => x.id === l.anchor) : undefined;
  if (a?.work?.kind === "lay-out") a.work.dropAt = { x: boat.ship.x, y: boat.ship.y };
  delete o.layingOut;
  o.oars = false;
  const kn = toKnots(world.wind.meanSpeed);
  o.plan = planFor(kn);
  makeSail(boat.crew, boat.ship, boat.cls, o.plan, kn);
  obeyRecall(world, boat, o, null);
}
