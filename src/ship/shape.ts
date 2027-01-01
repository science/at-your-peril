/**
 * A ship's shape for the captain's view (docs/design/the-captains-view.md, model 6; requirement R7
 * of first-person-view.md): her hull above the water, her masts and yards, and the outline of every
 * sail, worked out from what a class already has. The physics reads none of it.
 *
 * - **Where the masts stand:** where the physics and the god view put them (`mastStation`).
 * - **How tall they are and how long the yards:** by David Steel's proportions of 1794
 *   (docs/references/ship-shapes.md, section 4.2): the main mast half the sum of the deck's length
 *   and the beam (a brig's the depth in hold added), the fore mast 8/9 of it and the mizzen 6/7,
 *   the topmast 3/5 of its lower mast and the topgallant half its topmast; the main yard 8/9 of the
 *   main mast (a brig's 3/4), and each yard above in its proportion to the one below.
 * - **Each sail's outline:** between its yard and the yard below, its head and foot in the
 *   proportion of those yards, and made as wide as gives the class's own area. A yard is drawn at
 *   least as long as the head of its sail.
 * - **Fore-and-aft sails:** a headsail or a staysail as a triangle on its stay, a gaff sail abaft
 *   its mast (the spanker, a brig's boom mainsail), and a lug sail, as luggers and boats carry, as a
 *   four-sided sail on its yard.
 *
 * Body axes throughout: x forward of midships, y to starboard, z up from the waterline (m).
 *
 * The page swings a square sail about its mast (its points are given with the yard square across,
 * brace 90°) by the brace angle less 90°, and a fore-and-aft sail about its luff (its points are given
 * in the centreline plane, brace 0°) by the brace angle, as the god view draws them.
 */
import * as Maths from "../core/maths.ts";
import { mastStation } from "./ship.ts";
import { heightsOf } from "./heights.ts";
import { hullOutline, type BodyPt } from "./outline.ts";
import type { MastId, SailSpec, ShipClass, TrimGroupId } from "./types.ts";
import { chasePortBody, GUN_KINDS, type GunDeck, type GunSide } from "./guns.ts";
import { halfBreadthAt } from "../core/shapes.ts";

export interface ShipShape {
  id: string;
  hull: HullShape;
  masts: MastShape[];
  /** The bowsprit and jib-boom: from the stem to the jib-boom's end. Absent in a boat with none. */
  bowsprit?: { from: [number, number]; to: [number, number] };
  sails: SailShape[];
  /** Every gun she carries, at its port (the-deck-drawn.md, model 4). */
  guns: GunShape[];
  /** Where each gun her class may shift to a chase port stands there (chasers.md; T17). */
  chase: ChaseShape[];
  /** The boats on her booms: their lengths (m). */
  boats: { id: string; length: number }[];
}

/**
 * A chase gun at its chase port: the carriage's centre (body x, y), inboard of the port along her length,
 * its barrel fore and aft. The deck and the bore's height are the gun's own (`GunShape`).
 */
export interface ChaseShape {
  gun: string;
  port: "bow" | "stern";
  x: number;
  y: number;
}

/** A gun as the picture draws it: its port's place and the deck its carriage stands on. */
export interface GunShape {
  /** The gun's id in her armament. */
  id: string;
  /** Body x forward of midships, y to starboard (the carriage's centre, inboard of the side), z the bore's axis above the water (m). */
  x: number;
  y: number;
  z: number;
  side: GunSide;
  deckId: GunDeck;
  /** The deck it stands on, above the water (m). */
  deck: number;
  carronade: boolean;
  /** Its length and the ball's diameter (m). */
  length: number;
  bore: number;
}

export interface HullShape {
  lwl: number;
  beam: number;
  draught: number;
  /** The waterline's plan (body x, y), as the god view and the collisions have it. */
  outline: BodyPt[];
  /** The waist's deck and the top of its rail above the water (m). */
  deck: number;
  rail: number;
  /** A raised quarterdeck (from `aftOf` to the stern) and forecastle (from `foreOf` to the bow): their deck and rail (m). */
  raised?: { deck: number; rail: number; aftOf: number; foreOf: number };
  /** An open boat: no deck, the hands sitting. */
  open: boolean;
  /** Where she differs to the eye from a British man-of-war's hull; absent, she is drawn as one. */
  look?: HullLook;
}

