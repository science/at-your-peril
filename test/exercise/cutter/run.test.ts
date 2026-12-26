import { describe, expect, it } from "vitest";
import { ashoreCount, give, lantern, LIGHTS, looking, side, startRun, STEP, stepRun, type Input, type Run } from "../../../src/exercise/cutter/run.ts";
import { launch } from "../../../src/exercise/cutter/boat.ts";
import { officer, type Officer } from "../../../src/exercise/cutter/players.ts";
import { feetHigh, reckon } from "../../../src/exercise/cutter/report.ts";
import { surfaceAt, type SeaName } from "../../../src/exercise/cutter/seas.ts";

const play = (sea: SeaName, seed: number, kind: Officer): Run => { const r = startRun(sea, seed), o = officer(kind, seed); while (!r.finish) stepRun(r, o(r)); return r; };
const until = (r: Run, done: (r: Run) => boolean, drive: (r: Run) => Input = () => ({ helm: 0 }), most = 400): void => { for (let t = 0; t < most && !done(r) && !r.finish; t += STEP) stepRun(r, drive(r)); };
const aground = (seed: number): Run => {
  const r = startRun("easy", seed);
  r.t = r.patrol.until + 1;
  Object.assign(r.boat, launch(16, 0, 0)); r.stage = "in"; r.told.push("in");
  until(r, (o) => o.stage === "ashore", (o) => ({ helm: 0, orders: o.boat.ordered === "give way" ? [] : ["give way"] }));
  return r;
};

