/**
 * Ships that are solid (docs/design/boarding-while-fighting.md, B3), behind `world.boarding`. Every step, after the ships have
 * sailed, each pair of them near enough is tried by the outlines (`contact/hulls.ts`, `contact/bowsprit.ts`): ours with
 * another, or any two others. A blow gives both a shove and a turn, and does harm by the energy lost in it.
 *
 * **What later steps read,** all from here:
 * - `across(world)`: whose bowsprit lies over whose deck, where it comes in and where it ends on HER deck, whether men can
 *   cross by it, and the mast whose rigging it is up against (the ways across, B1; the raking, B5);
 * - `touching(world)`: which ships' sides are touching, where on each, and since when (B1, B4);
 * - `gapBetween(a, b)`: the clear water between two ships' sides, for a grapnel's throw (B4);
 * - `world.solids.hurt[id]`: bulwarks stove and chains carried away, by place (B1: a bulwark down is no cover there).
 *
 * **The harm, in the order things meet it.** All ESTIMATES, written with their reasons before anything was measured:
 * - A spar bears WORK joules for each cubic metre of it that stands out, and then breaks. The jib-boom goes, then the bowsprit.
 *   What a spar bore is taken from the blow, and the ships come on with the rest. Bent by more than half of what
 *   it bears, it is sprung, and weaker for the wind too.
 * - Of the energy lost where the hulls meet, half (UPPER) goes into the upper works, for the head and the catheads stand out over
 *   the wales and meet the bulwark as the stem meets the side; the wales and the timbers take the other half, and only give.
 * - What of it falls to each ship goes by what is struck (GIVES): a stem is a mass of timber and gives nothing, a bow little.
 * - In her upper works it is spent first on the bulwark, then on the chains and shrouds if a mast's are there, then on that
 *   mast, which has lost what held it on that side. Chains gone are a stay cut (`rulings.ts`): half the mast's strength until the
 *   boatswain has a preventer up. A mast that has borne part of what breaks it is weaker by that part.
 * - A hull is stove only by what is far beyond all this (STOVE).
 *
 * **Left alone:** boats, and all their rules; buoys and the hoy (`contact.ts`, `separate`); a prize lashed alongside
 * (`board-prize.ts`); and, in an officer's reckoning, the vessels moved by the watch's knowledge. A ship hard aground is not
 * moved. In a copy of the world run ahead ships are solid and nothing is hurt.
 *
 * The strengths vary by a quarter either way, on dice of their own (`world.solids.dice`), so no other chance is moved.
 */
import { Rng } from "../core/rng.ts";
import { pointInPolygon, pointToSegment } from "../core/shapes.ts";
import { KNOT } from "../core/units.ts";
import { mastSections } from "../ballistics/strike.ts";
import { hullShape, liesOver, meetings, placeOn, SHROUDS, sparsOf, type Lying, type Meeting, type Over, type PlaceOn } from "../contact/bowsprit.ts";
import { collide, part, touch, type Blow, type Moving } from "../contact/hulls.ts";
import { groundVelocity } from "../sailing/apparent.ts";
import { carryAway } from "../ship/ship.ts";
import { hullPolygon, hullRegion, worldToBody, type HullPart, type Pose } from "../ship/outline.ts";
import { shapeOf } from "../ship/shape.ts";
import type { MastId, ShipClass } from "../ship/types.ts";
import { streamAt } from "../coast/streams.ts";
import { rulingsOf, scantlingsOf } from "./rulings.ts";
import { overTheSide } from "./wreck.ts";
import type { GameEvent } from "./types.ts";
// world.ts imports this module too; each uses the other only inside functions, so the cycle is safe.
import { DT, seedFor, type Vessel, type World } from "./world.ts";

// --- The figures: all ESTIMATES -----------------------------------------------------------------------

/**
 * The work (J) a cubic metre of a fir spar bears before it breaks. Small clear pieces of green fir bear about 50 kJ (the
 * tables of modern timber tests, "work to maximum load"); a great spar has knots and shakes, and is held at one end, so its wood is not
 * all worked alike: three fifths of it.
 */
