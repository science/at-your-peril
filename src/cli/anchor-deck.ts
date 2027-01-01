/**
 * The anchoring orders on deck (anchoring.md, "The orders, each through the parser"; A10): carried out at once and
 * answered by whoever's work it is. The master has the ship's place and the cable's scope (coming to, letting go,
 * veering, the spring's broadside); the first lieutenant has the hands (bending, the capstan, slipping, cutting, the
 * boats). The work itself is `src/orders/anchors.ts`.
 */
import * as Maths from "../core/maths.ts";
import { setTowards } from "../orders/tide-set.ts";
import { rocky, bottomAt, depthAt } from "../coast/coast.ts";
import { courseWords, norm360 } from "../core/angles.ts";
import { CABLE } from "../core/units.ts";
import { aboutWords, numberWords } from "../core/words.ts";
import {
  freeIn, BEND_S, CAT_S, HAWSE_HEIGHT, LONG_SCOPE, LONG_SCOPE_KN, COMMON_SCOPE, bearOn, bendAndLayOut, bendCable, buoyCable, comeTo, cut, heaveSpring, heaveTo,
  hawseOf, layOut, letGo, recover, rigSpring, slip, tackleOf, veerTo, weigh, type AnchorState,
  anchorEndsSailing, comingUp, letGoHere, weighThen,
  capstanMen,
} from "../orders/anchors.ts";
import { aimAbout, ANCHORS, dropAim, keepAim } from "../orders/kept.ts";
import { turningToWeigh, turnThenWeigh } from "../orders/turn-first.ts";
import type { Inquiry } from "../orders/officers.ts";
import type { OrderSpec } from "../orders/types.ts";
import { compassWords } from "../core/angles.ts";
import { layBack, lyingTo } from "../orders/lay-back.ts";
import type { DeckIntent } from "../orders/directive.ts";
import { ours, type Vessel, type World } from "../orders/world.ts";
import { FATHOM, type AnchorId, anchorName } from "../ship/ground-tackle.ts";
import { currentWind } from "../weather/wind.ts";
import { toKnots } from "../core/units.ts";
import { closeInquiry } from "../orders/officers.ts";
import { wayOut, weighedEarly } from "../orders/channel.ts";
import { weighingNow } from "../orders/anchors.ts";
import { moorHer } from "../orders/moor.ts";
import { shiftBerth } from "../orders/shift-berth.ts";
import { yardsSaid } from "../present/channel-words.ts";
import { yardsWords } from "../orders/sweeps.ts";
import { isSet } from "../ship/ship.ts";
import { leftBehind, theyAre } from "../present/channel-words.ts";

type AnchorOrder = Extract<DeckIntent, { kind: "anchor" }>;

const MASTER = "Master: ", LIEUTENANT = "First lieutenant: ";
const BOWERS: readonly AnchorId[] = ["best-bower", "small-bower"];
/** Veering "more": this much more cable (m). */
const MORE_CABLE = 20 * FATHOM;
/** A short stay: the cable about half again the depth at the hawse. */
const SHORT_STAY = 1.5;

/** An anchor's name in the officers' words: "the best bower", "the stream anchor", "the kedge". */
export function anchorWords(id: AnchorId): string {
  return anchorName(id);
}

const fathomWords = (m: number): string => `${numberWords(Math.round(m / FATHOM))} fathoms`;
/** In hours once it is an hour and a half ("about 370 minutes", with the hands at the guns and the sweeps: 2026-12-30). */
const minutesWords = (s: number): string => { if (s >= 5400) return aboutWords(s).replace(/^about /, ""); const n = Math.max(1, Math.round(s / 60)); return `${numberWords(n)} minute${n === 1 ? "" : "s"}`; };
const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** The anchor the order names, else the one the work is about: down (or slipped, to recover), else the first bower bent. */
function chosen(v: Vessel, o: AnchorOrder, want: AnchorState["where"][]): AnchorState | undefined {
  const tackle = tackleOf(v);
  if (o.anchor) return tackle.find((a) => a.id === o.anchor);
  return tackle.find((a) => want.includes(a.where));
}

/** Carry out an anchoring order on deck, and the answer. */
const TAKES_HER = new Set<AnchorOrder["what"]>(["moor", "shift", "lay-back", "come-to", "let-go", "weigh", "slip", "cut", "kedge"]);

