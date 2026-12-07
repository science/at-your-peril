/**
 * The belay manager (docs/design/alongside-by-hand.md, A6; the user's decision of 2026-12-06):
 * one list of what is in hand that the captain could stop, each with a name he can say, and a
 * way to stop each alone. With one thing in hand, "belay" stops it; with several, he is asked
 * which (the asking is the session's, `src/cli/session.ts`).
 *
 * What can be belayed:
 * - the course: the helm or manoeuvre order in force, with the master's work under it (a route,
 *   a station he cons, laying a vessel aboard, steering her course). She holds her head.
 * - the sail: the sail order in force, with the work in hand (each sail is left as it is, and one
 *   spilled for a clew-up is sheeted home again), or a standing order to carry sail or to match
 *   a vessel's speed (the sails he spilled are filled).
 * - what was to follow: the rest of a sequence ("wear, then steer south").
 * - the grapnels, while they are being thrown and none holds. A line that holds is let go only
 *   by "cast off".
 * - the firing: the guns firing as they bear, or a broadside ordered and not yet fired.
 *
 * Not here: a boat being hoisted, which has no way to stop half way (boats.ts).
 */
import { toKnots } from "../core/units.ts";
import { orderSailWork, type SailTarget } from "../crew/sail-handling.ts";
import { ceaseFiring } from "./firing.ts";
import { belay, stopSpeed, stopStation } from "./orders.ts";
import { trackedVessel } from "./tracked.ts";
import type { OrderSpec } from "./types.ts";
import { envOf, ours, type World } from "./world.ts";

export type BelayKey = "course" | "sail" | "sequence" | "grapnels" | "firing";
export const BELAY_KEYS: readonly BelayKey[] = ["course", "sail", "sequence", "grapnels", "firing"];

export interface Belayable {
  key: BelayKey;
  /** What it is, as the officer names it: "the course", "matching the hoy's speed". */
  label: string;
  /** When it was ordered (s): the list is the last given first. */
  at: number;
}

const possessive = (name: string) => (name.endsWith("s") ? `${name}'` : `${name}'s`);

/** A helm or manoeuvre order, as the thing to belay. */
function helmLabel(spec: OrderSpec): string {
  switch (spec.kind) {
    case "tack": return "the tack";
    case "wear": return "wearing ship";
    case "heave-to": return "heaving to";
    case "lay-aboard": return `laying ${spec.name} aboard`;
    case "keep-station": return `the station on ${spec.name}`;
    case "match-course": return `steering ${possessive(spec.name)} course`;
    default: return "the course";
  }
}

function sailLabel(spec: OrderSpec): string {
  if (spec.kind === "carry-sail") return "carrying sail";
  if (spec.kind === "keep-station") return `matching ${possessive(spec.name)} speed`;
  if (spec.kind === "keep-speed") return "keeping the speed";
  return "the sail";
}

/** A piece of the master's work on a vessel: what it is called, and again when the vessel has just been named ("her"). */
export interface VesselWork { key: "alongside" | "station" | "her-course" | "speed" | "own-speed"; label: string; again: string }

/**
 * The master's work on a vessel that is in hand: laying her aboard or keeping her alongside, a
 * station he cons on her, steering her course, matching her speed. An order that ends one of
 * these says so (the session compares this list before and after it).
 */
export function vesselWork(world: World): VesselWork[] {
  const { crew } = ours(world), out: VesselWork[] = [];
  const named = (id: string) => trackedVessel(world, id)?.name ?? world.objects.find((o) => o.id === id)?.name ?? id;
  const both = (key: VesselWork["key"], say: (her: string, hers: string) => string, id: string) =>
    out.push({ key, label: say(named(id), possessive(named(id))), again: say("her", "her") });
  if (crew.task?.kind === "alongside") {
    const kept = crew.task.reported;
    both("alongside", (her) => (kept ? `keeping ${her} alongside` : `laying ${her} aboard`), crew.task.vessel);
  }
  const st = crew.station;
  if (st?.conned) both("station", (her) => (st.mode === "close" ? `closing ${her}` : st.mode === "separate" ? `opening from ${her}` : `keeping station on ${her}`), st.vessel);
  if (crew.herCourse) both("her-course", (_, hers) => `steering ${hers} course`, crew.herCourse.vessel);
  if (st && !st.conned) both("speed", (_, hers) => `matching ${hers} speed`, st.vessel);
  if (crew.speed) out.push({ key: "own-speed", label: "keeping the speed", again: "keeping the speed" });
  return out;
}

