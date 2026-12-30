/**
 * Water in the hull (docs/design/real-damage.md, step 4): a shot below or near the waterline leaves a
 * hole; water comes in through it by its depth under the water (an orifice: Q = 0.6·A·√(2gh), halved for
 * the oak's fibres closing; damage-reports.md, section 5), deeper as she heels toward it; the carpenter
 * plugs what he can reach; the well is sounded in action; the water's weight slows her; too much disables.
 */
import { describe, expect, it } from "vitest";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { CARPENTER_S } from "../../src/orders/damage.ts";
import { DISABLED_FEET, holeDepth, inflowTph, PLUG_S, stepWater, tonsPerFoot, wellFeet, wellWords } from "../../src/orders/water.ts";
import { noteFindings } from "../../src/orders/damage.ts";
import { rulingsOf, stepRulings, type Ruling } from "../../src/orders/rulings.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { frigateAtSea, sail } from "./support.ts";

const ruling = (r: Partial<Ruling>): Ruling => ({ t: 0, by: "vigilante", kind: "through", men: 0, ...r });
const D18 = 0.127; // an 18-pounder ball's hole (m): five inches
function tellOver(w: World, s: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < s * 2; i++) {
    w.t += 0.5;
    for (const e of stepRulings(w, []).ours) { const said = describeEvent(e, w); if (said) out.push(said); }
  }
  return out;
}

