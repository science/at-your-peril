/**
 * The hand lead (docs/design/the-coast.md, section 4; CS6; the research note's section 4, after
 * Falconer): a leadsman in the main chains heaves the lead and sings out the depth in the period's words,
 * to the quarter fathom, with the bottom brought up on the arming. A clean lead is rock. The line is
 * twenty fathoms; deeper than that he finds no bottom.
 *
 * ESTIMATES, since no source read gives them (research note, "How fast, and how often"): a cast every 45
 * seconds from one leadsman, twice as often with a man in each chains; no bottom to be had above six
 * knots through the water; his reading the truth plus a few tenths of a fathom.
 *
 * The master puts a man in the chains of himself in pilot water (inside ten fathoms on the chart, where
 * she lies) and says so; he takes him out again past twenty. The captain may keep the lead going or have
 * it stopped at any time, and once stopped by him the master does not put a man back until she has been
 * in deep water (Decided here, question 7).
 */
import * as Maths from "../core/maths.ts";
import { numberWords } from "../core/words.ts";
import { CABLE, toKnots } from "../core/units.ts";
import { bottomAt, chartSays, depthAt, tideHeight, type Bottom } from "../coast/coast.ts";
import { Rng } from "../core/rng.ts";
import { doubtOf, reckonedOf } from "./dead-reckoning.ts";
import { reachTo } from "./chart.ts";
import { draughtOf } from "./lighten.ts";
import { noteCast } from "./chart-notes.ts";
import { placeTarget } from "./level-orders.ts";
import { ours, seedFor, type GameEvent, type Vessel, type World } from "./world.ts";

/** A fathom (m). */
export const FATHOM = 1.8288;
/** The hand-lead line (fathoms). */
export const LINE_FATHOMS = 20;
/** One leadsman's cast (s, ESTIMATE). */
const CAST_S = 45;
/** Getting into the chains and the first cast (s, ESTIMATE). */
const FIRST_CAST_S = 15;
/** Above this speed through the water the line cannot be got up and down (kn, ESTIMATE). */
export const LEAD_KN = 6;
/** The leadsman's error, one standard deviation (fathoms, ESTIMATE). */
const ERROR_FM = 0.15;
/** Pilot water: the master puts a man in the chains inside this charted depth, and takes him out past the line's (fathoms). */
export const PILOT_FM = 10;
/** The marks on the hand-lead line (Falconer); the depths between are "by the dip". */
const MARKS = new Set([2, 3, 5, 7, 10, 13, 15, 17]);

/** The lead and who keeps it: one man in the chains or one in each, kept going or for a single cast. */
export interface Leadsmen {
  on: boolean;
  /** Who put him there: the captain by order, or the master in pilot water. */
  by: "captain" | "master";
  chains: 1 | 2;
  /** A single cast, then he comes out of the chains; `stopped`, the captain had stopped the lead before he asked for it. */
  once?: { stopped: boolean };
  /** Game time of the next cast (s). */
  next: number;
  /** The bottom last named from the arming; named again when it changes. */
  bottom?: Bottom;
  /** He has said he cannot get bottom at this speed, and not had bottom since. */
  tooFast?: boolean;
  /** The last cast he called aloud: when, and the depth called (null, no bottom). */
  called?: { t: number; fathoms: number | null };
}

/** With no way on her, he calls again after this long (s) though the water is the same (T91, fault 21). */
const STILL_CALL_S = 300;
/** With way on her in pilot water, a cast that is the last called over again, to the quarter fathom, is not called for so long (s). ESTIMATE. */
const SAME_CALL_S = 120;
/** No bottom again, the leadsman calls it no oftener than this (s). */
const NO_BOTTOM_AGAIN_S = 1800;
/** Under this through the water (knots) she has no way on her, for his calls. */
const NO_WAY_KN = 0.5;

/** A cast of the lead as the master keeps it: when and where, and the depth called (null, no bottom). */
/** A cast: where she truly was (x, y), and for our own ship where the master reckoned she was, as he pencils it. */
export interface Cast {
  t: number; x: number; y: number; fathoms: number | null; reckoned?: { x: number; y: number }; bottom?: Bottom;
  /** Written onto the captain's chart (chart-notes.ts, T103): no longer pencilled. */
  noted?: true;
}

