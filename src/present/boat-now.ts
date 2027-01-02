/**
 * What a boat of ours is doing now, for "where is the cutter?", "what's the status of the jolly boat?", "why is the cutter still here?" (the user's play, 2026-12-29: told that the
 * cutter was away, and then that she was not in sight, of a boat lying at the ship's side with people getting down into her). One answer for every state she can be in, and what is
 * to be done with her next; the status reads the same facts (`boatsReport`, `nextFor`). By docs/references/period-language.md.
 */
import { nobodyUp } from "../orders/kergoat-leave.ts";
import { aboutTimeWords } from "../core/clock.ts";
import { numberWords } from "../core/words.ts";
import { aboard, boatWorkInHand, waitsFor } from "../crew/boats.ts";
import { nextFor, workDoing } from "../orders/boat-errand.ts";
import { inHerPlace, ropeOf } from "../orders/berths.ts";
import { boatOfficerOf, mayHaulUp, placeFor, whereSeen } from "../orders/boat-officer.ts";
import { boatName, boatOfficerName, boatVessel, landingErrand, onDrySand } from "../orders/boats.ts";
import { shuttleOf, soldiersOf } from "../orders/ferry.ts";
import { LAUNCH } from "../orders/boat-at-work.ts";
import { inLaunch } from "../orders/launch-full.ts";
import { friendsKnown } from "../orders/before-light.ts";
import { seatedIn, type Seated } from "../orders/seats.ts";
import { ours, type World } from "../orders/world.ts";
import { crewOut } from "../orders/dry-boat.ts";
import { whoSits } from "./dry-boat-words.ts";
import { minutesWords } from "./view.ts";

const some = (s: Seated) => `The ${numberWords(s.party.count)}`;

/** Who are in her or getting in, and when she shoves off: "The four are getting down into her: two are in, and she'll shove off in about six minutes." */
export function seatedWords(world: World, s: Seated): string {
  const inHer = s.in ? `${numberWords(s.in).replace(/^./, (c) => c.toUpperCase())} ${s.in === 1 ? "is" : "are"} in her, and` : "They've only begun, and";
  if (!s.going) return `${some(s)} are sitting in her, ready to go${!s.sent && world.channel && s.party.kind === "passengers" && !friendsKnown(world) ? ", and wait for their friends' light" : ""}.`;
  if (s.going < 0) return `${some(s)} are coming up out of her: ${minutesWords(s.left)} yet.`;
  return `${some(s)} are getting down into her${s.party.kind === "passengers" ? " with their boxes" : ""}. ${inHer} ${s.sent ? `she'll shove off in ${minutesWords(s.left)}` : `the rest will be ${minutesWords(s.left)}`}.`;
}

/** Her officer's reckoning: " Mr Lisle looks to be back by a quarter to six." */
export const backWords = (world: World, id: string): string => {
  const due = boatOfficerOf(boatVessel(world, id))?.due;
  return due === undefined ? "" : ` ${boatOfficerName(ours(world).cls, id).replace(/^./, (c) => c.toUpperCase())} ${world.t > due ? "looked" : "looks"} to be back by ${aboutTimeWords(due)}.`;
};

