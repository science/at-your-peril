import { describe, expect, it } from "vitest";
import { compileDirective } from "../../src/orders/compile.ts";
import { issueOrders } from "../../src/orders/orders.ts";
import type { Intent } from "../../src/orders/directive.ts";
import type { OrderSpec } from "../../src/orders/types.ts";
import type { SailWork } from "../../src/ship/groups.ts";
import { isSet } from "../../src/ship/ship.ts";
import type { World } from "../../src/orders/world.ts";
import { F5_WEATHERLINESS, frigateAtSea, sail } from "./support.ts";
import { createWorld, ours } from "../../src/orders/world.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";

/** Orders for named sails (docs/design/working-the-sails.md, R5): compiled against her sails as they are. */

const order = (world: World, work: SailWork, sails: string): OrderSpec | string => {
  const intent: Intent = { kind: "handle-sail", work, sails };
  const c = compileDirective(world, { intent });
  if ("error" in c) return c.error;
  if (!("specs" in c)) throw new Error("not an order");
  return c.specs[0]!;
};

describe("compiling an order for named sails", () => {
  it("names the sails it will work, those the work applies to", () => {
    const world = frigateAtSea({ preset: "plain sail", windKn: 14 });
    expect(order(world, "clew-up", "courses")).toEqual({ kind: "handle-sail", work: "clew-up", sails: ["fore-course", "main-course"], name: "the courses" });
    // The royals are furled under plain sail: nothing to set but... they are set by the order.
    expect(order(world, "set", "royals")).toMatchObject({ sails: ["fore-royal", "main-royal"] });
  });

  it("refuses work there is nothing to do, in the officer's words", () => {
    const world = frigateAtSea({ preset: "topsails", windKn: 14 });
    expect(order(world, "clew-up", "courses")).toBe("The courses are not set, sir.");
    expect(order(world, "furl", "royals")).toBe("The royals are furled already, sir.");
    expect(order(world, "set", "topsails")).toBe("The topsails are set already, sir.");
    expect(order(world, "let-fly", "topgallants")).toBe("The topgallants are not set, sir.");
    expect(order(world, "set", "mizzen royal")).toBe("We carry no mizzen royal, sir.");
  });

  it("refuses to set a split sail, and sets the rest", () => {
    const world = frigateAtSea({ preset: "topsails", windKn: 14 });
    ours(world).ship.sails["fore-topgallant"]!.split = true;
    expect(order(world, "set", "fore topgallant")).toBe("The fore topgallant is split, sir.");
    expect(order(world, "set", "topgallants")).toMatchObject({ sails: ["main-topgallant", "mizzen-topgallant"] });
  });

  it("reefs one sail at a time, and only one that takes a reef", () => {
    const world = frigateAtSea({ preset: "topsails", windKn: 14 });
    expect(order(world, "reef", "fore topsail")).toMatchObject({ work: "reef", sails: ["fore-topsail"] });
    expect(order(world, "reef", "jib")).toBe("The jib takes no reef, sir.");
    expect(order(world, "reef", "fore course")).toBe("The fore course is not set, sir.");
    ours(world).ship.sails["fore-topsail"]!.reef = 3;
    expect(order(world, "reef", "fore topsail")).toBe("The fore topsail is close-reefed already, sir.");
  });

  it("a brig's boom mainsail takes a balance reef past its three bands (T136), and no more", () => {
    const world = createWorld({ cls: ALBATROSS, name: "Pelican", preset: "topsails", heading: 90, speedKn: 5, wind: { from: 0, kn: 14 }, seed: 1, weatherliness: F5_WEATHERLINESS }), boom = ours(world).ship.sails.spanker!;
    boom.reef = 3;
    expect(order(world, "reef", "boom mainsail")).toMatchObject({ work: "reef", sails: ["spanker"] });
    boom.reef = 4;
    expect(order(world, "reef", "boom mainsail")).toBe("The boom mainsail is balance-reefed already, sir.");
  });
});

describe("carrying out an order for named sails", () => {
  it("is a sail order: the helm order in force stands, and it is done when the sails are", () => {
    const world = frigateAtSea({ preset: "plain sail", windKn: 14 });
    issueOrders(world, [{ kind: "steer", heading: 90 }]);
    const steer = ours(world).order;
    issueOrders(world, [order(world, "clew-up", "courses") as OrderSpec]);
    expect(ours(world).order).toBe(steer);
    expect(ours(world).sailOrder?.spec.kind).toBe("handle-sail");
    const events = sail(world, 120);
    const done = events.find((e) => e.type === "OrderCompleted" && e.data?.kind === "handle-sail");
    expect(done?.data).toMatchObject({ work: "clew-up", name: "the courses" });
    expect(ours(world).ship.sails["fore-course"]!.stage).toBe("gear");
    expect(isSet(ours(world).ship.sails["fore-topsail"]!)).toBe(true);
  });

  it("clewed up while other sails are still being furled, it is done when its own sails are in their gear (T86)", () => {
    // UAT 11, 10:16 to 10:22: "clew up" was acknowledged only once the sails furling under an earlier order were furled
    // too, six minutes after its own sails hung in their gear.
    const world = frigateAtSea({ preset: "plain sail", windKn: 14 });
    issueOrders(world, [order(world, "furl", "topgallants") as OrderSpec]);
    sail(world, 5);
    issueOrders(world, [order(world, "clew-up", "courses") as OrderSpec]);
    const events = sail(world, 90);
    const done = events.find((e) => e.type === "OrderCompleted" && e.data?.kind === "handle-sail");
    expect(done?.data).toMatchObject({ work: "clew-up", name: "the courses" });
    expect(ours(world).ship.sails["fore-course"]!.stage).toBe("gear");
    expect(ours(world).ship.sails["main-topgallant"]!.stage).not.toBe("furled");
  });

  it("set the courses again from their gear: drawing within a minute", () => {
    const world = frigateAtSea({ preset: "plain sail", windKn: 14 });
    issueOrders(world, [order(world, "clew-up", "courses") as OrderSpec]);
    sail(world, 120);
    issueOrders(world, [order(world, "set", "courses") as OrderSpec]);
    sail(world, 60);
    expect(isSet(ours(world).ship.sails["fore-course"]!) && isSet(ours(world).ship.sails["main-course"]!)).toBe(true);
  });

  it("a named plan given after it takes over every sail", () => {
    const world = frigateAtSea({ preset: "plain sail", windKn: 14 });
    issueOrders(world, [order(world, "clew-up", "courses") as OrderSpec]);
    sail(world, 10);
    issueOrders(world, [{ kind: "make-sail", preset: "topsails" }]);
    sail(world, 1200);
    expect(ours(world).ship.sails["fore-course"]!.stage).toBe("furled");
  });
});