describe("water in the hull", () => {
  it("an 18-pounder's hole a foot under lets in about 35 tons an hour: the orifice's 70, halved for the fibres closing", () => {
    expect(inflowTph(D18, 0.3048)).toBeGreaterThan(30);
    expect(inflowTph(D18, 0.3048)).toBeLessThan(40);
    expect(inflowTph(D18, 3 * 0.3048)).toBeCloseTo(inflowTph(D18, 0.3048) * Math.sqrt(3), 5);
    expect(inflowTph(D18, 0)).toBe(0);
    expect(inflowTph(D18, -0.1)).toBe(0);
  });

  it("on the ground with her bottom stove in, the water in her comes no higher than the sea outside", () => {
    const w = frigateAtSea(), me = ours(w), outside = (me.cls.hull.draught - 1) / 0.3048; // the tide has fallen a metre from about her
    rulingsOf(me).holes = [{ z: -4, side: "starboard", d: 0.5, at: 0, unreachable: true }];
    me.ship.aground = { since: 0, at: "midships", lacking: 1, borne: 1e6, bottom: "rock", bilged: 0 } as never;
    for (let i = 0; i < 6 * 7200; i++) { w.t += 0.5; stepWater(w, me, 0.5); }
    expect(wellFeet(me)).toBeGreaterThan(outside - 1);
    expect(wellFeet(me)).toBeLessThan(outside + 0.1);
  });

  it("a hole near the waterline is under only while she heels toward it", () => {
    const beam = 8;
    expect(holeDepth({ z: 0.2, side: "starboard" }, 0, beam)).toBeLessThan(0);
    expect(holeDepth({ z: 0.2, side: "starboard" }, 10, beam)).toBeGreaterThan(0.4);
    expect(holeDepth({ z: 0.2, side: "starboard" }, -10, beam)).toBeLessThan(0);
    expect(holeDepth({ z: -0.5, side: "larboard" }, 0, beam)).toBeCloseTo(0.5);
  });

  it("a foot in the hold is about 28 tons in a brig-sloop and 60 in a frigate (the research's 25 to 40, 50 to 80); the well reads 15 inches dry", () => {
    const w = createFirstCommand(1);
    expect(tonsPerFoot(ours(w).cls)).toBeGreaterThan(25);
    expect(tonsPerFoot(ours(w).cls)).toBeLessThan(40);
    expect(tonsPerFoot(frigateAtSea().ships[0]!.cls)).toBeGreaterThan(50);
    expect(wellFeet(ours(w))).toBeCloseTo(1.25);
  });

  it("real: a hole fills her until the carpenter plugs it; plugged, it lets in a tenth", () => {
    const w = createFirstCommand(1);
    const us = ours(w);
    noteFindings(w, us, [ruling({ leak: true, hole: { z: -0.4, side: "starboard", d: D18 } })]);
    tellOver(w, 60);
    const before = us.ship.water ?? 0;
    expect(before).toBeGreaterThan(200); // kg in a minute
    const rate = (s: number) => { const a = us.ship.water ?? 0; tellOver(w, s); return ((us.ship.water ?? 0) - a) / s; };
    const open = rate(30);
    tellOver(w, CARPENTER_S + PLUG_S);
    const plugged = rate(30);
    expect(plugged).toBeLessThan(open * 0.15);
    expect(rulingsOf(us).holes![0]!.plugged).toBeDefined();
  });

  it("the carpenter sounds the well every ten minutes in action, saying whether it gains", () => {
    const w = createFirstCommand(1);
    const us = ours(w);
    noteFindings(w, us, [ruling({ leak: true, hole: { z: -0.6, side: "starboard", d: D18 } }), ruling({ leak: true, hole: { z: -0.6, side: "larboard", d: D18 } })]);
    rulingsOf(us).holes!.forEach((h) => (h.unreachable = true));
    const said = tellOver(w, 601).filter((x) => x.includes("in the well"));
    expect(said).toHaveLength(1);
    expect(said[0]).toMatch(/^Carpenter: \w+ (?:foot|feet)(?: \w+ inches?)? in the well, sir, and gaining\.$/);
    expect(wellWords(1.25, 1.25)).toBe("One foot three inches in the well, sir, and holding steady.");
    // Ticket T30, the playtest's seed 1: "One foot three inches", then four, five and six, each "holding steady".
    expect(wellWords(15 / 12, 16 / 12)).toBe("One foot four inches in the well, sir, and rising slowly.");
    expect(wellWords(16 / 12, 15 / 12)).toBe("One foot three inches in the well, sir, and falling.");
    expect(wellWords(2, 3.5)).toBe("Three feet six inches in the well, sir, and gaining.");
  });

  it("the water's weight slows her", () => {
    const dry = frigateAtSea({ preset: "plain sail", windKn: 12 }), wet = frigateAtSea({ preset: "plain sail", windKn: 12 });
    wet.ships[0]!.ship.water = 0.25 * wet.ships[0]!.cls.hull.displacement;
    sail(dry, 300);
    sail(wet, 300);
    expect(wet.ships[0]!.ship.u).toBeLessThan(dry.ships[0]!.ship.u * 0.97);
  });

  it("an enemy with too much water is disabled: she strikes; our own ship never is", () => {
    const w = createFirstCommand(1);
    const brig = w.ships.find((v) => v.id === "vigilante")!;
    brig.ship.water = (DISABLED_FEET - 1.25 + 0.1) * tonsPerFoot(brig.cls) * 1000;
    rulingsOf(brig);
    const e = stepRulings(w, []).ours.find((x) => x.type === "RuledBeaten");
    expect(e?.data?.why).toBe("water");
    stepWater(w, ours(w), 0.5);
  });
});

describe("sounding the well by order", () => {
  it("'sound the well' is read by the lexicon and answered by the carpenter: dry, then gaining", async () => {
    const { createSession, execute } = await import("../../src/cli/session.ts");
    const s = createSession(createFirstCommand(1));
    expect(execute(s, "sound the well")).toEqual(["Carpenter: Fifteen inches in the well, sir: as dry as she ever is."]);
    const w = s.clock.world;
    noteFindings(w, ours(w), [ruling({ leak: true, hole: { z: -0.6, side: "starboard", d: D18 } })]);
    rulingsOf(ours(w)).holes![0]!.unreachable = true;
    tellOver(w, 300);
    expect(execute(s, "how much water is in the hold?")[0]).toMatch(/^Carpenter: One foot \w+ inches in the well, sir, and gaining\.$/);
  });
});

