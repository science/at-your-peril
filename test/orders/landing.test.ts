/**
 * The landing errand (docs/design/night-and-boats.md, NB7), on the fixture bay at night: the cutter lands four and
 * comes off; the surf too heavy and she lies off, then comes back with them; left dry by the ebb and hauled down;
 * floating on the flood; and taking a party off.
 */
import { partyAnswer } from "../../src/present/service-answers.ts";
import { describe, expect, it } from "vitest";
import { createWorld, ours, stepWorld, type World } from "../../src/orders/world.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { F5_WEATHERLINESS } from "./support.ts";
import { FIXTURE_ORIGIN, fixtureBay } from "../coast/support.ts";
import { boatsReport, hoistOut } from "../../src/orders/boats.ts";
import { officerOf, SIDE_CLEAR, waterBetween } from "../../src/orders/boat-officer.ts";
import { HAUL_RATE, LIE_OFF_S, partyOf, sendToLand, watchService, type ShoreParty } from "../../src/orders/landing.ts";
import { describeEvent } from "../../src/present/text.ts";
import { tideHeight, type Coast } from "../../src/coast/coast.ts";
import { BOTTOMS } from "../../src/coast/coast.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { carryOutDeck } from "../../src/cli/deck.ts";

const EPOCH = Date.UTC(1796, 10, 29, 8, 10);
const COVE = { id: "cove", name: "the cove", x: 0, y: -600, seaward: 0 };

/** The sloop a mile off the cove's beach at `hour`, the sea `sea` high, the four passengers aboard. */
function offTheCove(opts: { sea?: number; t?: number; coast?: Coast; shipX?: number; shipY?: number; hoisted?: false; seed?: number; heading?: number; wind?: { from: number; kn: number } } = {}): World {
  const w = createWorld({
    cls: ALBATROSS, name: "Tern", preset: "bare poles", heading: opts.heading ?? 270, speedKn: 0, wind: opts.wind ?? { from: 200, kn: 6 }, seed: opts.seed ?? 1,
    weatherliness: F5_WEATHERLINESS, origin: FIXTURE_ORIGIN, coast: opts.coast ?? fixtureBay(), t: opts.t ?? 11 * 3600, epoch: EPOCH,
    waveHeight: opts.sea ?? 0.3,
  });
  ours(w).ship.x = opts.shipX ?? 0;
  ours(w).ship.y = opts.shipY ?? 1200;
  w.officers.enabled = false;
  w.shorePlaces = [COVE];
  w.shoreParties = [{ id: "passengers", name: "the passengers", count: 4, names: ["the count", "his nephew", "the priest", "the young woman"], kind: "passengers", where: "ship" }];
  if (opts.hoisted === false) return w;
  if (!hoistOut(w).ok) throw new Error("no boat");
  run(w, 1800, (es) => es.some((e) => e.type === "BoatHoistedOut"));
  return w;
}

function run(w: World, seconds: number, until: (es: GameEvent[]) => boolean = () => false): GameEvent[] {
  const all: GameEvent[] = [];
  for (let i = 0; i < seconds * 2; i++) {
    all.push(...stepWorld(w));
    if (until(all)) break;
  }
  return all;
}

const passengers = (w: World) => partyOf(w, "passengers")!;
const landing = (w: World) => officerOf(w)?.landing;

/** The game time of the next high or low water after `from` (s, to the minute). */
function nextTurn(w: World, from: number, kind: "high" | "low"): number {
  const z = (t: number) => tideHeight(w, t, COVE);
  for (let t = from + 60; t < from + 86400; t += 60) {
    if (kind === "high" ? z(t) >= z(t - 60) && z(t) > z(t + 60) : z(t) <= z(t - 60) && z(t) < z(t + 60)) return t;
  }
  throw new Error("no turn");
}

describe("the surf in the boat officer's words", () => {
  it("is given in feet, as a seaman of 1796 gives it", () => {
    const w = offTheCove();
    const say = (surf: number) => describeEvent({ t: w.t, type: "LandingReported", significance: 2, data: { name: "cutter", officer: "Mr Lisle", how: "land", count: 4, party: "the passengers", done: true, sternFirst: true, surf } }, w)!;
    expect(say(0.4)).toMatch(/through a foot or two of surf/);
    expect(say(1)).toMatch(/through three feet of surf/);
    expect(say(1.5)).toMatch(/through five feet of surf/);
  });
});

