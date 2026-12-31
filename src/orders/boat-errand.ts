/**
 * One errand for a boat at a time, the last one ordered (the user's play, 2026-12-29: the jolly boat ordered hauled up, then ashore, and then hoisted in "as you ordered": "this
 * creates 'who's on first' command chaos").
 *
 * What is to be done with a boat is kept in many places, each belonging to the work that reads it: the hands at the tackles, the boat waiting her turn, a prize or a landing or a
 * tow she is hoisted out for, hoisting in or veering astern when she comes, hauling up when there is room, people getting down into her, the trips for the soldiers, the light at
 * the bar. `giveUp` is the one place that knows them all. Every order about a boat goes through it first (src/cli/deck.ts, `oneErrand`), so that what was to be done with
 * her before is left, and he can say so.
 */
import { numberWords } from "../core/words.ts";
import { dropHoistIn, strikeOff, toHoistIn, turnHoistIn, waitsFor } from "../crew/boats.ts";
import { boatOfficerOf, holdInTowOnly, officerOf } from "./boat-officer.ts";
import { boatVessel, leftAfloat } from "./boats.ts";
import { jollyAfloat } from "./boat-at-work.ts";
import { endFerry, ferryLeft, fourEmbark, JOLLY, sendJolly, soldiersGone, soldiersOf } from "./ferry.ts";
import { dropAim } from "./kept.ts";
import { partyOf } from "./landing.ts";
import { lastSeenLantern } from "./lanterns.ts";
import { holdLanding, leaveSeats, seatedIn } from "./seats.ts";
import { ours, removeVessel, type World } from "./world.ts";

/**
 * What an order wants of a boat: in the water, alongside and manned; hoisted in; veered astern; people for the shore down into her; in to the beach; to the bar with the lantern; away on
 * other work; or nothing, the order before belayed.
 */
export type BoatWant = "man" | "bring" | "hoist" | "tow" | "load" | "ashore" | "bar" | "away" | "nothing";

/** What was left for it. `hoist`: she was to be hoisted in, `unhooked` or `back` in the water from the tackles for it. */
export type GivenUp = "hoist" | "unhooked" | "back" | "tow" | "haul" | "ashore" | "soldiers" | "bar" | "prize" | "seats" | "out";

/** The jolly boat at her work (boat-at-work.ts), from when she is manned for it till she is done with it: her trips for the soldiers, or the light at the bar. */
export function jollyAt(world: World): "soldiers" | "bar" | null {
  const g = world.channel?.guide;
  return g && g.stage !== "alongside" ? "bar" : soldiersOf(world)?.ferried?.jolly ? "soldiers" : null;
}

/** Everything that a boat's orders are kept in, for one refused to be put back as it was. */
function kept(world: World, id: string) {
  const b = ours(world).boats, p = soldiersOf(world), v = boatVessel(world, id), o = v?.officer ?? null;
  return structuredClone({
    boats: b, ferried: p?.ferried ?? null, guide: world.channel?.guide ?? null, aims: world.kept ?? null, send: officerOf(world, id)?.send ?? null,
  }) as object & { boats: typeof b; ferried: NonNullable<typeof p>["ferried"] | null; guide: unknown; aims: typeof world.kept | null; send: unknown; officer?: typeof o; rope?: unknown };
}

/** Whether anything about the boat was changed by an order, to tell one carried out from one refused. */
export function boatMark(world: World, id: string): string {
  const v = boatVessel(world, id), o = boatOfficerOf(v), rope = ours(world).boatRope;
  return JSON.stringify([kept(world, id), !!v, o?.duty, o?.prize, o?.landing, o?.signalled, o?.recalled, rope?.vessel, rope?.to, ours(world).hoists?.length]);
}

/** As they were before `giveUp`: the order that was to take their place could not be carried out. */
export function restorer(world: World, id: string): () => void {
  const was = kept(world, id), hers = boatVessel(world, id), officer = hers?.officer ?? null, rope = structuredClone(ours(world).boatRope);
  return () => {
    // Put in the water again for it, being on her way down to the bar or the beach: she was no vessel of the world's, and is none.
    if (!hers && boatVessel(world, id)) { removeVessel(world, id); ours(world).boatRope = rope ?? null; }
    else if (rope?.vessel === id) ours(world).boatRope = rope; // she lay on the boat rope, and was taken off it to be manned
    const b = ours(world).boats as unknown as Record<string, unknown>;
    for (const k of Object.keys(b)) if (!(k in was.boats)) delete b[k];
    Object.assign(b, was.boats);
    const p = soldiersOf(world), v = boatVessel(world, id);
    if (p && was.ferried) p.ferried = was.ferried;
    if (world.channel && was.guide) world.channel.guide = was.guide as NonNullable<typeof world.channel.guide>;
    if (was.aims) world.kept = was.aims; else delete world.kept;
    if (v) {
      v.officer = officer;
      const o = boatOfficerOf(v);
      if (o && was.send) o.send = was.send as NonNullable<typeof o.send>;
    }
  };
}

