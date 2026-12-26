import { describe, expect, it } from "vitest";
import { knots, toKnots } from "../../../src/core/units.ts";
import { launch, order, speedAhead, stepBoat, type Boat, type Stroke } from "../../../src/exercise/cutter/boat.ts";
import { startSeas, stepSeas, surfaceAt, type Drawn, type Seas } from "../../../src/exercise/cutter/seas.ts";

const DT = 1 / 30;
const flat = (): Seas => startSeas([]);
const settle = (b: Boat, s: Seas, stroke: Stroke, helm: number, seconds: number): void => {
  order(b, stroke);
  for (let t = 0; t < seconds; t += DT) { stepSeas(s, DT); stepBoat(b, s, { helm, along: 0 }, DT); }
};
const one = (height: number, angle = 0): Drawn[] => [{ at: 0, height, angle, heavy: true }];

/** One sea overtakes her, or she meets it, near where it breaks; what the officer does as it comes up is `drive`. */
function meets(height: number, from: { x: number; heading: number }, drive: (gap: number, b: Boat) => { stroke: Stroke; helm: number }): { b: Boat; worst: number; ran: number } {
  const s = startSeas(one(height)), b = launch(from.x, 0, from.heading);
  let worst = 0, ran = 0;
  for (let t = 0; t < 60 && !b.over; t += DT) {
    const gap = s.crests[0] ? s.crests[0].x - b.x : -99, d = drive(gap, b);
    // She is held where she is until the sea is fifty metres off, so that every case meets it in the same place.
    if (gap > 50 || t < 0.1) { stepSeas(s, DT); continue; }
    order(b, d.stroke);
    stepSeas(s, DT); stepBoat(b, s, { helm: d.helm, along: 0 }, DT);
    worst = Math.max(worst, Math.abs(Math.sin(b.heading)));
    if (b.carried > 0) ran += DT;
    if (gap < -25 || b.aground) break;
  }
  return { b, worst, ran };
}

describe("the cutter under oars", () => {
  it("pulls two and a half to three knots at a steady stroke, about four pulled hard, and backs slower", () => {
    const at = (k: Stroke): number => { const b = launch(200, 0, 0); settle(b, flat(), k, 0, 25); return toKnots(speedAhead(b)); };
    expect(at("give way")).toBeGreaterThan(2.4); expect(at("give way")).toBeLessThan(3.1);
    expect(at("pull hard")).toBeGreaterThan(3.5); expect(at("pull hard")).toBeLessThan(4.4);
    expect(at("back")).toBeLessThan(-1.8); expect(at("back")).toBeGreaterThan(-2.9);
  });
  it("carries her way: an order takes a moment to be obeyed, and backing takes some seconds to stop her", () => {
    const b = launch(200, 0, 0), s = flat();
    settle(b, s, "give way", 0, 20);
    settle(b, s, "back", 0, 0.5);
    expect(toKnots(speedAhead(b))).toBeGreaterThan(2.3);
    settle(b, s, "back", 0, 1.5);
    expect(speedAhead(b)).toBeGreaterThan(0);
    settle(b, s, "back", 0, 5);
    expect(speedAhead(b)).toBeLessThan(0);
  });
  it("is slow to turn, slower with no way on her, and quickest on her oars, one side pulling and the other backing", () => {
    const turn = (k: Stroke): number => { const b = launch(200, 0, 0); settle(b, flat(), k, 0, 15); const h = b.heading; settle(b, flat(), k, 1, 6); return ((b.heading - h) * 180) / Math.PI / 6; };
    expect(turn("give way")).toBeGreaterThan(5); expect(turn("give way")).toBeLessThan(14);
    expect(turn("oars")).toBeGreaterThan(turn("give way"));
    expect(turn("oars")).toBeLessThan(20);
  });
  it("tires the men when she is pulled hard, and rest brings them round", () => {
    const b = launch(300, 0, 0), s = flat();
    settle(b, s, "pull hard", 0, 40);
    expect(b.breath).toBeLessThan(0.35);
    const spent = b.breath;
    settle(b, s, "oars", 0, 20);
    expect(b.breath).toBeGreaterThan(spent + 0.2);
  });
});

