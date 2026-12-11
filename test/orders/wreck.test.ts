import { describe, expect, it } from "vitest";
import { frigateAtSea, sail } from "./support.ts";
import { ours, type GameEvent, type World } from "../../src/orders/world.ts";
import { rule, rulingsOf } from "../../src/orders/rulings.ts";
import { rigWorkSeconds } from "../../src/orders/rig-work.ts";
import { PREVENTER, strengthLeft, UNSTAYED } from "../../src/sailing/rig-loads.ts";
import { partyOf } from "../../src/orders/parties.ts";
import { beatToQuarters, CLEAR_FOR_ACTION } from "../../src/orders/quarters.ts";
import { runOut } from "../../src/orders/guns.ts";
import { describeEvent, inquiryWords } from "../../src/present/text.ts";
import { CUT_AWAY_S, maskedByWreck, wrecksOf } from "../../src/orders/wreck.ts";
import { snapshot } from "../../src/inspect/frame.ts";

/** Wound the main topmast nearly through, under plain sail in a fresh breeze: the wind carries it away. */
function topmastGoes(): { w: World; events: GameEvent[] } {
  // Heading west, the wind from the north on her starboard beam: she heels to larboard.
  const w = frigateAtSea({ preset: "plain sail", heading: 270, windKn: 17, speedKn: 7 });
  sail(w, 20);
  ours(w).ship.wounded = { "main-top": 0.02 };
  const events = sail(w, 60, (types) => types.includes("WreckOverSide"));
  return { w, events };
}

/** A round shot through her mainmast at deck height, from a ship that is not there (an 18-pounder). */
function shotThroughMainmast(w: World): void {
  const v = ours(w);
  v.ship.wounded = { "main-lower": 0.01 };
  rule(w, v, { by: "nobody", gun: "g", target: v.id, shot: "round", notional: false, speed: 400, from: { x: 0, y: -500 }, part: "mast", mast: "main", section: "main-lower" });
}