/** Casts kept, the oldest dropped past this. */
const CASTS_KEPT = 400;

/** Keep a cast, for the master's belief of the depth (pilotage.ts). */
export function keepCast(v: Vessel, cast: Cast): void {
  const casts = (v.casts ??= []);
  casts.push(cast);
  if (casts.length > CASTS_KEPT) casts.splice(0, casts.length - CASTS_KEPT);
}

/** The last cast as the master has it: when, the depth called (null, no bottom), and the bottom brought up. */
export interface Sounded { t: number; fathoms: number | null; bottom?: Bottom }

/** Two soundings less than a whole fathom apart (fathoms; null, no bottom): no change worth calling, still or deep. */
export function withinAFathom(a: number | null, b: number | null): boolean {
  return a === null || b === null ? a === b : Math.abs(a - b) < 1;
}

/** A sounding as the leadsman calls it: the depth to the nearest quarter, null for no bottom. */
export function leadCall(fathoms: number | null): string {
  if (fathoms === null) return "No bottom with this line!";
  const q = Math.round(fathoms * 4) / 4, whole = Math.floor(q), part = q - whole;
  // Under a fathom, as she lies aground: he has no whole one to call.
  if (whole === 0 && part !== 0.75) return part === 0.5 ? "Half a fathom!" : part === 0.25 ? "A quarter of a fathom!" : "No water, sir!";
  if (part === 0.75) return `A quarter less ${numberWords(whole + 1)}!`;
  if (part === 0.5) return `And a half ${numberWords(whole)}!`;
  if (part === 0.25) return `And a quarter ${numberWords(whole)}!`;
  return MARKS.has(whole) ? `By the mark ${numberWords(whole)}!` : `By the dip ${numberWords(whole)}!`;
}

/** Under this much water below her keel (feet), it is told in feet with each cast: two fathoms. ESTIMATE. */
const TIGHT_FT = 12;
const FOOT = 0.3048;

/** The water under her keel by a cast (whole feet, none below nothing), when it is little enough to speak of; null when there is plenty (T249; the user, 2026-12-27). */
export function feetUnder(fathoms: number, draught: number): number | null {
  const ft = Math.max(0, Math.round((fathoms * FATHOM - draught) / FOOT));
  return ft < TIGHT_FT ? ft : null;
}

/** It as it is sung out after the depth: the lead is in fathoms and her draught in feet, and a captain wants the difference. */
export function underKeelWords(ft: number): string {
  return ft <= 0 ? "No water to spare under the keel, sir!" : `Only ${ft === 1 ? "one foot" : `${numberWords(ft)} feet`} of water under the keel, sir.`;
}

/** What the arming brings up, as he says it. The kind the survey has no record of is taken for sand. */
export function armingWords(bottom: Bottom): string {
  switch (bottom) {
    case "rock": return "The lead comes up clean, sir: rock.";
    case "mud": return "Soft mud on the arming, sir.";
    case "shell": return "Sand and shell on the arming, sir.";
    case "gravel": return "Gravel on the arming, sir.";
    case "sand": case "unknown": return "Sand on the arming, sir.";
    case "fine sand": return "Fine sand on the arming, sir.";
    case "coarse sand": return "Coarse sand on the arming, sir.";
    case "stones": return "Small stones on the arming, sir.";
    case "weed": return "The lead comes up with weed on it, sir: rock under it.";
  }
}

/** Keep the lead going: a man in the chains, or one in each. */
export function keepLead(world: World, v: Vessel, how: { by: "captain" | "master"; chains?: 1 | 2 }): void {
  const was = v.lead?.on ? v.lead : undefined;
  v.lead = { on: true, by: how.by, chains: how.chains ?? was?.chains ?? 1, next: was && !was.once ? was.next : world.t + FIRST_CAST_S };
}

/** One cast of the lead, then out of the chains; a lead already going stays going. */
export function castLead(world: World, v: Vessel): void {
  if (v.lead?.on) return;
  v.lead = { on: true, by: "captain", chains: 1, once: { stopped: !!v.lead }, next: world.t + FIRST_CAST_S };
}

/** The captain has the lead stopped: the master leaves it so until she has been in deep water. */
export function stopLead(world: World, v: Vessel): void {
  v.lead = { on: false, by: "captain", chains: 1, next: world.t };
}

