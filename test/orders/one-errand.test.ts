/**
 * Every pair of orders about a boat, one after the other, in each state she can be in: one errand is left, the last one ordered, and the status, the answer and what is done agree
 * (the user's play, 2026-12-29; src/orders/boat-errand.ts). With test/orders/order-table-boats.test.ts, which holds each order by itself.
 */
import { describe, expect, it } from "vitest";
import { landAfterOf, toHoistIn, toVeer } from "../../src/crew/boats.ts";
import { jollyAt } from "../../src/orders/boat-errand.ts";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";
import { boatInPlace, boatsReport, boatVessel } from "../../src/orders/boats.ts";
import { seatedIn } from "../../src/orders/seats.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { minutesWords } from "../../src/present/view.ts";
import { boatNow } from "../../src/present/boat-now.ts";
import type { Session } from "../../src/cli/session.ts";
import { keptWorld } from "../support/kept.ts";
import { at, bothOut, copy, four, inPool, lightAnswered, say, sessionOf, soldiers, until } from "../support/pool.ts";

type Errand = "hoist" | "tow" | "ashore" | "bar" | "out";

/** Everything the boat is still to do, wherever it is kept. More than one is the fault. */
function errands(w: World, id: string): Errand[] {
  const me = ours(w), b = me.boats, o = boatOfficerOf(boatVessel(w, id)), g = w.channel?.guide, j = id === "jolly-boat" ? jollyAt(w) : null, f = soldiers(w).ferried;
  const out = new Set<Errand>();
  if ((b.work?.boat === id && b.work.kind === "hoist-in") || toHoistIn(b).includes(id) || (b.later?.boat === id && b.later.then === "stowed")) out.add("hoist");
  if (toVeer(b).includes(id) || b.towOut === id || (b.later?.boat === id && b.later.then === "tow")) out.add("tow");
  if (landAfterOf(b, id) || seatedIn(w, id)?.sent || (b.later?.boat === id && b.later.then === "ashore") || (j === "soldiers" && !f!.jolly!.then) || (o?.landing && o.landing.stage !== "standing-out")) out.add("ashore");
  if ((j === "bar" && g!.stage !== "coming") || (j === "soldiers" && /lie|lead/.test(f!.jolly!.then ?? ""))) out.add("bar");
  return [...out];
}

const ORDERS: Record<string, { say: (b: string) => string; want: Errand | null }> = {
  tow: { say: (b) => `tow the ${b}`, want: "tow" },
  "bring up": { say: (b) => `bring up the ${b}`, want: null },
  "hoist in": { say: (b) => `hoist in the ${b}`, want: "hoist" },
  man: { say: (b) => `man the ${b}`, want: null },
  "send ashore": { say: (b) => `send the ${b} ashore`, want: "ashore" },
  "send the four": { say: (b) => `send the passengers ashore in the ${b}`, want: "ashore" },
  bar: { say: () => "send the jolly boat to lie at the bar with a lantern", want: "bar" },
  belay: { say: (b) => `belay the ${b}`, want: null },
};

/** The jolly boat, the four gone in the cutter and the soldiers not yet down. */
const once = (make: () => { s: Session; w: World }) => { const kept = keptWorld(() => make().w); return () => { const w = kept(); return { w, s: sessionOf(w) }; }; };
const out = once(() => { const g = bothOut(at(16, 50)); lightAnswered(g.w); return g; });
const gone = once(() => { const g = out(); say(g.s, "send the passengers in the cutter"); until(g.s, () => four(g.w).where === "boat", 15); say(g.s, "wait 1"); return g; });
const alongside = once(() => { const g = gone(); say(g.s, "bring up the jolly boat"); until(g.s, () => boatInPlace(g.w) === "jolly-boat", 5); return g; });
const then = (make: () => { s: Session; w: World }, line: string, wait = 0) => () => { const g = make(); say(g.s, line); if (wait) say(g.s, `wait ${wait}`); return g; };
const aboard = once(() => { const g = alongside(); say(g.s, "hoist in the jolly boat"); until(g.s, () => !boatVessel(g.w, "jolly-boat") && !ours(g.w).boats.work, 10); return g; });

const JOLLY_STATES: Record<string, () => { s: Session; w: World }> = {
  "in tow": gone,
  alongside,
  "being hauled up": then(gone, "bring up the jolly boat"),
  "waiting to be hauled up": () => { const g = out(); say(g.s, "send the passengers in the cutter"); say(g.s, "bring up the jolly boat"); return g; },
  "hooking on": then(alongside, "hoist in the jolly boat", 0.5),
  swinging: () => { const g = alongside(); say(g.s, "hoist in the jolly boat"); until(g.s, () => !boatVessel(g.w, "jolly-boat"), 6); return g; },
  "aboard at the davits": aboard,
  "being lowered": then(aboard, "man the jolly boat", 0.5),
  "manned for the soldiers": then(gone, "send the jolly boat ashore", 0.5),
  "in for the soldiers": then(gone, "send the jolly boat ashore", 4),
  "at the bar": then(gone, "send the jolly boat to lie at the bar with a lantern", 12),
};
const CUTTER_STATES: Record<string, () => { s: Session; w: World }> = {
  "aboard on the booms": () => { const g = inPool(at(16, 50)); lightAnswered(g.w); return g; },
  "being hoisted out": () => { const g = inPool(at(16, 50)); lightAnswered(g.w); say(g.s, "hoist out the cutter"); say(g.s, "wait 1"); return g; },
  alongside: out,
  "in tow": () => { const g = out(); say(g.s, "tow the cutter"); return g; },
  "the four getting in": () => { const g = out(); say(g.s, "send the passengers in the cutter"); say(g.s, "wait 4"); return g; },
  "the four sitting in her": () => { const g = bothOut(at(16, 40)); lightAnswered(g.w); say(g.s, "put the passengers in the cutter"); until(g.s, () => ours(g.w).boats.seats?.going === 0, 14); return g; },
  "hooking on": () => { const g = out(); say(g.s, "hoist in the cutter"); say(g.s, "wait 0.5"); return g; },
};