export function anchorAnswer(world: World, o: AnchorOrder): string[] {
  const v = ours(world);
  if (!tackleOf(v).length) return [`${LIEUTENANT}She carries no anchors, sir.`];
  // An order that takes the ship in hand answers any question standing, as a helm order does (T89, 23).
  // The course or sail the master was asking about waits till she is free (the landing played, 2026-12-22: it was lost).
  const held = world.officers.inquiry?.kind === "riding-sail" && o.what === "slip" ? world.officers.inquiry.orders : undefined;
  if (TAKES_HER.has(o.what)) closeInquiry(world);
  if (held?.length) v.afterWeigh = held;
  // An order for the cable ends the wait for her head to come round (T254): "weigh anchor" again weighs her as she lies, and what waited on it waits still.
  const waiting = turningToWeigh(world);
  if (waiting && (TAKES_HER.has(o.what) || o.what === "veer" || o.what === "heave-in")) {
    dropAim(world, ANCHORS);
    if (waiting.then?.length && (o.what === "weigh" || o.what === "slip")) v.afterWeigh = waiting.then;
  }
  switch (o.what) {
    case "bend": return [bendAnswer(world, v, o)];
    case "come-to": return [comeToAnswer(world, v, o)];
    case "let-go": return [letGoAnswer(world, v, o)];
    case "moor": return moorAnswer(world, v, o);
    case "shift": return [shiftAnswer(world)];
    case "veer": return [veerAnswer(world, v, o)];
    case "heave-in": return [heaveInAnswer(world, v, o)];
    case "weigh": {
      const early = weighedEarly(world), left = world.channel && world.officers.enabled ? leftBehind(world, !!early) : null;
      return [weighAnswer(world, v, o), ...(early ? [`Pilot: The ${theyAre(early.boats)} not back yet, Captain, and once the anchor's up the wind will set her on to the sand to the ${early.side}. Better she waits for the boat${early.boats.length > 1 ? "s" : ""} at anchor, or has the sweeps out first. (belay weighing)`] : []), ...(left ? [`${LIEUTENANT}${left}${early ? "" : " (belay weighing)"}`] : [])];
    }
    case "slip": case "cut": return [slipAnswer(world, v, o)];
    case "buoy": return [buoyAnswer(world, v, o)];
    case "spring": return [springAnswer(world, v, o)];
    case "kedge": return [kedgeAnswer(world, v, o)];
    case "recover": return [recoverAnswer(world, v, o)];
    case "lay-back": return [layBackAnswer(world, v)];
    case "make-fast": return [makeFastAnswer(world, v, o)];
  }
}

function bendAnswer(world: World, v: Vessel, o: AnchorOrder): string {
  const ids = o.anchor ? [o.anchor] : BOWERS.filter((id) => tackleOf(v).some((a) => a.id === id));
  let most = 0;
  const begun: AnchorId[] = [];
  for (const id of ids) {
    const r = bendCable(world, v, id);
    if (r.ok) { begun.push(id); most = Math.max(most, r.seconds ?? 0); }
  }
  if (!begun.length) return `${LIEUTENANT}${o.anchor ? `${capital(anchorWords(o.anchor))}'s cable is` : "The cables are"} bent already, sir.`;
  const what = begun.length > 1 ? "The cables" : `${capital(anchorWords(begun[0]!))}'s cable`;
  return `${LIEUTENANT}Aye aye, sir. ${what} will be bent and ${begun.length > 1 ? "the anchors" : "the anchor"} cock-billed within ${minutesWords(most)}.`;
}

function notBent(v: Vessel): string {
  const bower = tackleOf(v).find((a) => BOWERS.includes(a.id));
  const s = bower?.work?.kind === "bend" ? undefined : BEND_S[bower?.id ?? "best-bower"];
  return `${LIEUTENANT}The cables are not bent, sir${s ? `: it wants ${minutesWords(s)} to bend them` : ": they are being bent now"}.`;
}

