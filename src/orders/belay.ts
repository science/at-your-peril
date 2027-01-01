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
 * - the boat (T113): one being hoisted out or cleared away, and one waiting her turn. What becomes of her goes by the
 *   stage the hands have reached (crew/boats.ts, belayBoatWork). Once she is manned and lying alongside it is no
 *   longer a hoisting: the first lieutenant offers to hoist her in. And whatever else she was last ordered: hoisting in, veering
 *   astern, hauling up, sending in (boat-errand.ts); she lies as she is, manned.
 * - coming to an anchor, until it is let go: one thing with the heaving to that is for it. She lies as she is.
 * - the anchor (T245): its cable coming in at the capstan. The hands stop, and she rides to what is out; the orders that
 *   waited for it go with it. Off the bottom it is past belaying.
 */
import { ropeOf } from "./berths.ts";
import { numberWords, possessive } from "../core/words.ts";
import { toKnots } from "../core/units.ts";
import { FATHOM, anchorName } from "../ship/ground-tackle.ts";
import { stopHeaving, tackleOf } from "./anchors.ts";
import { aimAbout, ANCHORS, dropAim } from "./kept.ts";
import { mooring } from "./moor.ts";
import { turningToWeigh } from "./turn-first.ts";
import { belayBoatWork, landAfterOf, laterOf, toHoistIn, toVeer, waiting, type BoatBelayed } from "../crew/boats.ts";
import { orderSailWork, type SailTarget } from "../crew/sail-handling.ts";
import { boatName, boatParty, boatVessel, forgetErrand, onDrySand } from "./boats.ts";
import { giveUp, workAt } from "./boat-errand.ts";
import { officerOf } from "./boat-officer.ts";
import { shuttleOf, soldiersOf } from "./ferry.ts";
import { seatedIn } from "./seats.ts";
import { partyOf } from "./landing.ts";
import { releaseParty } from "./parties.ts";
import { ceaseFiring } from "./firing.ts";
import { belay, endKeepOn, stopSpeed, stopStation } from "./orders.ts";
import { runWords } from "../core/distance.ts";
import { trackedVessel } from "./tracked.ts";
import type { OrderSpec } from "./types.ts";
import { envOf, ours, type World } from "./world.ts";

export type BelayKey = "run" | "course" | "sail" | "sequence" | "grapnels" | "firing" | "boat" | "anchor";
export const BELAY_KEYS: readonly BelayKey[] = ["run", "course", "sail", "sequence", "grapnels", "firing", "boat", "anchor"];

/** What a belay leaves to be said after its acknowledgement, and a boat he offers to hoist in (T113). */
export interface Belayed { after?: string; offerHoistIn?: string }

export interface Belayable {
  key: BelayKey;
  /** What it is, as the officer names it: "the course", "matching the hoy's speed". */
  label: string;
  /** When it was ordered (s): the list is the last given first. */
  at: number;
}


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
  const bringing = v.comingTo && v.comingTo.phase !== "veering" ? v.comingTo : null;
  if (bringing) out.push({ key: "anchor", label: "coming to an anchor", at: bringing.at ?? 0 });
  else if (v.order) out.push({ key: "course", label: helmLabel(v.order.spec), at: v.order.issuedAt });
  // Alongside, the order is done, and the master goes on keeping her there: that is in hand too.
  else if (v.crew.task?.kind === "alongside") {
    const id = v.crew.task.vessel;
    out.push({ key: "course", label: `keeping ${world.objects.find((o) => o.id === id)?.name ?? id} alongside`, at: world.t - v.crew.task.t });
  }
  const run = v.keepOn?.order;
  if (run?.spec.kind === "keep-on") out.push({ key: "run", label: `the run of ${run.spec.distanceNm !== undefined ? runWords(run.spec.distanceNm) : `${Math.round(run.spec.forS! / 60)} minutes`}`, at: run.issuedAt });
  if (v.queue) out.push({ key: "sequence", label: "what was to follow", at: v.order?.issuedAt ?? run?.issuedAt ?? 0 });
  if (v.sailOrder) out.push({ key: "sail", label: sailLabel(v.sailOrder.spec), at: v.sailOrder.issuedAt });
  const g = world.grapple;
  if (g?.phase === "throwing" && !g.fore && !g.aft) out.push({ key: "grapnels", label: "the grapnels", at: g.at ?? 0 });
  const guns = v.guns;
  if (guns?.fire || guns?.broadside) out.push({ key: "firing", label: "the firing", at: 0 });
  const boat = boatsInHand(world).sort((p, q) => q.at - p.at)[0];
  if (boat) out.push({ key: "boat", label: boat.label, at: boat.at });
  const coming = tackleOf(v).filter((a) => a.where === "down" && !a.lead && a.work?.kind === "heave");
  if (coming.length) {
    const weighing = coming.some((a) => a.work?.kind === "heave" && a.work.weigh);
    out.push({ key: "anchor", label: weighing ? `weighing ${coming.map((a) => anchorName(a.id)).join(" and ")}` : "heaving in", at: Math.max(...coming.map((a) => (a.work?.kind === "heave" && a.work.at) || 0)) });
  }
  // An anchor to be let go as soon as its cable is bent (T247).
  const waits = aimAbout(world, ANCHORS);
  // Or weighed as soon as her head is turned (T254): one thing, whether or not the cable is coming in.
  if (waits?.want === "weigh") {
    const at = out.findIndex((b) => b.key === "anchor");
    if (at >= 0) out.splice(at, 1);
    out.push({ key: "anchor", label: "weighing", at: waits.at });
  }
  // Moored with her head out (T273): brought to first, which is one thing with it; then her head.
  if (waits?.want === "moor" && !bringing) out.push({ key: "anchor", label: "turning her head", at: waits.at });
  // Her berth shifted (shift-berth.ts): one thing, from the weighing to the letting go.
  if (waits?.want === "shift") {
    const at = out.findIndex((b) => b.key === "anchor");
    if (at >= 0) out.splice(at, 1);
    out.push({ key: "anchor", label: "shifting her berth", at: waits.at });
  } else if (waits?.anchor && !coming.length) out.push({ key: "anchor", label: `${waits.want === "lay-out" ? "carrying out" : "letting go"} ${anchorName(waits.anchor)}`, at: waits.at });
  // The last given first; of two given together, in the order above.
  return out.map((b, i) => ({ b, i })).sort((p, q) => q.b.at - p.b.at || p.i - q.i).map((x) => x.b);
}