/** He did not take it: a question, or why it cannot be. */
const NOT_TAKEN = /Shall (?:we|I)|I don't|We've nobody|There's nobody|has the four to land first|can't be|not in hand|Nothing/i;

function faults(id: string, name: string, state: string, make: () => { w: World }, orders: string[]): string[] {
  const bad: string[] = [], back = (b: string, said: string) => b === "belay" && /We'll hoist her up to the davits again|swayed? in/.test(said); // half way down: up she goes
  const from = make().w;
  for (const a of orders) {
    const one = copy(from);
    const first = say(one.s, ORDERS[a]!.say(name)), x = errands(one.w, id);
    if (/don't understand/i.test(first)) bad.push(`${state} | ${a}: ${first}`);
    if (x.length > 1) bad.push(`${state} | ${a}: ${x.join(" and ")} left: ${first}`);
    if (!NOT_TAKEN.test(first) && ORDERS[a]!.want === null && x.length && !(a === "man" && x[0] === "ashore") && !back(a, first) && !/bar/.test(state)) bad.push(`${state} | ${a}: ${x[0]} still stands: ${first}`);
    for (const b of orders) {
      const two = copy(one.w), was = errands(two.w, id), said = say(two.s, ORDERS[b]!.say(name)), left = errands(two.w, id), want = ORDERS[b]!.want;
      if (!!boatVessel(two.w, id) !== (ours(two.w).boats.boats[id]!.stage === "afloat" || ours(two.w).boats.work?.boat === id && !!boatVessel(two.w, id))) bad.push(`${state} | ${a}, then ${b}: in the water and aboard at once`);
      const where = `${state} | ${a}, then ${b}: "${said.replace(/\n/g, " / ")}"`;
      if (left.length > 1) bad.push(`${where} leaves ${left.join(" and ")}`);
      if (NOT_TAKEN.test(said)) continue;
      if (want && left.length && left[0] !== want) bad.push(`${where} leaves ${left[0]}`);
      if (want === "ashore" && !left.length) bad.push(`${where} sends her nowhere`);
      if (want === null && left.length && !back(b, said) && !(b === "man" && left[0] === "ashore") && !(b === "man" && left[0] === "bar") && !(b === "belay" && was.join() === left.join() && /goes on/.test(said))) bad.push(`${where} leaves ${left[0]}`);
      // What is said of her agrees with it: never hoisted in, unless that is what stands.
      const now = `${boatNow(two.w, id)} | ${boatsReport(two.w, minutesWords)}`;
      if (left[0] !== "hoist" && new RegExp(`(?:[Hh]oisting (?:in |up )?the ${name}|to be hoisted in)`).test(now)) bad.push(`${where} says ${now}`);
      if (left[0] === "ashore" && !/soldiers|beach|passengers|shove off/.test(now)) bad.push(`${where} says ${now}`);
    }
  }
  return bad;
}

describe("one errand for a boat, the last one ordered", () => {
  it.each(Object.entries(JOLLY_STATES))("the jolly boat, the four gone in the cutter: %s", (state, make) => { expect(faults("jolly-boat", "jolly boat", state, make, Object.keys(ORDERS).filter((k) => k !== "send the four"))).toEqual([]); }, 300_000);
  // Sent with the four named: with nothing said of them he asks first, and no errand is left till he is answered (four-asked.test.ts).
  it.each(Object.entries(CUTTER_STATES))("the cutter, before the four are gone: %s", (state, make) => { expect(faults("first-cutter", "cutter", state, make, [...Object.keys(ORDERS).filter((k) => k !== "bar" && k !== "send ashore" && k !== "send the four"), "send the four"])).toEqual([]); }, 300_000);

  it.each(["hoist in", "tow", "bring up", "send ashore"])("left alone after it, the last order is what is done with the jolly boat: %s", (b) => {
    for (const state of ["in tow", "alongside", "hooking on", "aboard at the davits", "in for the soldiers"]) for (const a of ["hoist in", "send ashore"]) {
      if (a === b) continue;
      const g = copy(JOLLY_STATES[state]!().w);
      say(g.s, ORDERS[a]!.say("jolly boat")); say(g.s, ORDERS[b]!.say("jolly boat")); say(g.s, "wait 12");
      const st = ours(g.w).boats.boats["jolly-boat"]!.stage, o = boatOfficerOf(boatVessel(g.w, "jolly-boat")), where = `${state}: ${a}, ${b}`;
      if (b === "hoist in") expect(st, where).not.toBe("afloat");
      else if (b === "tow") expect(o?.duty ?? (jollyAt(g.w) ? "home yet" : st), where).toMatch(/in-tow|home yet/);
      else if (b === "bring up") expect(boatInPlace(g.w) === "jolly-boat" || !!jollyAt(g.w) || st === "stowed", where).toBe(true);
      else expect(jollyAt(g.w), where).toBe("soldiers");
    }
  }, 300_000);
});
