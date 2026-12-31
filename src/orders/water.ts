/**
 * Water in the hull (docs/design/real-damage.md, step 4; the figures from docs/references/damage-reports.md):
 * - a ball through her below or near the waterline leaves a hole of its own diameter, at its height on
 *   her side;
 * - water comes in through it by its depth under the water, as through an orifice (Q = 0.6·A·√(2gh)),
 *   halved because the oak's fibres close back over a shot hole; heeled toward it the hole lies deeper,
 *   heeled away a hole near the waterline comes out of the water;
 * - the carpenter finds each hole on his rounds and plugs it, unless it lies where he cannot come at it;
 *   plugged, it lets in a tenth;
 * - the water's weight is the ship's (`ShipState.water`, read by the sailing step): she is heavier, slower
 *   and slower on her helm;
 * - the carpenter's mate sounds the well every ten minutes in action, and the carpenter reports it in feet
 *   and inches; a dry hull reads fifteen inches;
 * - with six feet in the hold a vessel is disabled (a beaten enemy: the user's "disabled counts as beaten,
 *   and nothing need sink").
 * The pumps are step 4b.
 */
import * as Maths from "../core/maths.ts";
import { numberWords } from "../core/words.ts";
import { Rng } from "../core/rng.ts";
import { standsUp } from "../ballistics/strike.ts";
import type { GunSide } from "../ship/guns.ts";
import type { ShipClass } from "../ship/types.ts";
import { seedFor, type GameEvent, type Vessel, type World } from "./world.ts";
import type { Ruling, Rulings } from "./rulings.ts";
import { atQuarters } from "./quarters.ts";
import { drawIdlers, drawInOrder, drawParty, gunsLeftWords, madeUpOf, pairsLeftWords, partyMen, partyOf, planGuns, releaseParty, type Drawn } from "./parties.ts";

/** Found by the carpenter on his rounds of the wings: shot holes, a wounded mast (s; 2 to 5 minutes a hole, ESTIMATE: damage-reports.md, section 2). */
export const CARPENTER_S = 180;
/** Once found, a reachable hole is plugged in this (s; ESTIMATE). */
export const PLUG_S = 120;
/** The share of holes the carpenter cannot come at in action: behind stores, low in the hold (ESTIMATE: 20 to 30 per cent). */
const UNREACHABLE = 0.25;
/** The share of its flow a hole lets in once plugged (ESTIMATE). */
const PLUGGED = 0.1;
/** The share of its flow a hole the carpenter cannot reach lets in once a sail is fothered over it (ESTIMATE; repairs.ts). */
export const FOTHERED = 0.25;
/** The oak's fibres close back over a shot hole: half the open orifice's flow (damage-reports.md, section 5). */
const FIBRES = 0.5;
/** The well sounded this often in action (s; 10 to 15 minutes, ESTIMATE). */
export const SOUND_S = 600;
/** A steady well with every hole plugged is told only this often (s). */
const STEADY_TOLD = 1800;
/** Gaining by more than this between soundings (feet; three inches, ESTIMATE), the carpenter wants men at the pumps. */
export const GAINING = 0.25;
/** What the well reads dry (feet: fifteen inches, the routine limit; Masefield). */
export const DRY_FEET = 1.25;
/** With this much in the hold she is disabled (feet; the Peacock had six when she went down). */
export const DISABLED_FEET = 6;
/** A ball this near the waterline (m above it) leaves a hole that is under when she heels toward it. */
export const NEAR_WATER = 0.5;
const G = 9.81, SEA = 1025;

export interface Hole {
  /** Its height above the waterline (m; negative below), her side, and its diameter (m). */
  z: number;
  side: GunSide;
  d: number;
  at: number;
  /** When it was plugged, if it has been; whether the carpenter cannot come at it. */
  plugged?: number;
  unreachable?: boolean;
  /** When a sail was fothered over it, if it could not be reached (repairs.ts). */
  fothered?: number;
}

/** Tons an hour through a hole of diameter `d` (m) at `depth` (m) under the water. */
export function inflowTph(d: number, depth: number): number {
  if (depth <= 0) return 0;
  const area = Math.PI * (d / 2) ** 2;
  return 0.6 * area * Math.sqrt(2 * G * depth) * FIBRES * SEA * 3600 / 1000;
}