/** "Shift her berth": weighed, pulled farther from the bank by the sweeps, and let go again; or why not. */
function shiftAnswer(world: World): string {
  const r = shiftBerth(world);
  if (r.ok) return `${MASTER}Aye aye, sir. We'll weigh, pull her ${yardsSaid(r.yards)} down the channel, and let go again: a quarter of an hour, and the boats will find her there.`;
  switch (r.why) {
    case "not here": return `${MASTER}Where would you have her lie, sir? Weigh, give me a course, and tell me when to let go. (weigh anchor)`;
    case "aground": return `${MASTER}She's aground, sir: she can't be shifted till she floats.`;
    case "not anchored": return `${MASTER}She's not at anchor, sir. (let go the anchor)`;
    case "sweeps": return `${MASTER}I must have her head round before I can shift her, sir, or she'd go on to the bank stern first. (turn her head to ${compassWords(wayOut(world)!)})`;
    case "lies well": return `${MASTER}She lies well enough where she is, sir: there's room for her stern till the bar shuts.`;
    case "no room": return `${MASTER}There's no better berth for her in here, sir. I'd weigh, and take her out. (weigh anchor)`;
    case "no men": return `${LIEUTENANT}I have no men to spare for the capstan, sir.`;
  }
}

function comeToAnswer(world: World, v: Vessel, o: AnchorOrder): string {
  const depth = o.fathoms !== undefined ? o.fathoms * FATHOM : undefined;
  // Not bent, and nobody at it: they are bent first (T247; the master's own offer did so already, anchorToWait).
  if (!o.anchor && !tackleOf(v).some((a) => BOWERS.includes(a.id) && (a.bent || a.work?.kind === "bend"))) for (const id of BOWERS) bendCable(world, v, id);
  else if (o.anchor && BOWERS.includes(o.anchor)) bendCable(world, v, o.anchor);
  const r = comeTo(world, v, { ...(depth !== undefined ? { depth } : {}), ...(o.anchor ? { anchor: o.anchor } : {}) });
  if (!r.ok) return r.why === "not bent" ? notBent(v) : r.why === "already" ? `${MASTER}We are coming to now, sir.` : `${LIEUTENANT}She has no such anchor, sir.`;
  const a = tackleOf(v).find((x) => x.id === v.comingTo!.anchor)!;
  const spring = o.spring && rigSpring(world, v, a.id, 1).ok ? ", with a spring on the cable from the starboard quarter" : "";
  const bending = a.work?.kind === "bend" ? `, once the cables are bent: ${minutesWords(Math.max(0, a.work.until - world.t))}` : "";
  const up = broughtTo(v);
  if (up) return `${MASTER}Aye aye, sir. I'll ${up}, and let go as the way comes off her${spring}${bending}.${badGround(world, v)}`;
  return `${MASTER}Aye aye, sir. I'll bring her to ${o.fathoms !== undefined ? `in ${numberWords(o.fathoms)} fathoms` : "here"}${spring}${bending}.${badGround(world, v)}`;
}

/** Brought to by the helm alone (round-up.ts): what he does first, or null where it is done by backing her yards. */
function broughtTo(v: Vessel): string | null {
  const o = v.order;
  if (o?.spec.kind !== "round-up" || o.status !== "active") return null;
  return o.up?.down === undefined ? `stand on ${yardsWords(o.up?.on ?? 0)}, where there's room, and round her up` : "round her up";
}

/** "Moor her with her head out" (T273, moor.ts): all of it by the one order, and what he will do said in the order he will do it. */
function moorAnswer(world: World, v: Vessel, o: AnchorOrder): string[] {
  const heading = o.head === "out" ? wayOut(world) : o.head!, weighing = weighingNow(v);
  if (heading === null) return [`${MASTER}Which way would you have her head, sir? (moor her with her head to the north, or whatever point you like)`];
  const at = tackleOf(v).some((a) => a.where === "down" && !a.lead), head = compassWords(heading);
  if (v.ship.aground) return [`${MASTER}She's aground, sir: she must float before I can bring her to.`];
  if (!v.cls.sweeps) return [`${MASTER}She's no sweeps to turn her with, sir. I can bring her to an anchor with a spring on the cable, and heave on that to cast her head one way or the other. (anchor here with a spring)`];
  if (!at && !tackleOf(v).some((a) => BOWERS.includes(a.id) && (a.bent || a.work?.kind === "bend"))) for (const id of BOWERS) bendCable(world, v, id);
  const r = moorHer(world, heading, o.anchor);
  if (!r.ok) return [r.why === "not bent" ? notBent(v) : `${LIEUTENANT}She has no such anchor, sir.`];
  const sail = Object.values(v.ship.sails).some(isSet), a = v.comingTo && tackleOf(v).find((x) => x.id === v.comingTo!.anchor);
  if (at) return [`${MASTER}Aye aye, sir. ${weighing ? "I'll leave off weighing, and veer the cable again. " : ""}${sail ? "I'll have the sail off her, and " : "I'll have "}the sweeps out, and turn her head to ${head}.`];
  const bending = a?.work?.kind === "bend" ? `The cables are to be bent first, ${minutesWords(Math.max(0, a.work.until - world.t))}. ` : "";
  const on = broughtTo(v) ?? (v.order?.spec.kind === "heave-to" ? "heave her to" : "bring her to");
  return [`${MASTER}Aye aye, sir. ${bending}I'll ${on}, let go as the way comes off her, get the sail in, and turn her head to ${head} with the sweeps.${badGround(world, v)}`];
}