export const WORK = 30_000;
/** A tapering spar's share of the wood of a round one as thick all along. */
const TAPER = 0.8;
/** The bowsprit's thickness as a share of the mainmast's, and the jib-boom's as a share of the bowsprit's. Steel's proportions, roughly. */
const BOWSPRIT_THICK = 0.95, JIBBOOM_THICK = 0.4;
/** A brig-sloop's beam (m), that the two next are for: another ship's go by the cube of her beam, as timbers do. */
const BRIG_BEAM = 9.3;
/** Three metres or so of bulwark stove in, planks, stanchions and hammock-rail: half a cubic metre of it at WORK (J, a brig's). */
export const BULWARK = 15_000;
/** A mast's channel crushed against the side, five or six chain-plates bent and their bolts drawn (J, a brig's). */
export const CHAINS = 40_000;
/** The share of the energy lost between hulls that goes into the upper works; and what each part of a ship that is struck gives, against another's. */
export const UPPER = 0.5, GIVES: Readonly<Record<HullPart, number>> = { stem: 0, bow: 0.3, side: 1, quarter: 1, stern: 1 };
/** What of the blow the timbers of her side must take to be stove by it (J, a brig's side; others by the cube of the oak's thickness). */
export const STOVE = 1_000_000;
/** A place struck is this wide along her (m, each way): the breadth of a bow at the rail. Bulwark stove within it is not stove again. */
const WIDE = 1.5, SAME_PLACE = 3;
/** The strengths vary by this much either way: no two trees are alike. */
const VARIES = 0.25;
/** A blow that loses less than this (J) is a rub, and is not looked into. */
const A_RUB = 1000;
/** A spar bent by more than this share of what it bears is sprung. */
const SPRUNG = 0.5;
/** Sides within this (m) of each other are touching: they give, and their fenders and channels are between. Once they touch
 * they are touching till so much clear water (PARTED) is between them, for two ships alongside work against each other in the sea.
 * A bowsprit within AGAINST of a mast's rigging is up against it. */
const TOUCHING = 0.05, PARTED = 0.3, AGAINST = 0.3;
/** Told of two others foul of each other, our people say no more of it till they have been clear so long (s). */
const FOUL_AGAIN = 120;

// --- What is kept ----------------------------------------------------------------------------------------

/** Where a ship is touched: her own axes, the part of her deck, and the part of her hull. */
export interface TouchOn extends PlaceOn { part: HullPart }

/** Two ships in contact by their hulls. `a` stands before `b` in the world, so ours is always `a`. */
export interface Touch { a: string; b: string; since: number; onA: TouchOn; onB: TouchOn }

/** What blows have done to a ship beyond her spars, which are in her own state (`sectionsLost`, `wounded`). */
export interface Hurt {
  /** Bulwark stove in, by place. */
  bulwarks: PlaceOn[];
  /** The chains and shrouds of a mast carried away, on one side. */
  chains: { mast: Exclude<MastId, "bowsprit">; side: "starboard" | "larboard" }[];
  /** What each of her parts bears, against the ordinary (drawn the first time it is struck). */
  strength: Record<string, number>;
}

export interface Solids {
  touching: Record<string, Touch>;
  hurt: Record<string, Hurt>;
  /** The energy (J) lost in all the blows between two ships so far, by "<a>|<b>": for measuring. */
  lost: Record<string, number>;
  /** When our people were last told, or would have been, that two others were foul of each other. */
  foul: Record<string, number>;
  /** A bowsprit in a mast's rigging, by "<whose>:<in whose>": said once while it lies there. */
  against: Record<string, Exclude<MastId, "bowsprit">>;
  dice?: Rng;
}

/** One thing broken by a blow. */
export interface HarmItem {
  /** Whose. */
  ship: string;
  what: "jib-boom" | "bowsprit" | "bulwark" | "chains" | "mast" | "hull";
  /** Only strained: a spar sprung, a mast weakened. */
  sprung?: true;
  mast?: Exclude<MastId, "bowsprit">;
  on?: PlaceOn;
}

// --- What is read ------------------------------------------------------------------------------------------

/** One ship's bowsprit over another's deck: `of`'s, over `over`'s. The places are on `over`'s deck (`contact/bowsprit.ts`, `Over`). */
export interface Across extends Over {
  of: string;
  over: string;
  /** The mast of hers whose shrouds it is up against, if it is. */
  against: Exclude<MastId, "bowsprit"> | null;
}

const lying = (v: Vessel): Lying => ({ x: v.ship.x, y: v.ship.y, heading: v.ship.heading, cls: v.cls, lost: v.ship.sectionsLost });