/** How deep a hole lies under the water (m; negative, above it) with her heeled `heel` degrees (+ to starboard). */
export function holeDepth(h: Pick<Hole, "z" | "side">, heel: number, beam: number): number {
  const toward = h.side === "starboard" ? heel : -heel;
  return -h.z + (beam / 2) * Maths.sin((toward * Math.PI) / 180);
}

/** Tons of water for a foot's depth in her hold: half her waterplane, a foot deep (ESTIMATE). */
export function tonsPerFoot(cls: ShipClass): number {
  return 0.75 * cls.hull.lwl * cls.hull.beam * 0.3048 * (SEA / 1000) * 0.5;
}

/** What the well reads (feet). */
export const wellFeet = (v: Vessel): number => DRY_FEET + (v.ship.water ?? 0) / 1000 / tonsPerFoot(v.cls);

const word = (n: number) => (n === 0 ? "no" : numberWords(n));

/** "three feet six inches": the well's depth in words. */
export function wellDepth(feet: number): string {
  const inches = Math.round(feet * 12), ft = Math.floor(inches / 12), inch = inches % 12;
  return `${word(ft)} ${ft === 1 ? "foot" : "feet"}${inch ? ` ${word(inch)} ${inch === 1 ? "inch" : "inches"}` : ""}`;
}

/**
 * How the well goes between two soundings, by the inches the carpenter reads (ticket T30: an inch a sounding was
 * "holding steady" as it rose): two or more, gaining; one, rising slowly; none, holding steady; less, falling.
 */
export function wellTrend(before: number, now: number): string {
  const d = Math.round(now * 12) - Math.round(before * 12);
  return d >= 2 ? "gaining" : d === 1 ? "rising slowly" : d === 0 ? "holding steady" : "falling";
}

/** The carpenter's report of the well: "Three feet six inches in the well, sir, and gaining." */
export function wellWords(before: number, now: number): string {
  const depth = wellDepth(now);
  const trend = wellTrend(before, now);
  return `${depth.charAt(0).toUpperCase()}${depth.slice(1)} in the well, sir, and ${trend}.`;
}

/** The holes these rulings made in her, kept on her rulings; whether each can be reached drawn by the carpenter's own dice. */
export function noteHoles(world: World, v: Vessel, r: Rulings, rulings: readonly Ruling[]): Hole[] {
  const made: Hole[] = [];
  for (const x of rulings) {
    if (!x.hole) continue;
    const dice = ((world.casualtyDice ??= {})[`${v.id}:carpenter`] ??= new Rng(seedFor(world.rng, `${v.id}:carpenter`)));
    const h: Hole = { ...x.hole, at: world.t, ...(dice.next() < UNREACHABLE ? { unreachable: true } : {}) };
    (r.holes ??= []).push(h);
    made.push(h);
  }
  return made;
}

/** One step of the water in her: the holes' flow, the carpenter's plugs, and the well sounded; what is told. */
export function stepWater(world: World, v: Vessel, dt: number): GameEvent[] {
  const r = v.rulings;
  if (!r?.holes?.length) return [];
  let tph = 0;
  // On the ground the sea has fallen from about her, and a hole lies so much the less under it, or in the air.
  const up = standsUp(v.ship);
  for (const h of r.holes) {
    if (h.plugged === undefined && !h.unreachable && world.t >= h.at + CARPENTER_S + PLUG_S - 1e-9) h.plugged = world.t;
    tph += inflowTph(h.d, holeDepth(h, v.ship.heel, v.cls.hull.beam) - up) * (h.plugged !== undefined ? PLUGGED : h.fothered !== undefined ? FOTHERED : 1);
  }
  // The pumps take it out again, as far as a dry well.
  tph -= pumpingTph(v.cls, menAtPumps(v));
  v.ship.water = Math.max(0, (v.ship.water ?? 0) + (tph * 1000 / 3600) * dt);
  // Fast on the ground she sinks no further: the water in her stands no higher than the sea outside.
  if (v.ship.aground) v.ship.water = Math.min(v.ship.water, Math.max(0, (v.cls.hull.draught - up) / 0.3048 - DRY_FEET) * tonsPerFoot(v.cls) * 1000);
  // The well, sounded every SOUND_S from the first hole.
  const due = (r.sounded?.t ?? r.holes[0]!.at) + SOUND_S;
  if (world.t + 1e-9 < due) return [];
  const before = r.sounded?.feet ?? DRY_FEET, now = wellFeet(v);
  const gain = now - before, rising = gain > GAINING ? (r.sounded?.rising ?? 0) + 1 : 0;
  // Steady, and every hole plugged: he keeps it to himself but at the half hour (playtest 2026-12-11).
  const quiet = Math.abs(gain) <= 1 / 12 && r.holes.every((h) => h.plugged !== undefined) && world.t < (r.sounded?.toldAt ?? -Infinity) + STEADY_TOLD;
  r.sounded = { t: world.t, feet: now, gain, rising, toldAt: quiet ? r.sounded?.toldAt : world.t };
  if (quiet) return [];
  return [{ t: world.t, type: "DamageReported", significance: now > before + 1 / 12 ? 2 : 1, data: { on: v.id, name: v.ship.name, by: "carpenter", items: [{ what: "well", before, feet: now }] } }];
}

