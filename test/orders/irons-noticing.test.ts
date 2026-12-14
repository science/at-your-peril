/**
 * The master notices (out-of-irons.md): a tack the captain orders that he judges she will not stay
 * through, and, once she has missed stays, ten minutes in irons.
 */
import { describe, expect, it } from "vitest";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { createWorld, ours, type World } from "../../src/orders/world.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { answerQuestion, questionOrders } from "../../src/orders/officers.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { describeEvent } from "../../src/present/text.ts";
import { F5_WEATHERLINESS, frigateAtSea, sail } from "./support.ts";

/** The milestone 1 demo after the gale: close-hauled under topsails, the fore topsail and jib split, a light air and a swell. */
function crippledAtSea(seed = 1): World {
  const world = createWorld({
    cls: APOLLO, name: "Apollo", preset: "topsails", heading: 62, speedKn: 1.5,
    wind: { from: 0, kn: 7 }, waveHeight: 2.6, seed, weatherliness: F5_WEATHERLINESS,
  });
  for (const id of ["fore-topsail", "jib"]) {
    ours(world).ship.sails[id]!.split = true;
    ours(world).ship.sails[id]!.stage = "furled";
  }
  world.officers.silenced.push("spare-wanted"); // the split sails stand for a crippled ship: not the matter here
  issueOrder(world, { kind: "full-and-by" });
  sail(world, 240);
  return world;
}

const TACK = { kind: "tack" } as const;

describe("the master questions a tack he judges she will not stay through", () => {
  it("with her canvas forward gone in a light air: he asks to wear instead, and nothing is put in hand", () => {
    const world = crippledAtSea();
    const asked = questionOrders(world, [TACK]);
    expect(asked?.type).toBe("Inquiry");
    expect(world.officers.inquiry).toMatchObject({ kind: "will-miss-stays", role: "master", proposal: { kind: "wear" } });
    expect(ours(world).crew.manoeuvre).toBeNull();
  });

  it("in a fresh breeze under plain sail he says nothing", () => {
    const world = frigateAtSea({ heading: 62 });
    issueOrder(world, { kind: "full-and-by" });
    sail(world, 120);
    expect(questionOrders(world, [TACK])).toBeNull();
    expect(world.officers.inquiry).toBeNull();
  });

  it("yes: wear instead, the rest of the captain's orders after it; no: the tack regardless, and he does not ask again", () => {
    const steer = { kind: "steer", heading: 300 } as const;
    const world = crippledAtSea();
    questionOrders(world, [TACK, steer]);
    expect(answerQuestion(world, "yes")).toEqual([{ kind: "wear" }, steer]);

    questionOrders(world, [TACK, steer]);
    const insisted = answerQuestion(world, "no")!;
    expect(insisted).toEqual([{ kind: "tack", regardless: true }, steer]);
    expect(questionOrders(world, insisted)).toBeNull();
  });

  it("the question stays open while she sails on, until the captain answers it", () => {
    const world = crippledAtSea();
    questionOrders(world, [TACK]);
    sail(world, 120);
    expect(world.officers.inquiry?.kind).toBe("will-miss-stays");
  });

  it("told not to trouble the captain with such things, he no longer questions a tack", () => {
    const world = crippledAtSea();
    questionOrders(world, [TACK]);
    expect(answerQuestion(world, "silence-kind")).toEqual([{ kind: "tack", regardless: true }]);
    expect(questionOrders(world, [TACK])).toBeNull();
  });
});

/** Close-hauled under topsails in a light breeze, with the heavy swell an old gale leaves: some tacks stay, some miss. */
function swellAtSea(seed: number): World {
  const world = createWorld({ cls: APOLLO, name: "Apollo", preset: "topsails", heading: 62, speedKn: 4, wind: { from: 0, kn: 10 }, waveHeight: 3, seed, weatherliness: F5_WEATHERLINESS });
  issueOrder(world, { kind: "full-and-by" });
  sail(world, 240);
  return world;
}

