/**
 * What ends the ferrying (T277; the user, 2026-12-29): not a clock but the water. Between the pool and the beach is a flat as high as the sands, and when the ebb leaves too little
 * on it to float a boat there is mud to a man's waist. The boat's officer reports it, once. Whoever is not fetched by midnight has orders to disperse and hide. From outside the
 * sands there is water for one trip: the four go in, and a load of the soldiers, who waited with their friends, comes back in the same boats.
 */
import { beachTold } from "../../src/present/wounded-words.ts";
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { depthAt, tideHeight } from "../../src/coast/coast.ts";
import { onTheLine, PILOTS_FLAT, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";
import { channelStep } from "../../src/orders/channel-aims.ts";
import { ferryLeft, flatDries, lastToBeach, onBeach, soldiersGone, soldiersOf } from "../../src/orders/ferry.ts";
import { lastSeenLantern } from "../../src/orders/lanterns.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { ferryWords } from "../../src/present/service-answers.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
const say = (s: Session, line: string) => execute(s, line).join("\n");
const until = (s: Session, done: (w: World) => boolean, minutes: number) => { let said = ""; for (let i = 0; i < minutes && !done(s.clock.world); i++) said += `\n${say(s, "wait 1")}`; return said; };
const aboard = (w: World) => soldiersOf(w)!.ferried!.aboard;
const count = (said: string, what: RegExp) => (said.match(new RegExp(what, "g")) ?? []).length;

/** At anchor on the pilot's line, darkened: in the pool, or outside the bar; the four landed and met, or aboard yet. */
function lying(t: number, { along = 0, landed = true, autoPause = "off" as "off" | "normal" } = {}): Session {
  const w = start(), me = ours(w);
  Object.assign(me.ship, onTheLine(along, 0), { heading: PILOTS_LINE + 90, u: 0, v: 0, r: 0 });
  for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
  me.crew.helm.order = { kind: "course", heading: PILOTS_LINE + 90 };
  w.t = t; me.lights = "darkened"; delete w.reckoned; delete w.channel!.planning;
  if (landed) { Object.assign(w.shoreParties!.find((p) => p.kind === "passengers")!, { where: "ashore", place: "cove", met: true }); soldiersOf(w)!.place = "cove"; }
  const s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause });
  say(s, "let go the anchor");
  return s;
}

describe("the hour the water fails", () => {
  it("is the tide's, by what each boat floats in over the flat", () => {
    const w = start(), cutter = flatDries(w, "first-cutter", at(17, 30)), jolly = flatDries(w, "jolly-boat", at(17, 30)), here = { x: 0, y: 250 };
    expect(-depthAt(w, here, 0) + tideHeight(w, 0, here)).toBeCloseTo(PILOTS_FLAT.dries, 1);
    expect(depthAt(w, here, cutter)).toBeGreaterThanOrEqual(0.59); expect(depthAt(w, here, cutter + 120)).toBeLessThan(0.6);
    expect(jolly).toBeGreaterThan(cutter); expect(cutter).toBeGreaterThan(at(19, 15)); expect(jolly).toBeLessThan(at(19, 45));
  });
  it("a boat from outside must leave the longer before it", () => {
    const w = lying(at(18, 0)).clock.world, p = soldiersOf(w)!;
    expect(lastToBeach(w, p, "first-cutter", onTheLine(-2350))).toBeLessThan(lastToBeach(w, p, "first-cutter", onTheLine(0)) - 1200);
  });
});

