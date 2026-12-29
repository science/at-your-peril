/**
 * The same table as order-table.ts for the ship herself (docs/design/orders-as-aims.md, A5): the helm and the sails, the guns, and the parties ashore.
 * `npx tsx scripts/order-table.ts sail|guns|shore`.
 */
import { createSession } from "../../src/cli/session.ts";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { norm180 } from "../../src/core/angles.ts";
import { KNOT } from "../../src/core/units.ts";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";
import { boatVessel } from "../../src/orders/boats.ts";
import { atQuarters } from "../../src/orders/quarters.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { isSet, presetSet } from "../../src/ship/ship.ts";
import { engaged, frigateAtSea, sail } from "../orders/support.ts";
import { say, until, type Column, type Row } from "./order-table.ts";

const told = (w: World, lines: string[], seconds = 0): World => { const s = createSession(w, { autoPause: "off" }); for (const l of lines) say(s, l); if (seconds) sail(w, seconds); return w; };

/* ---- the helm and the sails: the wind from the north ---- */

const SHIP = /./;
const at = (preset: string, heading: number, speedKn: number, windKn = 13): World => frigateAtSea({ preset, heading, speedKn, windKn });
export const SAIL_ROWS: Row[] = [
  { state: "reaching under topsails", make: () => at("topsails", 90, 5) },
  { state: "close-hauled", make: () => at("plain sail", 65, 6) },
  { state: "running", make: () => at("topsails", 180, 6) },
  { state: "hove to", make: () => { const w = told(at("topsails", 90, 5), ["heave to"]); return until(w, () => Math.abs(ours(w).ship.u) < KNOT, 1200); } },
  { state: "in irons", make: () => at("plain sail", 0, 0) },
  { state: "in stays", make: () => told(at("plain sail", 65, 6), ["tack"], 40) },
  { state: "wearing", make: () => told(at("plain sail", 65, 6), ["wear"], 60) },
  { state: "under bare poles", make: () => at("bare poles", 90, 0) },
  { state: "in a calm", make: () => at("plain sail", 90, 0, 0.5) },
  { state: "the hands making sail", make: () => told(at("topsails", 90, 5), ["set plain sail"], 40) },
  { state: "at quarters", make: () => told(at("topsails", 90, 5), ["beat to quarters"], 400) },
  { state: "a gale, close-reefed", make: () => at("double-reefed topsails", 90, 4, 38) },
].map((r) => ({ ...r, about: SHIP }));

const me = (w: World) => ours(w).ship;
const heads = (deg: number, within = 12) => (w: World): boolean => Math.abs(norm180(me(w).heading - deg)) < within;
const windOn = (w: World): number => Math.sign(norm180(0 - me(w).heading)); // the wind from the north: 1 on the starboard side
const plan = (name: string) => (w: World): boolean => { const v = ours(w); return v.crew.sails.plan === null && (presetSet(v.ship, v.cls) === name || (name === "bare poles" && !Object.values(v.ship.sails).some(isSet))); };
export const SAIL_COLUMNS: Column[] = [
  { order: "tack", say: "tack", done: (w) => windOn(w) === 1 && me(w).u > KNOT, most: 20 },
  { order: "wear", say: "wear", done: (w) => windOn(w) === 1 && me(w).u > KNOT, most: 25 },
  { order: "heave to", say: "heave to", done: (w) => ours(w).crew.manoeuvre?.kind === "heave-to" && Math.abs(me(w).u) < 2 * KNOT, holds: 2, most: 25 },
  { order: "steer east", say: "steer east", done: heads(90), holds: 2, most: 25 },
  { order: "steer west", say: "steer west", done: heads(270), holds: 2, most: 25 },
  { order: "steer south", say: "steer south", done: heads(180), holds: 2, most: 25 },
  { order: "steer north", say: "steer north", done: heads(0), holds: 5, most: 25 },
  { order: "full and by", say: "full and by", done: (w) => Math.abs(Math.abs(norm180(me(w).heading)) - 65) < 15 && me(w).u > KNOT, holds: 2, most: 25 },
  { order: "set plain sail", say: "set plain sail", done: plan("plain sail"), most: 25 },
  { order: "take in all sail", say: "take in all sail", done: plan("bare poles"), most: 25 },
  { order: "reef the topsails", say: "reef the topsails", done: (w) => ["fore-topsail", "main-topsail"].some((id) => (me(w).sails[id]?.reef ?? 0) > 0) && ours(w).crew.sails.plan === null, most: 25 },
  { order: "make three knots", say: "make three knots", done: (w) => Math.abs(me(w).u / KNOT - 3) < 0.6, holds: 2, most: 30 },
  { order: "proceed half a mile", say: "proceed half a mile", done: (w, from) => Math.hypot(me(w).x - from.x, me(w).y - from.y) > 0.4 * 1852 && !ours(w).keepOn, most: 40 },
  { order: "carry on for ten minutes", say: "carry on for ten minutes", done: (w, from) => w.t - from.t >= 600 && !ours(w).keepOn, most: 15 },
  { order: "get her under way", say: "get her under way", done: (w) => me(w).u > KNOT, holds: 1, most: 25 },
];

