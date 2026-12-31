/**
 * The anchorage's written orders (tickets.md T93, item 1; the user's UAT of the anchorage, 2026-12-18: "the goals
 * unclear", they let go and then made sail with the anchor down). In period form, as the landing's: the aim, the place
 * with its bearing and distance, what is expected, and what ends the day; the aim of the moment in the status, and the
 * first lieutenant's reminder of the next step (src/orders/level-orders.ts).
 */
import { describe, expect, it } from "vitest";
import { ANCHORAGE, anchorageLevel } from "../../src/cli/anchorage-level.ts";
import { startLevel } from "../../src/cli/game.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { anchorageStep } from "../../src/orders/anchorage-aims.ts";
import { leeRoomPoint } from "../../src/orders/pilotage.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { levelAim, REMIND_AFTER } from "../../src/orders/level-orders.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { depthAt } from "../../src/coast/coast.ts";
import { CABLE, knots } from "../../src/core/units.ts";

function run(w: World, seconds: number): GameEvent[] {
  const all: GameEvent[] = [];
  for (let i = 0; i < seconds * 2; i++) all.push(...stepWorld(w));
  return all;
}

/** Her best bower down at the anchorage, with this many times the depth veered. */
function riding(w: World, scope: number): void {
  const a = tackleOf(ours(w)).find((x) => x.id === "best-bower")!, place = w.levelOrders!.places![0]!;
  for (const x of tackleOf(ours(w))) x.bent = true;
  a.where = "down";
  a.at = { x: place.x, y: place.y };
  a.out = scope * depthAt(w, a.at);
}

describe("the anchorage's written orders", () => {
  it("are on the world, from Captain d'Auvergne, with the anchorage among their places", () => {
    const w = anchorageLevel(1);
    expect(w.levelOrders).toMatchObject({ id: "anchorage", from: "Captain Philippe d'Auvergne, Prince de Bouillon, at Jersey" });
    expect(w.levelOrders!.places!.map((p) => p.id)).toEqual(["anchorage"]);
  });

  it("say where, what is expected, the coasters, and what ends the day", () => {
    const text = anchorageLevel(1).levelOrders!.lines.join(" ");
    expect(text).toMatch(/now bears south, about [a-z]+ cables of you/);
    expect(text).toMatch(/nine fathoms/);
    expect(text).toMatch(/gale/);
    expect(text).toMatch(/second anchor/);
    expect(text).toMatch(/coaster/);
    expect(text).toMatch(/midnight/);
    expect(text).toMatch(/at your peril\.$/);
  });

  it("put the anchorage where the lead gives about nine fathoms in the cove", () => {
    const w = anchorageLevel(1), place = w.levelOrders!.places![0]!;
    expect(depthAt(w, place) / 1.8288).toBeGreaterThan(8);
    expect(depthAt(w, place) / 1.8288).toBeLessThan(11);
  });
});