/**
 * "Sound the well": the carpenter's mate sounds it now, and the carpenter says what it reads against his
 * last sounding. Speaker first, as the session prints it.
 */
export function wellAnswer(world: World, v: Vessel = world.ships[0]!): string[] {
  const now = wellFeet(v);
  const r = v.rulings;
  if (!r?.holes?.length && !v.ship.water) return ["Carpenter: Fifteen inches in the well, sir: as dry as she ever is."];
  const before = r?.sounded?.feet ?? DRY_FEET;
  if (r) r.sounded = { t: world.t, feet: now };
  return [`Carpenter: ${wellWords(before, now)}`];
}

// ---- The pumps (real-damage.md, step 4b; damage-reports.md, section 3) ----

/**
 * A pump: a chain pump, "universally used in the navy", worked by winch handles; or a common hand pump.
 * `least`: the men it needs to work at all; `full`: the men for the trial's output; `most`: as many as can
 * get at its handles.
 */
export interface Pump { kind: "chain" | "hand"; least: number; full: number; most: number }

const CHAIN: Pump = { kind: "chain", least: 2, full: 4, most: 8 };
const HAND: Pump = { kind: "hand", least: 1, full: 2, most: 2 };
/** Tons an hour by men at the pump: the Seaford trial's Cole pump, 65 with two men and 83 with four (Falconer); eight on two handles, 100 (ESTIMATE); a hand pump 10 and 15 (ESTIMATE). */
const RATES: Record<Pump["kind"], [number, number][]> = {
  chain: [[2, 65], [4, 83], [8, 100]],
  hand: [[1, 10], [2, 15]],
};
/** Kept up for an hour, with the men relieved, a pump gives about two thirds of its trial rate (ESTIMATE). */
const SUSTAINED = 0.65;

/** Her pumps (ESTIMATE, weakly sourced): a frigate two chain and two hand pumps; a sloop or brig two chain pumps; a small craft one hand pump. */
export function pumpsOf(cls: ShipClass): Pump[] {
  if (cls.complement >= 150) return [CHAIN, CHAIN, HAND, HAND];
  if (cls.complement >= 40) return [CHAIN, CHAIN];
  return [HAND];
}

/** Tons an hour from one pump with this many men at it. */
export function pumpTph(p: Pump, men: number): number {
  const pts = RATES[p.kind], n = Math.min(men, p.most);
  if (n < p.least) return 0;
  for (let i = 1; i < pts.length; i++) {
    const [m0, r0] = pts[i - 1]!, [m1, r1] = pts[i]!;
    if (n <= m1) return (r0 + ((r1 - r0) * (Math.max(n, m0) - m0)) / (m1 - m0)) * SUSTAINED;
  }
  return pts[pts.length - 1]![1] * SUSTAINED;
}

/** The men at each of her pumps: each manned to its least in turn, then the rest shared out one by one up to each one's most. */
function share(pumps: Pump[], men: number): number[] {
  const at = pumps.map(() => 0);
  let left = men;
  for (let i = 0; i < pumps.length && left >= pumps[i]!.least; i++) { at[i] = pumps[i]!.least; left -= pumps[i]!.least; }
  for (let more = true; left > 0 && more;) {
    more = false;
    for (let i = 0; i < pumps.length && left > 0; i++) {
      if (at[i] === 0 || at[i]! >= pumps[i]!.most) continue;
      at[i]! += 1;
      left -= 1;
      more = true;
    }
  }
  return at;
}