/* ---- the guns: a French frigate to be fired at, on the starboard beam unless said ---- */

const GUNS = /gun|bear|broadside|load|fir|powder|shot|quarters|clear/i;
const fired = (w: World): boolean => Object.values(ours(w).guns?.state ?? {}).some((g) => g.fired);
const every = (w: World, f: (g: NonNullable<NonNullable<ReturnType<typeof ours>["guns"]>["state"][string]>) => boolean): boolean => { const g = ours(w).guns?.state; return !!g && (ours(w).cls.armament ?? []).filter((x) => x.side === "starboard").every((x) => f(g[x.id]!)); };
export const GUN_ROWS: Row[] = [
  { state: "at sea, nobody near", make: () => at("topsails", 90, 5) },
  { state: "clearing for action", make: () => told(at("topsails", 90, 5), ["beat to quarters"], 60) },
  { state: "at quarters, nobody near", make: () => told(at("topsails", 90, 5), ["beat to quarters"], 500) },
  { state: "at quarters, her abeam", make: () => engaged({ south: 500 }) },
  { state: "at quarters, run out", make: () => told(engaged({ south: 500 }), ["run out the starboard guns"], 60) },
  { state: "at quarters, her out of range", make: () => engaged({ south: 4000 }) },
  { state: "at quarters, her ahead", make: () => engaged({ south: 0, east: 700 }) },
  { state: "firing as they bear", make: () => told(engaged({ south: 500 }), ["fire as they bear", "yes"], 90) },
  { state: "holding for the word", make: () => told(engaged({ south: 500 }), ["run out the starboard guns", "fire on my word"], 60) },
].map((r) => ({ ...r, about: GUNS }));
export const GUN_COLUMNS: Column[] = [
  { order: "beat to quarters", say: "beat to quarters", done: (w) => atQuarters(w), most: 10 },
  { order: "load with round", say: "load with round shot", done: (w) => every(w, (g) => g.loaded?.shot === "round" && !!g.loaded.fresh), most: 12 },
  { order: "load with grape", say: "load with grape", done: (w) => every(w, (g) => g.loaded?.shot === "grape"), most: 12 },
  { order: "run out", say: "run out the starboard guns", done: (w) => every(w, (g) => g.stage === "run-out"), most: 12 },
  { order: "run in", say: "run in the guns", done: (w) => every(w, (g) => g.stage !== "run-out"), most: 12 },
  { order: "fire as they bear", say: "fire as they bear", done: fired, most: 12 },
  { order: "fire a broadside", say: "fire a broadside", done: fired, most: 12 },
  { order: "fire at her rigging", say: "fire at her rigging", done: (w) => ours(w).guns?.aim === "rigging" && fired(w), most: 12 },
  { order: "engage her", say: "engage her", done: fired, most: 25 },
  { order: "cease fire", say: "cease fire", done: (w) => !ours(w).guns?.fire && !ours(w).guns?.broadside, holds: 1, most: 5 },
  { order: "secure the guns", say: "secure the guns", done: (w) => every(w, (g) => g.stage === "secured"), most: 20 },
  { order: "beat the retreat", say: "beat the retreat", done: (w) => !atQuarters(w), most: 10 },
];

/* ---- the party for the shore: the landing's night, the sloop hove to off the cove ---- */

const SHORE = /passengers|party|cutter|boat|cove|beach|Mr Lisle|light/i;
const boat = (w: World) => boatOfficerOf(boatVessel(w));
const night = (): World => landingLevel(1, 29, "flood");
const off = (seconds: number, lines: string[] = ["land the passengers at the cove", "no"]): World => told(night(), lines, seconds);
export const SHORE_ROWS: Row[] = [
  { state: "before the boat is out", make: night },
  { state: "the boat being hoisted out for it", make: () => off(120) },
  { state: "the boat pulling in", make: () => { const w = off(0); return until(w, () => boat(w)?.duty === "landing", 3600); } },
  { state: "the boat five minutes on her way", make: () => { const w = off(0); until(w, () => boat(w)?.duty === "landing", 3600); sail(w, 300); return w; } },
].map((r) => ({ ...r, about: SHORE }));
export const SHORE_COLUMNS: Column[] = [
  { order: "land them", say: "land the passengers at the cove", done: (w) => boat(w)?.duty === "landing", most: 40 },
  { order: "recall the cutter", say: "recall the cutter", done: (w) => ours(w).boatRope?.vessel === "first-cutter" && !ours(w).boatRope?.to, most: 60 },
  { order: "recall the party", say: "recall the party", done: (w) => ours(w).boatRope?.vessel === "first-cutter" && !ours(w).boatRope?.to, most: 60 },
  { order: "belay the landing", say: "belay the landing", done: (w) => !ours(w).boats.landAfter && boat(w)?.duty !== "landing", holds: 3, most: 60 },
  { order: "show a light", say: "show one light to the shore", done: () => false, most: 6 },
];
