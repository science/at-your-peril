/**
 * Every state against every order (docs/design/orders-as-aims.md, A6): the ship's boat, and her anchors, put into each state they can be in, given each
 * order the captain can give of them, and left alone for a while. The rule: **what he wanted has come about, or somebody has said why not.** An order
 * accepted and then nothing, or refused as done already when it is not, is the fault this looks for (the user's cutter, 2026-12-27).
 *
 * `scripts/order-table.ts` plays the whole table and prints it; `test/orders/order-table.test.ts` holds the part of it that can be played in a test.
 */
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { bandX, anchorage } from "../anchoring/support.ts";
import { TEST_ORIGIN } from "../coast/support.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { awayBoat, carryOutSignal, obeyRecall, officerOf } from "../../src/orders/boat-officer.ts";
import { boatVessel, hoistOut } from "../../src/orders/boats.ts";
import type { PrizeStep } from "../../src/orders/prizes.ts";
import { cloneWorld, createWorld, ours, stepWorld, type World } from "../../src/orders/world.ts";
import { norm180 } from "../../src/core/angles.ts";
import { KNOT, NAUTICAL_MILE } from "../../src/core/units.ts";

const F5 = { closeHauledTwa: 61.875, madeGoodTwa: 68 };

/** `done`, it came about; `asked`, he put a question on it, and has had no answer; `told`, he said why not; `HEARD`, the order was not understood; `SILENT`, nothing of these. */
export type Verdict = "done" | "asked" | "told" | "HEARD" | "SILENT";
export interface Outcome { state: string; order: string; verdict: Verdict; minutes: number; answer: string; later: string[] }
export interface Row { state: string; make: () => World; /** What a later line must speak of to count (the boat and the anchors, left out). */ about?: RegExp }
export interface Column { order: string; say: string; /** He has what he wanted. */ done: (w: World, from: World0) => boolean; /** It must hold so long (min) to count. */ holds?: number; /** Left alone so long (min). */ most?: number }
/** What is wanted of the world as it was when the order was given. */
export interface World0 { x: number; y: number; t: number; out: number }

export const say = (s: Session, l: string): string => execute(s, l).join("\n");
export const cutter = (w: World) => boatVessel(w);
export const off = (w: World): number => { const b = cutter(w); return b ? Math.hypot(b.ship.x - ours(w).ship.x, b.ship.y - ours(w).ship.y) : 0; };
export const roped = (w: World): boolean => ours(w).boatRope?.vessel === "first-cutter" && !ours(w).boatRope?.to;

/** An answer that takes the order, or says that it is being done or has been. Anything else says why it cannot be. */
const TAKEN = /aye aye|already(?!, sir: to stop)|answers the hail|flying, sir|making sail now|on her way back|hailing the|Let go, sir|Cut, sir|We are coming to now|now, sir\b/i;
/** Taken, with what stands in the way said in the same breath. */
const BUT = /\. But |no order to fire yet|wait for your word|when we beat to quarters/;
/** Lines that are only the routine of it, and tell the captain nothing of an order gone wrong. */
const ROUTINE = /Should the cutter signal|answers our (?:recall|signal)|answers the signal|hoisted out|manned|she casts off|is away|made a signal|Signal from the|preparative|could carry|more sail|under way|sail\b.*set/i;

/**
 * Play one order given in one state: the answer, whether it came about, and what was said of it afterward. With `enough`, no longer than it takes to know
 * that it is not broken: once he has asked, or has said something of it, nothing that comes after can make it silent.
 */
