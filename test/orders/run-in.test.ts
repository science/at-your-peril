/**
 * T159 (the user's UAT, 2026-12-20): "Run in the guns just means roll them in. Secure the guns means lash them." Run in,
 * the guns stand cast loose at their ports, loaded if they were, the crews at them; run out again, they go out in the
 * time running out takes. Secured, they are housed and lashed, and running out casts them loose first.
 */
import { describe, expect, it } from "vitest";
import { gunsOf, runIn, runOut, secureGuns, CAST_LOOSE_S, RUN_IN_S, RUN_OUT_S } from "../../src/orders/guns.ts";
import { beatToQuarters, CLEAR_FOR_ACTION } from "../../src/orders/quarters.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { frigateAtSea, sail } from "./support.ts";

function outAndLoaded(): World {
  const w = frigateAtSea({ preset: "topsails", windKn: 10, speedKn: 4 });
  beatToQuarters(w);
  sail(w, CLEAR_FOR_ACTION + 1);
  w.sea.waveHeight = 0;
  gunsOf(ours(w)).steady = true;
  runOut(w, "starboard");
  sail(w, 400);
  return w;
}
const starboard = (w: World) => Object.entries(gunsOf(ours(w)).state).filter(([id]) => id.includes("starboard")).map(([, s]) => s);

describe("running the guns in (T159)", () => {
  it("run in: cast loose at their ports, still loaded, and told 'run in'", () => {
    const w = outAndLoaded();
    expect(starboard(w).every((s) => s.stage === "run-out" && !!s.loaded)).toBe(true);
    expect(runIn(w, "starboard")).toMatchObject({ ok: true });
    const events = sail(w, RUN_IN_S * 2 + 5);
    expect(starboard(w).every((s) => s.stage === "cast-loose" && !!s.loaded)).toBe(true);
    const told = events.filter((e) => e.type === "GunsRunIn");
    expect(told).toHaveLength(1);
    expect(describeEvent(told[0]!, w)).toMatch(/Starboard guns run in, sir\./);
    expect(events.some((e) => e.type === "GunsSecured" || e.type === "GunsCastLoose")).toBe(false);
  });

  it("run in then run out is quick: no casting loose and no loading", () => {
    const w = outAndLoaded();
    runIn(w, "starboard");
    sail(w, RUN_IN_S * 2 + 5);
    const r = runOut(w, "starboard");
    expect(r).toMatchObject({ ok: true });
    expect((r as { seconds: number }).seconds).toBeLessThan(CAST_LOOSE_S);
    sail(w, RUN_OUT_S * 3);
    expect(starboard(w).every((s) => s.stage === "run-out" && !!s.loaded)).toBe(true);
  });

  it("secured, then run out, they are cast loose first", () => {
    const w = outAndLoaded();
    secureGuns(w, "starboard");
    sail(w, 300);
    expect(starboard(w).every((s) => s.stage === "secured")).toBe(true);
    const r = runOut(w, "starboard");
    expect((r as { seconds: number }).seconds).toBeGreaterThanOrEqual(CAST_LOOSE_S);
  });

  it("guns not run out are not run in: done already", () => {
    const w = outAndLoaded();
    expect(runIn(w, "larboard")).toEqual({ ok: false, why: "done already" });
  });
});