describe("landing the passengers", () => {
  it("the cutter lands all four and comes back, and her officer's report is passed on deck", () => {
    const w = offTheCove();
    expect(sendToLand(w, "land", "first-cutter", "passengers", "cove")).toMatchObject({ ok: true, due: expect.any(Number) });
    run(w, 1200, () => passengers(w).where === "boat");
    expect(passengers(w)).toMatchObject({ where: "boat", boat: "first-cutter" });
    run(w, 3600, () => passengers(w).where === "ashore");
    expect(passengers(w)).toMatchObject({ where: "ashore", place: "cove" });
    const back = run(w, 3600, (es) => es.some((e) => e.type === "LandingReported"));
    const report = back.find((e) => e.type === "LandingReported")!;
    expect(report.data).toMatchObject({ how: "land", count: 4, done: true });
    expect(report.data!.sternFirst).toBeUndefined();
  });

  it("back alongside, she is told once: her officer's report, not 'alongside on her boat rope' as well (the agent's UAT, 2026-12-19)", () => {
    const w = offTheCove();
    sendToLand(w, "land", "first-cutter", "passengers", "cove");
    run(w, 4800, () => passengers(w).where === "ashore");
    const back = run(w, 3600, (es) => es.some((e) => e.type === "LandingReported"));
    const after = run(w, 300);
    expect([...back, ...after].filter((e) => e.type === "BoatAlongside")).toEqual([]);
    expect(ours(w).boatRope?.to).toBeUndefined();
  });

  it("the status gives her errand while she is away, beached or coming back, and her time once she is missed (NB15)", () => {
    // T90's UAT: beached, the status read "The cutter is away, standing on her course".
    const w = offTheCove();
    const minutes = (sec: number) => `${Math.round(sec / 60)} minutes`;
    sendToLand(w, "land", "first-cutter", "passengers", "cove");
    expect(partyAnswer(w)).toMatch(/They're getting down into the cutter, sir, with Mr Lisle\. He looks to be back by half past eight/);
    run(w, 3600, () => landing(w)?.stage === "beached");
    expect(boatsReport(w, minutes)).toMatch(/^The cutter is away to land the passengers at the cove\b/);
    run(w, 3600, () => passengers(w).where === "ashore");
    run(w, 60);
    expect(boatsReport(w, minutes)).toMatch(/^The cutter is away to land the passengers at the cove\b/);
    officerOf(w)!.overdueAt = w.t;
    const missed = run(w, 5).filter((e) => e.type === "BoatOverdue");
    expect(missed).toHaveLength(1);
    expect(boatsReport(w, minutes)).toMatch(/^The cutter is away to land the passengers at the cove, and overdue: Mr Lisle looked to be back by /);
  });

  it("over a metre and a half of surf she lies off, then comes back with them aboard", () => {
    const w = offTheCove({ sea: 2 });
    sendToLand(w, "land", "first-cutter", "passengers", "cove");
    run(w, 3600, () => landing(w)?.stage === "lying-off");
    expect(landing(w)?.stage).toBe("lying-off");
    const back = run(w, LIE_OFF_S + 3600, (es) => es.some((e) => e.type === "LandingReported"));
    expect(back.find((e) => e.type === "LandingReported")!.data).toMatchObject({ done: false, gaveUp: true });
    expect(passengers(w).where).toBe("ship");
  });

  it("taken off, the boat is said to be back, not hoisted in: she lies on her boat rope until hoisted in (the agent's UAT, 2026-12-19)", () => {
    const w = offTheCove({ sea: 0.5 });
    expect(describeEvent({ t: w.t, type: "ServiceEnded", significance: 2, data: { how: "taken-off", party: "the passengers" } }, w))
      .toMatch(/The passengers are aboard, sir, and the boat is back alongside\.$/);
  });

  it("sent to take them off and turned back by the surf, she has not brought them: they are still ashore (the agent's UAT, 2026-12-19)", () => {
    const w = offTheCove({ sea: 2 });
    const said = (how: string) => describeEvent({ t: w.t, type: "LandingReported", significance: 2,
      data: { boat: "first-cutter", name: "cutter", officer: "Mr Lisle", how, count: 4, party: "the passengers", done: false, surf: 1.5, gaveUp: true } }, w);
    expect(said("land")).toMatch(/He has brought the passengers back\.$/);
    expect(said("take-off")).toMatch(/too much surf to land: .* on the beach\. He could not take the passengers off; they are still ashore\.$/);
  });

  it("is refused with nobody in the ship to land, or no boat alongside", () => {
    const w = offTheCove();
    passengers(w).where = "ashore";
    expect(sendToLand(w, "land", "first-cutter", "passengers", "cove")).toEqual({ ok: false, why: "party ashore" });
    expect(sendToLand(w, "land", "jolly-boat", "passengers", "cove")).toEqual({ ok: false, why: "not afloat" });
  });
});

describe("the light answered (NB17, T89 item 3)", () => {
  /** The cove with the friends' light above it, answered or not; the passengers landed. */
  function landedBy(answered: boolean, seed = 1): { w: World; report: GameEvent } {
    const w = offTheCove({ seed });
    w.lanterns = [{ id: "friends", name: "the light on the shore", x: 0, y: -700, height: 12, from: w.t, flashes: 3, party: "passengers", ...(answered ? { answered: w.t, answer: 1 } : {}) }];
    sendToLand(w, "land", "first-cutter", "passengers", "cove");
    const back = run(w, 3 * 3600, (es) => es.some((e) => e.type === "LandingReported"));
    return { w, report: back.find((e) => e.type === "LandingReported")! };
  }

  it("answered, their friends are on the beach to meet them, and her officer says so", () => {
    const { w, report } = landedBy(true);
    expect(passengers(w)).toMatchObject({ where: "ashore", met: true });
    expect(describeEvent(report, w)).toMatch(/reports the passengers landed, all four, and their friends were on the beach to meet them[;.]/);
  });

  it("unanswered, they are met less often: one landing in three, by the seed", () => {
    const met = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((seed) => landedBy(false, seed));
    const n = met.filter(({ w }) => passengers(w).met).length;
    expect(n).toBeGreaterThan(0);
    expect(n).toBeLessThan(8);
    const alone = met.find(({ w }) => passengers(w).met === false)!;
    expect(describeEvent(alone.report, alone.w)).toMatch(/landed, all four[;.].* No one was on the beach to meet them: they went up alone\.$/);
  });

  it("with no light of their friends' (the raid), nothing is said of meeting", () => {
    const w = offTheCove();
    sendToLand(w, "land", "first-cutter", "passengers", "cove");
    const report = run(w, 3 * 3600, (es) => es.some((e) => e.type === "LandingReported")).find((e) => e.type === "LandingReported")!;
    expect(passengers(w).met).toBeUndefined();
    expect(describeEvent(report, w)).toMatch(/landed, all four[;.]/);
    expect(describeEvent(report, w)).not.toMatch(/meet them/);
  });

  it("the service ends landed, but unmet when no one met them", () => {
    const w = offTheCove();
    passengers(w).where = "ashore";
    Object.assign(passengers(w), { place: "cove", met: false });
    w.service = { party: "passengers", place: "cove" };
    w.sky = { dark: true, moonUp: false };
    ours(w).lights = "darkened";
    const said = watchService(w);
    expect(said[0]!.data).toMatchObject({ how: "landed", met: false });
    expect(describeEvent({ t: w.t, ...said[0]! }, w)).toMatch(/landed unseen, but no one met them on the beach\.$/);
    // With her lights showing (T218) she was not unseen.
    delete w.service.ended;
    ours(w).lights = "shown";
    expect(describeEvent({ t: w.t, ...watchService(w)[0]! }, w)).toMatch(/landed, with our lights showing to all the coast, but no one met them/);
  });
});

describe("the stay on the beach and the surf foreseen (NB18, T89 item 4)", () => {
  it("the passengers and their baggage take three minutes each: on the falling tide she is left dry and hauled down", () => {
    const w = offTheCove({ t: 12 * 3600 });
    sendToLand(w, "land", "first-cutter", "passengers", "cove");
    const report = run(w, 3 * 3600, (es) => es.some((e) => e.type === "LandingReported")).find((e) => e.type === "LandingReported")!;
    expect(report.data!.dryMinutes).toBeGreaterThan(0);
    expect(describeEvent(report, w)).toMatch(/she lay dry \w+ minutes? on the ebb, and was hauled down after the water/);
  });

  it("the first lieutenant warns of the surf the swell will make, with the aye aye", () => {
    expect(carryOutDeck(offTheCove({ sea: 2 }), { kind: "land", boat: "first-cutter" })[0])
      .toMatch(/aye aye, sir\. .* There's a heavy swell running in, sir: too much surf on the beach to land, I fear, until it goes down\.$/);
    expect(carryOutDeck(offTheCove({ sea: 1 }), { kind: "land", boat: "first-cutter" })[0])
      .toMatch(/ There's some surf on the beach, sir: he'll run her in stern-first\.$/);
  });
});

describe("a place reached still afloat (NB19, 4b's finding 1)", () => {
  // 4b put a place 1 to 3 m above datum: near high water the boat reached it afloat and pulled on there for hours.
  it("she goes on in along its line until her keel takes the ground, and lands them there", () => {
    const w = offTheCove();
    w.shorePlaces = [{ id: "cove", name: "the cove", x: 0, y: -300, seaward: 0 }];
    sendToLand(w, "land", "first-cutter", "passengers", "cove");
    run(w, 3600, () => landing(w)?.stage === "beached");
    expect(landing(w)?.stage).toBe("beached");
    expect(landing(w)?.at!.y).toBeLessThan(-300 - 100);
    expect(landing(w)?.afloat).toBeUndefined();
    const back = run(w, 3 * 3600, (es) => es.some((e) => e.type === "LandingReported"));
    expect(passengers(w)).toMatchObject({ where: "ashore", place: "cove" });
    expect(back.find((e) => e.type === "LandingReported")!.data!.afloat).toBeUndefined();
  });

  it("with deep water all the way in, she lands them from where she lies, held on her oars, and says so", () => {
    const coast = fixtureBay();
    coast.depth.fill(300);
    const w = offTheCove({ coast });
    sendToLand(w, "land", "first-cutter", "passengers", "cove");
    const back = run(w, 3 * 3600, (es) => es.some((e) => e.type === "LandingReported"));
    const report = back.find((e) => e.type === "LandingReported")!;
    expect(report.data).toMatchObject({ done: true, afloat: true });
    expect(passengers(w)).toMatchObject({ where: "ashore", place: "cove" });
    expect(describeEvent(report, w)).toMatch(/she could not take the ground there, and lay at the water's edge on her oars/);
  });
});

describe("on the beach with the tide", () => {
  /** The cutter on the beach waiting for a party not yet come down to it, from `t`. */
  function waiting(t: number, coast?: Coast, shipY?: number): World {
    const w = offTheCove({ t, coast, shipY });
    // They are ashore, but not yet at the cove: she waits for them there.
    const friends: ShoreParty = { id: "friends", name: "the shore party", count: 3, kind: "passengers", where: "ashore", place: "elsewhere" };
    w.shoreParties!.push(friends);
    expect(sendToLand(w, "take-off", "first-cutter", "friends", "cove")).toMatchObject({ ok: true, due: expect.any(Number) });
    run(w, 3600, () => landing(w)?.stage === "beached");
    expect(landing(w)?.stage).toBe("beached");
    return w;
  }

  it("left dry on the ebb, her crew haul her down after the water", () => {
    const probe = offTheCove();
    const w = waiting(nextTurn(probe, 9 * 3600, "high"));
    const first = { ...landing(w)!.at! };
    run(w, 2 * 3600);
    const l = landing(w)!;
    expect(l.at!.y).toBeGreaterThan(first.y + 20);
    expect(["beached", "hauling"]).toContain(l.stage);
  });

  it("on the flood she floats where she lies, and stays", () => {
    const probe = offTheCove();
    const w = waiting(nextTurn(probe, 9 * 3600, "low") + 600);
    const first = { ...landing(w)!.at! };
    run(w, 1800);
    const l = landing(w)!;
    expect(l.stage).toBe("beached");
    expect(l.dry).toBeUndefined();
    expect(l.at).toEqual(first);
  });

  it("on a flat strand the ebb runs out faster than they can haul, and she waits for the flood", () => {
    const probe = offTheCove();
    const w = waiting(nextTurn(probe, 9 * 3600, "high") + 2 * 3600, flatStrand(), 2800);
    run(w, 1800, () => landing(w)?.stage === "waiting-flood");
    expect(landing(w)?.stage).toBe("waiting-flood");
    expect(HAUL_RATE).toBeCloseTo(5 / 60);
  });

  it("takes the party off when they come down, and brings them into the ship", () => {
    const probe = offTheCove();
    const w = waiting(nextTurn(probe, 9 * 3600, "low") + 600);
    partyOf(w, "friends")!.place = "cove";
    const back = run(w, 3 * 3600, (es) => es.some((e) => e.type === "LandingReported"));
    expect(back.find((e) => e.type === "LandingReported")!.data).toMatchObject({ how: "take-off", count: 3, done: true });
    expect(partyOf(w, "friends")!.where).toBe("ship");
  });
});

/**
 * A sandy strand rising 1 in 250 southward, 12 m above datum at y = 0 and 4 m at y = 2000, with deep water falling
 * away 1 in 20 north of that: on the ebb its edge runs out faster than a boat's crew can haul her.
 */
function flatStrand(): Coast {
  const bay = fixtureBay();
  const depth = new Int16Array(bay.depth.length);
  const bottom = new Uint8Array(bay.bottom.length).fill(BOTTOMS.indexOf("sand"));
  for (let j = 0; j < bay.rows; j++) {
    const y = bay.y0 + (j + 0.5) * bay.cell;
    const d = y <= 2000 ? y / 250 - 12 : -4 + (y - 2000) / 20;
    for (let i = 0; i < bay.cols; i++) depth[j * bay.cols + i] = Math.round(d * 10);
  }
  return { ...bay, name: "a flat strand", depth, bottom };
}

describe("landing a party and waiting for it (NB11, for T85's raid)", () => {
  it("lies off outside the surf while the party is up the cliff, runs in when it comes down, and brings it off", () => {
    const w = offTheCove();
    expect(sendToLand(w, "land", "first-cutter", "passengers", "cove", { wait: true })).toEqual({ ok: true });
    run(w, 3600, () => passengers(w).where === "ashore");
    expect(passengers(w)).toMatchObject({ where: "ashore", place: "cove" });
    // Landed, she shoves off and lies off the beach; she does not go back to the ship.
    run(w, 600, () => landing(w)?.stage === "lying-off");
    expect(landing(w)?.stage).toBe("lying-off");
    passengers(w).place = "battery"; // up the cliff
    const away = run(w, 1800);
    expect(landing(w)?.stage).toBe("lying-off");
    expect(away.some((e) => e.type === "LandingReported")).toBe(false);
    passengers(w).place = "cove"; // back down on the beach
    const running = run(w, 60, (es) => es.some((e) => e.type === "BoatRunningIn"));
    expect(running.find((e) => e.type === "BoatRunningIn")!.data).toMatchObject({ boat: "first-cutter", place: "cove" });
    run(w, 3600, () => passengers(w).where === "boat");
    expect(passengers(w)).toMatchObject({ where: "boat", boat: "first-cutter" });
    const back = run(w, 3600, (es) => es.some((e) => e.type === "LandingReported"));
    expect(back.find((e) => e.type === "LandingReported")!.data).toMatchObject({ how: "land", broughtOff: true });
    expect(passengers(w).where).toBe("ship");
  });

  it("an errand without waiting goes back to the ship as before", () => {
    const w = offTheCove();
    sendToLand(w, "land", "first-cutter", "passengers", "cove");
    run(w, 3600, () => passengers(w).where === "ashore");
    run(w, 600);
    expect(landing(w)).toBeUndefined();
  });
});

describe("the orders on deck", () => {
  it("\"land the passengers at the cove\": the first lieutenant sends the cutter", () => {
    const w = offTheCove();
    expect(carryOutDeck(w, { kind: "land", boat: "first-cutter", party: "passengers", place: "cove" }))
      .toEqual(["First lieutenant: Land the passengers at the cove, aye aye, sir. The four are going down into her with their boxes: she'll shove off at about a quarter past seven in the evening. Mr Lisle will take them in with muffled oars, and looks to be back by half past eight in the evening."]);
    expect(officerOf(w)?.landing).toMatchObject({ how: "land", party: "passengers", place: "cove" });
  });

  it("given while the cutter is being hoisted out, it is kept, and she goes when she is manned (NB16, T89 item 5)", () => {
    // T87's UAT: "land the passengers" during the hoisting out was refused, "she must be hoisted out first".
    const w = offTheCove({ hoisted: false });
    expect(hoistOut(w).ok).toBe(true);
    run(w, 60);
    expect(carryOutDeck(w, { kind: "land", boat: "first-cutter" }))
      .toEqual(["First lieutenant: Land the passengers at the cove, aye aye, sir. Mr Lisle will take them in as soon as she's manned."]);
    const out = run(w, 1800, (es) => es.some((e) => e.type === "BoatHoistedOut"));
    const manned = out.find((e) => e.type === "BoatHoistedOut")!;
    expect(describeEvent(manned, w)).toMatch(/^First lieutenant: The cutter's in the water, sir, and Mr Lisle is taking the passengers into her, to land them at the cove: he looks to be back by [^.]+\.$/);
    expect(landing(w)).toMatchObject({ how: "land", party: "passengers", place: "cove" });
    expect(officerOf(w)?.due).toBeGreaterThan(w.t);
  });

  it("given with the cutter on the booms, she is hoisted out, and goes when she is manned (the agent's UAT, 2026-12-19: refused, and nothing offered)", () => {
    const w = offTheCove({ hoisted: false });
    expect(carryOutDeck(w, { kind: "land", boat: "first-cutter" }))
      .toEqual([expect.stringMatching(/^First lieutenant: Land the passengers at the cove, aye aye, sir\. I'll hoist out the cutter: Mr Lisle will take them in as soon as she's manned, in [a-z ]+\.$/)]);
    const out = run(w, 1800, (es) => es.some((e) => e.type === "BoatHoistedOut"));
    expect(out.some((e) => e.type === "BoatHoistedOut")).toBe(true);
    expect(landing(w)).toMatchObject({ how: "land", party: "passengers", place: "cove" });
  });

  it("cast off on the lee side with the cove beyond the ship, the cutter pulls round her clear and never touches her (the agent's UAT, 2026-12-19)", () => {
    // The ship heading WNW, the wind (force 4) on her larboard bow: the cutter lies under her lee, to the NNE, and the
    // cove lies on her larboard quarter. In the UAT's pickup she turned for the cove across the ship's stern and was
    // struck by her starboard quarter; here, before the mend, she passed under it with less than three metres to spare.
    const w = offTheCove({ shipX: -300, shipY: 1200, heading: 295, wind: { from: 239, kn: 14 } });
    const cutter = () => w.ships.find((v) => v.id === "first-cutter")!;
    const me = ours(w);
    expect(carryOutDeck(w, { kind: "land", boat: "first-cutter" })[0]).toMatch(/aye aye/);
    const touches: GameEvent[] = [];
    let least = Infinity;
    let pulled = 0;
    for (let i = 0; i < 4000 && pulled < 240; i++) {
      for (const e of stepWorld(w)) if (e.type === "ContactStarted" && e.data?.object === "first-cutter") touches.push(e);
      if (officerOf(w)?.landing?.stage === "pulling") { least = Math.min(least, waterBetween(me, cutter())); pulled++; }
    }
    expect(pulled).toBe(240);
    expect(touches).toEqual([]);
    expect(least).toBeGreaterThanOrEqual(SIDE_CLEAR);
  });

  it("the party and the place may be left out when there is only one", () => {
    const w = offTheCove();
    expect(carryOutDeck(w, { kind: "land", boat: "first-cutter" })[0]).toMatch(/^First lieutenant: Land the passengers at the cove, aye aye/);
  });

  it("a boat named that is aboard yet is hoisted out for it, and is the one that goes", () => {
    expect(carryOutDeck(offTheCove(), { kind: "land", boat: "jolly-boat", named: true })).toEqual([expect.stringMatching(/^First lieutenant: Land the passengers at the cove, aye aye, sir\. I'll hoist out the jolly boat: the master's mate will take them in/)]);
  });

  it("says why not: nobody aboard to land, a place unknown", () => {
    const w = offTheCove();
    expect(carryOutDeck(w, { kind: "land", boat: "first-cutter", place: "lighthouse" })).toEqual(["First lieutenant: I know of no landing place by that name, sir: there's the cove."]);
    passengers(w).where = "ashore";
    passengers(w).place = "cove";
    expect(carryOutDeck(w, { kind: "land", boat: "first-cutter" })).toEqual(["First lieutenant: We've nobody aboard to land, sir."]);
  });

  it("\"take off the passengers\": the cutter sent for them", () => {
    const w = offTheCove();
    Object.assign(passengers(w), { where: "ashore", place: "cove" });
    expect(carryOutDeck(w, { kind: "take-off", boat: "first-cutter" }))
      .toEqual(["First lieutenant: Take off the passengers from the cove, aye aye, sir. Mr Lisle will bring them off, and looks to be back by a quarter past eight in the evening."]);
  });
});

describe("the way in and out by the place's line (T87, the agent's UAT)", () => {
  it("sent from beyond the east point at low water, she lands them at the cove, not on the rocks, and comes back by clear water", () => {
    // Game 3 of the UAT: sent from east of the point, she ran onto the rocky shore a kilometre from the cove, "beached"
    // there, and the passengers counted as landed at the cove. Game 1: coming back, she sailed for the ship over the point.
    const probe = offTheCove();
    const low = nextTurn(probe, 11 * 3600, "low");
    const w = offTheCove({ t: low - 3600, shipX: 1300, shipY: 700 });
    expect(sendToLand(w, "land", "first-cutter", "passengers", "cove")).toMatchObject({ ok: true, due: expect.any(Number) });
    let beachedAt: { x: number; y: number } | null = null, touched = false;
    const events: GameEvent[] = [];
    for (let i = 0; i < 3 * 3600 * 2 && !events.some((e) => e.type === "LandingReported"); i++) {
      events.push(...stepWorld(w));
      const l = landing(w), cutter = w.ships.find((v) => v.id === "first-cutter");
      if (l?.stage === "beached" && !beachedAt) beachedAt = { ...l.at! };
      if (cutter?.ship.aground) touched = true;
    }
    expect(beachedAt).not.toBeNull();
    expect(Math.abs(beachedAt!.x - COVE.x)).toBeLessThan(150);
    expect(passengers(w)).toMatchObject({ where: "ashore", place: "cove" });
    expect(touched).toBe(false);
    expect(events.some((e) => e.type === "LandingReported")).toBe(true);
  });
});

describe("the level's service (T87, the agent's UAT)", () => {
  it("at daybreak with the passengers ashore and the boat not back, it says so, not that they are still aboard", () => {
    const w = offTheCove();
    sendToLand(w, "land", "first-cutter", "passengers", "cove");
    run(w, 3600, () => passengers(w).where === "ashore");
    expect(passengers(w).where).toBe("ashore");
    w.service = { party: "passengers", place: "cove", dark: true };
    w.sky = { dark: false, moonUp: false };
    const said = watchService(w);
    expect(said).toEqual([{ type: "ServiceEnded", significance: 2, data: { how: "boat-out", party: "the passengers" } }]);
    expect(describeEvent({ t: w.t, ...said[0]! }, w)).toContain("Day's breaking, sir, and the boat is not back. The passengers went in her, and we've no word of them.");
  });

  it("their friends' light is shown no more once they are ashore with them", () => {
    const w = offTheCove();
    w.lanterns = [{ id: "cove-light", name: "the light in the cove", x: 0, y: -700, height: 3, from: 0, flashes: 3, party: "passengers" }];
    sendToLand(w, "land", "first-cutter", "passengers", "cove");
    run(w, 3600, () => passengers(w).where === "ashore");
    expect(w.lanterns![0]!.met).toBeGreaterThan(w.t - 1);
  });
});