function letGoAnswer(world: World, v: Vessel, o: AnchorOrder): string {
  const a = chosen(v, o, ["cock-billed"]) ?? tackleOf(v).find((x) => BOWERS.includes(x.id));
  if (!a) return `${LIEUTENANT}She has no such anchor, sir.`;
  const r = letGoHere(world, v, a.id);
  if (!r.ok) {
    // Bent first, and then let go (T247): he was refused, and nobody bent them.
    if (r.why === "not bent") {
      const w = a.work?.kind === "bend" ? { seconds: a.work.until - world.t } : bendCable(world, v, a.id);
      const s = "seconds" in w ? w.seconds ?? 0 : 0;
      keepAim(world, { about: ANCHORS, want: "let-go", anchor: a.id, owner: "first-lieutenant" });
      return `${LIEUTENANT}Aye aye, sir: ${anchorWords(a.id)}'s cable to be bent first, ${minutesWords(s)}, and I'll let go as soon as it is.`;
    }
    if (r.why === "already down") return `${MASTER}${capital(anchorWords(a.id))} is down already, sir.`;
    if (r.why === "aground") return `${MASTER}She's aground, sir: let go where she lies, she'd strike on it.`;
    return `${LIEUTENANT}She has no such anchor, sir.`;
  }
  const sail = anchorEndsSailing(world, v) ? ` And I'll get the sail off her.` : "";
  return `${MASTER}Let go, sir. ${capital(anchorWords(a.id))} is down in ${fathomWords(r.depth)}: I'll veer to ${fathomWords(r.to)}.${sail}${badGround(world, v)}`;
}

/** The master's warning of foul ground where she lets go (A9b): rock holds poorly and chafes the cable. */
function badGround(world: World, v: Vessel): string {
  return rocky(bottomAt(world, hawseOf(v))) ? " The bottom's rock here, sir: she'll hold poorly, and it will chafe the cable." : "";
}

/** Why there is no cable to work at: never let go, coming up already, being brought to, or slipped (T247: only the first was ever said). */
function notAnchored(world: World, v: Vessel): string {
  const up = comingUp(world, v);
  if (up && up.stage !== "hove in") return `${MASTER}It's off the bottom, sir: ${anchorWords(up.id)} will be catted in ${minutesWords(up.seconds)}.`;
  if (v.comingTo) return `${MASTER}We're not at anchor yet, sir: I'm bringing her to now.`;
  return `${MASTER}We're not at anchor, sir${tackleOf(v).some((a) => a.where === "slipped") ? ": we've slipped" : ""}.`;
}

function veerAnswer(world: World, v: Vessel, o: AnchorOrder): string {
  const a = chosen(v, o, ["down"]);
  if (!a || a.where !== "down" || !a.at) return notAnchored(world, v);
  const depth = Math.max(0, depthAt(world, a.at));
  const to = o.fathoms !== undefined ? o.fathoms * FATHOM : o.scope === "long" ? LONG_SCOPE * depth : a.out + MORE_CABLE;
  veerTo(world, v, a.id, to);
  return `${MASTER}Veer to ${o.scope === "long" ? "the long service" : fathomWords(to)}, aye aye, sir.`;
}

