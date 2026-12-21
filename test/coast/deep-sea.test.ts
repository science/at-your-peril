/**
 * The deep-sea lead (deep-sea.ts; the-coast.md, section 4; the pickup at the chart, 2026-12-18): offered by the master
 * where the hand line finds no bottom and the chart gives soundings, or ordered; she is hove to for it, and the cast
 * called with the arming once her way is off.
 */
import { describe, expect, it } from "vitest";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { createWorld, ours, stepWorld, type World } from "../../src/orders/world.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { keepCast } from "../../src/orders/lead.ts";
import { deepSoundingWords } from "../../src/orders/deep-sea.ts";
import { describeEvent } from "../../src/present/text.ts";
import { F5_WEATHERLINESS, sail } from "../orders/support.ts";
import { FIXTURE_ORIGIN, fixtureBay } from "./support.ts";

/** The sloop in the fixture bay's offing, in 43 m, deeper than the hand line; under way at `kn`, or still. */
function game(kn = 0, heading = 0): { s: Session; w: World } {
  // Still, under bare poles: under plain sail the recalibrated sloop (T141) gathered way into thirty fathoms before the cast.
  const w = createWorld({
    cls: ALBATROSS, name: "Albatross", preset: kn ? "plain sail" : "bare poles", heading, speedKn: kn,
    wind: { from: 270, kn: 10 }, seed: 1, weatherliness: F5_WEATHERLINESS, origin: FIXTURE_ORIGIN, coast: fixtureBay(),
  });
  Object.assign(w.ships[0]!.ship, { x: 0, y: 4000 });
  return { s: createSession(w, { autoPause: "off" }), w };
}
const say = (s: Session, line: string) => execute(s, line).join("\n");

describe("the deep-sea lead", () => {
  it("ordered with no way on her, is called with the depth and the arming in about four minutes, and kept as a cast", () => {
    const { s, w } = game();
    expect(say(s, "get a cast of the deep-sea lead")).toBe("Master: Aye aye, sir: the deep-sea lead.");
    const events = sail(w, 300), called = events.find((e) => e.type === "DeepSounding")!;
    expect(called.t).toBeGreaterThan(200);
    expect(describeEvent(called, w)).toMatch(/^Master: By the deep-sea lead, twenty-[a-z]+ fathoms, sir\. [A-Z][a-z ,:]+, sir[.:a-z ]*$/);
    expect(ours(w).casts!.at(-1)).toMatchObject({ fathoms: called.data!.fathoms });
    expect(ours(w).sounded!.fathoms).toBe(called.data!.fathoms);
  });

  it("ordered under way, the master heaves her to first, and casts once her way is off", () => {
    const { s, w } = game(5, 180);
    expect(say(s, "heave the deep-sea lead")).toBe("Master: Aye aye, sir. I'll heave her to for the deep-sea lead.");
    expect(ours(w).order?.spec.kind).toBe("heave-to");
    expect(sail(w, 900).some((e) => e.type === "DeepSounding")).toBe(true);
  });

  it("says when the line finds no bottom", () => {
    expect(deepSoundingWords(null)).toBe("No bottom with the deep-sea line, sir, at a hundred fathoms.");
  });

  it("is offered by the master when the hand line finds no bottom where the chart gives soundings, and yes heaves her to for it", () => {
    const { s, w } = game(4, 180);
    stepWorld(w);
    w.reckoned = { ...w.reckoned!, x: 0, y: 900 };
    const v = ours(w);
    keepCast(v, { t: w.t, x: 0, y: 4000, fathoms: null, reckoned: { x: 0, y: 900 } });
    keepCast(v, { t: w.t, x: 0, y: 3990, fathoms: null, reckoned: { x: 0, y: 890 } });
    const asked = sail(w, 30).find((e) => e.type === "Inquiry" && e.data!.kind === "no-bottom-where-chart")!;
    expect(describeEvent(asked, w)).toMatch(/she's not where I reckon her\. Shall I heave her to for a cast of the deep-sea lead\?$/);
    expect(say(s, "yes")).toBe("Master: Aye aye, sir. I'll heave her to for the deep-sea lead.");
    expect(ours(w).deepSea).toBeDefined();
    // Said once for his reckoning: not again while the lead is got along, nor after it (the pickup, played: said again
    // a minute after the yes).
    const after = sail(w, 600);
    expect(after.some((e) => e.type === "DeepSounding")).toBe(true);
    expect(after.filter((e) => (e.type === "Inquiry" || e.type === "Remark") && e.data!.kind === "no-bottom-where-chart")).toEqual([]);
  });
});
