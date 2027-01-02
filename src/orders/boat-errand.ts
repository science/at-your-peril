/**
 * One errand for a boat at a time, the last one ordered (the user's play, 2026-12-29: the jolly boat ordered hauled up, then ashore, and then hoisted in "as you ordered": "this
 * creates 'who's on first' command chaos").
 *
 * What is to be done with a boat is kept in many places, each belonging to the work that reads it: the hands at the tackles, the boat waiting her turn, a prize or a landing or a
 * tow she is hoisted out for, hoisting in or veering astern when she comes, hauling up when there is room, people getting down into her, the trips for the soldiers, the light at
 * the bar. `giveUp` is the one place that knows them all. Every order about a boat goes through it first (src/cli/deck.ts, `oneErrand`), so that what was to be done with
 * her before is left, and he can say so.
 */
import { nobodyUp } from "./kergoat-leave.ts";
import { numberWords } from "../core/words.ts";
import { boatWorkInHand, dropHoistIn, dropLandAfter, dropToVeer, landAfterOf, laterOf, setHoistIn, setLater, strikeOff, toHoistIn, toVeer, turnHoistIn, waitsFor } from "../crew/boats.ts";
import { boatOfficerOf, holdInTowOnly, officerOf } from "./boat-officer.ts";
import { boatVessel, leftAfloat } from "./boats.ts";
import { recallGuide } from "./channel-lead.ts";
import { dropTillAfloat } from "./dry-boat.ts";
import { castOff, inPlace, makeFast, manyBerths, ropeOf, ropesOf } from "./berths.ts";
import { afloatAtWork, AT_WORK, homeFromWork, LAUNCH } from "./boat-at-work.ts";
import { byHerself, endFerry, endShuttle, ferryLeft, fourEmbark, JOLLY, sendShuttle, shuttleOf, soldiersGone, soldiersOf, wantedForAnchor } from "./ferry.ts";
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

/** The jolly boat or the launch at her work (boat-at-work.ts), from when she is manned for it till she is done with it: her trips for the soldiers, or the jolly boat's light at the bar. */
export function workAt(world: World, id: string): "soldiers" | "bar" | null {
  const g = id === JOLLY ? world.channel?.guide : undefined;
  return g && g.stage !== "alongside" ? "bar" : shuttleOf(soldiersOf(world)?.ferried, id) ? "soldiers" : null;
}
export const jollyAt = (world: World): "soldiers" | "bar" | null => workAt(world, JOLLY);
/** Those of our boats that are at such work. */
export const atWork = (world: World): string[] => AT_WORK.filter((id) => workAt(world, id));

/** Everything that a boat's orders are kept in, for one refused to be put back as it was. */
function kept(world: World, id: string) {
  const b = ours(world).boats, p = soldiersOf(world), v = boatVessel(world, id), o = v?.officer ?? null;
  return structuredClone({
    boats: b, ferried: p?.ferried ?? null, guide: world.channel?.guide ?? null, aims: world.kept ?? null, send: officerOf(world, id)?.send ?? null,
  }) as object & { boats: typeof b; ferried: NonNullable<typeof p>["ferried"] | null; guide: unknown; aims: typeof world.kept | null; send: unknown; officer?: typeof o; rope?: unknown };
}

/** Whether anything about the boat was changed by an order, to tell one carried out from one refused. */
export function boatMark(world: World, id: string): string {
  const v = boatVessel(world, id), o = boatOfficerOf(v), rope = ropeOf(ours(world), id);
  return JSON.stringify([kept(world, id), !!v, o?.duty, o?.prize, o?.landing, o?.signalled, o?.recalled, rope?.vessel, rope?.to, ours(world).hoists?.length]);
}

/** What an order kept till she floats comes to, when it is given up. */
const TILL_AFLOAT: Partial<Record<BoatWant, GivenUp>> = { ashore: "ashore", bar: "bar", tow: "tow", hoist: "hoist", man: "haul", bring: "haul", load: "haul" };