function heaveInAnswer(world: World, v: Vessel, o: AnchorOrder): string {
  const a = chosen(v, o, ["down"]);
  if (!a || a.where !== "down" || !a.at) return notAnchored(world, v);
  const vertical = Math.max(0, depthAt(world, a.at)) + HAWSE_HEIGHT;
  const to = o.fathoms !== undefined ? o.fathoms * FATHOM : SHORT_STAY * vertical;
  const r = heaveTo(world, v, a.id, to);
  if (!r.ok) return `${LIEUTENANT}I have no men to spare for the capstan, sir.`;
  return `${LIEUTENANT}Man the capstan, aye aye, sir: heaving in to ${o.scope === "short" ? "a short stay" : fathomWords(to)}.`;
}

/** "How long would it take to weigh?": the anchors she rides to, and nothing done (T284). */
export function weighTakesAnswer(v: Vessel, world: World): string {
  const down = tackleOf(v).filter((x) => x.where === "down" && !x.lead);
  if (!down.length) return notAnchored(world, v).replace(/^[^:]+: /, "");
  return `About ${minutesWords(Math.max(...down.map((x) => freeIn(world, x))))}, sir, from the word to ${down.length > 1 ? "the anchors being" : `${anchorWords(down[0]!.id)} being`} off the bottom, and ${minutesWords(CAT_S)} more to cat it. She'll move as soon as it's off the bottom. (weigh anchor)`;
}

function weighAnswer(world: World, v: Vessel, o: AnchorOrder): string {
  // "Weigh anchor" with none named weighs every anchor she rides to (T90), as getting under way does (weighThen).
  const all = o.anchor ? [] : tackleOf(v).filter((x) => x.where === "down" && !x.lead);
  const a = chosen(v, o, ["down"]);
  const them = all.length > 1 ? all : a && a.where === "down" ? [a] : [];
  if (!them.length) return notAnchored(world, v);
  const sprung = them.some((x) => x.spring);
  const weighed = them.filter((x) => weigh(world, v, x.id).ok);
  if (!weighed.length) return `${LIEUTENANT}I have no men to spare for the capstan, sir.`;
  // With the hands at the guns and the sweeps there are fewer at the bars, and the cable comes in the slower ("about six minutes", and it was seventeen: T284).
  const part = Math.min(1, ...weighed.map((x) => (x.work?.kind === "heave" ? x.work.men / capstanMen(v) : 1))), secs = Math.max(...weighed.map((x) => freeIn(world, x))) / Math.max(0.1, part), minutes = minutesWords(secs);
  // A cable's length of the stream cable to come in by hand: with the tide running out, or a gun firing, he may not have so long, and nobody told him of the other way (T284).
  const slips = secs > LONG_WEIGHING ? ` If you can't wait for that, sir, I'll slip it, and we leave the anchor. (slip ${weighed.map((x) => anchorWords(x.id)).join(" and ")})` : "";
  return `${LIEUTENANT}Man the capstan, aye aye, sir: ${sprung ? "the spring cast off, " : ""}${weighed.map((x) => anchorWords(x.id)).join(" and ")} will be a-weigh in about ${minutes}, and catted ${minutesWords(CAT_S)} after.${part < SHORT_AT_BARS ? " I've not the hands for the bars that I'd like: the rest are at their other work." : ""}${slips}`;
}
/** With no more than this part of the capstan's men at it, he says so. */
const SHORT_AT_BARS = 0.7;
/** An anchor so long in coming (s), he says that it may be slipped. ESTIMATE. */
const LONG_WEIGHING = 1200;

/** What he says when his offer to turn her first is taken up, or not (T254, turn-first.ts), and the anchor weighed as it was answered. `then` words the orders that wait. */
export function turnFirstAnswer(world: World, asked: Inquiry, yes: boolean, then: (specs: OrderSpec[]) => string, weighFirst: (specs: OrderSpec[]) => string[]): string[] {
  const orders = asked.orders ?? [], first = orders[0], deck = first?.kind === "anchor" ? first.deck : null, rest = deck ? orders.slice(1) : orders;
  if (!yes) {
    if (!deck) return weighFirst(rest);
    const lines = anchorAnswer(world, deck);
    return rest.length && weighThen(world, ours(world), rest) ? [...lines, `${MASTER}Aye aye, sir: ${then(rest)}, as soon as the anchor's up.`] : lines;
  }
  const heading = asked.proposal.kind === "sweeps" ? asked.proposal.turn! : 0;
  const r = turnThenWeigh(world, heading, rest);
  if (!r.ok) return [`${MASTER}${r.master} We're at anchor yet. (weigh anchor, to weigh her as she lies)`];
  const after = rest.length ? `, then ${then(rest)}` : "";
  return [`${MASTER}${r.master} I'll heave the cable in short and bring her head round to ${courseWords(heading)}, and weigh as soon as she's round${after}.`, ...(r.lieutenant ? [`${LIEUTENANT}${r.lieutenant}`] : [])];
}