/** Tons an hour her pumps take out with this many men at them. */
export function pumpingTph(cls: ShipClass, men: number): number {
  const pumps = pumpsOf(cls);
  return share(pumps, men).reduce((t, m, i) => t + pumpTph(pumps[i]!, m), 0);
}

/** The men to work every pump at its trial rate ("man the pumps"), and as many as can work them. */
export const fullPumpCrew = (cls: ShipClass) => pumpsOf(cls).reduce((n, p) => n + p.full, 0);
export const mostPumpCrew = (cls: ShipClass) => pumpsOf(cls).reduce((n, p) => n + p.most, 0);

/** The men at her pumps now: the party "pumps" (parties.ts). */
export const menAtPumps = (v: Vessel): number => partyMen(partyOf(v, "pumps"));

/**
 * Men drawn in the order the user set (T131): the hands to spare, then the sail trimmers that can be spared. `short`: the
 * men still wanted, which the first lieutenant asks before taking from the guns; `pairs`: the pairs of guns that would
 * leave without a crew; `total`: the men at the pumps once they came.
 */
export type InOrder = { ok: true; men: number; from: "order"; idlers?: number; spare: number; trimmers: number; short: number; pairs: number; madeUp: number; total: number; had?: number };

/** `had`: the men at the pumps before these came, for "N more ... M in all" (T147, 11). */
export type ManPumps = (Drawn & { had?: number }) | InOrder | { ok: false; why: "manned" | "full" | "there"; have: number };

/**
 * Men to the pumps by the captain's order (the user: the men stay at the guns until the captain orders
 * otherwise): `men` of them, or enough to work every pump at its trial rate, as a work party (parties.ts).
 * At quarters, with no station named (or the hands to spare named), the hands to spare and then the sail trimmers
 * (T131): what is still wanted is `short`, for the first lieutenant to ask before he takes it from the guns. "From the
 * guns" takes them from the gun crews at once (`planGuns`: the fewest crews emptied), "from the trimmers" from the sail
 * trimmers. Not at quarters, the watch, and nothing else is changed.
 */
export function manPumps(world: World, v: Vessel, men?: number, from?: "guns" | "trimmers" | "spare" | "idlers"): ManPumps {
  // A number of men above those at the pumps is the number in all (playtest 2026-12-11); a number no more than are there
  // is that many more (T147, 11, the coordinator's default: after "More can get at the handles, if you name how many").
  // Never more than can get at the handles.
  const have = menAtPumps(v), most = mostPumpCrew(v.cls);
  const want = men !== undefined && men > 0 && men <= have ? Math.min(men, most - have) : Math.min(men ?? fullPumpCrew(v.cls), most) - have;
  if (want <= 0) {
    const why = have >= most ? "manned" : men === undefined ? "full" : "there";
    const p = partyOf(v, "pumps"), r: ManPumps = { ok: false, why, have };
    if (p) p.last = r;
    return r;
  }
  if (from === "guns" || from === "trimmers" || !atQuarters(world, v)) {
    const d = drawParty(world, v, "pumps", want, from === "guns" || from === "trimmers" ? from : "watch");
    return d.ok ? { ...d, had: have } : d;
  }
  // The idlers named (T138, the user): they first, then the rest in T131's order.
  const idlers = from === "idlers" ? drawIdlers(world, v, "pumps", want) : 0;
  const r = drawInOrder(world, v, "pumps", want - idlers);
  const p = partyOf(v, "pumps");
  const plan = r.short ? planGuns(v, r.short) : null;
  const got: InOrder = { ok: true, men: idlers + r.spare + r.trimmers, from: "order", ...(from === "idlers" ? { idlers } : {}), ...r, pairs: plan?.silenced ?? 0, madeUp: madeUpOf(plan?.filled), total: have + want, had: have };
  if (p) p.last = got;
  return got;
}

/** "Secure the pumps": the men go back to their stations; how many there were. */
export function stopPumps(_world: World, v: Vessel): number {
  return releaseParty(v, "pumps");
}

/** What the last order to the pumps came to, for the first lieutenant's answer. */
export const lastPumps = (v: Vessel): ManPumps | undefined => partyOf(v, "pumps")?.last as ManPumps | undefined;

const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const menWords = (n: number) => `${word(n)} ${n === 1 ? "man" : "men"}`;