describe("the anchorage's aim of the moment", () => {
  it("at the start: have the cables bent and stand in", () => {
    const w = anchorageLevel(1);
    stepWorld(w);
    expect(levelAim(w)).toBe("Have the cables bent, and stand in to the anchorage in the cove.");
  });

  it("the cables bent: bring her to an anchor in about nine fathoms", () => {
    const w = anchorageLevel(1);
    for (const a of tackleOf(ours(w))) a.bent = true;
    expect(anchorageStep(w)?.aim).toBe("Bring her to an anchor in the cove, in about nine fathoms.");
  });

  it("riding to one anchor at a short scope as it comes on to blow: veer, and let go a second anchor", () => {
    const w = anchorageLevel(1);
    riding(w, 5);
    w.wind.meanSpeed = knots(32);
    expect(anchorageStep(w)?.aim).toMatch(/^Ride out the gale: veer to the long service, and let go a second anchor/);
    expect(anchorageStep(w)?.remind).toMatch(/\(veer to the long service\)$/);
  });

  it("at the long service, or in a moderate wind: ride it out, and keep her off the rocks", () => {
    const w = anchorageLevel(1);
    riding(w, 7);
    w.wind.meanSpeed = knots(32);
    expect(anchorageStep(w)?.aim).toBe("Ride out the gale at your anchors, and keep her off the rocks.");
    riding(w, 5);
    w.wind.meanSpeed = knots(12);
    expect(anchorageStep(w)?.aim).toBe("Ride out the gale at your anchors, and keep her off the rocks.");
  });

  it("slipped to go out to the stranger in sight: she comes first and not the anchorage, or he would be asked to anchor and to slip by turns", () => {
    const w = anchorageLevel(1), id = w.convoy!.vessels[0]!.id, her = w.ships.find((v) => v.id === id)!.ship, me = ours(w);
    riding(w, 5);
    tackleOf(me).find((x) => x.id === "best-bower")!.where = "slipped";
    // Out of sight, the berth is what there is to go to.
    expect(anchorageStep(w)?.remind).toMatch(/\(anchor in nine fathoms\)$/);
    her.x = me.ship.x + 4 * CABLE; her.y = me.ship.y;
    run(w, 60);
    expect(anchorageStep(w)?.remind).toMatch(/^We've slipped, sir, and .* bears .*\. \(make for .*; or anchor in nine fathoms\)$/);
  });

  it("the stranger taken: done", () => {
    const w = anchorageLevel(1);
    riding(w, 7);
    w.convoy!.vessels[0]!.state = "taken";
    expect(anchorageStep(w)?.aim).toMatch(/^Done: .* is taken\./);
  });
});

describe("the first lieutenant's reminder at the anchorage", () => {
  it("after twenty minutes with no order, the anchorage's bearing and the cables not bent", () => {
    const w = anchorageLevel(1);
    const said = run(w, REMIND_AFTER + 30).filter((e) => e.type === "LevelReminder");
    expect(said.length).toBe(1);
    expect(describeEvent(said[0]!, w)).toMatch(/^First lieutenant: The anchorage bears [a-z ,-]+, sir, and the cables are not bent\. \(have the cables bent\)$/);
  });
});

describe("the anchorage's written orders at the terminal", () => {
  function anchorage() {
    const r = startLevel("anchorage", { seed: 1, autoPause: "off", station: null, save: null, replay: null });
    if ("error" in r) throw new Error(r.error);
    return r;
  }

  it("are printed when the level opens and read again by 'orders'", () => {
    const r = anchorage();
    expect(r.lines.join("\n")).toMatch(/YOUR ORDERS \(from Captain Philippe d'Auvergne, Prince de Bouillon, at Jersey\)/);
    expect(execute(r.session, "orders").join("\n")).toMatch(/YOUR ORDERS [\s\S]*nine fathoms/);
  });

  it("put the aim of the moment in the status", () => {
    const { session } = anchorage();
    execute(session, "wait 1");
    expect(execute(session, "status").join("\n")).toMatch(/Aim: Have the cables bent, and stand in to the anchorage/);
  });
});

describe("'make for the anchorage' brought to an end (J6, the mission 2 UAT, 2026-12-18)", () => {
  it("the master says she is at the anchorage, with the lead's depth and ground, and heaves her to there", () => {
    // The level's westerly: where she is to anchor he wants only ten minutes' room, and has it (LEE_ROOM_READY).
    const w = anchorageLevel(1);
    const s = createSession(w, { autoPause: "off" });
    execute(s, "make for the anchorage");
    const events: GameEvent[] = [];
    for (let i = 0; i < 120 * 120 && !events.some((e) => e.type === "OrderCompleted"); i++) events.push(...stepWorld(w));
    const done = events.find((e) => e.type === "OrderCompleted")!;
    expect(describeEvent(done, w)).toMatch(/^Master: We're at the anchorage, sir: (a quarter less )?[a-z-]+ fathoms( and a (quarter|half))?(, sand)?\. I'll heave her to here\.$/);
    for (let i = 0; i < 5 * 120; i++) stepWorld(w);
    const me = ours(w).ship;
    expect(Math.hypot(me.x - ANCHORAGE.x, me.y - ANCHORAGE.y)).toBeLessThan(2 * CABLE);
    expect(me.u).toBeLessThan(knots(1.5));
  });
});

describe("heaving to with room to leeward (the coordinator and ce, 2026-12-18)", () => {
  it("a southerly, blowing out of the cove: the anchorage itself", () => {
    const w = anchorageLevel(1), v = ours(w);
    w.wind.meanDir = 180;
    expect(leeRoomPoint(w, v, ANCHORAGE)).toEqual({ x: ANCHORAGE.x, y: ANCHORAGE.y });
  });

  it("the level's westerly, at a place she is not to anchor at: hove to she would forereach onto the cove's head, so he lies out toward its mouth", () => {
    const w = anchorageLevel(1), v = ours(w);
    const p = leeRoomPoint(w, v, ANCHORAGE), off = Math.hypot(p.x - ANCHORAGE.x, p.y - ANCHORAGE.y);
    expect(off).toBeGreaterThan(2 * CABLE);
    expect(off).toBeLessThan(10 * CABLE);
    expect(p.y).toBeGreaterThan(ANCHORAGE.y);
  });

  it("a northerly onto the cove's head: he stops short to windward of the anchorage, where the lee is clear", () => {
    const w = anchorageLevel(1), v = ours(w);
    w.wind.meanDir = 0;
    const p = leeRoomPoint(w, v, ANCHORAGE);
    expect(p.x).toBeCloseTo(ANCHORAGE.x, 6);
    expect(p.y - ANCHORAGE.y).toBeGreaterThanOrEqual(2 * CABLE);
  });

  it("and says so: 'I'd not lie closer in this wind', with the lead's depth if it is going", () => {
    const w = anchorageLevel(1);
    w.wind.meanDir = 0;
    w.levelOrders!.places![0]!.anchor = false;
    const s = createSession(w, { autoPause: "off" });
    execute(s, "make for the anchorage");
    const events: GameEvent[] = [];
    for (let i = 0; i < 40 * 120 && !events.some((e) => e.type === "OrderCompleted"); i++) events.push(...stepWorld(w));
    const done = events.find((e) => e.type === "OrderCompleted")!;
    expect(describeEvent(done, w)).toMatch(/^Master: I'll heave her to here, sir, [a-z-]+ cables short of the anchorage: I'd not lie closer in this wind\.( [A-Z][a-z-]+ fathoms(, [a-z]+)?\.| No bottom with the hand line\.)?$/);
  });

  it("heaving her to where she has come, he does not hand over the helm as she steered in (the pickup played, 2026-12-30)", () => {
    const w = anchorageLevel(1);
    w.wind.meanDir = 0; w.levelOrders!.places![0]!.anchor = false;
    const s = createSession(w, { autoPause: "off" }), events: GameEvent[] = [];
    execute(s, "make for the anchorage");
    for (let i = 0; i < 40 * 120 && !events.some((e) => e.type === "OrderCompleted"); i++) events.push(...stepWorld(w));
    for (let i = 0; i < 20; i++) events.push(...stepWorld(w));
    const hands = events.filter((e) => e.type === "HandsChanged").map((e) => describeEvent(e, w)).join(" ");
    expect(hands).toMatch(/The helm is yours, sir, when she lies to/); expect(hands).not.toMatch(/she steers/);
  });

  // The pickup at the chart (2026-12-18): hove to thirteen cables short of the cove he said "Twenty-one fathoms, sand",
  // the truth under her, where the hand line had just found no bottom: the depth is the lead's last cast, or none.
  it("gives the depth by the lead's last cast, not the water under her: no bottom, or nothing with no cast", () => {
    const w = anchorageLevel(1);
    w.wind.meanDir = 0;
    w.levelOrders!.places![0]!.anchor = false;
    const s = createSession(w, { autoPause: "off" });
    execute(s, "make for the anchorage");
    const events: GameEvent[] = [];
    for (let i = 0; i < 40 * 120 && !events.some((e) => e.type === "OrderCompleted"); i++) events.push(...stepWorld(w));
    const done = events.find((e) => e.type === "OrderCompleted")!, me = ours(w), at = { x: me.ship.x, y: me.ship.y };
    me.casts = [{ t: w.t - 30, ...at, reckoned: at, fathoms: null }];
    expect(describeEvent(done, w)).toMatch(/I'd not lie closer in this wind\. No bottom with the hand line\.$/);
    me.casts = [{ t: w.t - 30, ...at, reckoned: at, fathoms: 9.5, bottom: "sand" }];
    expect(describeEvent(done, w)).toMatch(/I'd not lie closer in this wind\. Nine fathoms and a half, sand\.$/);
    me.casts = [];
    expect(describeEvent(done, w)).toMatch(/I'd not lie closer in this wind\.$/);
  });

  it("at the level's westerly, where she is to anchor: the anchorage itself", () => {
    const w = anchorageLevel(1), v = ours(w);
    expect(leeRoomPoint(w, v, ANCHORAGE, true)).toEqual({ x: ANCHORAGE.x, y: ANCHORAGE.y });
  });

  it("made for and anchored at once, she is brought up in nine fathoms within twenty minutes and does not strike (the seed 3 play)", () => {
    const w = anchorageLevel(3);
    const s = createSession(w, { autoPause: "off" });
    execute(s, "make for the anchorage");
    execute(s, "have the cables bent");
    const events: GameEvent[] = [];
    for (let i = 0; i < 40 * 120 && !events.some((e) => e.type === "OrderCompleted"); i++) events.push(...stepWorld(w));
    expect(describeEvent(events.find((e) => e.type === "OrderCompleted")!, w)).toMatch(/We're at the anchorage/);
    const t0 = w.t;
    execute(s, "anchor in nine fathoms");
    const after: GameEvent[] = [];
    for (let i = 0; i < 20 * 120 && !after.some((e) => e.type === "BroughtUp"); i++) after.push(...stepWorld(w));
    expect(after.some((e) => e.type === "BroughtUp"), `${(w.t - t0) / 60} min`).toBe(true);
    expect(after.filter((e) => e.type === "Grounded" || /struck/i.test(describeEvent(e, w) ?? ""))).toEqual([]);
  });

  it("at a place she is not to anchor at, hove to where he stops she is not setting down on shoal water (the seed 3 play)", () => {
    const w = anchorageLevel(3);
    w.levelOrders!.places![0]!.anchor = false;
    const s = createSession(w, { autoPause: "off" });
    execute(s, "make for the anchorage");
    const events: GameEvent[] = [];
    for (let i = 0; i < 40 * 120 && !events.some((e) => e.type === "OrderCompleted"); i++) events.push(...stepWorld(w));
    expect(events.some((e) => e.type === "OrderCompleted")).toBe(true);
    const after: string[] = [];
    for (let i = 0; i < 10 * 120; i++) after.push(...stepWorld(w).map((e) => describeEvent(e, w) ?? ""));
    expect(after.filter((l) => /setting down/.test(l))).toEqual([]);
  });
});