export function play(row: Row, col: Column, enough = false): Outcome {
  const w = row.make(), s = createSession(w, { autoPause: "off" });
  say(s, "wait 1");
  const v = ours(w), from: World0 = { x: v.ship.x, y: v.ship.y, t: w.t, out: tackleOf(v)[0]?.out ?? 0 };
  const answer = say(s, col.say), later: string[] = [], about = row.about ?? /cutter|boat|anchor|cable|capstan|recall|Mr Lisle|sweeps|head to wind/i;
  if (/don't understand/.test(answer)) return { state: row.state, order: col.order, answer, verdict: "HEARD", minutes: 0, later };
  let minutes = 0, held = 0;
  const most = col.most ?? 30, holds = col.holds ?? 0;
  const at = { state: row.state, order: col.order, answer: answer.replace(/\n/g, " / ") };
  const verdict = (): Verdict => { const all = [answer, ...later].join("\n"); return /[Ss]hall (?:I|we)\b/.test(all) ? "asked" : !TAKEN.test(answer) || BUT.test(answer) || later.length ? "told" : "SILENT"; };
  for (; minutes <= most; minutes++) {
    if (enough && verdict() !== "SILENT") break;
    if (col.done(s.clock.world, from)) { if (++held > holds) return { ...at, verdict: "done", minutes: minutes - holds, later }; } else held = 0;
    for (const l of say(s, "wait 1").split("\n")) if (/^\[/.test(l.trim()) && about.test(l) && !ROUTINE.test(l)) later.push(`+${minutes + 1} ${l.trim()}`);
  }
  return { ...at, verdict: verdict(), minutes, later };
}

/* ---- the boat ---- */

type Told = [string, ((w: World) => PrizeStep) | null];
const TOLD: Told[] = [
  ["", null], [", told to follow us", () => ({ kind: "follow" })], [", told to heave to", () => ({ kind: "heave-to" })],
  [", told to steer north", () => ({ kind: "course", heading: 0 })], [", told to keep half a mile off", (w) => ({ kind: "keep-from", vessel: ours(w).id, miles: 0.5 })],
];

const sea = (kn: number, hour = 8): World => createWorld({ cls: APOLLO, name: "Apollo", preset: kn ? "topsails" : "bare poles", heading: 0, speedKn: kn, wind: { from: 270, kn: 9 }, seed: 3, weatherliness: F5, t: (hour - 8) * 3600 });
export function until(w: World, done: () => boolean, most = 3600): World { for (let i = 0; i < most * 2 && !done(); i++) stepWorld(w); if (!done()) throw new Error("the state was not reached"); return w; }
/** The frigate under bare poles, her cutter manned alongside. */
export const alongside = (hour?: number): World => { const w = sea(0, hour); if (!hoistOut(w).ok) throw new Error("not hoisted out"); return until(w, () => roped(w) && !ours(w).boats.work); };
/** The cutter so far off (m), on her errand, and told what she was told since. */
export function away(duty: "leading" | "returning" | "lying-to", told: Told[1], o: { m?: number; hour?: number; kn?: number } = {}): World {
  const w = alongside(o.hour), m = (o.m ?? 300) * Math.SQRT1_2;
  if (!awayBoat(w, undefined, [{ x: 0, y: 6000 }]).ok) throw new Error("not sent away");
  const a = officerOf(w)!, me = ours(w), b = cutter(w)!;
  me.boatRope = null;
  Object.assign(a, { duty: "leading", clear: true, from: { x: 0, y: 0 }, course: [{ x: 0, y: 6000 }], leg: 0, sheer: 0 });
  Object.assign(b.ship, { x: me.ship.x + m, y: me.ship.y + m, u: 0, v: 0 });
  if (duty === "returning") obeyRecall(w, b, a, null);
  if (duty === "lying-to") a.duty = "lying-to"; else if (duty === "leading" && !told) carryOutSignal(w, b, [{ kind: "course", heading: 0 }], null), carryOutSignal(w, b, [{ kind: "annul" }], null); // her sails set, as they would be
  if (told) carryOutSignal(w, b, [told(w)], null);
  if (o.kn) { const s = createSession(w, { autoPause: "off" }); say(s, "set the topsails"); say(s, "steer north"); me.ship.u = o.kn * KNOT; }
  return w;
}

export const BOAT_ROWS: Row[] = [
  { state: "aboard", make: () => sea(0) },
  { state: "aboard, the ship at five knots", make: () => sea(5) },
  { state: "being hoisted out", make: () => { const w = sea(0); hoistOut(w); return until(w, () => w.t > 120); } },
  { state: "alongside", make: () => alongside() },
  { state: "making sail to go", make: () => { const w = alongside(); awayBoat(w); return w; } },
  { state: "in tow astern", make: () => { const w = alongside(), s = createSession(w, { autoPause: "off" }); say(s, "veer the cutter astern"); return until(w, () => officerOf(w)?.duty === "in-tow"); } },
  ...(["leading", "returning", "lying-to"] as const).flatMap((duty) => TOLD.map(([words, told]) => ({ state: `${{ leading: "out", returning: "coming back", "lying-to": "lying to at the end" }[duty]}${words}`, make: () => away(duty, told) }))),
  ...TOLD.flatMap(([words, told]) => [
    { state: `out, half a mile${words}`, make: () => away("leading", told, { m: 926 }) },
    { state: `out, by night${words}`, make: () => away("leading", told, { m: 926, hour: 23 }) },
    { state: `coming back, by night${words}`, make: () => away("returning", told, { m: 926, hour: 23 }) },
    { state: `out, three miles${words}`, make: () => away("leading", told, { m: 5556 }) },
    { state: `coming back, the ship at five knots${words}`, make: () => away("returning", told, { kn: 5 }) },
  ]),
];

const still = (w: World): boolean => { const b = cutter(w); return !!b && Math.hypot(b.ship.u, b.ship.v) < 0.5 && !roped(w); };
export const BOAT_COLUMNS: Column[] = [
  { order: "recall", say: "recall the cutter", done: roped, most: 40 },
  { order: "bring forward", say: "bring the cutter forward", done: roped, most: 40 },
  { order: "follow us", say: "signal the cutter to follow us", done: (w) => !!cutter(w) && !roped(w) && off(w) < 3.5 * 185.2, holds: 5, most: 40 },
  { order: "heave to", say: "signal the cutter to heave to", done: still, holds: 5, most: 20 },
  { order: "steer north", say: "signal the cutter to steer north", done: (w) => { const b = cutter(w); return !!b && !roped(w) && b.ship.u > 0.5 && Math.abs(norm180(b.ship.heading)) < 25; }, holds: 2, most: 20 },
  { order: "keep half a mile off", say: "signal the cutter to keep half a mile from us", done: (w) => !roped(w) && off(w) > 0.45 * NAUTICAL_MILE, holds: 2, most: 40 },
  { order: "annul", say: "signal the cutter annul", done: (w) => !!officerOf(w) && !officerOf(w)!.signalled, most: 15 },
  { order: "hoist in", say: "hoist in the cutter", done: (w) => !cutter(w) && ours(w).boats.boats["first-cutter"]?.stage === "stowed", most: 50 },
  { order: "hoist out", say: "hoist out the cutter", done: (w) => !!cutter(w), most: 30 },
  { order: "away", say: "away the cutter", done: (w) => off(w) > 80, most: 30 },
  { order: "tow astern", say: "veer the cutter astern", done: (w) => officerOf(w)?.duty === "in-tow", most: 50 },
];

/* ---- the anchors ---- */

/** The sloop at her anchorage, eleven fathoms over sand, a moderate westerly; her cables bent or not. */
export const roads = (o: { bent?: boolean; kn?: number } = {}): World => {
  const w = createWorld({ cls: ALBATROSS, name: "Pelican", preset: o.kn ? "topsails" : "bare poles", heading: o.kn ? 0 : 270, speedKn: o.kn ?? 0, wind: { from: 270, kn: 12 }, seed: 1, weatherliness: F5, origin: TEST_ORIGIN, coast: anchorage() });
  Object.assign(ours(w).ship, { x: bandX("sand"), y: 0 });
  if (o.bent ?? true) for (const a of tackleOf(ours(w))) if (a.id !== "sheet") { a.bent = true; a.where = a.id.endsWith("bower") ? "cock-billed" : a.where; }
  return w;
};
/** Said, and run on till it is so. */
const after = (w: World, lines: string[], done?: () => boolean): World => { const s = createSession(w, { autoPause: "off" }); for (const l of lines) say(s, l); return done ? until(w, done, 7200) : w; };
const best = (w: World) => tackleOf(ours(w)).find((a) => a.id === "best-bower")!;
const riding = (): World => { const w = roads(); return after(w, ["let go the anchor"], () => best(w).where === "down" && !best(w).work && w.t > 900); };
const heaving = (): World => { const w = riding(); after(w, ["weigh anchor"]); return until(w, () => w.t > 1020); };

export const ANCHOR_ROWS: Row[] = [
  { state: "under way, cables not bent", make: () => roads({ bent: false, kn: 4 }) },
  { state: "under way, ready", make: () => roads({ kn: 4 }) },
  { state: "lying under bare poles, ready", make: () => roads() },
  { state: "cables being bent", make: () => after(roads({ bent: false }), ["bend the cables"]) },
  { state: "coming to", make: () => after(roads({ kn: 4 }), ["come to an anchor", "wait 1"]) },
  { state: "just let go", make: () => after(roads(), ["let go the anchor"]) },
  { state: "at anchor", make: riding },
  { state: "at anchor, topsails set", make: () => after(riding(), ["set the topsails", "wait 3"]) },
  { state: "hove in short", make: () => { const w = riding(); after(w, ["heave in to a short stay"]); return until(w, () => !best(w).work, 3600); } },
  { state: "weighing, hove in", make: heaving },
  { state: "weighing, at the bow", make: () => { const w = heaving(); return until(w, () => best(w).where !== "down", 3600); } },
  { state: "two anchors down", make: () => { const w = riding(); return after(w, ["let go the small bower", "wait 5"]); } },
  { state: "slipped, close by", make: () => after(riding(), ["slip the cable", "wait 2"]) },
];

const got = (w: World): boolean => tackleOf(ours(w)).every((a) => a.where !== "down" && a.where !== "weighing");
const fast = (w: World): boolean => tackleOf(ours(w)).some((a) => a.where === "down");
export const ANCHOR_COLUMNS: Column[] = [
  { order: "let go", say: "let go the anchor", done: (w) => best(w).where === "down" || fast(w), holds: 3, most: 30 },
  { order: "come to an anchor", say: "come to an anchor", done: (w) => fast(w) && !ours(w).comingTo, holds: 3, most: 45 },
  { order: "moor her, head east", say: "moor her with her head to the east", done: (w) => fast(w) && !ours(w).comingTo && !ours(w).ship.aground && Math.abs(norm180(ours(w).ship.heading - 90)) < 45, holds: 2, most: 60 },
  { order: "round her up", say: "round her up into the wind", done: (w) => Math.abs(norm180(ours(w).ship.heading - 270)) < 25 && ours(w).ship.u < 0.4, holds: 1, most: 15 },
  { order: "let go the small bower", say: "let go the small bower", done: (w) => tackleOf(ours(w)).find((a) => a.id === "small-bower")!.where === "down", most: 30 },
  { order: "veer to seventy fathoms", say: "veer to seventy fathoms", done: (w) => tackleOf(ours(w)).some((a) => a.where === "down" && a.out > 122), most: 20 },
  { order: "heave in short", say: "heave in to a short stay", done: (w) => tackleOf(ours(w)).some((a) => a.where === "down" && a.out < 32 && !a.work), most: 40 },
  { order: "weigh", say: "weigh anchor", done: got, most: 60 },
  { order: "slip", say: "slip the cable", done: got, most: 15 },
  { order: "cut", say: "cut the cable", done: got, most: 5 },
  { order: "recover", say: "recover the anchor", done: (w) => tackleOf(ours(w)).every((a) => a.where === "stowed" || a.where === "cock-billed"), most: 75 },
  { order: "belay weighing", say: "belay weighing", done: (w) => !tackleOf(ours(w)).some((a) => a.work?.kind === "heave"), holds: 2, most: 5 },
  { order: "get her under way", say: "get her under way", done: (w) => got(w) && ours(w).ship.u > 0.7, holds: 2, most: 75 },
  { order: "heave to", say: "heave to", done: (w) => ours(w).crew.manoeuvre?.kind === "heave-to" || fast(w), holds: 2, most: 30 },
];

/** A part of the work for one of several workers. */
export function* cases(rows: readonly Row[], cols: readonly Column[]): Generator<[Row, Column]> { for (const r of rows) for (const c of cols) yield [r, c]; }

/** What is broken in a part of the table, "order | state: verdict", but for those already known of. */
export function broken(rows: readonly Row[], cols: readonly Column[], owed: readonly string[] = []): string[] {
  const out: string[] = [];
  for (const r of rows) {
    const reached = r.make(), row = { ...r, make: () => cloneWorld(reached) }; // the state reached once, and a copy of it given each order
    for (const c of cols) {
      const x = play(row, c, true), id = `${c.order} | ${r.state}`;
      if ((x.verdict === "SILENT" || x.verdict === "HEARD") !== owed.includes(id)) out.push(`${id}: ${x.verdict} (${x.answer.slice(0, 120)})`);
    }
  }
  return out;
}