/** How a hull looks, for the picture only. */
export interface HullLook {
  /** How much higher her rail is at the ends than amidships (m); a British ship's 0.35. */
  sheer: number;
  /** How far her side leans in from the water to the rail, as a share of her breadth there; a British ship's 0.07. */
  tumblehome: number;
  /** Her paint: black with a yellow band along the ports, or yellow from the wale to just under the rail. */
  sides: "banded" | "yellow";
}

export interface MastShape {
  id: Exclude<MastId, "bowsprit">;
  /** Where it stands (m forward of midships) and how far it rakes aft (deg). */
  x: number;
  rake: number;
  /** The top of each section above the water: the lower mast's cap, the topmast's, the truck (m). */
  tops: number[];
  /** Its thickness at the deck (m). */
  radius: number;
}

export interface SailShape {
  id: string;
  mast: MastId;
  group: TrimGroupId;
  kind: "square" | "studding" | "fore-aft";
  /**
   * The outline (body x, y, z). Square and studding sails: with the yard square across (brace 90°),
   * swung about the mast at `x` (their `pivot`). Fore-and-aft sails: in the centreline plane, swung
   * about the line through their first two points (the luff).
   */
  points: [number, number, number][];
  /** A square sail's yard at its head: its height and length (m). */
  yard?: { z: number; length: number };
  /** The vertical axis a square or studding sail swings about (body x). */
  pivot?: number;
  /** Its area as drawn (m²): the class's own. */
  area: number;
}

/** Steel's proportions (ship-shapes.md, 4.2). */
const STEEL = {
  ship: { fore: 8 / 9, mizzen: 6 / 7, topmast: 3 / 5, topgallant: 1 / 2, mainYard: 8 / 9, foreYard: 7 / 8 },
  brig: { fore: 0.875, mizzen: 6 / 7, topmast: 0.55, topgallant: 0.76, mainYard: 0.75, foreYard: 1 },
  topsailYard: 5 / 7, topgallantYard: 3 / 5, royalYard: 1 / 2, mizzenTopsailYard: 2 / 3,
  bowsprit: 0.61, jibBoom: 0.7, lowerHead: 0.139, topHead: 0.111,
};
/** The deck's length over the waterline's, where the class gives no gundeck (ship-shapes.md, 4.2). */
const DECK_PER_WATERLINE = { ship: 1.065, brig: 1.1 };
const FOOT = 0.3048;

/**
 * Hulls that do not look British (docs/references/french-brig-corvettes.md). "Yellow sides" is what a British log of 1805 wrote of the French
 * frigate Didon; the flatter sheer and the greater tumblehome are what is commonly said of French hulls, and no more certain than that.
 */
const LOOKS: Readonly<Record<string, HullLook>> = {
  "brig-corvette": { sheer: 0.25, tumblehome: 0.11, sides: "yellow" },
};

const memo = new WeakMap<ShipClass, ShipShape>();

export function shapeOf(cls: ShipClass): ShipShape {
  const known = memo.get(cls);
  if (known) return known;
  const shape = build(cls);
  memo.set(cls, shape);
  return shape;
}

/** The shape every page draws a sail not made out from: a mast and a pale sail, scaled to what is seen of her. */
export const PLAIN_SAIL: ShipShape = {
  id: "sail",
  hull: { lwl: 30, beam: 8, draught: 3, outline: hullOutline(30, 8), deck: 1.5, rail: 2.5, open: false },
  masts: [{ id: "main", x: 0, rake: 0, tops: [12, 24, 30], radius: 0.3 }],
  sails: [{ id: "sail", mast: "main", group: "main", kind: "square", points: [[0, -9, 4], [0, 9, 4], [0, 7, 28], [0, -7, 28]], pivot: 0, area: 400 }],
  guns: [],
  chase: [],
  boats: [],
};