function slipAnswer(world: World, v: Vessel, o: AnchorOrder): string {
  const a = chosen(v, o, ["down"]);
  if (!a || a.where !== "down") return notAnchored(world, v);
  // With none named and two down, both: one gone would leave her held by the other (T247), as "weigh" takes up every one (T90).
  const both = o.anchor ? [a] : tackleOf(v).filter((x) => x.where === "down" && !x.lead && x.work?.kind !== "slip");
  const them = both.length ? both : [a], names = them.map((x) => anchorWords(x.id)).join(" and ");
  if (o.what === "cut") {
    for (const x of them) cut(world, v, x.id);
    return `${LIEUTENANT}Cut, sir. ${capital(names)} ${them.length > 1 ? "are gone, with their buoys" : "is gone, with its buoy"}.`;
  }
  if (them.length > 1) {
    for (const x of them) slip(world, v, x.id);
    return `${LIEUTENANT}Slip both cables, aye aye, sir: a buoy on the end of each, and she'll be free of them in a minute.`;
  }
  if (a.buoyed) {
    slip(world, v, a.id);
    return `${LIEUTENANT}Slip the cable, aye aye, sir: it's buoyed, and she'll be free of it directly.`;
  }
  slip(world, v, a.id);
  return `${LIEUTENANT}Slip the cable, aye aye, sir: a buoy on the end, and she'll be free of it in a minute.`;
}

/** "Lay her back on her cable" (T223): what he will do, or why not. */
function layBackAnswer(world: World, v: Vessel): string {
  const r = layBack(world, v);
  if (r.ok) {
    const sail = r.sail ? "I'll back the topsails and give her a little sternway" : "There's wind enough to take her back without sail";
    return `${MASTER}Aye aye, sir. ${sail}: the cable checked as it runs, so she comes to it without a jerk${r.sail ? ", and the sail in as the anchor bites" : ""}.`;
  }
  switch (r.why) {
    case "not anchored": return notAnchored(world, v);
    case "aground": return `${MASTER}She's aground, sir: she can't go back on it.`;
    case "bitten": return `${MASTER}The anchor's bitten already, sir, and she's back on her cable.`;
    case "already": return `${MASTER}I'm laying her back on it now, sir.`;
    case "coming to": return `${MASTER}I'm bringing her to now, sir, and I'll see her back on it.`;
    case "no wind": return `${MASTER}There's not wind enough to lay her back, sir. The cable may lie slack till there is: it does no harm.`;
  }
}

/** Held with less than this many times the depth out, an anchor is likely to drag (he says so). */
const LEAST_SCOPE = 3;

/** "Make fast the bower cable" (T223): no more veered; it is held at the bitts with what is out. */
function makeFastAnswer(world: World, v: Vessel, o: AnchorOrder): string {
  const a = (o.anchor ? tackleOf(v).find((x) => x.id === o.anchor && x.where === "down") : lyingTo(v));
  if (!a?.at) return tackleOf(v).some((x) => BOWERS.includes(x.id) && x.bent) ? `${MASTER}It's fast to the anchor already, sir, and ready to let go.` : notBent(v);
  if (a.work?.kind === "heave" || a.work?.kind === "slip") return `${LIEUTENANT}They're at work on it now, sir.`;
  const veering = a.work?.kind === "veer" || (v.layingBack && a.out < v.layingBack.to);
  if (a.work?.kind === "veer") delete a.work;
  if (v.layingBack) v.layingBack.to = a.out;
  const depth = Math.max(0, depthAt(world, a.at));
  const short = a.out < LEAST_SCOPE * depth ? ` That's short for ${fathomWords(depth)}: she may drag it.` : "";
  return `${MASTER}${veering ? "Aye aye, sir: the cable's fast" : "It's fast already, sir"}, with ${fathomWords(a.out)} out.${short}`;
}