/**
 * Each thing in hand by what it is now: the order, the work or the state behind it. A thing whose mark differs from
 * the one it had before an order was given was put in hand by that order (T113: "belay that" is the last order given,
 * though several may be given at one game time while the game is paused).
 */
export function belayMarks(world: World): Map<BelayKey, unknown> {
  const v = ours(world), marks = new Map<BelayKey, unknown>();
  for (const b of belayables(world)) {
    marks.set(b.key, {
      run: v.keepOn, course: v.order ?? v.crew.task, sequence: v.queue, sail: v.sailOrder, grapnels: world.grapple,
      firing: `${v.guns?.fire ?? ""}|${v.guns?.broadside ? JSON.stringify(v.guns.broadside) : ""}`, boat: JSON.stringify(boatsInHand(world).map((b) => [b.boats, b.what, b.at])),
      anchor: turningToWeigh(world) ?? tackleOf(v).find((a) => a.where === "down" && a.work?.kind === "heave")?.work ?? aimAbout(world, ANCHORS) ?? v.comingTo,
    }[b.key]);
  }
  return marks;
}

/** A boat with something to be done with her that a belay stops: hoisting out (with one waiting her turn), or whatever she was last ordered (boat-errand.ts). */
export interface BoatInHand { boats: string[]; label: string; at: number; what: "tackles" | "errand" }

/** Every boat with something in hand: at the tackles first, then each by what she was last ordered. */
export function boatsInHand(world: World, named?: string): BoatInHand[] {
  const v = ours(world), b = v.boats, w = b.work, turns = waiting(b), name = (id: string) => `the ${boatName(v.cls, id)}`, out: BoatInHand[] = [];
  const working = w && (w.kind === "hoist-out" || w.kind === "clear-away") ? w : null;
  if ((working && !toHoistIn(b).includes(working.boat)) || turns.length) {
    // "hoisting out the cutter, the jolly boat and the launch", what is done with each said where it changes.
    const each = [...(working ? [{ boat: working.boat, clear: working.kind === "clear-away" }] : []), ...turns].map((x) => ({ boat: x.boat, doing: x.clear ? "clearing away" : "hoisting out" }));
    const said = each.map((x, i) => `${x.doing === each[i - 1]?.doing ? "" : `${x.doing} `}${name(x.boat)}`);
    out.push({ boats: each.map((x) => x.boat), label: said.length > 1 ? `${said.slice(0, -1).join(", ")} and ${said.at(-1)}` : said[0]!, at: Math.max(working?.at ?? 0, ...turns.map((x) => x.at ?? 0)), what: "tackles" });
  }
  for (const id of Object.keys(b.boats)) {
    if (out[0]?.boats.includes(id)) continue;
    const label = errandLabel(world, id, named === id);
    if (label) out.push({ boats: [id], label, at: b.ordered?.[id] ?? 0, what: "errand" });
  }
  return out;
}