/** The lead each step: the master's putting a man in the chains, and each cast as it falls due. */
export function stepLead(world: World, v: Vessel, master: boolean): GameEvent[] {
  const events: GameEvent[] = [];
  if (master && world.coast) events.push(...masterLead(world, v));
  const lead = v.lead;
  if (!lead?.on || world.t < lead.next) return events;
  lead.next = world.t + CAST_S / lead.chains;
  if (lead.once) {
    if (lead.once.stopped) stopLead(world, v);
    else delete v.lead;
  }
  const kn = toKnots(Maths.hypot(v.ship.u, v.ship.v));
  if (kn > LEAD_KN) {
    if (!lead.tooFast) events.push({ t: world.t, type: "LeadTooFast", significance: 1, data: { kn } });
    lead.tooFast = true;
    return events;
  }
  lead.tooFast = false;
  const at = { x: v.ship.x, y: v.ship.y };
  const truth = depthAt(world, at) / FATHOM;
  // His own dice for each cast, drawn from the world's state without moving it, so the lead changes no other chance.
  const read = truth + ERROR_FM * new Rng(seedFor(world.rng, `${v.id}:lead:${world.t}`)).normal();
  const fathoms = read > LINE_FATHOMS ? null : Math.max(0, Math.round(read * 4) / 4);
  const data: Record<string, unknown> = { fathoms, x: at.x, y: at.y };
  const under = fathoms === null ? null : feetUnder(fathoms, draughtOf(v));
  if (under !== null && fathoms !== 0) data.under = under; // with no water at all there is nothing to say of what is under her
  let newBottom = false;
  if (fathoms !== null) {
    const bottom = bottomAt(world, at);
    if (bottom !== lead.bottom) { data.bottom = bottom; newBottom = true; }
    lead.bottom = bottom;
  }
  // With no way on her (riding, aground, hove to or lying still), or in ten fathoms and more, he calls when it has
  // changed by a mark or a deep, when the bottom changes, or every five minutes. Every cast is kept all the same.
  const still = !!v.crew.moored || !!v.ship.aground || v.crew.manoeuvre?.kind === "heave-to" || kn < NO_WAY_KN;
  // Under way outside pilot water the same: every cast in seventeen fathoms buried the officers' words at the chart
  // (the raid by night, 2026-12-18). Inside ten fathoms every cast is called, but one that is the last over again.
  const quiet = still || (fathoms !== null && fathoms >= PILOT_FM);
  // A change is a whole fathom from the depth last called, not a new whole number: hove to in eight fathoms the lead
  // swung between "the dip eight" and "a quarter less eight", and each crossing of the line was called (the raid by night).
  const last = lead.called;
  // Aground the tide is all that changes it, and he does not call the same thing again for the time that has gone: "No water, sir!" was
  // called every half hour through a night on the sand (T284). Water where there was none is a change: a fathom of it, and not the wash of the sea over the bank, which had him calling for half an hour more.
  const dried = !!last && (last.fathoms === 0 ? fathoms === null || fathoms >= 1 : fathoms === 0);
  const same = !!last && withinAFathom(last.fathoms, fathoms) && !newBottom && (v.ship.aground ? !dried : world.t - last.t < STILL_CALL_S);
  // No bottom again he calls only after half an hour: once bottom is found and lost, he calls it afresh (the landing at
  // the chart, found in play; every five minutes was still a dozen calls an hour, ce's play of 2026-12-18).
  const deepAgain = fathoms === null && !!last && last.fathoms === null && world.t - last.t < NO_BOTTOM_AGAIN_S;
  const over = !!last && last.fathoms === fathoms && !newBottom && world.t - last.t < SAME_CALL_S;
  if (!(quiet && same) && !over && !deepAgain) {
    events.push({ t: world.t, type: "Sounding", significance: 1, data });
    lead.called = { t: world.t, fathoms };
  }
  v.sounded = { t: world.t, fathoms, ...(fathoms !== null ? { bottom: lead.bottom! } : {}) };
  const reckoned = v === ours(world) ? reckonedOf(world) : null;
  const cast: Cast = { t: world.t, x: at.x, y: at.y, fathoms, ...(fathoms !== null ? { bottom: lead.bottom! } : {}), ...(reckoned ? { reckoned } : {}) };
  keepCast(v, cast);
  if (reckoned) { reachTo(world, reckoned); noteCast(world, cast, LINE_FATHOMS); }
  return events;
}