/**
 * Every bowsprit that lies over another ship's deck now, ours or anyone's. From the ships' poses alone, so it may be asked
 * in any world at any moment, and is true after a hold has moved them.
 */
export function across(world: World): Across[] {
  const out: Across[] = [];
  for (const v of world.ships) for (const o of world.ships) {
    if (v === o || v.cls.boat || o.cls.boat || !near(v, o, 0)) continue;
    const a = lying(v), b = lying(o), over = liesOver(a, b);
    if (over) out.push({ of: v.id, over: o.id, ...over, against: rigging(a, b) });
  }
  return out;
}

/** The mast of `other` whose shrouds `own`'s bowsprit is up against. */
function rigging(own: Lying, other: Lying): Across["against"] {
  for (const m of meetings(own, other)) if (m.what === "rigging" && m.of === "a" && touch(own, m.pair.a, other, m.pair.b, AGAINST)) return m.mast!;
  return null;
}

/** The ships whose sides are touching, as the last step left them. */
export const touching = (world: World): Touch[] => Object.values(world.solids?.touching ?? {});

/** The clear water (m) between two ships' sides at the nearest: 0 when they touch. */
export function gapBetween(a: Vessel, b: Vessel): number {
  const P = hullPolygon(a.cls.hull.lwl, a.cls.hull.beam, a.ship), Q = hullPolygon(b.cls.hull.lwl, b.cls.hull.beam, b.ship);
  if (P.some((p) => pointInPolygon(p, Q)) || Q.some((q) => pointInPolygon(q, P))) return 0;
  let least = Infinity;
  for (const [X, Y] of [[P, Q], [Q, P]] as const) for (const p of X) for (let i = 0; i < Y.length; i++) least = Math.min(least, pointToSegment(p, Y[i]!, Y[(i + 1) % Y.length]!));
  return least <= TOUCHING ? 0 : least;
}

// --- The step ----------------------------------------------------------------------------------------------

const reaches = new WeakMap<ShipClass, number>();
/** No part of her, her jib-boom's end included, is further from midships than this (m). */
function reachOf(cls: ShipClass): number {
  let r = reaches.get(cls);
  if (r === undefined) reaches.set(cls, (r = Math.max(Math.hypot(cls.hull.lwl / 2, cls.hull.beam / 2), sparsOf(cls, {})?.end ?? 0)));
  return r;
}
const near = (a: Vessel, b: Vessel, spare: number): boolean => {
  const dx = a.ship.x - b.ship.x, dy = a.ship.y - b.ship.y, r = reachOf(a.cls) + reachOf(b.cls) + spare;
  return dx * dx + dy * dy <= r * r;
};
/** The most two ships close in a step (m), at nearly twelve knots each: the wide test allows for it. */
const CLOSES = 6;

/** Whether she is a body in this: not a boat, nor a vessel moved by the watch's knowledge in a reckoning. */
export const solid = (world: World, v: Vessel): boolean => !v.cls.boat && !world.watched?.[v.id];

/** A prize made fast to us is held where she lies (`holdPrize`): she touches, and is not pushed off. */
const lashed = (world: World, a: Vessel, b: Vessel): boolean => a === world.ships[0] && !!world.boardPrize?.lashed && world.boardPrize.target === b.id;

function moving(world: World, v: Vessel): Moving {
  const { ship, cls } = v, m = cls.hull.displacement + (ship.water ?? 0), g = groundVelocity(ship, streamAt(world, ship));
  return {
    x: ship.x, y: ship.y, heading: ship.heading, east: g.east, north: g.north, r: ship.r,
    mx: m * (1 + cls.hull.addedMassSurge), my: m * (1 + cls.hull.addedMassSway), iz: m * cls.hull.yawGyration ** 2, ...(ship.aground ? { fixed: true } : {}),
  };
}

/** Where she is and how she goes, after the blow: her speed through the water again. */
function settle(world: World, v: Vessel, m: Moving): void {
  if (m.fixed) return;
  const s = v.ship, stream = streamAt(world, s), h = (m.heading * Math.PI) / 180, e = m.east - stream.east, n = m.north - stream.north;
  s.x = m.x; s.y = m.y; s.heading = m.heading;
  s.u = e * Math.sin(h) + n * Math.cos(h); s.v = e * Math.cos(h) - n * Math.sin(h); s.r = m.r;
}