/** Everything in hand that the captain could stop, the last given first. */
export function belayables(world: World): Belayable[] {
  const v = ours(world), out: Belayable[] = [];
  if (v.order) out.push({ key: "course", label: helmLabel(v.order.spec), at: v.order.issuedAt });
  // Alongside, the order is done, and the master goes on keeping her there: that is in hand too.
  else if (v.crew.task?.kind === "alongside") {
    const id = v.crew.task.vessel;
    out.push({ key: "course", label: `keeping ${world.objects.find((o) => o.id === id)?.name ?? id} alongside`, at: world.t - v.crew.task.t });
  }
  if (v.queue) out.push({ key: "sequence", label: "what was to follow", at: v.order?.issuedAt ?? 0 });
  if (v.sailOrder) out.push({ key: "sail", label: sailLabel(v.sailOrder.spec), at: v.sailOrder.issuedAt });
  const g = world.grapple;
  if (g?.phase === "throwing" && !g.fore && !g.aft) out.push({ key: "grapnels", label: "the grapnels", at: g.at ?? 0 });
  const guns = v.guns;
  if (guns?.fire || guns?.broadside) out.push({ key: "firing", label: "the firing", at: 0 });
  // The last given first; of two given together, in the order above.
  return out.map((b, i) => ({ b, i })).sort((p, q) => q.b.at - p.b.at || p.i - q.i).map((x) => x.b);
}

/** Stop one thing, and leave the rest as they are. A thing not in hand is left alone. */
export function belayThing(world: World, key: BelayKey): void {
  const v = ours(world);
  switch (key) {
    case "course": {
      if (v.order || v.crew.task?.kind === "alongside") belay(world); // what was to follow goes with the order it followed
      return;
    }
    case "sequence":
      v.queue = null;
      return;
    case "sail": {
      const o = v.sailOrder;
      if (!o) return;
      if (v.crew.station && !v.crew.station.conned) stopStation(world, v); // matching her speed: the sails he spilled are filled
      stopSpeed(v); // and so for a speed of our own
      if (v.sailOrder) { v.sailOrder.status = "belayed"; v.sailOrder = null; }
      leaveSailsAsTheyAre(world);
      return;
    }
    case "grapnels":
      if (world.grapple?.phase === "throwing" && !world.grapple.fore && !world.grapple.aft) world.grapple = null;
      return;
    case "firing":
      ceaseFiring(world);
      return;
  }
}

/**
 * The sail work in hand is stopped, and each sail left as it is: set, in its gear or furled as
 * the hands have it now. A sail spilled for a clew-up no longer wanted is sheeted home again.
 */
function leaveSailsAsTheyAre(world: World): void {
  const { crew, ship, cls } = ours(world);
  if (!crew.sails.plan) return;
  const asIs: SailTarget = Object.fromEntries(cls.sails.map((spec) => {
    const s = ship.sails[spec.id]!;
    return [spec.id, { stage: s.stage === "flying" ? "set" : s.stage, reef: s.reef }];
  }));
  orderSailWork(crew.sails, ship, cls, asIs, toKnots(envOf(world).wind.speed));
  // Nothing to sheet home: there is no work left, and no plan to report as set.
  if (Object.values(crew.sails.lanes).every((q) => q.length === 0)) { crew.sails.plan = null; crew.sails.target = null; }
}