/** Where she is and what she is about, in a sentence or two; null when she is away on other work than a landing, for the master to say how she bears. */
export function boatNow(world: World, id: string): string | null {
  const me = ours(world), name = boatName(me.cls, id), st = me.boats.boats[id], v = boatVessel(world, id), o = boatOfficerOf(v), next = nextFor(world, id);
  if (!st) return `We carry no ${name}, sir.`;
  if (st.stage === "stove") return `The ${name}'s stove, sir.`;
  const works = workDoing(world, id);
  if (works) return `The ${name}'s ${works.replace(/,|$/, (c) => `, sir${c}`)}${next}.`;
  const work = me.boats.work?.boat === id ? boatWorkInHand(me.boats)! : null;
  if (work) {
    const left = minutesWords(Math.max(60, work.left));
    return work.kind === "hoist-in" ? `We're hoisting the ${name} in, sir: ${left} yet.` : work.kind === "clear-away" ? `They're clearing the ${name} away, sir: ${left} yet.`
      : `We're ${st.stowage === "booms" ? "hoisting" : "lowering"} the ${name} ${st.stowage === "booms" ? "out" : "now"}, sir: she'll be in the water ${me.boats.towOut === id && !shuttleOf(soldiersOf(world)?.ferried, id) ? "" : "and manned "}in ${left}${next}.`;
  }
  if (aboard(st)) return `The ${name}'s aboard, sir${waitsFor(me.boats, id) ? ", and waits her turn at the tackles" : st.stage === "cleared away" ? ", cleared away and ready to hoist out" : st.stowage === "booms" ? ", on the booms" : ", at her davits"}${next}.`;
  if (!v) return null;
  const rope = ropeOf(me, id);
  if (rope) {
    const side = (rope.to ?? rope).y > 0 ? "starboard" : "larboard";
    if (rope.to) return `They're hauling the ${name} up alongside to ${side} now, sir${o?.hauled ? ", to be manned and sent" : ""}${next}.`;
    const s = seatedIn(world, id);
    if (s) return `The ${name}'s alongside to ${side}, sir${s.sent ? "" : next}. ${seatedWords(world, s)}${s.sent ? backWords(world, id) : ""}`;
    if (o?.duty === "making-sail" || o?.landing) return `The ${name}'s alongside to ${side}, sir, and going away now.`;
    const f = soldiersOf(world)?.ferried;
    if (f?.sides?.[id]?.load) return `The ${name}'s alongside to ${side}, sir, and the soldiers in her are ${nobodyUp(f) ? "sitting where they are" : "climbing the side"}${next}.`;
    if (onDrySand(world, id)) return `The ${name}'s on the sand to ${side}, sir, ${whoSits(world, id)}${next}.`;
    if (crewOut(world, id)) return `The ${name}'s alongside to ${side}, sir, with nobody in her${next}.`;
    return `The ${name}'s alongside to ${side}, sir, and manned${next || ", with no orders"}. There's nobody in her but her crew.`;
  }
  if (o?.duty === "in-tow") {
    if (o.towedBy !== me.id) return null;
    if (onDrySand(world, id)) return `The ${name}'s on the sand astern of us, sir, with nobody in her${next}.`;
    return `The ${name}'s in tow astern of us, sir${o.send ? `, to be hauled up alongside ${mayHaulUp(me) ? placeFor(world, id) ? "now" : `as soon as the ${boatName(me.cls, inHerPlace(world, id) ?? id)}'s away from the side` : "when the way's off the ship"}` : inLaunch(world) && id === LAUNCH ? `, with ${numberWords(inLaunch(world))} of the soldiers in her` : ""}${next}.`;
  }
  const errand = landingErrand(world, id);
  if (!errand) return null;
  const seen = whereSeen(world, v).where !== "unseen", stage = o?.landing?.stage;
  const doing = !seen ? null : stage === "clearing" || stage === "pulling" ? "pulling in for the beach" : stage === "lying-off" ? (o?.landing?.early ? "lying off the beach till the soldiers come down to it" : "lying off the beach on her oars") : stage === "beached" || stage === "hauling" || stage === "shoving-off" ? "on the sand" : "coming back to us";
  return doing ? `The ${name}'s ${doing}, sir. She went ${errand}.${backWords(world, id)}${next ? ` She's${next.slice(1)}.` : ""}` : `The ${name}'s away ${errand}, sir, and we can't see her from here.${backWords(world, id)}${next ? ` She's${next.slice(1)}.` : ""}`;
}

/**
 * Who is in a boat that is away: those he sent in her, and "as far as I know" from when she is at the beach, where nobody aboard can see who goes over her side. Null where what she is doing
 * says it already (alongside, aboard, or in sight with men in her).
 */
export function whoInHer(world: World, id: string): string | null {
  const l = boatOfficerOf(boatVessel(world, id))?.landing ?? world.landingsDue?.find((x) => x.boat === id)?.landing, b = shuttleOf(soldiersOf(world)?.ferried, id);
  if (l?.back === "going" || b?.back === "going") return "M. de Kergoat's men, sir, and her crew. She's taking them back to the beach.";
  if (!l) return b?.stage === "in" ? "Nobody but her crew, sir." : null;
  if (ropeOf(ours(world), id)) return null;
  const her = `${boatOfficerName(ours(world).cls, id)} and her crew`, Her = her.charAt(0).toUpperCase() + her.slice(1), out = l.stage === "clearing" || l.stage === "pulling" || l.stage === "lying-off";
  if (l.how === "take-off") {
    const men = world.shoreParties?.find((p) => p.id === l.party)?.name ?? "them";
    return out && !l.load ? `Nobody but ${her}, sir.` : l.recalled && !l.load ? `${Her}, sir, and nobody else that I know of.` : `${Her}, sir, and as many of ${men} as she'll hold, as far as I know.`;
  }
  const p = world.shoreParties?.find((x) => x.id === l.party), who = p?.kind === "passengers" ? `the ${numberWords(p.count)}` : p?.name ?? "the party", Who = who.charAt(0).toUpperCase() + who.slice(1);
  return out && !l.done ? `${Who}, sir, with ${her}.` : `${Who} went in her, sir, with ${her}. They're ashore by now, as far as I know.`;
}

/** What is said of a boat alongside on the page's label and in the frame: "the four getting in, two of them in her"; undefined for one lying there with nobody in her but her crew. */
export function sideWords(world: World, id: string): string | undefined {
  const s = seatedIn(world, id);
  if (!s) return undefined;
  const all = `the ${numberWords(s.party.count)}`;
  return !s.going ? `${all} in her` : s.going < 0 ? `${all} getting out` : `${all} getting in`;
}
