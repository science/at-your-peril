/**
 * The master warns of flogging canvas (docs/design/working-the-sails.md, R6): canvas shivering or
 * hanging in its gear in a wind that will split it, now or at the top of the present force. He
 * gives the captain a minute, then proposes filling it or furling it.
 */
import { describe, expect, it } from "vitest";
import { shiver } from "../../src/orders/deck.ts";
import { answerInquiry, REASK, type FindingKind } from "../../src/orders/officers.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import type { World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { frigateAtSea, sail } from "./support.ts";
import { ours } from "../../src/orders/world.ts";

const KN = 1.943844;
const FLOGGING: FindingKind[] = ["shaking-canvas", "flogging-in-gear"];
const asked = (events: { type: string; data?: Record<string, unknown> }[], kind: FindingKind) =>
  events.find((e) => e.type === "Inquiry" && e.data?.kind === kind);
const blow = (w: World, kn: number) => { w.wind.meanSpeed = kn / KN; };
const TOPGALLANTS = ["fore-topgallant", "main-topgallant", "mizzen-topgallant"];

/** Close-reefed topsails, the main topsail shivered, in a wind (kn) that rises to it once she is settled. */
function shivering(kn: number): World {
  const w = frigateAtSea({ preset: "close-reefed topsails", windKn: 14, speedKn: 5 });
  sail(w, 30);
  blow(w, kn);
  sail(w, 60);
  shiver(w, "main", true);
  return w;
}

/** The topgallants clewed up into their gear in a light wind, which then rises to `kn`. */
function inTheirGear(kn: number): World {
  const w = frigateAtSea({ preset: "double-reefed topsails and topgallants", windKn: 14, speedKn: 5 });
  issueOrder(w, { kind: "handle-sail", work: "clew-up", sails: TOPGALLANTS, name: "the topgallants" });
  sail(w, 120);
  blow(w, kn);
  return w;
}

describe("canvas shivering in a wind that will split it", () => {
  it("the master gives the captain a minute, then asks to fill it", () => {
    const w = shivering(29); // force 7: the top of the force, 33 knots, is above a shivering topsail's limit
    expect(asked(sail(w, 50), "shaking-canvas")).toBeUndefined();
    const e = asked(sail(w, 40), "shaking-canvas");
    expect(e?.data).toMatchObject({ role: "master", nature: "harm", proposal: { kind: "fill", groups: ["main"], name: "the main topsail" } });
    expect(describeEvent(e as never, w)).toBe("Master: The main topsail is shaking itself to pieces, sir. Shall I fill it?");
  });

  it("yes fills it, at once", () => {
    const w = shivering(29);
    sail(w, 90);
    const spec = answerInquiry(w, "yes");
    expect(spec).toMatchObject({ kind: "fill", groups: ["main"] });
    const order = issueOrder(w, spec!);
    expect(ours(w).ship.trim.main.mode).toBe("auto");
    expect(order.status).toBe("completed");
  });

  it("no lets it be, by the re-raise rule for harm", () => {
    const w = shivering(29);
    sail(w, 90);
    answerInquiry(w, "no");
    expect(asked(sail(w, REASK.harm.after - 30), "shaking-canvas")).toBeUndefined();
  });

  it("says nothing of a sail shivered in a wind it will bear at the top of the force", () => {
    const w = shivering(20); // force 5, top 21 knots: a topsail shivers safely to about 33
    const events = sail(w, 180);
    for (const k of FLOGGING) expect(asked(events, k)).toBeUndefined();
  });
});

describe("canvas flogging in its gear", () => {
  it("in force 6 the topgallants hang safely in their gear, and the master says nothing, even going to windward", () => {
    const w = inTheirGear(25);
    issueOrder(w, { kind: "full-and-by" });
    const events = sail(w, 240);
    for (const k of FLOGGING) expect(asked(events, k)).toBeUndefined();
  });

  it("in force 7 he asks to furl them", () => {
    const w = inTheirGear(31);
    const e = asked(sail(w, 120, (t) => t.includes("Inquiry")), "flogging-in-gear");
    expect(e?.data).toMatchObject({ role: "master", nature: "harm", proposal: { kind: "handle-sail", work: "furl", name: "the topgallants" } });
    expect((e!.data!.proposal as { sails: string[] }).sails.sort()).toEqual([...TOPGALLANTS].sort());
    expect(describeEvent(e as never, w)).toBe(
      "Master: The topgallants are flogging in their gear, sir. They'll split if they're not handed. Shall I furl them?");
  });

  it("yes furls them", () => {
    const w = inTheirGear(31);
    sail(w, 120, (t) => t.includes("Inquiry"));
    const spec = answerInquiry(w, "yes");
    expect(spec).toMatchObject({ kind: "handle-sail", work: "furl" });
    issueOrder(w, spec!);
    for (const id of TOPGALLANTS) expect(ours(w).crew.sails.plan![id]!.stage).toBe("furled");
  });
});

describe("while the hands are at other work", () => {
  it("he still warns of canvas flogging in its gear: the danger does not wait on the topmen", () => {
    const w = inTheirGear(31);
    issueOrder(w, { kind: "handle-sail", work: "reef", sails: ["fore-topsail"], name: "the fore topsail" });
    const e = asked(sail(w, 120, (t) => t.includes("Inquiry")), "flogging-in-gear");
    expect(e?.data).toMatchObject({ proposal: { kind: "handle-sail", work: "furl" } });
    expect(ours(w).crew.sails.plan).not.toBeNull(); // the reef still in hand when he spoke
  });

  it("he does not ask to furl canvas the hands are about to furl", () => {
    const w = frigateAtSea({ preset: "double-reefed topsails and topgallants", windKn: 14, speedKn: 5 });
    sail(w, 30);
    blow(w, 31);
    issueOrder(w, { kind: "make-sail", preset: "close-reefed topsails" });
    const events = sail(w, 240);
    expect(asked(events, "flogging-in-gear")).toBeUndefined();
  });
});

describe("canvas he does not warn of", () => {
  it("canvas drawing as it should, in a fresh breeze", () => {
    const w = frigateAtSea({ preset: "plain sail", windKn: 13 });
    const events = sail(w, 600);
    for (const k of FLOGGING) expect(asked(events, k)).toBeUndefined();
  });

  it("canvas let fly: the crew clews it up without asking", () => {
    const w = frigateAtSea({ preset: "double-reefed topsails and topgallants", windKn: 31, speedKn: 6 });
    issueOrder(w, { kind: "handle-sail", work: "let-fly", sails: TOPGALLANTS, name: "the topgallants" });
    const events = sail(w, 40);
    expect(asked(events, "shaking-canvas")).toBeUndefined();
  });
});

describe("his question stands while the canvas flogs", () => {
  it("a sail order finishing does not drop it", () => {
    const w = inTheirGear(29); // at risk at the top of force 7, not yet in the mean wind
    issueOrder(w, { kind: "handle-sail", work: "reef", sails: ["fore-topsail"], name: "the fore topsail" });
    sail(w, 120, (t) => t.includes("Inquiry"));
    const asked = w.officers.inquiry;
    expect(asked?.kind).toBe("flogging-in-gear");
    const events = sail(w, 900, (t) => t.includes("SailPlanSet"));
    expect(events.map((e) => e.type)).toContain("SailPlanSet");
    for (const id of TOPGALLANTS) expect(ours(w).ship.sails[id]!.split).toBeFalsy(); // the matter unchanged
    expect(w.officers.inquiry).toBe(asked); // the same question, still open: not dropped and asked again
  });
});