describe("a run with the cutter", () => {
  it("is the same for the same seed and the same orders", () => {
    const a = play("heavy", 4, "careful"), b = play("heavy", 4, "careful");
    expect(a.t).toBe(b.t); expect(a.track).toEqual(b.track); expect(a.said).toEqual(b.said);
  });
  it("is seen from the cliff if they pull while the man stands looking, and not if they lie on their oars", () => {
    const pulls = startRun("easy", 2), lies = startRun("easy", 2), past = (r: Run): boolean => r.t > r.patrol.looks[0]!.at + r.patrol.looks[0]!.for;
    until(pulls, past, (r) => ({ helm: 0, orders: ["pull hard"] }));
    until(lies, past, (r) => ({ helm: 0, orders: [looking(r) ? "oars" : "give way"] }));
    expect(pulls.seen).not.toBeNull();
    expect(lies.seen).toBeNull();
    expect(lies.noticed).toBeLessThan(0.5);
  });
  it("begins in quiet water: no sea is under her, or comes to her, for the first few seconds of any night", () => {
    for (const sea of ["easy", "moderate", "heavy"] as const) for (let seed = 1; seed <= 25; seed++) {
      const r = startRun(sea, seed);
      for (let t = 0; t < 4; t += STEP) {
        expect(surfaceAt(r.seas, r.boat.x, r.boat.y).up, `${sea} ${seed} at ${t.toFixed(1)} s`).toBeLessThan(0.12);
        stepRun(r, { helm: 0 });
      }
    }
  });
  it("has the man with the lantern walk on the head, and not over the water in front of it", () => {
    const r = startRun("easy", 2);
    r.t = r.patrol.from + 1;
    expect(lantern(r)!.x).toBe(20);
  });
  it("opens the two lights when she is off the line, so that they can be steered by", () => {
    const bearing = (y: number, l: { x: number; y: number }): number => Math.atan2(l.y - y, 150 - l.x) * 180 / Math.PI;
    expect(bearing(0, LIGHTS.upper) - bearing(0, LIGHTS.lower)).toBeCloseTo(0);
    expect(bearing(12, LIGHTS.upper) - bearing(12, LIGHTS.lower)).toBeGreaterThan(1.2);
  });
  it("puts the four over one at a time at his word, and will not shove off bows-on to the beach", () => {
    const r = aground(3);
    expect(r.stage).toBe("ashore");
    for (let i = 0; i < 4; i++) { give(r, "over"); expect(r.going).not.toBeNull(); until(r, (o) => o.going === null); }
    expect(ashoreCount(r)).toBe(4);
    give(r, "give way");
    expect(r.left).toBe(false);
    until(r, (o) => Math.cos(o.boat.heading) < -0.97, () => ({ helm: 1 }));
    give(r, "give way");
    expect(r.left).toBe(true);
    until(r, () => false, (o) => ({ helm: Math.max(-1, Math.min(1, 3 * (Math.PI - o.boat.heading))) }));
    expect(r.finish).toBe("off");
    expect(["dry", "wet", "seen"]).toContain(reckon(r).degree);
  });
  it("does not shove off with a passenger still in her till he has been told so and says it again", () => {
    const r = aground(3);
    for (let i = 0; i < 3; i++) { give(r, "over"); until(r, (o) => o.going === null); }
    until(r, (o) => Math.cos(o.boat.heading) < -0.97, () => ({ helm: 1 }));
    give(r, "give way");
    expect(r.left).toBe(false);
    expect(r.said.at(-1)!.words).toMatch(/chevalier's still aboard/);
    give(r, "give way");
    expect(r.left).toBe(true);
    expect(r.said.at(-1)!.who).toBe("the chevalier");
  });
  it("counts the big ones as they go by outside the break, and says when he sees nothing behind the last", () => {
    const r = play("heavy", 3, "careful"), brand = r.said.filter((s) => s.who === "Brand").map((s) => s.words);
    expect(brand).toContain("That's one, sir.");
    expect(brand.some((w) => /nothing behind it/.test(w))).toBe(true);
  });
  it("washes the bag out of the abbé's hand if a sea catches him, and leaves the officer to say what is to be done", () => {
    const r = aground(5);
    for (const id of ["count", "corlay"]) { give(r, "over"); expect(r.going!.id).toBe(id); until(r, (o) => o.going === null); }
    give(r, "over");
    r.seas.crests.push({ n: 999, x: r.boat.x + 6, height: 0.6, speed: 2, angle: 0, heavy: true, broken: true, brokeAt: 1.6 });
    r.seas.crests.sort((a, b) => a.x - b.x);
    until(r, (o) => o.bag === "adrift", undefined, 8);
    expect(r.bag).toBe("adrift");
    give(r, "let it go");
    expect(r.bag).toBe("lost");
  });
  it("says where a thing lies from her", () => {
    const b = launch(100, 0, 0);
    expect(side(b, 60, 0)).toBe("Right ahead!");
    expect(side(b, 60, 40)).toBe("On the starboard bow!");
    expect(side(b, 100, -20)).toBe("On the larboard beam!");
  });
});

describe("the scripted officers (scripts/cutter.ts prints them over many seeds)", () => {
  const SEEDS = Array.from({ length: 12 }, (_, i) => i + 1), all = (sea: SeaName, kind: Officer): Run[] => SEEDS.map((s) => play(sea, s, kind));
  const lost = (rs: Run[]): number => rs.filter((r) => r.boat.over).length, well = (rs: Run[]): number => rs.filter((r) => !r.boat.over && ashoreCount(r) === 4 && r.hurt.length === 0 && r.bag !== "lost" && r.seen === null).length;
  it("a careless one in a heavy sea comes to grief, and hardly ever does so in an easy one", () => {
    // He is lost on about three nights in ten, so more nights are played than of the others.
    const heavy = Array.from({ length: 36 }, (_, i) => play("heavy", i + 1, "careless"));
    expect(lost(heavy)).toBeGreaterThanOrEqual(6);
    expect(heavy.filter((r) => r.boat.over || r.hurt.length > 0 || r.bag === "lost" || ashoreCount(r) < 4).length).toBeGreaterThanOrEqual(21);
    expect(well(heavy)).toBeLessThanOrEqual(1);
    expect(lost(all("easy", "careless"))).toBeLessThanOrEqual(1);
  });
  it("a careful one mostly lands them, bow first or stern first, and there is more than one sound way", () => {
    for (const kind of ["careful", "careful, stern first", "careful, with the kedge"] as const) {
      const moderate = all("moderate", kind), heavy = all("heavy", kind);
      expect(lost(moderate), kind).toBeLessThanOrEqual(1);
      expect(well(moderate), kind).toBeGreaterThanOrEqual(5);
      expect(heavy.filter((r) => ashoreCount(r) === 4 && !r.boat.over).length, kind).toBeGreaterThanOrEqual(8);
    }
  });
  it("says how she lay before the sea had hold of her, and not how it left her", () => {
    const r = play("heavy", 22, "careless");
    expect(r.finish).toBe("over");
    const told = reckon(r);
    expect(told.cause).toMatch(/pulling hard for the beach/);
    expect(told.cause).not.toMatch(/beam-on when/);
    expect(told.another).toMatch(/back the oars/);
  });
  it("tells an officer who came off into a set to wait for the smooth", () => {
    const r = play("heavy", 18, "careless");
    expect(r.boat.over).toBe("filled"); expect(r.left).toBe(true);
    expect(reckon(r).cause).toMatch(/middle of a set/);
    expect(reckon(r).another).toMatch(/in the smooth/);
  });
  it("calls them wet for what wetted them, and not for water shipped when they had gone", () => {
    const r = aground(3);
    for (let i = 0; i < 4; i++) { give(r, "over"); until(r, (o) => o.going === null); }
    r.passengers.forEach((p) => { p.knocked = false; }); r.soaked = false; r.finish = "off"; r.left = true;
    r.worst.water = 800;
    expect(reckon(r).degree).toBe("dry");
    r.worst.landing = 400;
    expect(reckon(r).degree).toBe("wet");
    expect(reckon(r).account.join(" ")).not.toMatch(/dry above the knee/);
  });
  it("does not say that she went over when she filled", () => {
    const r = play("heavy", 29, "careless");
    expect(r.boat.over).toBe("filled");
    expect(reckon(r).cause).not.toMatch(/went over/);
    expect(reckon(r).cause).toMatch(/filled/);
  });
  it("counts as an Englishman does", () => { expect(feetHigh(0.3)).toBe("one foot"); expect(feetHigh(1.5)).toBe("five feet"); });
  it("tells truly what did it", () => {
    for (const r of all("heavy", "careless")) {
      const told = reckon(r);
      expect(told.account.join(" ")).not.toMatch(/undefined|NaN/);
      if (r.finish === "over" && !r.left && r.boat.over === "rolled over") expect(told.cause).toMatch(/went over|rolled/);
    }
  });
});