describe("shut in with the boats at it", () => {
  it("they go to and fro till the water fails, and the officer who finds it says so once; no boat is left dry", () => {
    const s = lying(at(18, 50)), w = s.clock.world; soldiersOf(w)!.ferried!.outside = true; // by his order, no boat is kept for the ship's tide
    let said = say(s, "send both boats for the soldiers"), dry = false;
    for (let i = 0; i < 80; i++) { said += `\n${say(s, "wait 1")}`; dry ||= w.ships.slice(1).some((v) => boatOfficerOf(v)?.landing?.dry !== undefined); }
    expect(aboard(w)).toBeGreaterThanOrEqual(13); expect(dry).toBe(false);
    expect(count(said, /to(?: a man's| the) waist/)).toBe(1); expect(said).toMatch(/too little water now to bring a boat in.*drowned/); expect(said).toMatch(/leave them|be left/);
    expect(said).not.toMatch(/\bnine o'clock|by nine/);
    expect(soldiersGone(w)).toBe(true); expect(ferryLeft(w)).toBe(0); expect(soldiersOf(w)!.ferried!.boat).toBeUndefined(); expect(soldiersOf(w)!.ferried!.jolly).toBeUndefined();
    expect(say(s, "bring off the soldiers")).toMatch(/must be left.*too little water/s);
    expect(channelStep(w)!.remind ?? "").not.toMatch(/soldiers/);
  }, 120_000);
  it("a boat that comes too late to the edge of the flat turns back with nobody, and is not left on the mud", () => {
    const s = lying(at(19, 5)), w = s.clock.world; soldiersOf(w)!.ferried!.outside = true;
    say(s, "bring off the soldiers"); until(s, (x) => boatOfficerOf(x.ships.find((v) => v.id === "first-cutter"))?.landing?.stage === "pulling", 20);
    w.t = at(19, 26);
    const said = until(s, (x) => soldiersGone(x), 40);
    expect(said).toMatch(/back with nobody.*Mr Lisle couldn't come to them.*waist/s); expect(aboard(w)).toBe(0); expect(onBeach(w)).toBe(0);
  }, 120_000);
  it("the clock stops for the report", () => {
    const s = lying(at(18, 55), { autoPause: "normal" }), w = s.clock.world; soldiersOf(w)!.ferried!.outside = true;
    say(s, "bring off the soldiers"); let said = ""; for (let i = 0; i < 60 && !/waist/.test(said); i++) said = say(s, "next 10");
    const told = /\[(\d\d):(\d\d)\][^\n]*waist/.exec(said)!; expect(Math.floor(w.t / 60)).toBe(at(Number(told[1]), Number(told[2])) / 60);
    expect(soldiersGone(w)).toBe(true);
  }, 120_000);
});

describe("with no boat at it", () => {
  it("the first lieutenant says once that they must be left, and the next thing is to stand out", () => {
    const s = lying(at(19, 15), { along: -2350 }), w = s.clock.world, said = until(s, (x) => x.t > at(20, 30), 90);
    expect(count(said, /waist/)).toBe(1); expect(said).toMatch(/twenty-two must be left/); expect(channelStep(w)!.remind).toMatch(/stand out to sea/);
  });
  it("the morning's flood is no second chance", () => {
    const s = lying(at(19, 50)), w = s.clock.world; say(s, "wait 1"); w.t = at(28, 30);
    expect(onBeach(w)).toBe(0); expect(say(s, "bring off the soldiers")).toMatch(/must be left/);
  });
});

describe("the commander, as he comes aboard", () => {
  it("says that whoever is not fetched by midnight is to disperse and hide, for the French walk the sands", () => {
    for (const last of [true, false]) expect(beachTold({ what: "kergoat", count: 180, hurt: 120, last })).toMatch(/Kergoat.*midnight.*scatter and hide.*French walk the sands at low water/s);
    expect(ferryWords({ load: 16, left: 88, aboard: 32, name: "cutter", how: "again" })).not.toMatch(/midnight/);
  });
  it("the master has the hour that the water leaves the beach, on the page he begins at, and nobody says nine o'clock", () => {
    const o = start().levelOrders!, all = [...o.lines, ...o.notes!.map((n) => n.text)].join("\n");
    expect(all).toMatch(/By half past seven in the evening the ebb/); expect(all).not.toMatch(/\bnine\b/);
  });
});

describe("from outside the sands", () => {
  const lit = (): Session => { const s = lying(at(17, 25), { along: -2350, landed: false }); until(s, (x) => !!lastSeenLantern(x), 25); return s; };
  it("the first lieutenant says that there is water for one trip and no other, and a yes sends both boats", () => {
    const s = lit(), w = s.clock.world, step = channelStep(w)!;
    expect(step.remind).toMatch(/water for this trip, and for no other.*the cutter and the jolly boat now.*about twenty/); expect(step.remind).not.toMatch(/nine|meet us|outside the bar/);
    say(s, step.yes!); if (w.officers.inquiry) say(s, "yes");
    const said = until(s, (x) => aboard(x) >= 22, 150);
    expect(said).toMatch(/passengers landed.*thirteen of the soldiers in her/s); expect(said).toMatch(/Twenty-two of the royalists are coming off in the boats/); expect(said).toMatch(/Thirteen of the hurt up the side, sir, and nine more to come in the boats/); expect(said).toMatch(/Kergoat has left|he has left|a hundred and fifty-eight in the wood/); expect(said).toMatch(/midnight/);
    expect(aboard(w)).toBe(22); expect(w.t).toBeLessThan(at(20, 0)); expect(count(said, /waist/)).toBeLessThanOrEqual(1);
    expect(say(s, "send both boats for the soldiers")).not.toMatch(/aye aye/); until(s, () => false, 30); expect(aboard(w)).toBe(22);
  }, 120_000);
  it("the cutter sent alone brings back hers only", () => {
    const s = lit(), w = s.clock.world; say(s, "answer with one light, and land the passengers"); if (w.officers.inquiry) say(s, "yes");
    until(s, (x) => aboard(x) > 0, 150); until(s, () => false, 60);
    expect(aboard(w)).toBe(13);
  }, 120_000);
  it("in the pool the cutter lands the four, and the soldiers come down to be sent for", () => {
    const s = lying(at(17, 20), { landed: false }), w = s.clock.world; until(s, (x) => !!lastSeenLantern(x), 25);
    say(s, "answer with one light, and land the passengers"); if (w.officers.inquiry) say(s, "yes");
    const said = until(s, (x) => !!x.service!.ended, 90); expect(said).toMatch(/passengers landed/); expect(said).not.toMatch(/soldiers in her/); expect(aboard(w)).toBe(0); expect(onBeach(w)).toBe(120);
  }, 120_000);
});