/** What a step of ships meeting has to tell. */
export interface Met {
  /** Ships whose sides have come together, with the speeds of the blow (knots) and where; and those that have drawn apart. */
  begun: (Touch & { closingKn: number; speedKn: number; x: number; y: number })[];
  ended: Touch[];
  /** Told to ours, or to whichever ship it befell. */
  events: { to: string[]; event: GameEvent }[];
}

/** After every ship has sailed the step, and before anything is made of where they lie: `was` is where each began it. */
export function stepSolids(world: World, ships: readonly { v: Vessel; was: Pose }[]): Met {
  const st = (world.solids ??= { touching: {}, hurt: {}, lost: {}, foul: {}, against: {} }), t = world.t + DT;
  const met: Met = { begun: [], ended: [], events: [] };
  const seen = new Set<string>(), leaning = new Set<string>();
  for (let i = 0; i < ships.length; i++) {
    const a = ships[i]!;
    if (!solid(world, a.v)) continue;
    for (let j = i + 1; j < ships.length; j++) {
      const b = ships[j]!;
      if (!near(a.v, b.v, CLOSES) || !solid(world, b.v)) continue;
      const key = `${a.v.id}|${b.v.id}`;
      const list = meetings(lying(a.v), lying(b.v)), A = moving(world, a.v), B = moving(world, b.v);
      const held = lashed(world, a.v, b.v);
      const blows = held ? [] : collide(a.was, A, b.was, B, DT, list.map((m) => ({ ...m.pair, ...bears(world, st, a.v, b.v, m) })));
      const apart = !held && part(A, B, list.filter((m) => m.what === "hulls").map((m) => m.pair));
      if (blows.length || apart) { settle(world, a.v, A); settle(world, b.v, B); }
      for (const x of blows) st.lost[key] = (st.lost[key] ?? 0) + x.lost;
      const items = blows.flatMap((x) => harm(world, st, a.v, b.v, list[x.pair]!, x));
      if (items.length) {
        met.events.push({ to: [a.v.id, b.v.id], event: { t, type: "BlowHarm", significance: items.some((x) => x.ship === world.ships[0]!.id && x.what !== "bulwark") ? 3 : 2, data: { a: a.v.id, b: b.v.id, items } } });
      }
      // How they lie at the end of it.
      const on = touch(a.v.ship, hullShape(a.v.cls), b.v.ship, hullShape(b.v.cls), held || st.touching[key] ? PARTED : TOUCHING);
      if (on) {
        seen.add(key);
        const old = st.touching[key], now: Touch = { a: a.v.id, b: b.v.id, since: old?.since ?? t, onA: whereOn(a.v, on.at), onB: whereOn(b.v, on.at) };
        st.touching[key] = now;
        if (!old) met.begun.push({ ...now, ...speeds(blows.filter((x) => list[x.pair]!.what === "hulls")), x: on.at.x, y: on.at.y });
      } else {
        // Met and thrown off within the step: a touch all the same, told and ended.
        const blow = st.touching[key] ? undefined : blows.find((x) => list[x.pair]!.what === "hulls");
        if (blow) {
          const now: Touch = { a: a.v.id, b: b.v.id, since: t, onA: whereOn(a.v, blow.at, blow.poseA), onB: whereOn(b.v, blow.at, blow.poseB) };
          met.begun.push({ ...now, ...speeds([blow]), x: blow.at.x, y: blow.at.y });
          met.ended.push(now);
        }
      }
      for (const [own, other] of [[a.v, b.v], [b.v, a.v]] as const) {
        const mast = rigging(lying(own), lying(other)), of = `${own.id}:${other.id}`;
        if (!mast) continue;
        leaning.add(of);
        if (st.against[of] === mast) continue;
        st.against[of] = mast;
        const o = liesOver(lying(own), lying(other));
        met.events.push({ to: [own.id, other.id], event: { t, type: "BowspritFoul", significance: 2, data: { of: own.id, over: other.id, mast, spar: sparsOf(own.cls, own.ship.sectionsLost)!.spar, ...(o ? { place: o.enters.place, side: o.enters.side } : {}) } } });
      }
    }
  }
  for (const [key, x] of Object.entries(st.touching)) if (!seen.has(key)) { delete st.touching[key]; met.ended.push(x); }
  for (const of of Object.keys(st.against)) if (!leaning.has(of)) delete st.against[of];
  // Two others foul of each other: told once.
  const us = world.ships[0]!.id;
  for (const x of met.begun) if (x.a !== us) {
    const key = `${x.a}|${x.b}`, told = st.foul[key];
    st.foul[key] = t;
    if (told === undefined || t - told > FOUL_AGAIN) met.events.push({ to: [us], event: { t, type: "ShipsFoul", significance: 2, data: { a: x.a, b: x.b, closingKn: x.closingKn } } });
  }
  for (const x of Object.values(st.touching)) if (x.a !== us) st.foul[`${x.a}|${x.b}`] = t;
  return met;
}