describe("the wreck of a fallen mast (the-wreck.md)", () => {
  it("goes over the lee side when the wind carries a topmast away, and drags there", () => {
    const { w, events } = topmastGoes();
    expect(events.map((e) => e.type)).toContain("SparCarriedAway");
    const over = events.find((e) => e.type === "WreckOverSide");
    expect(over?.data).toMatchObject({ side: "larboard" });
    const [wreck] = wrecksOf(ours(w));
    expect(wreck).toBeDefined();
    const drag = ours(w).ship.dragging!.find((d) => d.id === wreck!.id)!;
    expect(drag.y).toBeLessThan(0); // her larboard side
    expect(drag.cdA).toBeGreaterThan(5);
  });

  it("is cut away by the boatswain's party in its time, and the men go back", () => {
    const { w } = topmastGoes();
    const [wreck] = wrecksOf(ours(w));
    expect(partyOf(ours(w), `wreck:${wreck!.id}`)).toBeDefined();
    const events = sail(w, CUT_AWAY_S.top + 5);
    expect(events.map((e) => e.type)).toContain("WreckCutAway");
    expect(wrecksOf(ours(w))).toEqual([]);
    expect(ours(w).ship.dragging ?? []).toEqual([]);
    expect(partyOf(ours(w), `wreck:${wreck!.id}`)).toBeUndefined();
  });

  it("goes over the side when a mast is shot away in real damage, and not when the umpires rule it away", () => {
    const real = frigateAtSea({ preset: "topsails", heading: 270, windKn: 13, speedKn: 6 });
    real.damage = "real";
    beatToQuarters(real);
    sail(real, 2);
    shotThroughMainmast(real);
    expect(wrecksOf(ours(real))).toHaveLength(1);
    expect(sail(real, 2).map((e) => e.type)).toContain("WreckOverSide");

    const umpires = frigateAtSea({ preset: "topsails", heading: 270, windKn: 13, speedKn: 6 });
    sail(umpires, 2);
    shotThroughMainmast(umpires);
    expect(ours(umpires).ship.sectionsLost["main-lower"]).toBe(true);
    expect(wrecksOf(ours(umpires))).toEqual([]);
  });

  it("masks the guns of its side that it lies across: they are not run out while it lies there", () => {
    const w = frigateAtSea({ preset: "topsails", heading: 270, windKn: 13, speedKn: 6 });
    w.damage = "real";
    beatToQuarters(w);
    sail(w, CLEAR_FOR_ACTION + 1);
    shotThroughMainmast(w);
    const [wreck] = wrecksOf(ours(w));
    expect(wreck!.side).toBe("larboard");
    runOut(w, "larboard");
    sail(w, 90);
    const v = ours(w), st = v.guns!.state;
    const larboard = v.cls.armament!.filter((g) => g.side === "larboard");
    const masked = larboard.filter((g) => maskedByWreck(v, "larboard", g.x));
    expect(masked.length).toBeGreaterThan(2);
    expect(masked.length).toBeLessThan(larboard.length);
    for (const g of masked) expect(st[g.id]!.stage).not.toBe("run-out");
    expect(larboard.filter((g) => !masked.includes(g)).some((g) => st[g.id]!.stage === "run-out")).toBe(true);
  });

  it("shows in the god-view frame while it lies there", () => {
    const { w } = topmastGoes();
    const [f] = snapshot(w).ships[0]!.wrecks!;
    expect(f).toMatchObject({ mast: "main", side: "larboard" });
    expect(f!.aft).toBeLessThan(f!.fore);
    expect(f!.cdA).toBeGreaterThan(5);
  });

  it("is told by the first lieutenant", () => {
    const { w, events } = topmastGoes();
    const over = events.find((e) => e.type === "WreckOverSide")!;
    expect(describeEvent(over, w)).toBe("First lieutenant: The wreck of the main topmast is over the larboard side, sir, and the guns there are masked. The boatswain's party is cutting it away.");
  });

  it("sets up a preventer in place of a stay shot away, giving back most of the mast's strength before the stay is knotted", () => {
    const w = frigateAtSea({ preset: "topsails", heading: 270, windKn: 13, speedKn: 6 });
    sail(w, 2);
    const v = ours(w);
    rulingsOf(v).stays = [{ mast: "fore", done: 0, at: w.t }];
    sail(w, 1);
    expect(strengthLeft(v.cls, v.ship)!["fore-top"]).toBeCloseTo(UNSTAYED, 6);
    sail(w, rigWorkSeconds(v, "preventer", 13) + 1);
    expect(v.ship.unstayed).toBeUndefined();
    expect(strengthLeft(v.cls, v.ship)!["fore-top"]).toBeCloseTo(PREVENTER, 6);
    sail(w, rigWorkSeconds(v, "stay", 13) + 1);
    expect(strengthLeft(v.cls, v.ship)).toBeUndefined();
  });

  it("the master asks to take in the light sails of a mast whose stay is gone, until the preventer is set up", () => {
    const w = frigateAtSea({ preset: "plain sail", heading: 270, windKn: 12, speedKn: 7 });
    sail(w, 30);
    rulingsOf(ours(w)).stays = [{ mast: "fore", done: 0, at: w.t }];
    sail(w, 10);
    const f = w.officers.findings.find((x) => x.kind === "stay-gone");
    expect(f).toBeDefined();
    expect(f!.role).toBe("master");
    expect(f!.proposal).toMatchObject({ kind: "handle-sail", work: "clew-up" });
    expect((f!.proposal as { sails: string[] }).sails).toContain("fore-topgallant");
    expect(inquiryWords({ kind: "stay-gone", facts: f!.facts, proposal: f!.proposal }, w)).toMatch(/^The fore stay's shot away, sir/);
    sail(w, rigWorkSeconds(ours(w), "preventer", 12) + 1);
    expect(w.officers.findings.find((x) => x.kind === "stay-gone")).toBeUndefined();
  });

  it("leaves no wreck for a topgallant mast, which hangs in the rigging", () => {
    const w = frigateAtSea({ preset: "plain sail", heading: 270, windKn: 17, speedKn: 7 });
    sail(w, 20);
    ours(w).ship.wounded = { "fore-topgallant": 0.02 };
    const events = sail(w, 60, (types) => types.includes("SparCarriedAway"));
    expect(events.map((e) => e.type)).toContain("SparCarriedAway");
    expect(wrecksOf(ours(w))).toEqual([]);
  });
});