/** The master's own lead: a man in the chains in pilot water, out of them past the line's reach. */
function masterLead(world: World, v: Vessel): GameEvent[] {
  const charted = leastWithinDoubt(world, v) / FATHOM;
  const lead = v.lead;
  // Riding to an anchor his man comes out of the chains: the hand at the lead over the side is the anchor watch's,
  // feeling for her dragging (T75's riding answer), and calls nothing. The captain's own leadsman stays till stopped.
  if (v.crew.moored) {
    if (lead?.by === "master") delete v.lead;
    return [];
  }
  if (charted > LINE_FATHOMS) {
    // Deep water: his own man comes out of the chains, and the captain's stopping the lead lapses.
    if (lead && (lead.by === "master" || !lead.on)) delete v.lead;
    return [];
  }
  if (lead || (charted >= PILOT_FM && !nearingPlace(world, v))) return [];
  keepLead(world, v, { by: "master" });
  return [{ t: world.t, type: "LeadGoing", significance: 1, data: {} }];
}

/** Standing in to a place in the level's orders, he has a man in the chains this far from it (m, ESTIMATE: two minutes at six knots). */
const NEARING_PLACE = 6 * CABLE;

/**
 * Making for a place in the level's orders and within NEARING_PLACE of it: he wants the depth there when she arrives
 * (an anchorage lies just inside ten fathoms, and the recalibrated sloop, T141, came to it before her first cast).
 */
function nearingPlace(world: World, v: Vessel): boolean {
  const o = v.order;
  if (v !== ours(world) || o?.status !== "active" || o.spec.kind !== "make-for") return false;
  const p = placeTarget(world, o.spec.target);
  return !!p && Maths.hypot(v.ship.x - p.x, v.ship.y - p.y) <= NEARING_PLACE;
}

/** How often the master looks at the chart about where he reckons her for the lead (s). */
const LEAD_LOOK_S = 30;

/**
 * The least water the chart gives where she may be (J7 4): for our ship, at where he reckons her and on rings at half
 * his doubt and at his doubt, sixteen bearings each, looked at every LEAD_LOOK_S; for any other, where she is. A master
 * two miles unsure of her place puts a man in the chains when pilot water lies anywhere within those two miles.
 */
function leastWithinDoubt(world: World, v: Vessel): number {
  if (v !== world.ships[0] || !world.reckoned) return chartSays(world, v.ship);
  const look = v.leadLook;
  if (look && world.t - look.t < LEAD_LOOK_S) return look.least;
  const at = reckonedOf(world), doubt = doubtOf(world);
  let least = chartSays(world, at);
  for (const r of doubt > 0 ? [doubt / 2, doubt] : []) {
    for (let k = 0; k < 16; k++) {
      const a = (k * Math.PI) / 8;
      least = Math.min(least, chartSays(world, { x: at.x + Maths.sin(a) * r, y: at.y + Maths.cos(a) * r }));
    }
  }
  v.leadLook = { t: world.t, least };
  return least;
}

/** A depth in fathoms as the master says it, to the quarter: "Four fathoms and a half", "A quarter less five fathoms". */
export function fathomWords(fathoms: number): string {
  const q = Math.round(fathoms * 4) / 4, whole = Math.floor(q), part = q - whole;
  const cap = (w: string): string => w.charAt(0).toUpperCase() + w.slice(1);
  // Under a fathom (T87: not "a quarter less one fathoms").
  if (whole === 0) return part === 0.75 ? "Three quarters of a fathom" : part === 0.5 ? "Half a fathom" : "A quarter of a fathom";
  if (part === 0.75) return `A quarter less ${numberWords(whole + 1)} fathoms`;
  const base = `${cap(numberWords(whole))} fathom${whole === 1 ? "" : "s"}`;
  return part === 0.5 ? `${base} and a half` : part === 0.25 ? `${base} and a quarter` : base;
}

/** He judges the tide rising or falling by its height ten minutes on; less change than SLACK (m) and he says nothing of it. */
const TIDE_LOOK = 600, SLACK = 0.05;

/** A cast older than this is not the water she is in now (s). */
const FRESH_S = 180;