function build(cls: ShipClass): ShipShape {
  const hull = hullOf(cls);
  const squareMasts = new Set(cls.sails.filter((s) => s.kind === "square" && s.mast !== "bowsprit").map((s) => s.mast));
  const mastIds = (["fore", "main", "mizzen"] as const).filter((m) => cls.sails.some((s) => s.mast === m));
  const rig = squareMasts.size ? squareRig(cls, mastIds) : null;
  const masts: MastShape[] = [];
  const sails: SailShape[] = [];
  const level = (s: SailSpec) => cls.sections.find((x) => x.id === s.section)?.level ?? 0;
  // Fore-and-aft-only masts (luggers, boats): each sail stacked on its mast, the lowest from just above the deck.
  const lugTops: Partial<Record<MastId, number>> = {};
  for (const m of mastIds) {
    const x = mastStation(cls, m);
    if (rig?.[m]) {
      masts.push({ id: m, x, rake: m === "fore" ? 1 : m === "main" ? 2 : 3, tops: rig[m]!.tops, radius: rig[m]!.radius });
      continue;
    }
    let base = hull.rail + 0.3;
    for (const s of cls.sails.filter((x) => x.mast === m && !x.studding).sort((a, b) => level(a) - level(b) || a.ceZ - b.ceZ)) {
      const sail = lugSail(s, x, base);
      sails.push(sail);
      base = Math.max(...sail.points.map((p) => p[2]));
    }
    lugTops[m] = base + 0.6;
    masts.push({ id: m, x, rake: 0, tops: [base + 0.6], radius: Math.max(0.06, 0.012 * cls.hull.lwl) });
  }
  if (rig) {
    for (const m of mastIds) {
      const r = rig[m];
      if (!r) continue;
      const square = cls.sails.filter((s) => s.mast === m && s.kind === "square" && !s.studding);
      for (const s of square) sails.push(squareSail(s, masts.find((x) => x.id === m)!.x, r, cls, hull));
      for (const s of cls.sails.filter((x) => x.mast === m && x.studding)) {
        const plain = sails.find((p) => p.kind === "square" && p.mast === m && cls.sails.find((c) => c.id === p.id)?.section === s.section);
        if (plain) sails.push(studdingSail(s, plain));
      }
    }
  }
  const bowsprit = bowspritOf(cls, hull, rig, masts);
  for (const s of cls.sails.filter((x) => x.kind === "fore-aft")) {
    if (sails.some((p) => p.id === s.id)) continue;
    const sail = foreAftSail(s, cls, hull, masts, rig, bowsprit);
    if (sail) sails.push(sail);
  }
  const boats = (cls.boats ?? []).map((b) => ({ id: b.id, length: b.lengthFt * FOOT }));
  return { id: cls.id, hull, masts, ...(bowsprit ? { bowsprit } : {}), sails, guns: gunsOf(cls, hull), chase: chaseOf(cls, hull), boats };
}

/**
 * Each gun at its port: the carriage on its own deck, the bore at the port's sill or a little above
 * its deck, whichever is higher, its breech inboard. Lengths: a long gun about 1.6 m and 6.5 cm a
 * pound of ball (a long 18 nine feet), a carronade 0.75 m and 1.5 cm a pound (a 32 four feet).
 */
function gunsOf(cls: ShipClass, hull: HullShape): GunShape[] {
  return (cls.armament ?? []).map((g) => {
    const kind = GUN_KINDS[g.kind]!;
    const deck = g.deck !== "upper" && hull.raised ? hull.raised.deck : hull.deck;
    const length = kind.carronade ? 0.75 + 0.015 * kind.shotLb : 1.6 + 0.065 * kind.shotLb;
    const bore = 0.0498 * Maths.cbrt(kind.shotLb);
    const half = halfBreadthAt(hull.outline, g.x);
    const inboard = Math.min(0.55 * length + 0.25, 0.8 * half);
    const y = (g.side === "starboard" ? 1 : -1) * (half - inboard);
    return { id: g.id, x: g.x, y, z: Math.max(g.sill + 0.25, deck + 0.55), side: g.side, deckId: g.deck, deck, carronade: kind.carronade, length, bore };
  });
}

