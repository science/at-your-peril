/**
 * The master says what would serve when she is stalled under the captain's orders (docs/design/
 * under-way.md, U3), through the officers' findings: he offers to get her under way, and asks no more
 * often than the re-raise rule allows. With her jib gone and griping up, the sails the captain's, he
 * asks before he brails up the spanker (U5, the user's answer 4).
 */
import { describe, expect, it } from "vitest";
import { answerInquiry, answerQuestion, questionOrders, REASK } from "../../src/orders/officers.ts";
import { norm180 } from "../../src/core/angles.ts";
import { KNOT } from "../../src/core/units.ts";
import { estimateWeatherliness, issueOrder } from "../../src/orders/orders.ts";
import { createWorld, ours, type GameEvent, type World } from "../../src/orders/world.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { describeEvent } from "../../src/present/text.ts";
import { frigateAtSea, sail } from "./support.ts";

/** The captain steers into the wind's eye: she is taken aback and lies so. */
function steeredIntoTheWind(seed = 1): World {
  const w = frigateAtSea({ preset: "topsails", heading: 30, windKn: 13, speedKn: 3, seed });
  issueOrder(w, { kind: "steer", heading: 0 });
  return w;
}
const asked = (events: GameEvent[], kind: string) => events.filter((e) => e.type === "Inquiry" && e.data?.kind === kind);

