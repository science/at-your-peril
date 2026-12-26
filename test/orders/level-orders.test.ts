/**
 * A level's written orders (tickets.md T93; the user's UAT of the landing, 2026-12-18: "goals unclear ... no
 * objectives with clarity at all"): the orders on the world, the aim of the moment for the status line, and the
 * first lieutenant's reminder of the next step when nothing has happened for a while.
 */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { bearingWords, levelAim, noteCaptain, REMIND_AFTER, REMIND_AFTER_STEERED } from "../../src/orders/level-orders.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";

function run(w: World, seconds: number): GameEvent[] {
  const all: GameEvent[] = [];
  for (let i = 0; i < seconds * 2; i++) all.push(...stepWorld(w));
  return all;
}
const reminders = (es: GameEvent[]) => es.filter((e) => e.type === "LevelReminder");

describe("the landing's written orders", () => {
  it("are on the world, from whom they come, with the cove among their places", () => {
    const w = landingLevel(6);
    expect(w.levelOrders).toMatchObject({ id: "landing" });
    expect(w.levelOrders!.lines.join(" ")).toMatch(/land/i);
    expect(w.levelOrders!.places!.map((p) => p.id)).toContain("cove");
  });

  it("give the aim of the moment: at the start, to close the cove darkened by the time the light should show", () => {
    const w = landingLevel(6);
    stepWorld(w);
    expect(levelAim(w)).toMatch(/cove/);
    expect(levelAim(w)).toMatch(/half past five/);
  });
});

describe("the first lieutenant's reminder", () => {
  it("comes when the aim has stood twenty minutes with no order from the captain, and again forty minutes after: each repeat waits twice as long (T218)", () => {
    const w = landingLevel(6);
    const early = reminders(run(w, REMIND_AFTER - 60));
    expect(early).toEqual([]);
    const later = reminders(run(w, 2 * REMIND_AFTER));
    expect(later.length).toBe(1);
    expect(reminders(run(w, REMIND_AFTER)).length).toBe(1);
    expect(later[0]!.significance).toBe(2);
    expect(describeEvent(later[0]!, w)).toMatch(/^First lieutenant: .*cove/);
  });

  it("waits again after any order of the captain's", () => {
    const w = landingLevel(6);
    run(w, REMIND_AFTER - 60);
    noteCaptain(w);
    expect(reminders(run(w, REMIND_AFTER - 60))).toEqual([]);
  });

  it("come up with where she thinks the cove is and their light late, he does not wait the hour: she may be lying off the wrong shore (T224)", async () => {
    const w = landingLevel(6);
    w.lanterns![0]!.from = w.t - 2 * 3600; // two hours late, and never to be seen from here
    ours(w).ship.y += 12 * 1852;
    ours(w).lights = "darkened";
    const { issueOrder } = await import("../../src/orders/orders.ts");
    issueOrder(w, { kind: "make-for", target: "cove", name: "the cove" });
    run(w, 60);
    issueOrder(w, { kind: "heave-to" });
    const said = reminders(run(w, REMIND_AFTER + 60));
    expect(said.map((e) => describeEvent(e, w))).toEqual([expect.stringMatching(/No light yet from the shore, sir/)]);
  });

  it("waits while she makes for a place by the captain's order", async () => {
    const { issueOrder } = await import("../../src/orders/orders.ts");
    const w = landingLevel(6);
    issueOrder(w, { kind: "make-for", target: "cove", name: "the cove" });
    expect(reminders(run(w, 2 * REMIND_AFTER - 60))).toEqual([]);
  });

  // Found in play from the chart: steering the orders' course himself, the captain was stopped every twenty minutes.
  it("waits while she steers within two points of a place in the orders, by the master's reckoning", async () => {
    const { issueOrder } = await import("../../src/orders/orders.ts");
    const { reckonedOf } = await import("../../src/orders/dead-reckoning.ts");
    const w = landingLevel(6), r = reckonedOf(w);
    const toward = Math.round(((Math.atan2(0 - r.x, -600 - r.y) * 180) / Math.PI + 360) % 360);
    issueOrder(w, { kind: "steer", heading: toward });
    expect(reminders(run(w, REMIND_AFTER + 120))).toEqual([]);
    // Steered for it once, the reminder comes at most once an hour till the light is due (21's play of the pickup night:
    // at 16:20, 16:40 and 17:00, each stopping the game).
    issueOrder(w, { kind: "steer", heading: (toward + 90) % 360 });
    expect(reminders(run(w, REMIND_AFTER + 120))).toEqual([]);
    expect(reminders(run(w, REMIND_AFTER_STEERED - REMIND_AFTER)).length).toBe(1);
  });

  it("waits while her course closes the cove, within four points of it with way on her, by the master's reckoning", async () => {
    const { issueOrder } = await import("../../src/orders/orders.ts");
    const { reckonedOf } = await import("../../src/orders/dead-reckoning.ts");
    const w = landingLevel(6), me = ours(w), r0 = reckonedOf(w);
    // Four miles north of the cove, ship and reckoning together, so that her course closes it all the while.
    const dx = 0 - r0.x, dy = -600 + 4 * 1852 - r0.y;
    me.ship.x += dx; me.ship.y += dy;
    if (w.reckoned) { w.reckoned.x += dx; w.reckoned.y += dy; }
    // Three points east of the cove's bearing (south): no place in the orders within two points of it.
    issueOrder(w, { kind: "steer", heading: 146 });
    expect(reminders(run(w, REMIND_AFTER + 120))).toEqual([]);
  });

  it("says the cove's bearing and distance from where she is", () => {
    const w = landingLevel(6), me = ours(w).ship;
    expect(bearingWords(w, me, { x: me.x, y: me.y - 3 * 1852 })).toBe("south, about three miles");
    expect(bearingWords(w, me, { x: me.x + 1852 * 1.5, y: me.y })).toBe("east, about fifteen cables");
    expect(bearingWords(w, me, { x: me.x, y: me.y + 500 })).toBe("north, about two and a half cables");
  });
});