/** The captain's order about the lead, carried out, and the master's answer. */
export function leadOrder(world: World, v: Vessel, what: "keep" | "both" | "cast" | "stop"): string {
  const lead = v.lead?.on && !v.lead.once ? v.lead : undefined;
  if (what === "stop") {
    if (!v.lead?.on) return "There's no man in the chains, sir.";
    stopLead(world, v);
    return "Aye aye, sir: the leadsman out of the chains.";
  }
  if (what === "cast") {
    if (v.lead?.on) return "The lead's going, sir: you'll have the next cast directly.";
    castLead(world, v);
    return "Aye aye, sir: a cast of the lead.";
  }
  const chains = what === "both" ? 2 : 1;
  if (lead && lead.chains === chains) {
    lead.by = "captain";
    return chains === 2 ? "There's a man in each chains, sir." : "The lead's going, sir.";
  }
  keepLead(world, v, { by: "captain", chains });
  return chains === 2 ? "Aye aye, sir: a man in each chains." : "Aye aye, sir: a man in the chains.";
}

/** "What water have we?": the last cast if it is fresh, else one got. */
/** A length in feet and inches (m): "ten feet ten inches". */
export function feetAndInches(m: number): string {
  const inches = Math.round(m / 0.0254), ft = Math.floor(inches / 12), inch = inches % 12;
  return `${numberWords(ft)} feet${inch ? ` ${numberWords(inch)} inch${inch === 1 ? "" : "es"}` : ""}`;
}

/** A depth called in fathoms set beside what she draws (m): "fifteen feet, and she draws ten feet ten inches: about four feet under her". `sir` where he says it unasked. */
export function besideDraught(fathoms: number, draught: number, sir = ""): string {
  const half = Math.round(fathoms * 12) / 2, whole = Math.floor(half), feet = `${numberWords(whole)} feet${half > whole ? " and a half" : ""}`, under = Math.round((fathoms * FATHOM - draught) / FOOT);
  return `${feet}${sir}, and she draws ${feetAndInches(draught)}: ${under <= 0 ? "nothing to spare under her" : `about ${under === 1 ? "a foot" : `${numberWords(under)} feet`} under her`}`;
}

/** Asked the depth, he sets it beside her draught when there is less than this under her (fathoms). ESTIMATE. */
const SAY_DRAUGHT = 2;
/** What is under her keel said in feet up to this (fathoms), and in fathoms past it. ESTIMATE. */
const IN_FEET = 6;
/** What she has under her keel, always: asked "how much under our keel?" he gave the bare depth (the user's UAT, 2026-12-28). In little water it is worked out for him, beside her draught. */
function andDraught(v: Vessel, fathoms: number): string {
  const under = fathoms - draughtOf(v) / FATHOM;
  if (under < SAY_DRAUGHT) return ` That's ${besideDraught(fathoms, draughtOf(v))}.`;
  return ` That's about ${under <= IN_FEET ? `${numberWords(Math.round(under * 6))} feet` : `${numberWords(Math.round(under))} fathoms`} under her keel.`;
}

export function depthAnswer(world: World, v: Vessel): string {
  const last = v.sounded;
  const at = { x: v.ship.x, y: v.ship.y }, rate = tideHeight(world, world.t + TIDE_LOOK, at) - tideHeight(world, world.t, at);
  const tide = Math.abs(rate) < SLACK ? "" : `, and the tide ${rate > 0 ? "rising" : "falling"}`;
  // At anchor no lead is going (no way on her): the master has the depth by a hand lead at the hawse, at once (T90).
  if (v.crew.moored) {
    const bottom = bottomAt(world, at);
    const fathoms = Math.max(0, Math.round((depthAt(world, at) / FATHOM) * 4) / 4);
    return `${fathomWords(fathoms)} where she lies, sir${bottom === "unknown" ? "" : `, ${bottom}`}${tide}.${andDraught(v, fathoms)}`;
  }
  if (!last || world.t - last.t > FRESH_S) {
    castLead(world, v);
    return v.lead?.on && !v.lead.once ? "We've had no cast this while, sir: the next is coming." : "We've had no cast this while, sir: I'll have one got.";
  }
  return `${last.fathoms === null ? "No bottom with the hand line" : fathomWords(last.fathoms)} at the last cast, sir${tide}.${last.fathoms === null ? "" : andDraught(v, last.fathoms)}`;
}