/** Each chase gun at its chase port: its carriage as far inboard of the port as at its broadside port (`gunsOf`). */
function chaseOf(cls: ShipClass, hull: HullShape): ChaseShape[] {
  return (cls.chasers ?? []).flatMap((c) => {
    const g = (cls.armament ?? []).find((x) => x.id === c.gun);
    if (!g) return [];
    const kind = GUN_KINDS[g.kind]!;
    const length = kind.carronade ? 0.75 + 0.015 * kind.shotLb : 1.6 + 0.065 * kind.shotLb;
    const inboard = 0.55 * length + 0.25;
    const at = chasePortBody(hull.lwl, g.side, c.port);
    return [{ gun: c.gun, port: c.port, x: at.x + (c.port === "bow" ? -inboard : inboard), y: at.y }];
  });
}


function hullOf(cls: ShipClass): HullShape {
  const { lwl, beam, draught } = cls.hull, eye = heightsOf(cls).eye;
  const outline = hullOutline(lwl, beam);
  if (cls.boat) return { lwl, beam, draught, outline, deck: 0.1, rail: 0.55, open: true };
  const top = Math.max(0.5, eye - 1.7);
  const threeMasted = cls.sails.some((s) => s.mast === "mizzen" && s.kind === "square");
  if (threeMasted) {
    // A frigate: her guns in the waist, the quarterdeck and forecastle above it (ship-shapes.md, 4.2, item 17).
    const waist = Math.min(1.8, top * 0.45);
    const main = mastStation(cls, "main"), fore = mastStation(cls, "fore");
    return { lwl, beam, draught, outline, deck: waist, rail: top + 1.1, raised: { deck: top, rail: top + 1.1, aftOf: main + 2, foreOf: fore - 3 }, open: false };
  }
  const look = LOOKS[cls.id];
  return { lwl, beam, draught, outline, deck: top, rail: top + 1, open: false, ...(look ? { look } : {}) };
}

interface MastRig {
  tops: number[];
  radius: number;
  /** The height and length of each yard, by the level of its section (0 lower, 1 topsail, 2 topgallant, 3 royal). */
  yards: { z: number; length: number }[];
}

/** Masts and yards by Steel, for a square-rigged class. */
function squareRig(cls: ShipClass, mastIds: readonly ("fore" | "main" | "mizzen")[]): Partial<Record<MastId, MastRig>> {
  const brig = !mastIds.includes("mizzen") || !cls.sails.some((s) => s.mast === "mizzen" && s.kind === "square");
  const p = brig ? STEEL.brig : STEEL.ship;
  const gundeck = Number(cls.historical.gundeckFt);
  const deckLen = Number.isFinite(gundeck) && gundeck > 0 ? gundeck * FOOT : cls.hull.lwl * (brig ? DECK_PER_WATERLINE.brig : DECK_PER_WATERLINE.ship);
  const beam = cls.hull.beam;
  const mainMast = brig ? (deckLen + beam + 0.45 * beam) / 2 : (deckLen + beam) / 2;
  const heel = -0.85 * cls.hull.draught; // stepped on the keelson
  const mainYard = p.mainYard * mainMast;
  const mainTopsail = STEEL.topsailYard * mainYard;
  const out: Partial<Record<MastId, MastRig>> = {};
  const lowerOf = (m: MastId) => (m === "main" ? mainMast : m === "fore" ? p.fore * mainMast : p.mizzen * mainMast);
  const topmastOf = (m: MastId) => (m === "mizzen" && !brig ? 0.75 * STEEL.ship.topmast * mainMast : p.topmast * lowerOf(m));
  const crosstreesOf = (m: MastId) => {
    const lower = lowerOf(m), topmast = topmastOf(m);
    return heel + lower - STEEL.lowerHead * lower + topmast - STEEL.topHead * topmast;
  };
  // Steel's topgallant mast leaves out the royal pole: above the crosstrees, the main mast runs up to
  // the class's measured truck (the height sighting reckons with), and the others in proportion.
  const tallest: MastId = mastIds.includes("main") ? "main" : mastIds[0]!;
  const pole = Math.max(p.topgallant * topmastOf(tallest), heightsOf(cls).truck - crosstreesOf(tallest));
  for (const m of mastIds) {
    const lower = lowerOf(m), topmast = topmastOf(m);
    const cap = heel + lower, top = cap - STEEL.lowerHead * lower;
    const topCap = top + topmast, crosstrees = crosstreesOf(m);
    const topgallant = (pole * lower) / lowerOf(tallest);
    const truck = crosstrees + topgallant;
    const lowerYard = m === "main" ? mainYard : m === "fore" ? p.foreYard * mainYard : mainTopsail;
    const topsailYard = m === "mizzen" ? STEEL.mizzenTopsailYard * mainTopsail : STEEL.topsailYard * lowerYard;
    out[m] = {
      tops: [cap, topCap, truck],
      radius: Math.max(0.15, lower / 120),
      yards: [
        { z: top - 1, length: lowerYard },
        { z: crosstrees - 0.6, length: topsailYard },
        { z: crosstrees + 0.55 * topgallant, length: STEEL.topgallantYard * topsailYard },
        { z: crosstrees + 0.85 * topgallant, length: STEEL.royalYard * topsailYard },
      ],
    };
  }
  return out;
}

