/**
 * Storm canvas by order and offered (balance-and-spares.md, C8; the user's answer to Q5), and a holed sail
 * shifted by order only (tickets.md, T13; the user's answer to Q12).
 */
import { describe, expect, it } from "vitest";
import { answerInquiry } from "../../src/orders/officers.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { bendSails } from "../../src/orders/spares.ts";
import { ours, type GameEvent } from "../../src/orders/world.ts";
import { stormPlaces } from "../../src/ship/storm.ts";
import { describeEvent } from "../../src/present/text.ts";
import { frigateAtSea, sail } from "./support.ts";

const asked = (events: GameEvent[]) => events.filter((e) => e.type === "Inquiry" && e.data?.kind === "storm-canvas");

describe("bend the storm canvas (C8)", () => {
  it("each place gets its storm sail in a shift's time; the ordinary canvas goes to the sail room, not the sailmaker; and back again", () => {
    const w = frigateAtSea({ preset: "close-reefed topsails", windKn: 40 }), v = ours(w);
    w.officers.silenced.push("storm-canvas");
    issueOrder(w, { kind: "bend", storm: true });
    expect(v.crew.bending!.jobs.map((j) => j.sail)).toEqual(stormPlaces(v.cls));
    const bent = sail(w, 60 * 60, () => !v.crew.bending!.jobs.length);
    expect(stormPlaces(v.cls).every((id) => v.ship.sails[id]!.storm)).toBe(true);
    expect(v.crew.bending!.sailmaker).toEqual([]);
    expect(bent.filter((e) => e.type === "SailBent").map((e) => describeEvent(e, w))).toContain("Master: The fore storm staysail is bent, sir, and I'm setting it.");
    issueOrder(w, { kind: "bend", storm: false });
    sail(w, 60 * 60, () => !v.crew.bending!.jobs.length);
    expect(stormPlaces(v.cls).some((id) => v.ship.sails[id]!.storm)).toBe(false);
  });

  it("the master offers it in a whole gale, and the ordinary canvas again when it has taken off", () => {
    const w = frigateAtSea({ preset: "close-reefed topsails", windKn: 52 }), v = ours(w);
    w.officers.silenced.push("pressed-hard", "spare-wanted"); // in a whole gale she is pressed, and a topsail may split
    const q = asked(sail(w, 5 * 60, (types) => types.includes("Inquiry")));
    expect(q).toHaveLength(1);
    expect(describeEvent(q[0]!, w)).toBe("Master: It's blowing a whole gale, sir, and the ordinary staysails will split in it. Shall I bend the storm canvas?");
    expect(answerInquiry(w, true)).toEqual({ kind: "bend", storm: true });
    issueOrder(w, { kind: "bend", storm: true });
    sail(w, 60 * 60, () => !v.crew.bending!.jobs.length);
    w.wind.meanSpeed = 20 * 0.514444;
    const back = asked(sail(w, 5 * 60, (types) => types.includes("Inquiry")));
    expect(back.map((e) => describeEvent(e, w))).toEqual(["Master: The gale's taken off, sir, and she's under her storm canvas still. Shall I bend the ordinary canvas again?"]);
  });
});

describe("a holed sail is shifted by order only (T13)", () => {
  it("the master leaves a holed topsail bent; ordered, he shifts it for its spare", () => {
    const w = frigateAtSea({ preset: "topsails", windKn: 15 }), v = ours(w);
    v.ship.sails["fore-topsail"]!.holes = 0.2;
    sail(w, 120);
    expect(v.crew.bending?.jobs ?? []).toEqual([]);
    expect(bendSails(w, v, ["fore-topsail"])).toEqual([{ sail: "fore-topsail", refused: null }]);
    sail(w, 60 * 60, () => !v.crew.bending!.jobs.length);
    expect(v.ship.sails["fore-topsail"]!.holes).toBe(0);
  });
});