describe("a place named in the written orders (75's find; the user's E2)", () => {
  it("is where the master steers for by his reckoning: shifted by however far his reckoning is out", async () => {
    const { placeTarget } = await import("../../src/orders/level-orders.ts");
    const w = landingLevel(6), me = ours(w).ship;
    // He reckons her 500 m east of where she is: he steers 500 m west of the cove.
    w.reckoned = { ...(w.reckoned ?? { log: { t: 0, kn: 0, leeway: 0 }, fix: null }), x: me.x + 500, y: me.y } as never;
    expect(placeTarget(w, "cove")).toEqual({ x: -500, y: -600 });
    expect(placeTarget(w, "nowhere")).toBeNull();
  });
});

// Found playing the landing from the deck (seed 3): hove to, darkened, a mile and a half off the cove at seven, the
// first lieutenant still said every twenty minutes that she should be off it by eight.
describe("the landing's aim before the light, with her lying off already", () => {
  it("is to lie off and wait, with no reminder, once she is darkened within two miles of the cove by the reckoning", async () => {
    const { reckonedOf } = await import("../../src/orders/dead-reckoning.ts");
    const { landingStep } = await import("../../src/orders/landing-aims.ts");
    const w = landingLevel(6), me = ours(w);
    me.lights = "darkened";
    const r = reckonedOf(w);
    // Move the ship and her reckoning together to a mile and a half north of the cove.
    const dx = 0 - r.x, dy = -600 + 1.5 * 1852 - r.y;
    me.ship.x += dx; me.ship.y += dy;
    if (w.reckoned) { w.reckoned.x += dx; w.reckoned.y += dy; }
    expect(reckonedOf(w).y).toBeCloseTo(-600 + 1.5 * 1852, -1);
    const step = landingStep(w)!;
    expect(step.aim).toMatch(/^Lie off the cove, darkened, until half past five/);
    expect(step.remind).toBeUndefined();
  });
});