const speeds = (blows: readonly Blow[]): { closingKn: number; speedKn: number } => {
  const b = blows[0];
  return b ? { closingKn: b.closing / KNOT, speedKn: Math.hypot(b.closing, b.sliding) / KNOT } : { closingKn: 0, speedKn: 0 };
};

/** A place in the world as a place on her. */
function whereOn(v: Vessel, at: { x: number; y: number }, pose: Pose = v.ship): TouchOn {
  const { lwl, beam } = v.cls.hull, p = worldToBody(pose, at);
  return { ...placeOn(v.cls, p.x, p.y), part: hullRegion(lwl, beam, p.x, p.y).part };
}

// --- The harm -----------------------------------------------------------------------------------------------

const hurtOf = (st: Solids, v: Vessel): Hurt => (st.hurt[v.id] ??= { bulwarks: [], chains: [], strength: {} });

/** This very part's strength against the ordinary, drawn once. */
function strengthOf(world: World, st: Solids, v: Vessel, name: string): number {
  const h = hurtOf(st, v);
  return (h.strength[name] ??= 1 - VARIES + 2 * VARIES * (st.dice ??= new Rng(seedFor(world.rng, "solids"))).next());
}

/** In a copy run ahead nothing is hurt, and no dice are thrown. */
const hurts = (world: World): boolean => !world.forecast && !world.sailedOnly;

/** The mainmast's thickness (m), or in a vessel that has none the thickest of her masts'. */
function mainThick(cls: ShipClass): number {
  const lower = mastSections(cls).filter((s) => s.level === 0);
  return (lower.find((s) => s.mast === "main") ?? lower[0])?.diameter ?? 0.3;
}

const wood = (length: number, thick: number): number => TAPER * (Math.PI / 4) * thick * thick * length;

/** What a sound spar of this class bears (J): the bowsprit from the stem out, the jib-boom beyond it. */
export function sparBears(cls: ShipClass, spar: "bowsprit" | "jib-boom"): number {
  const s = sparsOf(cls, {});
  if (!s) return 0;
  const thick = BOWSPRIT_THICK * mainThick(cls);
  return WORK * (spar === "bowsprit" ? wood(s.bowspritEnd - s.from, thick) : wood(s.end - s.bowspritEnd, JIBBOOM_THICK * thick));
}
/** What a lower mast bears once its shrouds are gone (J). */
export function mastBears(cls: ShipClass, mast: MastId): number {
  const s = mastSections(cls).find((x) => x.mast === mast && x.level === 0);
  const m = shapeOf(cls).masts.find((x) => x.id === mast);
  return s && m ? WORK * wood(m.tops[0]! - shapeOf(cls).hull.deck, s.diameter) : Infinity;
}
/** A brig's figure for another ship: timbers go by the cube of her size. */
export const bySize = (cls: ShipClass, brig: number): number => brig * (cls.hull.beam / BRIG_BEAM) ** 3;

/** The spar that stands outermost, by its section. */
const outermost = (v: Vessel): { spar: "bowsprit" | "jib-boom"; section: string } | null => {
  const s = sparsOf(v.cls, v.ship.sectionsLost);
  return s ? { spar: s.spar, section: s.spar === "jib-boom" ? "jibboom" : "bowsprit" } : null;
};

/** The energy a pair of bodies bears before it breaks: a spar's; nothing for hull against hull. */
function bears(world: World, st: Solids, a: Vessel, b: Vessel, m: Meeting): { bears?: number } {
  if (!m.of || !hurts(world)) return {};
  const v = m.of === "a" ? a : b, o = outermost(v);
  if (!o) return {};
  return { bears: sparBears(v.cls, o.spar) * strengthOf(world, st, v, o.section) * (v.ship.wounded?.[o.section] ?? 1) };
}