/** What is to be done with a boat, as the thing to belay; null for one with nothing to stop. The jolly boat or the launch away at her work is called off it only by her name. */
function errandLabel(world: World, id: string, named: boolean): string | null {
  const v = ours(world), b = v.boats, the = `the ${boatName(v.cls, id)}`, rope = ropeOf(v, id), o = officerOf(world, id), l = landAfterOf(b, id);
  const party = (x: string) => partyOf(world, x)?.name ?? "the party", dry = b.whenAfloat?.[id]?.want;
  if (dry) return dry === "bar" ? `sending ${the} to the bar` : dry === "tow" ? `veering ${the} astern` : dry === "ashore" || dry === "away" ? `sending ${the} away` : `hauling up ${the}`;
  if ((b.work?.kind === "hoist-in" && b.work.boat === id) || toHoistIn(b).includes(id)) return `hoisting in ${the}`;
  if (toVeer(b).includes(id)) return `veering ${the} astern`;
  if (l) return `${l.how === "land" ? "landing" : "taking off"} ${party(l.party)}${l.light ? " when their light shows" : ""}`;
  const s = seatedIn(world, id);
  if (s?.sent) return `landing ${s.party.name}`;
  if (s && s.going) return `getting ${s.party.name} ${s.going > 0 ? "down into" : "up out of"} ${the}`;
  if (b.seatAfter?.boat === id) return `getting ${party(b.seatAfter.party)} down into ${the}`;
  const next = laterOf(b, id);
  if (next) return next.then === "ashore" ? `sending ${the} for the soldiers` : next.then === "tow" ? `veering ${the} astern` : next.then === "stowed" ? `hoisting in ${the}` : null;
  const at = workAt(world, id), j = shuttleOf(soldiersOf(world)?.ferried, id), g = world.channel?.guide;
  if (at === "soldiers" && (j!.then === "lie" || j!.then === "lead")) return `sending ${the} to the bar`;
  if (at && (at === "soldiers" ? j!.stage === "lowering" || (named && !j!.then) : g!.stage === "lowering" || (named && g!.stage !== "coming"))) return at === "soldiers" ? `sending ${the} for the soldiers` : `sending ${the} to the bar`;
  if ((o?.duty === "in-tow" && o.towedBy === v.id && o.send) || (rope?.to && (rope.via || o?.hauled))) return `hauling up ${the}`;
  return null;
}

/** Every boat with something in hand, or those alone that the captain's last order put in hand (`before`, the marks before it). */
export function boatsGiven(world: World, before?: ReadonlyMap<BelayKey, unknown>): BoatInHand[] {
  const was = new Set((JSON.parse(String(before?.get("boat") ?? "[]")) as unknown[]).map((x) => JSON.stringify(x)));
  return boatsInHand(world).filter((b) => !was.has(JSON.stringify([b.boats, b.what, b.at])));
}

/** What the first lieutenant says follows a boat belayed, by what became of her. */
const BOAT_AFTER: Record<BoatBelayed, string | undefined> = {
  "left cleared away": "She'll be left cleared away, ready to hoist out.",
  "in her chocks": "She stays in her chocks, cleared away.",
  "back into her chocks": "We'll lower her back into her chocks, cleared away.",
  "swayed in": "We'll sway her in again and stow her.",
  "up to the davits": "We'll hoist her up to the davits again.",
  "in the water": "She's in the water, sir: shall I hoist her in?",
  "griped down": "She'll be griped down again.",
  "struck off": undefined,
};

/** A boat's errand stopped (boat-errand.ts, `giveUp`): how she lies then. She is not hoisted in for it, nor sent. */
function errandStopped(world: World, id: string): string {
  const v = ours(world), the = `the ${boatName(v.cls, id)}`, sat = seatedIn(world, id), up = giveUp(world, id, "nothing"), sits = seatedIn(world, id);
  if (laterOf(v.boats, id)) return "She'll come back alongside.";
  if (onDrySand(world, id)) return "She'll lie on the sand as she is.";
  if (up.includes("back")) return "She's clear of the water, sir: we'll put her back into it, and she'll lie alongside, manned.";
  if (officerOf(world, id)?.duty === "in-tow") return "She'll tow astern as she is.";
  if (boatVessel(world, id) && !ropeOf(v, id)) return "She goes on with what she's at.";
  if (v.boats.work?.boat === id && v.boats.work.kind === "hoist-out") return "She'll go on into the water, and lie alongside, manned.";
  if (!boatVessel(world, id)) return "She'll stay aboard.";
  if (sat && sits && sat.going > 0 && sits.going < 0) return "She'll lie alongside, manned, and those who are in her will come up again.";
  return sits && sits.going >= 0 ? `She'll lie alongside, manned. (get the passengers out of ${the})` : "She'll lie alongside, manned.";
}