describe("the pickup's aim before the light, with her lying off already", () => {
  it("is likewise to lie off and wait, with no reminder", async () => {
    const { pickupLevel } = await import("../../src/cli/landing-level.ts");
    const { reckonedOf } = await import("../../src/orders/dead-reckoning.ts");
    const { pickupStep } = await import("../../src/orders/pickup-aims.ts");
    const w = pickupLevel(6), me = ours(w);
    me.lights = "darkened";
    const r = reckonedOf(w), dx = 0 - r.x, dy = -600 + 1.5 * 1852 - r.y;
    me.ship.x += dx; me.ship.y += dy;
    if (w.reckoned) { w.reckoned.x += dx; w.reckoned.y += dy; }
    const step = pickupStep(w)!;
    expect(step.aim).toMatch(/^Lie off the cove, darkened, until eight/);
    expect(step.remind).toBeUndefined();
  });
});

describe("one reckoning for both officers (J6's UAT, finding 8: the master and the first lieutenant gave different bearings)", () => {
  it("in the raid, the first lieutenant's bearing of the cove is the master's, from his reckoning, with the same distance", async () => {
    const { raidLevel } = await import("../../src/cli/raid-level.ts");
    const { raidStep } = await import("../../src/orders/raid-aims.ts");
    const { whereAnswer } = await import("../../src/orders/land-watch.ts");
    const w = raidLevel(1), me = ours(w).ship;
    // His reckoning a mile out to the east of the truth.
    w.reckoned = { ...w.reckoned!, x: me.x + 1852, y: me.y };
    const master = /bears ([a-z -]+), ([0-9.]+) (mile|cable)s?/.exec(whereAnswer(w, "cove"))!;
    const said = raidStep(w)!.remind!;
    expect(said).toContain(`bears ${master[1]}, about`);
    expect(bearingWords(w, w.reckoned!, w.shorePlaces!.find((p) => p.id === "cove")!)).toBe(/bears (.*), sir\. /.exec(said)![1]);
  });

  it("gives the distance by the master's own rounding: cables under two miles, half miles under five", () => {
    const w = landingLevel(6), me = ours(w).ship;
    expect(bearingWords(w, me, { x: me.x, y: me.y + 1852 * 1.33 })).toBe("north, about thirteen cables");
    expect(bearingWords(w, me, { x: me.x, y: me.y + 1852 * 2.2 })).toBe("north, about two miles");
    expect(bearingWords(w, me, { x: me.x, y: me.y + 1852 * 7.4 })).toBe("north, about seven miles");
  });
});

describe("the cutter away on her errand (J6's UAT, finding 10: the offer to send her repeated every twenty minutes)", () => {
  it("at the pickup, the aim is to wait for her, and the first lieutenant offers nothing", async () => {
    const { pickupLevel } = await import("../../src/cli/landing-level.ts");
    const { pickupStep } = await import("../../src/orders/pickup-aims.ts");
    const w = pickupLevel(6);
    w.lanterns![0]!.answered = w.t;
    w.landingsDue = [{ boat: "cutter", landing: { how: "take-off", place: "cove", party: "passengers", stage: "pulling" } }];
    expect(pickupStep(w)).toEqual({ aim: "Wait for the cutter to come back with the passengers." });
  });

  it("at the landing likewise", async () => {
    const { landingStep } = await import("../../src/orders/landing-aims.ts");
    const w = landingLevel(6);
    w.lanterns![0]!.answered = w.t;
    w.landingsDue = [{ boat: "cutter", landing: { how: "land", place: "cove", party: "passengers", stage: "pulling" } }];
    expect(landingStep(w)).toEqual({ aim: "Wait for the cutter to come back from the cove." });
    // Finding 12: the passengers landed, but the boat not back, the ship does not know it.
    w.shoreParties!.find((p) => p.kind === "passengers")!.where = "ashore";
    expect(landingStep(w)).toEqual({ aim: "Wait for the cutter to come back from the cove." });
  });
});