describe("stalled under the captain's orders (U3)", () => {
  it("the master offers to get her under way, within three minutes, and never says she was headed", () => {
    const w = steeredIntoTheWind();
    const events = sail(w, 180, (types) => types.includes("Inquiry"));
    expect(asked(events, "headed")).toEqual([]);
    const q = asked(events, "stalled");
    expect(q).toHaveLength(1);
    expect(q[0]!.data?.proposal).toMatchObject({ kind: "under-way" });
    expect(describeEvent(q[0]!, w)).toMatch(/^Master: She's in irons, sir.* Shall I box her off onto the (larboard|starboard) tack and get her under way, sir\?$/);
  });

  it("stopped on purpose, he says nothing of it: under bare poles, or with a yard laid aback by order", () => {
    const bare = frigateAtSea({ preset: "bare poles", heading: 30, windKn: 13, speedKn: 0 });
    issueOrder(bare, { kind: "steer", heading: 0 });
    expect(asked(sail(bare, 300), "stalled")).toEqual([]);
    const backed = steeredIntoTheWind();
    ours(backed).ship.trim.fore.mode = "aback";
    expect(asked(sail(backed, 300), "stalled")).toEqual([]);
  });

  it("yes gets her under way", () => {
    const w = steeredIntoTheWind();
    sail(w, 180, (types) => types.includes("Inquiry"));
    const order = answerInquiry(w, true);
    expect(order?.kind).toBe("under-way");
  });

  it("no: he does not ask again for ten minutes", () => {
    const w = steeredIntoTheWind();
    sail(w, 180, (types) => types.includes("Inquiry"));
    answerInquiry(w, false);
    const again = asked(sail(w, REASK.harm.after - 30), "stalled");
    expect(again).toEqual([]);
  });

  it("stopped on purpose, he says nothing: hove to, or every sail spilled", () => {
    const hove = frigateAtSea({ preset: "topsails", heading: 60, windKn: 13, speedKn: 4 });
    issueOrder(hove, { kind: "heave-to" });
    expect(asked(sail(hove, 600), "stalled")).toEqual([]);
    const spilled = frigateAtSea({ preset: "topsails", heading: 60, windKn: 13, speedKn: 4 });
    issueOrder(spilled, { kind: "steer", heading: 60 });
    issueOrder(spilled, { kind: "shiver", groups: ["fore", "main", "mizzen", "spanker"], name: "every sail" });
    for (const g of ["head", "stay"] as const) ours(spilled).ship.trim[g].mode = "luff";
    expect(asked(sail(spilled, 600), "stalled")).toEqual([]);
  });

  // The brig cut clear of in a fight (boarders, seed 3): "She's in irons, sir, and won't answer her helm", at five knots on her course.
  it.each([52, 56, 60])("pinched on a course inside what she lies best (%i degrees off the wind), but answering her helm with way on her, she is not in irons, and he does not say so", (heading) => {
    for (const seed of [1, 2, 3]) {
      const w = createWorld({ cls: ALBATROSS, name: "Pelican", preset: "topsails", heading, speedKn: 4, wind: { from: 0, kn: 13 }, seed, weatherliness: estimateWeatherliness(ALBATROSS, ALBATROSS.sailLadder[0]!, 13) });
      issueOrder(w, { kind: "steer", heading, regardless: true });
      expect(asked(sail(w, 900), "stalled")).toEqual([]);
      expect(ours(w).ship.u).toBeGreaterThan(2.5 * KNOT); expect(Math.abs(norm180(ours(w).ship.heading - heading))).toBeLessThan(6);
    }
  });

  it("his offer falls away of itself once she has gathered way", () => {
    const w = steeredIntoTheWind(), me = ours(w);
    sail(w, 180, (types) => types.includes("Inquiry"));
    expect(w.officers.inquiry?.kind).toBe("stalled");
    Object.assign(me.ship, { heading: 50, u: 4 * KNOT, v: 0, r: 0 });
    issueOrder(w, { kind: "steer", heading: 50, regardless: true });
    sail(w, 5);
    expect(w.officers.inquiry).toBeNull();
  });

  it("a course steered as he would have it, she sailing, he says nothing", () => {
    const w = frigateAtSea({ preset: "topsails", heading: 90, windKn: 13, speedKn: 5 });
    issueOrder(w, { kind: "steer", heading: 90 });
    expect(asked(sail(w, 600), "stalled")).toEqual([]);
  });
});

describe("griping up with her jib gone, the sails the captain's (U5; balance-and-spares.md, B3)", () => {
  it("damaged aloft, his watch on her balance asks to brail up the spanker; yes clews it up", () => {
    const w = frigateAtSea({ preset: "topsails", heading: 62, windKn: 19, speedKn: 4, seed: 1 });
    const me = ours(w);
    me.ship.sails.jib!.split = true;
    me.ship.sails.jib!.stage = "furled";
    issueOrder(w, { kind: "full-and-by" });
    const events = sail(w, 300, (types) => types.includes("Inquiry"));
    expect(asked(events, "griping")).toEqual([]);
    const q = asked(events, "out-of-balance");
    expect(q).toHaveLength(1);
    expect(describeEvent(q[0]!, w)).toBe("Master: She's griping up with the jib gone, sir, with her helm hard a-weather. Shall I brail up the spanker, sir?");
    expect(answerInquiry(w, true)).toMatchObject({ kind: "handle-sail", work: "clew-up", sails: ["spanker"] });
  });

  it("a sound ship griping up is asked about as before", () => {
    const w = frigateAtSea({ preset: "topsails", heading: 62, windKn: 19, speedKn: 4, seed: 1 });
    ours(w).ship.trim.fore.mode = "luff"; // her fore yards shivered: she gripes with nothing damaged
    issueOrder(w, { kind: "full-and-by" });
    const events = sail(w, 300, (types) => types.includes("Inquiry"));
    expect(asked(events, "out-of-balance")).toEqual([]);
  });
});

describe("a course she cannot lie, questioned when it is given (U4)", () => {
  it("he names the nearest she will lie and offers it: yes gives full and by on that tack", () => {
    const w = frigateAtSea({ preset: "topsails", heading: 60, windKn: 13, speedKn: 4 });
    const q = questionOrders(w, [{ kind: "steer", heading: 350 }]);
    expect(q?.data?.kind).toBe("cannot-lie");
    expect(describeEvent(q!, w)).toMatch(/^Master: She'll not lie N by W, sir: the wind's dead ahead\. Full and by on the starboard tack, NW by W, is as near as she'll go\. Shall I keep her so, sir\?$/);
    expect(answerQuestion(w, true)).toEqual([{ kind: "full-and-by", tack: "starboard" }]);
  });

  it("any other answer steers it as ordered, and he does not ask again", () => {
    const w = frigateAtSea({ preset: "topsails", heading: 60, windKn: 13, speedKn: 4 });
    questionOrders(w, [{ kind: "steer", heading: 30 }, { kind: "make-sail", preset: "plain sail" }]);
    const orders = answerQuestion(w, false);
    expect(orders).toEqual([{ kind: "steer", heading: 30, regardless: true }, { kind: "make-sail", preset: "plain sail" }]);
    expect(questionOrders(w, orders!)).toBeNull();
  });

  it("a course she can lie is not questioned", () => {
    const w = frigateAtSea({ preset: "topsails", heading: 60, windKn: 13, speedKn: 4 });
    expect(questionOrders(w, [{ kind: "steer", heading: 90 }])).toBeNull();
    expect(questionOrders(w, [{ kind: "steer", heading: 70 }])).toBeNull();
  });
});