/** A square sail between its yard and the yard below, as wide as gives its area. */
function squareSail(s: SailSpec, x: number, rig: MastRig, cls: ShipClass, hull: HullShape): SailShape {
  const onSection = cls.sails.filter((o) => o.section === s.section && o.kind === "square" && !o.studding).sort((a, b) => a.ceZ - b.ceZ);
  const sectionLevel = cls.sections.find((o) => o.id === s.section)?.level ?? 0;
  const rank = Math.min(rig.yards.length - 1, sectionLevel + onSection.indexOf(s));
  const head = rig.yards[rank]!;
  const below = rank > 0 ? rig.yards[rank - 1]! : null;
  const footZ = below ? below.z : hull.rail + 1;
  const footLen = below ? below.length : head.length * 1.05;
  const height = Math.max(1, head.z - footZ);
  const k = s.area / (((head.length + footLen) / 2) * height);
  const hw = (head.length * k) / 2, fw = (footLen * k) / 2;
  return {
    id: s.id, mast: s.mast, group: s.trim, kind: "square", pivot: x,
    points: [[x, -hw, head.z], [x, hw, head.z], [x, fw, footZ], [x, -fw, footZ]],
    yard: { z: head.z, length: Math.max(head.length, 2 * hw + 0.6) },
    area: s.area,
  };
}

/** A pair of studding sails, half the area each, outboard of the plain sail's yardarms. */
function studdingSail(s: SailSpec, plain: SailShape): SailShape {
  const [hl, hr, , fl] = plain.points;
  const top = hl![2], bottom = fl![2], height = Math.max(1, top - bottom), half = hr![1];
  const w = s.area / 2 / height, x = plain.pivot!;
  // Starboard then larboard, each a rectangle hung from the yardarm.
  return {
    id: s.id, mast: s.mast, group: s.trim, kind: "studding", pivot: x,
    points: [[x, half, top], [x, half + w, top], [x, half + w, bottom], [x, half, bottom], [x, -half, top], [x, -half - w, top], [x, -half - w, bottom], [x, -half, bottom]],
    area: s.area,
  };
}

/** A lug sail (or a lugger's topsail) on a mast with no yards across: four-sided, its yard peaked aft. */
function lugSail(s: SailSpec, mastX: number, base: number): SailShape {
  // As tall as it is wide at least (a lugger's sails stood tall: first-command-ships.md), or as its centre of effort puts it.
  const height = Math.max(1, 2 * (s.ceZ - base), Math.sqrt(s.area / 0.82));
  const width = s.area / (height * 0.82);
  const raw: [number, number, number][] = [
    [mastX + 0.12 * width, 0, base], [mastX + 0.08 * width, 0, base + 0.78 * height],
    [mastX - 0.72 * width, 0, base + height], [mastX - 0.88 * width, 0, base],
  ];
  return { id: s.id, mast: s.mast, group: s.trim, kind: "fore-aft", points: fitArea(raw, s.area, 0), area: s.area };
}