/**
 * What was to be done with a boat, left for the order now given, `want`. What serves it too is kept: a boat ordered manned while people get down into her goes on with it. Returns what was left.
 */
export function giveUp(world: World, id: string, want: BoatWant): GivenUp[] {
  const me = ours(world), b = me.boats, out: GivenUp[] = [], o = officerOf(world, id);
  const goesIn = want === "man" || want === "load" || want === "ashore"; // what she was to go in to the beach for stands
  if (want !== "hoist") {
    const turned = turnHoistIn(b, id);
    if (turned) out.push(turned === "back" ? "back" : "unhooked");
    if (dropHoistIn(b, id)) out.push("hoist");
  }
  if (want !== "tow") {
    if (b.towWhenIn === id) { delete b.towWhenIn; out.push("tow"); }
    if (b.towOut === id) { b.towOut = null; out.push("tow"); }
  }
  if (want !== "away" && b.sendTo?.boat === id) { b.sendTo = null; out.push("prize"); }
  if (!goesIn) {
    if (b.landAfter?.boat === id) { b.landAfter = null; out.push("ashore"); }
    if (b.seatAfter?.boat === id) { delete b.seatAfter; out.push("seats"); }
    if (holdLanding(world, id)) out.push("ashore");
    // Those in her come up again, unless she is only to lie there; and those going down into her, when that is what is belayed.
    if ((want === "nothing" ? (seatedIn(world, id)?.going ?? 0) > 0 : want !== "bring") && leaveSeats(world, id)) out.push("seats");
  }
  const called = b.later?.boat === id && b.later.then !== "ashore"; // called home from her work already, for something else
  const men = soldiersOf(world)?.ferried;
  if (men?.stays === id && want !== "ashore" && want !== "load") delete men.stays;
  if (b.later?.boat === id) { if (b.later.then === "ashore") { if (!goesIn) out.push("soldiers"); } if (!(goesIn && b.later.then === "ashore")) delete b.later; }
  if (want === "tow" && o?.duty === "in-tow" && o.send) { delete o.send; dropAim(world, id); out.push("haul"); }
  if (want === "nothing" && holdInTowOnly(world, id)) out.push("haul");
  if (want === "hoist" && waitsFor(b, id)?.clear === undefined && strikeOff(b, id)) out.push("out");
  // The jolly boat at her work: called off it, and what is wanted of her is done when she is home.
  const at = id === JOLLY ? jollyAt(world) : null;
  if (at === "soldiers" && want === "bar") {
    // Not away for them yet, she goes down to the bar at once; away, she puts whom she has aboard first (channel-lead.ts).
    const j = soldiersOf(world)!.ferried!.jolly!;
    if (j.stage === "lowering") { delete soldiersOf(world)!.ferried!.jolly; if (jollyAfloat(world)) leftAfloat(world, id, "alongside"); }
    if (!called) out.push("soldiers");
  } else if (at === "soldiers" && want === "ashore" && called && turnsBack(world)) {
    delete b.later; // on her way home with nobody in her, she turns round where she is
  } else if (at && goesIn && called) {
    // Called home, and now wanted for this: "man her" is to lie alongside, and "send her in" that she goes on.
    if (want !== "ashore") b.later = { boat: id, then: "alongside", at: world.t };
    else if (at === "bar") b.later = { boat: id, then: "ashore", at: world.t };
  } else if (at && !(at === "soldiers" ? goesIn : want === "man" || want === "load")) {
    const f = soldiersOf(world)?.ferried, g = world.channel?.guide;
    // Not away from the side yet: she is as she was before it.
    const here = (at === "soldiers" ? f?.jolly?.stage === "lowering" : g?.stage === "lowering") && { afloat: !!jollyAfloat(world) };
    out.push(at);
    if (here) {
      if (at === "soldiers") delete f!.jolly; else g!.stage = "alongside";
      if (here.afloat) leftAfloat(world, id, "alongside");
    } else {
      if (at === "soldiers") f!.jolly!.then = "home"; else if (g!.stage !== "coming") g!.stage = "coming";
      b.later = { boat: id, then: want === "hoist" ? "stowed" : want === "tow" ? "tow" : goesIn ? "ashore" : "alongside", at: world.t };
    }
  } else if (id !== JOLLY && !goesIn && endFerry(world, id)) out.push("soldiers");
  return out;
}