/** A section and all above it gone over the side. */
function lose(world: World, v: Vessel, section: string): void {
  if (v.ship.sectionsLost[section]) return;
  overTheSide(world, v, carryAway(v.ship, v.cls, section), true);
  if (v.ship.wounded) delete v.ship.wounded[section];
}

/** What one blow breaks, worked upon the ships. */
function harm(world: World, st: Solids, a: Vessel, b: Vessel, m: Meeting, blow: Blow): HarmItem[] {
  if (!hurts(world)) return [];
  if (m.of) {
    const v = m.of === "a" ? a : b, o = outermost(v);
    if (!o) return [];
    if (blow.broke) { lose(world, v, o.section); return [{ ship: v.id, what: o.spar }]; }
    const share = blow.lost / Math.max(1, sparBears(v.cls, o.spar) * strengthOf(world, st, v, o.section));
    if (share <= SPRUNG) return [];
    const was = v.ship.wounded?.[o.section] ?? 1;
    (v.ship.wounded ??= {})[o.section] = Math.max(0.1, was - (share - SPRUNG));
    return was === 1 ? [{ ship: v.id, what: o.spar, sprung: true }] : [];
  }
  if (blow.lost < A_RUB) return [];
  const onA = whereOn(a, blow.at, blow.poseA), onB = whereOn(b, blow.at, blow.poseB);
  const gA = GIVES[onA.part], gB = GIVES[onB.part], all = gA + gB;
  if (all === 0) return [];
  return [...works(world, st, a, onA, (blow.lost * gA) / all), ...works(world, st, b, onB, (blow.lost * gB) / all)];
}

/** What of a ship is broken by this much energy (J) falling to her, at this place of her side. */
function works(world: World, st: Solids, v: Vessel, on: TouchOn, energy: number): HarmItem[] {
  if (energy < A_RUB) return [];
  const out: HarmItem[] = [], h = hurtOf(st, v), cls = v.cls, { x, y, place, side } = on, where: PlaceOn = { x, y, place, side };
  const r = rulingsOf(v);
  // The timbers of her side.
  const oak = scantlingsOf(cls).side / (0.42 * (BRIG_BEAM / 11.68));
  if (energy * (1 - UPPER) > STOVE * oak ** 3) {
    (r.holes ??= []).push({ z: -0.2, side, d: 0.3, at: world.t });
    r.real = true;
    out.push({ ship: v.id, what: "hull", on: where });
  }
  let left = energy * UPPER;
  if (!h.bulwarks.some((b) => b.side === side && Math.abs(b.x - x) < SAME_PLACE)) {
    const takes = bySize(cls, BULWARK) * strengthOf(world, st, v, `bulwark:${side}:${Math.round(x / SAME_PLACE)}`);
    if (left < takes) return out;
    left -= takes;
    h.bulwarks.push(where);
    out.push({ ship: v.id, what: "bulwark", on: where });
  }
  // The mast whose channel is there.
  const spread = SHROUDS.spread * cls.hull.lwl;
  const mast = shapeOf(cls).masts.find((m) => x <= m.x + WIDE && x >= m.x - spread - WIDE);
  const lower = mast && cls.sections.find((s) => s.mast === mast.id && s.level === 0);
  if (!mast || !lower || v.ship.sectionsLost[lower.id]) return out;
  if (!h.chains.some((c) => c.mast === mast.id && c.side === side)) {
    const takes = bySize(cls, CHAINS) * strengthOf(world, st, v, `chains:${mast.id}:${side}`);
    if (left < takes) return out;
    left -= takes;
    h.chains.push({ mast: mast.id, side });
    r.stays ??= [];
    if (!r.stays.some((s) => s.mast === mast.id)) r.stays.push({ mast: mast.id, done: 0, at: world.t });
    out.push({ ship: v.id, what: "chains", mast: mast.id, on: where });
  }
  const took = left / (mastBears(cls, mast.id) * strengthOf(world, st, v, lower.id));
  if (took < 0.05) return out;
  const stands = (v.ship.wounded?.[lower.id] ?? 1) - took;
  if (stands <= 0) { lose(world, v, lower.id); out.push({ ship: v.id, what: "mast", mast: mast.id }); }
  else { (v.ship.wounded ??= {})[lower.id] = stands; out.push({ ship: v.id, what: "mast", mast: mast.id, sprung: true }); }
  return out;
}