/** As they were before `giveUp`: the order that was to take their place could not be carried out. */
export function restorer(world: World, id: string): () => void {
  const was = kept(world, id), hers = boatVessel(world, id), officer = hers?.officer ?? null, ropes = structuredClone(ropesOf(ours(world)));
  return () => {
    // Put in the water again for it, being on her way down to the bar or the beach: she was no vessel of the world's, and is none.
    if (!hers && boatVessel(world, id)) removeVessel(world, id);
    for (const r of ropesOf(ours(world))) if (!ropes.some((x) => x.vessel === r.vessel)) castOff(ours(world), r.vessel); // or was hauled up to it
    for (const r of ropes) if (boatVessel(world, r.vessel)) makeFast(ours(world), r); // she lay on the boat rope, and was taken off it to be manned
    const b = ours(world).boats as unknown as Record<string, unknown>;
    for (const k of Object.keys(b)) if (!(k in was.boats)) delete b[k];
    Object.assign(b, was.boats);
    const p = soldiersOf(world), v = boatVessel(world, id);
    if (p && was.ferried) p.ferried = was.ferried;
    if (world.channel) { if (was.guide) world.channel.guide = was.guide as NonNullable<typeof world.channel.guide>; else delete world.channel.guide; }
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
  const dry = dropTillAfloat(world, id), left = dry && dry !== want ? TILL_AFLOAT[dry] : undefined; // kept for her till there was water under her (dry-boat.ts)
  if (left) out.push(left);
  if (want !== "hoist") {
    const turned = turnHoistIn(b, id);
    if (turned) out.push(turned === "back" ? "back" : "unhooked");
    if (dropHoistIn(b, id)) out.push("hoist");
  }
  if (want !== "tow") {
    if (dropToVeer(b, id)) out.push("tow");
    if (b.towOut === id) { b.towOut = null; out.push("tow"); }
  }
  if (want !== "away" && b.sendTo?.boat === id) { b.sendTo = null; out.push("prize"); }
  if (!goesIn) {
    if (dropLandAfter(b, id)) out.push("ashore");
    if (b.seatAfter?.boat === id) { delete b.seatAfter; out.push("seats"); }
    if (holdLanding(world, id)) out.push("ashore");
    // Those in her come up again, unless she is only to lie there; and those going down into her, when that is what is belayed.
    if ((want === "nothing" ? (seatedIn(world, id)?.going ?? 0) > 0 : want !== "bring") && leaveSeats(world, id)) out.push("seats");
  }
  const was = laterOf(b, id), called = !!was && was.then !== "ashore"; // called home from her work already, for something else
  const men = soldiersOf(world)?.ferried;
  if (men?.stays === id && want !== "ashore" && want !== "load") delete men.stays;
  if (was) { if (was.then === "ashore" && !goesIn) out.push("soldiers"); if (!(goesIn && was.then === "ashore")) setLater(b, id); }
  if (want === "tow" && o?.duty === "in-tow" && o.send) { delete o.send; dropAim(world, id); out.push("haul"); }
  if (want === "nothing" && holdInTowOnly(world, id)) out.push("haul");
  if (want === "hoist" && waitsFor(b, id)?.clear === undefined && strikeOff(b, id)) out.push("out");
  // The jolly boat or the launch at her work: called off it, and what is wanted of her is done when she is home.
  const at = workAt(world, id);
  if (at === "soldiers" && want === "bar") {
    // Not away for them yet, she goes down to the bar at once; away, she puts whom she has aboard first (channel-lead.ts).
    const f = soldiersOf(world)!.ferried!;
    if (shuttleOf(f, id)!.stage === "lowering") { endShuttle(f, id); if (afloatAtWork(world, id)) leftAfloat(world, id, "alongside"); }
    if (!called) out.push("soldiers");
  } else if (at === "soldiers" && want === "ashore" && called && turnsBack(world, id)) {
    setLater(b, id); // on her way home with nobody in her, she turns round where she is
  } else if (at === "bar" && want === "bar") {
    setLater(b, id); // called back, she is to stay at it after all (channel-lead.ts)
  } else if (at && goesIn && called) {
    // Called home, and now wanted for this: "man her" is to lie alongside, and "send her in" that she goes on.
    if (want !== "ashore") setLater(b, id, "alongside", world.t);
    else if (at === "bar") setLater(b, id, "ashore", world.t);
  } else if (at && !(at === "soldiers" ? goesIn : want === "man" || want === "load")) {
    const f = soldiersOf(world)?.ferried, g = world.channel?.guide;
    // Not away from the side yet: she is as she was before it.
    const j = shuttleOf(f, id), here = (at === "soldiers" ? j?.stage === "lowering" : g?.stage === "lowering") && { afloat: !!afloatAtWork(world, id) };
    // The launch in her turn at the tackles, or in them: struck off, or she comes out to lie alongside, or astern if that is what is wanted.
    if (j?.tackles && want !== "tow") { if (b.towOut === id) b.towOut = null; if (want === "nothing" || want === "bring") strikeOff(b, id); }
    out.push(at);
    if (here) {
      if (at === "soldiers") endShuttle(f!, id); else g!.stage = "alongside";
      if (here.afloat) leftAfloat(world, id, "alongside");
    } else {
      if (at === "soldiers") j!.then = "home"; else if (g!.stage !== "coming") recallGuide(world);
      setLater(b, id, want === "hoist" ? "stowed" : want === "tow" ? "tow" : goesIn ? "ashore" : "alongside", world.t);
    }
  } else if (!at && id !== JOLLY && !goesIn && endFerry(world, id)) out.push("soldiers");
  return out;
}

/** A boat at such work, called home and not there yet with nobody in her, goes in again. False if she has people to put aboard, or is at the ship. */
function turnsBack(world: World, id: string): boolean {
  const j = shuttleOf(soldiersOf(world)?.ferried, id);
  if (!j || j.then !== "home" || (j.stage !== "in" && j.stage !== "out") || j.load) return false;
  delete j.then; delete j.flat; delete j.over; delete j.waits;
  j.stage = "in"; j.early = true;
  return true;
}

/** After each step: a boat home from the work she was called off, does what was wanted of her next. */
export function stepLater(world: World): void {
  const b = ours(world).boats;
  for (const l of [b.later, b.laterToo]) {
    if (!l || workAt(world, l.boat) || (l.then === "ashore" && !byHerself(world, l.boat)) || (l.then === "ashore" && wantedForAnchor(world, l.boat))) continue; // the anchor first
    setLater(b, l.boat);
    if (l.then === "ashore") {
      const p = soldiersOf(world);
      if (p && p.where === "ashore" && !soldiersGone(world) && ferryLeft(world)) sendShuttle(world, l.boat, !p.place);
    } else if (l.then !== "stowed") leftAfloat(world, l.boat, l.then);
    else if (l.boat === LAUNCH) hoistFromSide(world, l.boat);
    else homeFromWork(world);
  }
}
/** The launch, home to be hoisted in: it is the work of the yard tackles, and she is not at her davits at once as the jolly boat is. */
function hoistFromSide(world: World, id: string): void {
  leftAfloat(world, id, "alongside");
  const b = ours(world).boats;
  setHoistIn(b, [...toHoistIn(b).filter((x) => x !== id), id]);
}
/**
 * The jolly boat or the launch done with her work, and nothing more wanted of her. At anchor there is a place for her at the side: she lies where she came in, manned, till the captain has an order for her (an
 * independent player's three nights, 2027-01-01: the launch was put on a painter a moment after "I've kept her alongside", and the jolly boat hoisted in untold). Under way she cannot be kept there: the launch
 * drops astern on her painter, and the jolly boat goes up to her davits, and the captain is told of it.
 */
export function workOver(world: World): void {
  const b = ours(world).boats;
  for (const id of AT_WORK) {
    if (workAt(world, id) || !afloatAtWork(world, id)) continue;
    if (manyBerths(world)) { leftAfloat(world, id, "alongside"); continue; }
    if (id === LAUNCH) leftAfloat(world, id, "tow"); else homeFromWork(world);
    if (id !== LAUNCH || !soldiersOf(world)?.ferried?.towed) (b.veered ??= []).push({ boat: id, done: id === LAUNCH ? "astern" : "hoisted" }); // with the soldiers in her, it is told as she takes her place (launch-full.ts)
  }
}

/** What the jolly boat or the launch is about at her work (after "the jolly boat is"); null when she is at none. */
export function workDoing(world: World, id: string): string | null {
  const g = id === JOLLY ? world.channel?.guide : undefined;
  switch (g?.stage) {
    case "lowering": return `being manned, to go ${g.want === "lie" ? "down to the bar with the lantern" : "ahead of us with the lantern"}`;
    case "going": return `pulling ${g.want === "lie" ? "down to the bar" : "to her place ahead of us"}, and will show her light when she's there${g.home ? ", till there's water for her to come back" : ""}`;
    case "lying": return `lying at the bar, and showing us her light${g.home ? ", till there's water for her to come back" : ""}`;
    case "leading": return `ahead of us, and showing us her light${g.home ? ", till there's water for her to come back" : ""}`;
    case "coming": return "on her way back to us";
    default: break;
  }
  const p = soldiersOf(world), b = shuttleOf(p?.ferried, id);
  if (b?.tackles) return `${waitsFor(ours(world).boats, id) ? "waiting her turn at the tackles" : `being hoisted out${minutesTo(boatWorkInHand(ours(world).boats)?.left)}`}, to go in for the soldiers`;
  if (b?.back === "going") return b.stage === "loading" ? "at the beach, putting M. de Kergoat's men ashore" : "pulling in to the beach, to put M. de Kergoat's men ashore";
  switch (b?.stage) {
    case undefined: return null;
    case "lowering": return world.t >= b!.until! && !b!.early && fourEmbark(world) ? "alongside and manned, to go in for the soldiers when the cutter's away" : `being ${afloatAtWork(world, id) ? "manned" : "lowered and manned"}, to go in for the soldiers`;
    case "in": return p!.place ? "pulling in to the beach for the soldiers" : b!.waits ? "lying off the beach till the soldiers come down to it" : "pulling in, to lie off the beach till the soldiers come down to it";
    case "loading": return "at the beach, taking the soldiers in";
    case "out": return `coming off to us${b!.load ? `, with ${numberWords(b!.load)} of them in her` : ""}`;
    case "emptying": return nobodyUp(p!.ferried!) ? `alongside, with ${numberWords(b!.load ?? 0)} of them sitting in her` : "alongside, and her people coming up the side";
  }
}

export const jollyDoing = (world: World): string | null => workDoing(world, JOLLY);
/** ", four minutes yet"; nothing where it is not known. */
const minutesTo = (s?: number): string => { const n = s === undefined ? 0 : Math.max(1, Math.round(s / 60)); return n ? `, ${n === 1 ? "a minute" : `${numberWords(n)} minutes`} yet` : ""; };

const NEXT_AFLOAT: Partial<Record<BoatWant, string>> = { bar: "to go down to the bar with the lantern", ashore: "to go in", tow: "to be veered astern", hoist: "to be hoisted in", man: "to be hauled up and manned", bring: "to be hauled up and manned", load: "to be hauled up and manned" };
/** What is to be done with a boat after what she is at now, as the captain last ordered (", to be hoisted in when she's alongside"); "" for nothing. */
export function nextFor(world: World, id: string): string {
  const me = ours(world), b = me.boats, there = inPlace(me, id), l = landAfterOf(b, id);
  const party = (x: string) => partyOf(world, x)?.name ?? "the party";
  const when = b.seats?.boat === id ? `when ${party(b.seats.party)} are out of her` : there ? "as soon as the hands are free" : "when she's alongside";
  const dry = b.whenAfloat?.[id]?.want as BoatWant | undefined;
  if (dry) return `, ${NEXT_AFLOAT[dry] ?? "to go"} when there's water under her`;
  if (toHoistIn(b).includes(id)) return `, to be hoisted in ${when}`;
  if (toVeer(b).includes(id)) return `, to be veered astern ${when}`;
  if (l) {
    const go = l.how === "land" ? `to take ${party(l.party)} in` : `to go in for ${party(l.party)}`;
    return `, ${go} ${l.light && !lastSeenLantern(world) ? "when their light shows" : there ? "at once" : "as soon as she's alongside and manned"}`;
  }
  if (b.seatAfter?.boat === id) return `, and ${party(b.seatAfter.party)} to get down into her as soon as she's alongside`;
  const bar = id === JOLLY ? soldiersOf(world)?.ferried?.jolly?.then : undefined;
  if (bar === "lie" || bar === "lead") return `, to go ${bar === "lie" ? "down to the bar" : "ahead of us"} with the lantern when she's back`;
  switch (laterOf(b, id)?.then) {
    case "ashore": return ", to go in for the soldiers when she's back";
    case "tow": return ", to be veered astern when she's back";
    case "stowed": return ", to be hoisted in when she's back";
    case "alongside": return id === JOLLY && world.channel?.guide?.home ? "" : ", to lie alongside when she's back";
    default: break;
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