/** Stop one thing, and leave the rest as they are. A thing not in hand is left alone. */
export function belayThing(world: World, key: BelayKey, of?: string): Belayed {
  const v = ours(world);
  switch (key) {
    case "course": {
      if (v.order || v.crew.task?.kind === "alongside") belay(world); // what was to follow goes with the order it followed
      return {};
    }
    case "run":
      endKeepOn(v); // and what was to follow it; she holds on as she is
      return {};
    case "sequence":
      v.queue = null;
      return {};
    case "boat": {
      const all = boatsInHand(world, of).sort((p, q) => q.at - p.at), one = (of && all.find((x) => x.boats.includes(of))) || all[0];
      if (!one) return {};
      // The soldiers are no longer hers to fetch, unless she is away for them or has them in her.
      const men = soldiersOf(world)?.ferried, done = () => { if (men?.boat && one.boats.includes(men.boat) && !officerOf(world, men.boat) && !men.sides?.[men.boat]) delete men.boat; };
      if (one.what === "errand") { const after = errandStopped(world, one.boats[0]!); done(); return { after }; }
      const r = belayBoatWork(v.boats);
      done();
      if (!r) return {};
      // What she was hoisted out for goes with her: a prize to possess, a party to land, a tow astern.
      for (const id of [r.boat, ...(r.waited ?? [])]) forgetErrand(v, id);
      // Griped down again, her crew mustered at the side stand down (T113 part 5).
      if (r.how === "griped down") releaseParty(v, boatParty(r.boat));
      const after = r.how === "griped down" && r.waited ? `The ${boatName(v.cls, r.boat)} will be griped down again, and ${r.waited.map((id) => `the ${boatName(v.cls, id)}`).join(" and ")} left as ${r.waited.length > 1 ? "they are" : "she is"}.` : BOAT_AFTER[r.how];
      return { ...(after ? { after } : {}), ...(r.how === "in the water" ? { offerHoistIn: r.boat } : {}) };
    }
    case "sail": {
      const o = v.sailOrder;
      if (!o) return {};
      if (v.crew.station && !v.crew.station.conned) stopStation(world, v); // matching her speed: the sails he spilled are filled
      stopSpeed(v); // and so for a speed of our own
      if (v.sailOrder) { v.sailOrder.status = "belayed"; v.sailOrder = null; }
      leaveSailsAsTheyAre(world);
      return {};
    }
    case "grapnels":
      if (world.grapple?.phase === "throwing" && !world.grapple.fore && !world.grapple.aft) world.grapple = null;
      return {};
    case "anchor": {
      if (v.comingTo && v.comingTo.phase !== "veering") {
        delete v.comingTo;
        if (mooring(world)) dropAim(world, ANCHORS);
        if (v.order) belay(world);
        return { after: "The anchor will be kept at the cathead." };
      }
      // Her head left as it is, the men lying on their oars; the sweeps go on out if they are going.
      if (mooring(world)) {
        dropAim(world, ANCHORS);
        if (v.order?.spec.kind === "steer") belay(world);
        return { after: "She'll lie to her anchor as she is." };
      }
      if (aimAbout(world, ANCHORS)?.want === "shift") {
        dropAim(world, ANCHORS);
        // The anchor off the ground: she is stopped where she is, with nothing down.
        if (!tackleOf(v).some((a) => a.where === "down" && !a.lead)) { delete v.afterWeigh; belay(world); return { after: "The anchor will be kept at the cathead, and there's nothing holding her." }; }
      }
      if (turningToWeigh(world)) dropAim(world, ANCHORS); // the capstan is stopped below, and the sweeps hold her head as it is
      else if (aimAbout(world, ANCHORS)?.want === "lay-out") { dropAim(world, ANCHORS); return {}; }
      else if (aimAbout(world, ANCHORS)) { dropAim(world, ANCHORS); return { after: "The cable will be bent, and the anchor kept at the cathead." }; }
      const out = stopHeaving(v);
      delete v.afterWeigh;
      return out.length ? { after: `We'll ride to ${numberWords(Math.max(1, Math.round(Math.max(...out) / FATHOM)))} fathoms, as she is.` } : {};
    }
    case "firing":
      ceaseFiring(world);
      return {};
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