/** The first lieutenant's answer to men sent to the pumps. */
export function pumpsWords(r: ManPumps): string {
  if (!r.ok) {
    if (r.why === "manned") return "The pumps are fully manned, sir: no more men can get at the handles.";
    if (r.why === "full") return `The pumps have their full crews, sir: ${menWords(r.have)}. More can get at the handles, if you name how many.`;
    if (r.why === "there") return `There are ${menWords(r.have)} at the pumps already, sir.`;
    return "There's nobody left to take, sir.";
  }
  if (r.from === "watch") return `${lead(r)} of the watch to the pumps, aye aye, sir${inAll(r)}.`;
  if (r.from === "order") return [inOrderWords(r), r.short ? shortWords(r) : ""].filter(Boolean).join(" ");
  if (r.from === "trimmers") return `${lead(r)} to the pumps, aye aye, sir, from the sail trimmers${inAll(r)}. She'll be slower in stays and at the braces.`;
  return `${lead(r)} to the pumps, aye aye, sir, from the after guns' crews${inAll(r)}.${gunsLeftWords(r)}`;
}

/** "Eight men", or "Eight more men" with men at the pumps already (T147, 11). */
const lead = (r: { men: number; had?: number }) => (r.had ? `${cap(word(r.men))} more ${r.men === 1 ? "man" : "men"}` : cap(menWords(r.men)));
/** ": sixteen in all" with men at the pumps already, else nothing. */
const inAll = (r: { men: number; had?: number }) => (r.had ? `: ${word(r.had + r.men)} in all` : "");

/** The men who came in the user's order (T131), or "" if none did. */
function inOrderWords(r: InOrder): string {
  if (!r.men) return "";
  const head = `${lead(r)} to the pumps, aye aye, sir`, all = inAll(r), more = all ? `,${all.slice(1)}` : "";
  const slow = r.trimmers ? " She'll be slower in stays and at the braces." : "";
  // The idlers named (T138): he says which men went.
  if (r.idlers !== undefined) {
    const parts = [r.idlers ? `${word(r.idlers)} of the idlers` : "", r.spare ? `${word(r.spare)} of the hands to spare` : "", r.trimmers ? `${word(r.trimmers)} from the sail trimmers` : ""].filter(Boolean);
    const said = parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts[0]!;
    return `${head}: ${said}${more}.${slow}`;
  }
  if (!r.trimmers) return `${head}, of the hands to spare${all}.`;
  if (!r.spare) return `${head}, from the sail trimmers${all}.${slow}`;
  return `${head}: ${word(r.spare)} of the hands to spare and ${word(r.trimmers)} from the sail trimmers${more}.${slow}`;
}

/**
 * The men still wanted (T131): the first lieutenant says the hands to spare are all at work and asks before he takes
 * the rest from the guns, saying what it would leave. The question is the inquiry's (offerMenFromGuns, text.ts).
 */
export function shortWords(r: Pick<InOrder, "short" | "pairs" | "trimmers" | "madeUp">): string {
  const none = r.trimmers ? "The hands to spare are all at work, sir, and the sail trimmers can spare no more." : "The hands to spare are all at work, sir.";
  return `${none} ${takeFromGunsAsk(r.short, r.pairs, r.madeUp)}`;
}

/**
 * "Shall I take four from the after guns' crews?" and what it would leave (T131): `madeUp` of them the idlers and the
 * hands to spare would make up (T138).
 */
export function takeFromGunsAsk(men: number, pairs: number, madeUp = 0): string {
  return `Shall I take ${word(men)} from the after guns' crews?${wouldLeaveWords(men, pairs, madeUp)}`;
}

/** What taking `men` from the guns would leave (T131, T138): " That would leave the two aftermost pairs of guns without crews." */
export function wouldLeaveWords(men: number, pairs: number, madeUp = 0): string {
  const idlers = madeUp >= men ? " The idlers would make up their crews." : madeUp > 0 ? " The idlers would make up their crews as far as they go." : "";
  return madeUp >= men ? idlers : pairs ? `${idlers}${pairsLeftWords(pairs).replace(" That leaves", " That would leave")}` : `${idlers} Every pair would keep a crew, the slower for it.`;
}

/** "Secure the pumps": the answer, the men back at their stations. */
export function stopPumpsWords(n: number, quarters = true): string {
  return n ? `Secure the pumps, aye aye, sir: the men back to their ${quarters ? "quarters" : "work"}.` : "There's nobody at the pumps, sir.";
}

