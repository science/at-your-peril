/**
 * The captain's night orders (night-orders.ts): below, the officer of the watch calls him for what his orders name,
 * and the clock stops; on deck, nothing is sent.
 */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { goTo } from "../../src/orders/cabin.ts";
import { callTheCaptain } from "../../src/orders/night-orders.ts";
import { describeEvent } from "../../src/present/text.ts";
import { stepWorld, type World } from "../../src/orders/world.ts";
import type { GameEvent } from "../../src/orders/types.ts";

function below(): World {
  const w = landingLevel(6);
  goTo(w, "below");
  for (let i = 0; i < 40; i++) stepWorld(w);
  return w;
}
const ev = (type: string, data: Record<string, unknown> = {}): GameEvent => ({ t: 0, type, significance: 2, data });

describe("the night orders", () => {
  it("call him below when a light is seen ashore, once, with the clock stopped", () => {
    const w = below();
    const [call] = callTheCaptain(w, [ev("ShoreLight", { rel: 20, again: false })]);
    expect(call).toMatchObject({ type: "CaptainCalled", significance: 3, data: { why: "light" } });
    expect(describeEvent(call!, w)).toMatch(/compliments.*light.*come on deck/i);
    expect(callTheCaptain(w, [ev("ShoreLight", { rel: 20, again: false })])).toEqual([]);
  });

  // Found playing the landing from the chart (seed 3): below, the watch's report of the light and the call came as two
  // lines at once, the light said twice. The call carries the report: one line.
  it("tell a light seen ashore once below: the call, with the flashes counted, and not the report as well", () => {
    const w = below(), seen = ev("ShoreLight", { rel: 120, again: false, flashes: 3 });
    const [call] = callTheCaptain(w, [seen]);
    expect(describeEvent(call!, w)).toBe("Officer of the watch: My compliments, sir, and there's a light ashore, three points abaft the starboard beam: three flashes. Will you come on deck?");
    expect(describeEvent(seen, w)).toBeNull();
  });

  it("send nothing while he is on deck", () => {
    const w = landingLevel(6);
    expect(callTheCaptain(w, [ev("ShoreLight", { rel: 20, again: false })])).toEqual([]);
  });

  it("call him for a vessel's lights, the land, a boat back, and shoal water at ten fathoms and again as she shoals", () => {
    const w = below();
    expect(callTheCaptain(w, [ev("Sighted", { id: "x", rel: 90, light: true })])[0]!.data).toMatchObject({ why: "sail", light: true });
    expect(callTheCaptain(w, [ev("LandSighted")])[0]!.data).toMatchObject({ why: "land" });
    expect(callTheCaptain(w, [ev("BoatAlongside", { name: "cutter" })])[0]!.data).toMatchObject({ why: "boat" });
    expect(callTheCaptain(w, [ev("Sounding", { fathoms: 14 })])).toEqual([]);
    expect(callTheCaptain(w, [ev("Sounding", { fathoms: 10 })])[0]!.data).toMatchObject({ why: "shoal", fathoms: 10 });
    expect(callTheCaptain(w, [ev("Sounding", { fathoms: 9 })])).toEqual([]);
    expect(callTheCaptain(w, [ev("Sounding", { fathoms: 8 })])[0]!.data).toMatchObject({ why: "shoal", fathoms: 8 });
  });

  it("call him when the wind has shifted two points since he went below", () => {
    const w = below();
    w.wind.meanDir = (w.cabin!.wind!.from + 30) % 360;
    expect(callTheCaptain(w, [])[0]!.data).toMatchObject({ why: "wind" });
    expect(callTheCaptain(w, [])).toEqual([]);
  });

  it("call him again for the same thing after he has been on deck and gone below again", () => {
    const w = below();
    callTheCaptain(w, [ev("LandSighted")]);
    goTo(w, "deck");
    for (let i = 0; i < 40; i++) stepWorld(w);
    goTo(w, "below");
    for (let i = 0; i < 40; i++) stepWorld(w);
    expect(callTheCaptain(w, [ev("LandSighted")])[0]!.data).toMatchObject({ why: "land" });
  });
});

describe("night orders, at the terminal", () => {
  it("are read by the typed command, and a call below stops the clock", async () => {
    const { startLevel } = await import("../../src/cli/game.ts");
    const { execute } = await import("../../src/cli/session.ts");
    const r = startLevel("landing", { seed: 6, autoPause: "normal", station: null, save: null, replay: null });
    if ("error" in r) throw new Error(r.error);
    expect(execute(r.session, "night orders").join("\n")).toMatch(/^NIGHT ORDERS: The officer of the watch is to call me if a light is seen ashore, .*shoal to 10 fathoms/);
    r.session.clock.paused = false; // the walk takes time (T231)
    execute(r.session, "below");
    const out = [...execute(r.session, "wait 300"), ...execute(r.session, "no"), ...execute(r.session, "wait 300"), ...execute(r.session, "no"), ...execute(r.session, "wait 300")].join("\n");
    expect(out).toMatch(/Officer of the watch: My compliments, sir, and .*Will you come on deck\?/);
  });
});

describe("below, what is printed as the clock runs (the landing at the chart, found in play)", () => {
  it("is only what the cabin knows: no wind, speed, leeway or heel in the stop's line, and no running report", async () => {
    const { startLevel } = await import("../../src/cli/game.ts");
    const { execute } = await import("../../src/cli/session.ts");
    const r = startLevel("landing", { seed: 6, autoPause: "normal", station: null, save: null, replay: null });
    if ("error" in r) throw new Error(r.error);
    execute(r.session, "make sail plain sail");
    execute(r.session, "go below");
    let out = "";
    for (let i = 0; i < 6; i++) out += execute(r.session, i % 2 ? "no" : "wait 40").join("\n") + "\n";
    expect(out).not.toMatch(/\| wind|leeway|heel|knots, (?:close-hauled|running|reaching|before)/);
    expect(out).toMatch(/\d\d:\d\d \| [A-Z][A-Za-z ]+ by the tell-tale compass \| below at the chart/);
  });
});