function bowspritOf(cls: ShipClass, hull: HullShape, rig: Partial<Record<MastId, MastRig>> | null, masts: MastShape[]): ShipShape["bowsprit"] | undefined {
  if (!cls.sails.some((s) => s.mast === "bowsprit")) return undefined;
  const stem = cls.hull.lwl / 2, z0 = hull.rail;
  const main = rig?.main?.tops[0] ?? Math.max(...masts.map((m) => m.tops.at(-1)!));
  const length = rig ? STEEL.bowsprit * (main + 0.85 * cls.hull.draught) * (1 + STEEL.jibBoom * 0.6) : 0.35 * cls.hull.lwl;
  const steeve = ((rig ? 20 : 6) * Math.PI) / 180; // a ship's steeved up, as in the reference models (ship-shapes.md)
  return { from: [stem - 2, z0], to: [stem - 2 + length * Maths.cos(steeve), z0 + length * Maths.sin(steeve)] };
}

/** A headsail, staysail or gaff sail on a square-rigged ship, or a headsail on any. */
function foreAftSail(s: SailSpec, cls: ShipClass, hull: HullShape, masts: MastShape[], rig: Partial<Record<MastId, MastRig>> | null,
  bowsprit: ShipShape["bowsprit"] | undefined): SailShape | null {
  const mast = (id: MastId) => masts.find((m) => m.id === id);
  const fore = mast("fore") ?? masts[0];
  if (s.mast === "bowsprit") {
    if (!bowsprit || !fore) return null;
    // The jib from the jib-boom's end to the fore topmast head; the staysail from the bowsprit's end to below it.
    const outer = s.ceX >= Math.max(...cls.sails.filter((o) => o.mast === "bowsprit").map((o) => o.ceX));
    const [fx, fz] = bowsprit.from, [tx, tz] = bowsprit.to;
    const tack: [number, number] = outer ? [tx, tz] : [fx + 0.62 * (tx - fx), fz + 0.62 * (tz - fz)];
    const headZ = rig ? fore.tops[Math.min(1, fore.tops.length - 1)]! - 1 : fore.tops.at(-1)! - 0.5;
    return triangle(s, tack, [fore.x, headZ], hull.rail + 1);
  }
  const own = mast(s.mast);
  if (!own) return null;
  const squareOnMast = cls.sails.some((o) => o.mast === s.mast && o.kind === "square");
  if (!squareOnMast) return null;
  const level = cls.sections.find((o) => o.id === s.section)?.level ?? 0;
  if (s.trim === "spanker") {
    // A gaff sail abaft the mast: its luff on the mast, its foot on the boom, its head on the gaff peaked up.
    const boomZ = hull.rail + 1.5, gaffZ = own.tops[0]! - 1.5;
    const shape = (b: number): [number, number, number][] => [[own.x, 0, boomZ], [own.x, 0, gaffZ], [own.x - 0.63 * b * Maths.cos(0.5), 0, gaffZ + 0.63 * b * Maths.sin(0.5)], [own.x - b, 0, boomZ]];
    return { id: s.id, mast: s.mast, group: s.trim, kind: "fore-aft", points: fitBy(shape, s.area), area: s.area };
  }
  // A staysail: on the stay from this mast's head (lower or top) down to the mast ahead, or to the deck before it.
  const ahead = masts.filter((m) => m.x > own.x).sort((a, b) => a.x - b.x)[0];
  const headZ = own.tops[Math.min(level, own.tops.length - 1)]! - 0.8;
  const tackX = ahead ? ahead.x : own.x + 0.25 * cls.hull.lwl;
  const tackZ = ahead && level > 0 ? ahead.tops[0]! - 1 : hull.rail + 1.5;
  return triangle(s, [tackX, tackZ], [own.x, headZ], Math.max(tackZ, hull.rail + 1.5));
}

/** A triangle on its luff from `tack` to `head`, its clew aft at `clewZ`, sized to its area. */
function triangle(s: SailSpec, tack: [number, number], head: [number, number], clewZ: number): SailShape {
  // The whole stay as its luff, the clew a fifth of the way forward from the head's foot. Too big for its
  // area, the sail is shrunk about its tack (a jib set flying, part way up its stay); too small, the clew goes aft.
  const nominal: [number, number, number][] = [[tack[0], 0, tack[1]], [head[0], 0, head[1]], [head[0] + 0.2 * (tack[0] - head[0]), 0, clewZ]];
  const full = polygonArea(nominal);
  if (full >= s.area) {
    const k = Math.sqrt(s.area / full);
    return { id: s.id, mast: s.mast, group: s.trim, kind: "fore-aft", points: nominal.map(([x, y, z]) => [tack[0] + (x - tack[0]) * k, y, tack[1] + (z - tack[1]) * k]), area: s.area };
  }
  const shape = (a: number): [number, number, number][] => [nominal[0]!, nominal[1]!, [nominal[2]![0] - a, 0, clewZ]];
  return { id: s.id, mast: s.mast, group: s.trim, kind: "fore-aft", points: fitBy(shape, s.area), area: s.area };
}