/** "Buoy the cable" (T178 part 3): the cable she rides by, or of the anchor she is being brought to. */
function buoyAnswer(world: World, v: Vessel, o: AnchorOrder): string {
  const coming = v.comingTo && tackleOf(v).find((a) => a.id === v.comingTo!.anchor);
  const a = chosen(v, o, ["down"]) ?? coming;
  // Not at anchor yet (T193): the order is kept for the anchor to come (anchors.ts, stepAnchors).
  if (!a) {
    if (v.ship.aground || !tackleOf(v).some((x) => BOWERS.includes(x.id))) return notAnchored(world, v);
    v.buoyNext = true;
    return `${LIEUTENANT}Aye aye, sir: we'll buoy it when we let go.`;
  }
  delete v.buoyNext;
  const r = buoyCable(world, v, a.id);
  if (r.ok) return `${LIEUTENANT}Buoy the cable, aye aye, sir: a rope and a buoy on its end, within ${minutesWords(r.seconds!)}.`;
  return r.why === "already" ? `${LIEUTENANT}It's buoyed already, sir, and ready to slip.` : r.why === "in hand" ? `${LIEUTENANT}They're about it now, sir.` : notAnchored(world, v);
}

/**
 * Yes to the master's offer to anchor and wait (T178 part 3): the cables bent first if they are not, she is brought to
 * where she is, and the cable buoyed too where the first lieutenant said he would.
 */
export function anchorToWait(world: World, buoy: boolean): string[] {
  const v = ours(world);
  const unbent = !tackleOf(v).some((a) => BOWERS.includes(a.id) && (a.bent || a.work?.kind === "bend"));
  return [
    ...(unbent ? anchorAnswer(world, { kind: "anchor", what: "bend" }) : []),
    ...anchorAnswer(world, { kind: "anchor", what: "come-to" }),
    ...(buoy ? anchorAnswer(world, { kind: "anchor", what: "buoy" }) : []),
  ];
}

function springAnswer(world: World, v: Vessel, o: AnchorOrder): string {
  const a = chosen(v, o, ["down"]) ?? chosen(v, o, ["cock-billed"]);
  if (o.how === "rig" || !o.how) {
    if (!a) return notAnchored(world, v);
    const r = rigSpring(world, v, a.id, 1);
    if (!r.ok) return r.why === "already" ? `${LIEUTENANT}There's a spring on the cable already, sir.`
      : r.why === "too much sea" ? `${LIEUTENANT}Not in this sea, sir: a boat could not live alongside the cable to pass it.` : notAnchored(world, v);
    return r.seconds
      ? `${LIEUTENANT}Aye aye, sir: the boat will have a spring on ${anchorWords(a.id)}'s cable, from the starboard quarter, within ${r.seconds === 1200 ? "twenty minutes" : minutesWords(r.seconds)}.`
      : `${LIEUTENANT}Aye aye, sir: a spring is bent to ${anchorWords(a.id)} from the starboard quarter, to go down with it.`;
  }
  if (!a?.spring) return `${MASTER}There's no spring on the cable, sir.`;
  if (o.how === "heave") {
    const out = a.spring.out;
    const r = out === undefined ? { ok: false as const } : heaveSpring(world, v, a.id, out - 10 * FATHOM);
    return r.ok ? `${LIEUTENANT}Heave on the spring, aye aye, sir.` : `${MASTER}The spring is not yet on the cable, sir.`;
  }
  const t = world.ships.find((x) => x.id === o.target)?.ship ?? world.objects.find((x) => x.id === o.target);
  if (!t) return `${MASTER}I cannot see her from here, sir.`;
  const bearing = norm360((Maths.atan2(t.x - v.ship.x, t.y - v.ship.y) * 180) / Math.PI);
  const r = bearOn(world, v, a.id, bearing);
  if (r.ok) return `${MASTER}Aye aye, sir: I'll work the spring until the ${r.side} broadside bears.`;
  return r.why === "cannot bear"
    ? `${MASTER}With the spring on the starboard quarter she'll not bring a broadside to bear there, sir.`
    : `${MASTER}There's no spring on the cable, sir.`;
}