/** The jolly boat, called home and not there yet with nobody in her, goes in again. False if she has people to put aboard, or is at the ship. */
function turnsBack(world: World): boolean {
  const j = soldiersOf(world)?.ferried?.jolly;
  if (!j || j.then !== "home" || (j.stage !== "in" && j.stage !== "out") || j.load) return false;
  delete j.then; delete j.flat; delete j.over; delete j.waits;
  j.stage = "in"; j.early = true;
  return true;
}

/** After each step: the jolly boat home from the work she was called off, does what was wanted of her next. */
export function stepLater(world: World): void {
  const b = ours(world).boats, l = b.later;
  if (!l || jollyAt(world)) return;
  if (l.then === "ashore") {
    const p = soldiersOf(world);
    if (!p || p.where !== "ashore" || soldiersGone(world) || !ferryLeft(world)) { delete b.later; return; }
    delete b.later;
    sendJolly(world, !p.place);
    return;
  }
  delete b.later;
  if (l.then !== "stowed") leftAfloat(world, l.boat, l.then);
}

/** What the jolly boat is about at her work (after "the jolly boat is"); null when she is at none. */
export function jollyDoing(world: World): string | null {
  const g = world.channel?.guide;
  switch (g?.stage) {
    case "lowering": return `being manned, to go ${g.want === "lie" ? "down to the bar with the lantern" : "ahead of us with the lantern"}`;
    case "going": return `pulling ${g.want === "lie" ? "down to the bar" : "to her place ahead of us"}, and will show her light when she's there`;
    case "lying": return "lying at the bar, and showing us her light";
    case "leading": return "ahead of us, and showing us her light";
    case "coming": return "on her way back to us";
    default: break;
  }
  const p = soldiersOf(world), b = p?.ferried?.jolly;
  switch (b?.stage) {
    case undefined: return null;
    case "lowering": return world.t >= b!.until! && !b!.early && fourEmbark(world) ? "alongside and manned, to go in for the soldiers when the cutter's away" : `being ${jollyAfloat(world) ? "manned" : "lowered and manned"}, to go in for the soldiers`;
    case "in": return p!.place ? "pulling in to the beach for the soldiers" : b!.waits ? "lying off the beach till the soldiers come down to it" : "pulling in, to lie off the beach till the soldiers come down to it";
    case "loading": return "at the beach, taking the soldiers in";
    case "out": return `coming off to us${b!.load ? `, with ${numberWords(b!.load)} of them in her` : ""}`;
    case "emptying": return "alongside, and her people coming up the side";
  }
}

/** What is to be done with a boat after what she is at now, as the captain last ordered (", to be hoisted in when she's alongside"); "" for nothing. */
export function nextFor(world: World, id: string): string {
  const me = ours(world), b = me.boats, there = me.boatRope?.vessel === id && !me.boatRope.to, l = b.landAfter;
  const party = (x: string) => partyOf(world, x)?.name ?? "the party";
  const when = b.seats?.boat === id ? `when ${party(b.seats.party)} are out of her` : there ? "as soon as the hands are free" : "when she's alongside";
  if (toHoistIn(b).includes(id)) return `, to be hoisted in ${when}`;
  if (b.towWhenIn === id) return `, to be veered astern ${when}`;
  if (l?.boat === id) {
    const go = l.how === "land" ? `to take ${party(l.party)} in` : `to go in for ${party(l.party)}`;
    return `, ${go} ${l.light && !lastSeenLantern(world) ? "when their light shows" : there ? "at once" : "as soon as she's alongside and manned"}`;
  }
  if (b.seatAfter?.boat === id) return `, and ${party(b.seatAfter.party)} to get down into her as soon as she's alongside`;
  const bar = id === JOLLY ? soldiersOf(world)?.ferried?.jolly?.then : undefined;
  if (bar === "lie" || bar === "lead") return `, to go ${bar === "lie" ? "down to the bar" : "ahead of us"} with the lantern when she's back`;
  if (b.later?.boat === id) switch (b.later.then) {
    case "ashore": return ", to go in for the soldiers when she's back";
    case "tow": return ", to be veered astern when she's back";
    case "stowed": return ", to be hoisted in when she's back";
    case "alongside": return ", to lie alongside when she's back";
  }
  return "";
}

/** Who are in a boat of ours alongside, or getting in or out: "two of the four in her, and the rest getting down". Null for nobody. */
export function seatsWords(world: World, id: string): string | null {
  const s = seatedIn(world, id);
  if (!s) return null;
  const all = `the ${numberWords(s.party.count)}`;
  if (!s.going) return `${all} sitting in her`;
  const some = s.in > 0 && s.in < s.party.count ? `, ${numberWords(s.in)} of them in her` : "";
  return `${all} getting ${s.going > 0 ? "down into" : "up out of"} her${some}`;
}
