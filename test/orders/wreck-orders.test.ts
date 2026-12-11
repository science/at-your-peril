/**
 * Orders for the wreck of a fallen mast (the-convoy-orders.md, 12; the-wreck.md): "save the wreck" has the
 * boatswain's party get the spars and sails aboard, an hour or more with the wreck dragging, and the sails
 * are kept in the sail room; "cut away the wreck" sends more hands to cut it away the sooner. In a seaway of
 * two metres or more, a wreck left alongside pounds her side and stoves a plank near the waterline every
 * few minutes (12b). Cutting away at once, unasked, stays the default.
 */
import { describe, expect, it } from "vitest";
import { frigateAtSea, sail } from "./support.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { ours, type GameEvent, type World } from "../../src/orders/world.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { partyMen, partyOf } from "../../src/orders/parties.ts";
import { describeEvent } from "../../src/present/text.ts";
import { CUT_AWAY_S, CUT_MEN, POUND_S, SAVE_S, orderWreck, wrecksOf } from "../../src/orders/wreck.ts";

function topmastGoes(waveHeight?: number): { w: World; events: GameEvent[] } {
  const w = frigateAtSea({ preset: "plain sail", heading: 270, windKn: 17, speedKn: 7 });
  w.officers.enabled = false;
  if (waveHeight !== undefined) w.sea.waveHeight = waveHeight;
  sail(w, 20);
  ours(w).ship.wounded = { "main-top": 0.02 };
  const events = sail(w, 60, (types) => types.includes("WreckOverSide"));
  return { w, events };
}

describe("saving the wreck", () => {
  it("the boatswain's party get the spars and sails aboard in an hour, the wreck dragging meanwhile; the sails go to the sail room", () => {
    const { w } = topmastGoes(0.5);
    const [wreck] = wrecksOf(ours(w));
    const before = { ...(ours(w).ship.locker ?? {}) };
    const r = orderWreck(w, ours(w), "save");
    expect(r).toMatchObject({ ok: true, how: "save", seconds: SAVE_S.top });
    // At the time it would have been cut away, it is still alongside.
    sail(w, CUT_AWAY_S.top + 5);
    expect(wrecksOf(ours(w))).toHaveLength(1);
    expect(ours(w).ship.dragging?.some((d) => d.id === wreck!.id)).toBe(true);
    const out = sail(w, SAVE_S.top);
    const saved = out.find((e) => e.type === "WreckSaved");
    expect(saved && describeEvent(saved, w)).toMatch(/^Boatswain: The wreck's aboard, sir: the main topmast and its yards on the booms, and the .+ in the sail room\.$/);
    expect(wrecksOf(ours(w))).toEqual([]);
    expect(ours(w).ship.dragging ?? []).toEqual([]);
    expect(partyOf(ours(w), `wreck:${wreck!.id}`)).toBeUndefined();
    const kept = Object.entries(ours(w).ship.locker ?? {}).filter(([id, n]) => n > (before[id] ?? 1));
    expect(kept.length).toBeGreaterThan(0);
    expect(ours(w).spars).toContain("main-top");
  });
});

describe("cutting it away with more hands", () => {
  it("as many more men again halve the time left", () => {
    const { w } = topmastGoes(0.5);
    const [wreck] = wrecksOf(ours(w));
    const left = wreck!.clearAt - w.t;
    const r = orderWreck(w, ours(w), "cut");
    expect(r).toMatchObject({ ok: true, how: "cut", men: CUT_MEN });
    expect(partyMen(partyOf(ours(w), `wreck:${wreck!.id}`))).toBe(2 * CUT_MEN);
    expect(wreck!.clearAt - w.t).toBeCloseTo(left / 2, 0);
  });

  it("saving, the order to cut away goes back to cutting it away at once", () => {
    const { w } = topmastGoes(0.5);
    orderWreck(w, ours(w), "save");
    const r = orderWreck(w, ours(w), "cut");
    expect(r).toMatchObject({ ok: true, how: "cut" });
    expect(wrecksOf(ours(w))[0]!.saving).toBeUndefined();
    expect(wrecksOf(ours(w))[0]!.clearAt - w.t).toBeLessThanOrEqual(CUT_AWAY_S.top);
  });

  it("with no wreck over the side there is nothing to do", () => {
    const w = frigateAtSea({ preset: "plain sail" });
    expect(orderWreck(w, ours(w), "save")).toEqual({ ok: false, why: "no wreck" });
  });
});

describe("the wreck pounding her side (12b)", () => {
  it("in a seaway of two metres it stoves a plank near the waterline every few minutes while it lies alongside", () => {
    const { w } = topmastGoes(2.5);
    orderWreck(w, ours(w), "save");
    const out = sail(w, 2 * POUND_S + 5);
    const pounds = out.filter((e) => e.type === "WreckPounding");
    expect(pounds.length).toBe(2);
    expect(describeEvent(pounds[0]!, w)).toMatch(/^Carpenter: The wreck's pounding her side, sir: it's stove a plank by the waterline\./);
    expect(rulingsOf(ours(w)).holes?.length).toBe(2);
  });

  it("in a lesser sea it does not", () => {
    const { w } = topmastGoes(1.5);
    orderWreck(w, ours(w), "save");
    expect(sail(w, 2 * POUND_S + 5).some((e) => e.type === "WreckPounding")).toBe(false);
  });
});

describe("the orders on deck", () => {
  it("'save the wreck' and 'cut away the wreck' are read and answered by the first lieutenant", () => {
    const { w } = topmastGoes(0.5);
    const s = createSession(w);
    expect(execute(s, "save the wreck").join("\n")).toBe("First lieutenant: Save the wreck, aye aye, sir: the boatswain will get the spars and sails aboard. It'll be an hour, and it drags alongside the while.");
    expect(execute(s, "cut away the wreck").join("\n")).toMatch(/^First lieutenant: Twelve more hands to the wreck, aye aye, sir: it'll be cut away in \d+ minutes\.$/);
    expect(execute(createSession(frigateAtSea({ preset: "topsails" })), "save the wreck").join("\n")).toBe("First lieutenant: There's no wreck over the side, sir.");
  });
});