function kedgeAnswer(world: World, v: Vessel, o: AnchorOrder): string {
  const id = o.anchor ?? "kedge", a = tackleOf(v).find((x) => x.id === id);
  if (!a) return `${LIEUTENANT}She has no ${id === "stream" ? "stream anchor" : id}, sir.`;
  // Astern or ahead as said; else off the way she went on when aground, and ahead when warping.
  const astern = o.astern || (!o.ahead && !!v.ship.aground);
  const compass = o.windward ? world.wind.meanDir : o.toward;
  const bearing = compass ?? norm360(v.ship.heading + (astern ? 180 : 0)), way = compass === undefined ? (astern ? "astern" : "ahead") : setTowards(compass), where = { bearing, distance: CABLE, ...(compass === undefined ? {} : { way }) };
  const r = layOut(world, v, id, where);
  // The launch carries every anchor out (anchoring.md, Decided here 23); without one, the kedge goes in the cutter.
  const boat = id === "kedge" && !v.cls.boats?.some((b) => b.heavy && b.vessel) ? "the cutter" : "the launch";
  if (r.ok && aimAbout(world, ANCHORS)?.want === "lay-out") dropAim(world, ANCHORS);
  if (r.ok) return `${LIEUTENANT}Aye aye, sir: ${boat} will have ${anchorWords(id)} laid out a cable's length ${way} in about ${minutesWords(r.seconds ?? 0)}.`;
  switch (r.why) {
    case "not bent": {
      const b = bendAndLayOut(world, v, id, where);
      const rope = id === "stream" || id === "kedge" ? "hawser" : "cable";
      if (b.ok) return `${LIEUTENANT}Aye aye, sir: its ${rope} bent first, ${minutesWords(b.seconds ?? 0)}; then ${boat} will carry ${anchorWords(id)} out a cable's length ${way}.`;
      return kedgeRefused(world, id, b.why);
    }
    // It only waits for the launch: kept, and done when she is free (seeing-done.ts), without being ordered again.
    case "boat away": case "boat astern": case "boats busy":
      keepAim(world, { about: ANCHORS, want: "lay-out", anchor: id, where: { ...where, way }, owner: "first-lieutenant", ...(v.ship.aground ? { hauls: true as const } : {}) });
      return `${LIEUTENANT}${r.why === "boat away" ? `The launch is away, sir: I'll have ${anchorWords(id)} carried out as soon as she's back.`
        : r.why === "boat astern" ? `The launch is in tow astern, sir: I'll have her hauled up, and ${anchorWords(id)} carried out in her.`
          : `The hands are at the other boats, sir: the launch goes in after them, and I'll have ${anchorWords(id)} carried out in her.`}`;
    default: return kedgeRefused(world, id, r.why);
  }
}

function kedgeRefused(world: World, id: AnchorId, why: string): string {
  const a = ours(world).anchors?.find((x) => x.id === id);
  switch (why) {
    case "too much sea": return `${LIEUTENANT}Not in this sea, sir: the launch cannot carry ${anchorWords(id)} out in it.`;
    case "no boat": return `${LIEUTENANT}We've no launch to carry it out, sir.`;
    case "too far": return `${LIEUTENANT}Its hawser will not reach so far, sir.`;
    // Cut away or slipped it is in no use at all (T284).
    case "not ready": return a?.where === "lost" ? `${LIEUTENANT}${capital(anchorWords(id))} is gone, sir.`
      : a?.where === "slipped" ? `${LIEUTENANT}${capital(anchorWords(id))} is on the ground where we left it, sir${a.buoy ? ", with its buoy watching: it must be got back first. (recover the anchor)" : ", with nothing to find it by"}.`
      : `${LIEUTENANT}${capital(anchorWords(id))} is in use, sir.`;
    default: return `${LIEUTENANT}She has no such anchor, sir.`;
  }
}

function recoverAnswer(world: World, v: Vessel, o: AnchorOrder): string {
  const a = chosen(v, o, ["slipped"]);
  if (!a || a.where !== "slipped") return `${LIEUTENANT}We have no anchor slipped, sir.`;
  const r = recover(world, v, a.id);
  if (r.ok) return `${LIEUTENANT}Aye aye, sir: the boat will have the cable's end aboard in about ${minutesWords(r.seconds ?? 0)}, and we'll weigh it.`;
  return r.why === "too far" ? `${LIEUTENANT}The buoy is more than two cables off, sir: bring her nearer first.`
    : r.why === "too much way" ? `${LIEUTENANT}Not with this way on her, sir.` : `${LIEUTENANT}We have no anchor slipped, sir.`;
}
