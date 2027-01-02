/**
 * The captain goes aloft (docs/design/the-captain-aloft.md, T312): to the crosstrees and down again, by his own word, when there is no fight.
 */
import { describe, expect, it } from "vitest";
import { addVessel, ours, type World } from "../../src/orders/world.ts";
import { goTo, onDeck, seesOut, stationOf, upTheShrouds } from "../../src/orders/cabin.ts";
import { climbSeconds, keptOnDeck } from "../../src/orders/captain-aloft.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";
import { describeEvent } from "../../src/present/text.ts";
import { studyHer } from "../../src/orders/study.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { F5_WEATHERLINESS, frigateAtSea, sail } from "./support.ts";

const miles = (n: number) => n * NAUTICAL_MILE;
/** A very clear day, and a French brig `nm` miles to the eastward of our frigate, both lying still. */
function brigOff(nm: number): World {
  const w = frigateAtSea({ preset: "bare poles", speedKn: 0, heading: 0 });
  w.visibility = { clear: miles(30) };
  const me = ours(w).ship, b = addVessel(w, { id: "brig", cls: ALBATROSS, name: "Sylphe", preset: "bare poles", heading: 0, speedKn: 0, x: me.x + miles(nm), y: me.y, weatherliness: F5_WEATHERLINESS });
  b.nation = "french";
  sail(w, 10);
  return w;
}
const up = (w: World) => { const r = goTo(w, "aloft"); if (!r.ok) throw new Error("not gone up"); sail(w, r.seconds + 1); return r.seconds; };

describe("the climb", () => {
  it("takes some minutes each way, and longer in a seaway", () => {
    const w = frigateAtSea({ seed: 1 });
    w.sea.waveHeight = 0;
    const calm = climbSeconds(w);
    expect(calm).toBeGreaterThan(90);
    expect(calm).toBeLessThan(300);
    w.sea.waveHeight = 2;
    expect(climbSeconds(w)).toBeGreaterThan(1.5 * calm);
  });

  it("takes him off the deck at once, and to the crosstrees when it is over", () => {
    const w = frigateAtSea({ seed: 1 }), s = climbSeconds(w);
    expect(goTo(w, "aloft")).toEqual({ ok: true, seconds: s });
    expect([onDeck(w), seesOut(w)]).toEqual([false, false]);
    sail(w, s / 2);
    expect(stationOf(w)).toMatchObject({ at: "deck", moving: { to: "aloft" } });
    expect(upTheShrouds(w)).toBeCloseTo(0.5, 1);
    const came = sail(w, s / 2 + 1).filter((e) => e.type === "CaptainArrived");
    expect(came.map((e) => e.data?.at)).toEqual(["aloft"]);
    expect([stationOf(w).at, onDeck(w), seesOut(w), upTheShrouds(w)]).toEqual(["aloft", false, true, 1]);
  });

  it("turned back half way, he comes down in the time that he had climbed, and turned again goes up the rest", () => {
    const w = frigateAtSea({ seed: 1 }), s = climbSeconds(w);
    goTo(w, "aloft"); sail(w, 40);
    const down = goTo(w, "deck");
    expect(down.ok && Math.round(down.seconds)).toBe(40);
    sail(w, 20);
    const again = goTo(w, "aloft");
    expect(again.ok && Math.round(again.seconds)).toBe(Math.round(s) - 20);
  });

  it("from the crosstrees to the cabin is the climb down and the ladder", () => {
    const w = frigateAtSea({ seed: 1 }), s = up(w), r = goTo(w, "below");
    expect(r.ok && r.seconds).toBeGreaterThan(s);
    sail(w, (r.ok ? r.seconds : 0) + 1);
    expect(stationOf(w)).toMatchObject({ at: "below", moving: null });
  });
});

describe("what he sees from there", () => {
  it("is what the masthead sees: a brig's hull, whose masts alone show from the deck", () => {
    const w = brigOff(10), from = captainFrame(w).things.find((t) => t.id === "brig")!;
    expect(from.hidden).toBeGreaterThan(2.7);
    up(w);
    const f = captainFrame(w), her = f.things.find((t) => t.id === "brig")!;
    expect(f.captain).toMatchObject({ at: "aloft", to: null, up: 1 });
    expect(her.hidden).toBe(0);
    expect(her.range).not.toBeNull();
  });

  it("is in front of him, where on deck he had only the lookout's word for it", () => {
    const w = brigOff(21);
    sail(w, 400);
    expect(captainFrame(w).reported.map((r) => r.id)).toEqual(["brig"]);
    up(w);
    const f = captainFrame(w);
    expect([f.reported.length, f.things.map((t) => t.id)]).toEqual([0, ["brig"]]);
  });

  it("is his to study through the glass", () => {
    const w = brigOff(21);
    sail(w, 400);
    expect(studyHer(w, "brig")).toEqual({ ok: false, why: "not-in-sight" });
    up(w);
    expect(studyHer(w, "brig").ok).toBe(true);
  });

  it("is no more than the deck's while he is on the way up", () => {
    const w = brigOff(21);
    sail(w, 400);
    goTo(w, "aloft"); sail(w, 30);
    expect(captainFrame(w).things).toEqual([]);
  });
});

describe("when his place is on deck", () => {
  const made = (w: World) => { const k = ours(w).known!.list.brig!; k.made = { rig: 0, colours: { nation: "french", t: w.t } }; return w; };

  it("he is not to go up at quarters, nor with an enemy in gunshot; a brig far off does not keep him down", () => {
    const quiet = made(brigOff(8));
    expect(keptOnDeck(quiet)).toBeNull();
    const near = made(brigOff(1));
    expect(keptOnDeck(near)).toMatchObject({ why: "gunshot", id: "brig" });
    const w = frigateAtSea({ seed: 1 });
    beatToQuarters(w);
    expect(keptOnDeck(w)).toMatchObject({ why: "quarters" });
  });

  it("an enemy come within gunshot, he is asked once to come down, and may stay", () => {
    const w = made(brigOff(8)); up(w);
    const b = w.ships.find((v) => v.id === "brig")!;
    b.ship.x = ours(w).ship.x + miles(1);
    const said = sail(w, 120).filter((e) => e.type === "CaptainWanted");
    expect(said.map((e) => describeEvent(e, w))).toEqual([expect.stringMatching(/^First lieutenant: .*gunshot.*come down/)]);
    expect(stationOf(w)).toMatchObject({ at: "aloft", moving: null });
  });

  it("at quarters he comes down of himself", () => {
    const w = brigOff(8); up(w);
    beatToQuarters(w);
    const e = sail(w, 2).filter((x) => x.type === "CaptainWanted");
    expect(e.map((x) => x.data?.why)).toEqual(["quarters"]);
    expect(stationOf(w).moving?.to).toBe("deck");
  });
});