/** The outline scaled about its first point, in x and z, until it has the area. */
function fitArea(points: [number, number, number][], area: number, _y: number): [number, number, number][] {
  const [ox, , oz] = points[0]!;
  const k = Math.sqrt(area / Math.max(1e-6, polygonArea(points)));
  return points.map(([x, y, z]) => [ox + (x - ox) * k, y, oz + (z - oz) * k]);
}

/** The outline made by `shape(b)`, with `b` found by halves so that it has the area. */
function fitBy(shape: (b: number) => [number, number, number][], area: number): [number, number, number][] {
  let lo = 0.1, hi = 200;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (polygonArea(shape(mid)) < area) lo = mid; else hi = mid;
  }
  return shape((lo + hi) / 2);
}

/**
 * A sail's area from its outline: in the plane it lies in (y and z for a square sail across, x and z
 * for a fore-and-aft sail); a studding pair counts both its halves.
 */
export function polygonArea(points: readonly (readonly [number, number, number])[]): number {
  const across = points.some((p) => Math.abs(p[1]) > 1e-9) && points.every((p) => Math.abs(p[0] - points[0]![0]) < 1e-9);
  const plane = points.map((p) => (across ? [p[1], p[2]] : [p[0], p[2]]) as [number, number]);
  let sum = 0;
  for (let i = 0; i < plane.length; i++) {
    const [x1, z1] = plane[i]!, [x2, z2] = plane[(i + 1) % plane.length]!;
    sum += x1 * z2 - x2 * z1;
  }
  return Math.abs(sum) / 2;
}

/** A sail's area as drawn: a studding pair is two quadrilaterals. */
export function drawnArea(s: SailShape): number {
  if (s.kind === "studding") return polygonArea(s.points.slice(0, 4)) + polygonArea(s.points.slice(4));
  return polygonArea(s.points);
}

/**
 * A shape drawn at `k` of its size, under another id: a smaller boat sailing as a larger one's class (the
 * jolly boat as the cutter, the-convoy-orders.md, 5). Every number in a shape is a length or a place in
 * metres but a mast's rake (degrees, kept) and a sail's area (square metres, by k²).
 */
export function scaledShape(shape: ShipShape, k: number, id: string): ShipShape {
  const scale = (x: unknown, key = ""): unknown => (typeof x === "number" ? (key === "rake" ? x : key === "area" ? x * k * k : x * k)
    : Array.isArray(x) ? x.map((y) => scale(y))
    : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([key2, y]) => [key2, scale(y, key2)])) : x);
  return { ...(scale(shape) as ShipShape), id };
}

/**
 * How a boat's breadth and depth go with her length: small boats were broad for it. Steel's table of 1805 (docs/references/ships-boats.md) gives the 25 ft cutter 6 ft 10 in by
 * 2 ft 8 in, and the 16 ft one 6 ft by 2 ft 3 in: these powers of the length pass through both.
 */
export const BROAD_BY = 0.29, DEEP_BY = 0.38;

/** A ship's boat drawn at `k` of a larger one's length (T288): a jolly boat is not a cutter seen small, but nearly as broad and as deep. */
export function smallerBoat(shape: ShipShape, k: number, id: string): ShipShape {
  const s = scaledShape(shape, k, id), broad = Maths.pow(k, BROAD_BY), deep = Maths.pow(k, DEEP_BY), h = shape.hull;
  return { ...s, hull: { ...s.hull, beam: h.beam * broad, draught: h.draught * deep, deck: h.deck * deep, rail: h.rail * deep, outline: s.hull.outline.map(([x], i) => [x, h.outline[i]![1] * broad] as const) as typeof s.hull.outline } };
}