describe("the master doubts a tack he cannot promise (the-first-command.md, 'Missing stays')", () => {
  it("more likely to stay than not, but not sure: he says so, names the swell, and asks nothing", () => {
    // (T50: seed 6, his chance 0.7; since the rudder's drag and the helm's dampener seed 3's fell to 0.2, an inquiry.)
    const world = swellAtSea(6);
    const said = questionOrders(world, [TACK]);
    expect(said?.type).toBe("Remark");
    expect(said?.data).toMatchObject({ kind: "will-miss-stays", role: "master", facts: { doubt: "yes", why: "sea" } });
    expect(world.officers.inquiry).toBeNull();
    expect(describeEvent(said!, world)).toBe("Master: I can't promise she'll stay, sir, in this swell.");
  });

  it("in the same swell, where she will more likely miss, he asks to wear instead", () => {
    const world = swellAtSea(2);
    expect(questionOrders(world, [TACK])?.type).toBe("Inquiry");
    expect(world.officers.inquiry?.kind).toBe("will-miss-stays");
  });

  it("insisted on, or told not to trouble the captain, he says nothing of it", () => {
    expect(questionOrders(swellAtSea(6), [{ kind: "tack", regardless: true }])).toBeNull();
    const world = swellAtSea(6);
    world.officers.silenced.push("will-miss-stays");
    expect(questionOrders(world, [TACK])).toBeNull();
  });
});

describe("the master judges his own tacks", () => {
  it("beating to a mark on the other tack with her canvas forward gone, he wears instead of tacking, and says why", () => {
    const world = crippledAtSea();
    issueOrder(world, { kind: "beat-to", bearing: 300, distanceNm: 1 }); // she lies on the larboard tack, heading ENE
    const events = sail(world, 2400, (types) => types.includes("ManoeuvreCompleted"));
    expect(events.some((e) => e.type === "WearsInstead")).toBe(true);
    expect(events.some((e) => e.type === "MissedStays")).toBe(false);
    expect(events.find((e) => e.type === "ManoeuvreCompleted")?.data?.kind).toBe("wear");
    const said = events.filter((e) => e.type === "WearsInstead").map((e) => describeEvent(e, world));
    expect(said[0]).toMatch(/She'll not stay in this, sir/);
  }, 60_000);

  it("in a fresh breeze he tacks as ever", () => {
    const world = frigateAtSea({ heading: 62 });
    issueOrder(world, { kind: "full-and-by" });
    sail(world, 60);
    issueOrder(world, { kind: "beat-to", bearing: 300, distanceNm: 1 });
    const events = sail(world, 600, (types) => types.includes("ManoeuvreCompleted"));
    expect(events.find((e) => e.type === "ManoeuvreCompleted")?.data?.kind).toBe("tack");
    expect(events.some((e) => e.type === "WearsInstead")).toBe(false);
  });
});

describe("ten minutes in irons, the master tells the captain (I4)", () => {
  it("he says what he is doing to get her out, ten minutes after she missed stays and not before", () => {
    const world = crippledAtSea();
    issueOrder(world, { kind: "tack", regardless: true });
    const events: GameEvent[] = sail(world, 2400, (types) => types.includes("OrderCompleted"));
    const missed = events.find((e) => e.type === "MissedStays")!;
    expect(missed).toBeDefined();
    const told = events.filter((e) => e.type === "Remark" && e.data?.kind === "in-irons");
    expect(told.length).toBeGreaterThanOrEqual(1);
    expect(told[0]!.t - missed.t).toBeGreaterThanOrEqual(600);
    expect(told[0]!.t - missed.t).toBeLessThan(610);
    expect(told[0]!.data?.role).toBe("master");
    expect(events.some((e) => e.type === "OrderCompleted")).toBe(true);
  }, 60_000);
});