describe("how she lifts", () => {
  const goes = (height: number, x: number, heading: number): { behind: number; b: Boat } => {
    const s = startSeas(one(height)), b = launch(x, 0, heading);
    let behind = 0;
    for (let t = 0; t < 60 && !(s.crests[0] && s.crests[0].x < b.x - 14); t += DT) {
      stepSeas(s, DT);
      stepBoat(b, s, { helm: 0, along: 0 }, DT);
      const at = [-2.6, 0, 2.6].map((d) => surfaceAt(s, b.x + d, 0).up);
      behind = Math.max(behind, (at[0]! + at[1]! + at[2]!) / 3 - b.up);
    }
    return { behind, b };
  };
  it("goes up with the water under her when a steep sea comes that has not broken, and does not lag till it stands over her side", () => {
    for (const heading of [0, Math.PI]) {
      const { behind, b } = goes(1.2, 110, heading);
      expect(behind).toBeLessThan(0.1);
      expect(b.water).toBeLessThan(5);
    }
  });
  it("is late in rising to the front of a broken one, which is half air, and so it comes aboard", () => {
    const { behind, b } = goes(1.2, 62, 0);
    expect(behind).toBeGreaterThan(2 * goes(1.2, 110, 0).behind);
    expect(b.water).toBeGreaterThan(20);
  });
});

describe("shoved off", () => {
  it("goes when the men shove, from sand that just holds her, though they have their hands on her", () => {
    const b = launch(13.5, 0, Math.PI), s = flat();
    stepBoat(b, s, { helm: 0, along: 0 }, DT);
    expect(b.aground).toBe(true);
    order(b, "pull hard");
    for (let t = 0; t < 8; t += DT) stepBoat(b, s, { helm: 0, along: 0, hands: true, shove: 0.75 }, DT);
    expect(b.x).toBeGreaterThan(16);
  });
});

describe("a sea coming up astern (The Lifeboat, 1855: 'running from a sea instead of awaiting it')", () => {
  const off = 8 * Math.PI / 180;
  it("carries her with it if she runs, and passes under her if she backs her oars to it", () => {
    const runs = meets(1.0, { x: 78, heading: 0 }, () => ({ stroke: "pull hard", helm: 0 }));
    const waits = meets(1.0, { x: 78, heading: 0 }, (gap) => ({ stroke: gap > -4 ? "back" : "give way", helm: 0 }));
    expect(runs.ran).toBeGreaterThan(2);
    expect(waits.ran).toBeLessThan(1);
    expect(runs.b.fastest).toBeGreaterThan(knots(6));
    expect(waits.b.over).toBeNull();
  });
  it("slews her toward beam-on when it catches her running a little crooked, for all her helm can do; held back, she comes through it", () => {
    // The helm is put over when the sea is on her, and not before.
    const helm = (gap: number, b: Boat): number => (gap > 4 ? 0 : Math.max(-1, Math.min(1, -4 * b.heading)));
    const runs = meets(1.15, { x: 90, heading: off }, (gap, b) => ({ stroke: "pull hard", helm: helm(gap, b) }));
    const waits = meets(1.15, { x: 90, heading: off }, (gap, b) => ({ stroke: gap < 30 && gap > -4 ? "back" : "give way", helm: helm(gap, b) }));
    expect(runs.worst).toBeGreaterThan(0.6);
    expect(waits.worst).toBeLessThan(0.3);
    expect(waits.b.over).toBeNull();
    expect(waits.b.water).toBeLessThan(0.5 * runs.b.water);
  });
  it("throws her over if she lies beam-on to a heavy one as it breaks, and not to a small one", () => {
    const lies = (h: number, x: number): Boat => meets(h, { x, heading: Math.PI / 2 }, () => ({ stroke: "oars", helm: 0 })).b;
    expect(lies(1.2, 68).over).toBe("rolled over");
    expect(lies(0.25, 20).over).toBeNull();
    expect(lies(0.25, 20).water).toBeLessThan(20);
  });
  it("lays her on her bilge in water to a man's knee, however many come, and does not roll her over there: the sand is under her", () => {
    const s = startSeas(Array.from({ length: 14 }, (_, i) => ({ at: i * 5, height: 1.25, angle: 0, heavy: true }))), b = launch(3, 0, Math.PI / 2);
    b.water = 200;
    for (let t = 0; t < 110; t += DT) { stepSeas(s, DT); stepBoat(b, s, { helm: 0, along: 0, hands: true }, DT); }
    expect(b.over).not.toBe("rolled over");
  });
  it("comes aboard over the square stern of a boat that lies for it, and less over the bow", () => {
    const lies = (heading: number): Boat => meets(1.0, { x: 62, heading }, () => ({ stroke: "oars", helm: 0 })).b;
    expect(lies(0).water).toBeGreaterThan(20);
    expect(lies(Math.PI).water).toBeLessThan(lies(0).water);
    expect(lies(Math.PI).over).toBeNull();
  });
});
