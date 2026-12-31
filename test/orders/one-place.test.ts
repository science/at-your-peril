/**
 * A man is in one place (T297; docs/design/real-damage.md): the men lent to a gun crew short of its own, or away at the pumps or in a boat, are not to be struck
 * where they came from as well. The killed, the wounded and the fit are at every moment the company she began with, whatever parties her men are lent to.
 */
import { describe, expect, it } from "vitest";
import { billFor } from "../../src/crew/quarter-bill.ts";
import { boatParty, putPrizeCrew } from "../../src/orders/boats.ts";
import { casualtiesOf, loseFrom, noteStruck } from "../../src/orders/damage.ts";
import { gunsOf, manGunsFrom } from "../../src/orders/guns.ts";
import { drawInOrder, drawMarines, drawParty, GUN_CREWS, partyMen, partyOf, releaseParty } from "../../src/orders/parties.ts";
import { enforce, menOut, stepRulings } from "../../src/orders/rulings.ts";
import { ours, type GameEvent, type World } from "../../src/orders/world.ts";
import { expectOneCompany } from "./muster.ts";
import { engaged, frigateAtSea } from "./support.ts";

/** A round of grape or a ball through our side at `u` (m forward of midships), as shot.ts reports it. */
const ball = (w: World, u: number, shot = "round") => ({
  by: "target", gun: "upper-larboard-7", target: ours(w).id, shot, notional: false, speed: 450, from: { x: ours(w).ship.x, y: ours(w).ship.y - 200 },
  pellets: shot === "round" ? 1 : 9, part: "hull", face: "side", side: "starboard", u, z: 2.2, inc: 0, below: false, raking: false,
});
const real = (seed = 1): World => { const w = engaged({ seed }); w.damage = "real"; return w; };
const down = (w: World, men: Record<string, number>) => {
  const r = casualtiesOf(ours(w));
  for (const [id, n] of Object.entries(men)) { r.out[id] = n; r.wounded += n; }
  enforce(w, ours(w));
};
/** One step of the umpires, with so many balls arriving in it. */
const volley = (w: World, us: number[], shot?: string) =>
  stepRulings(w, us.map((u): GameEvent => ({ t: w.t, type: "ShotStruck", significance: 0, data: ball(w, u, shot) })));

describe("a man is in one place", () => {
  it("however long she is fired into, no more are struck than were in her", () => {
    const w = real(), me = ours(w);
    for (let i = 0; i < 60; i++) { w.t += 0.5; volley(w, [-12, -8, -4, 0, 4, 8, 12]); }
    expect(menOut(me)).toBeLessThanOrEqual(me.cls.complement);
    expect(me.rulings!.killed! + me.rulings!.wounded!).toBe(menOut(me));
  });

  it("a crew made up of ten men has ten to lose to the balls of one moment, not ten to each", () => {
    const w = real(), me = ours(w), crew = billFor(me.cls).groups.find((g) => g.id === "upper-5")!;
    down(w, { "upper-5": crew.men });
    const there = gunsOf(me).madeUp!["upper-5"]!;
    expect(there).toBeGreaterThan(0);
    const before = menOut(me), x = me.cls.armament!.find((g) => g.id === crew.guns![0])!.x;
    volley(w, Array.from({ length: 60 }, () => x));
    expectOneCompany(w);
    expect(menOut(me)).toBeGreaterThan(before);
  });

  it("the hands lent to a crew and struck there are gone from where they came from", () => {
    const w = real(), me = ours(w);
    down(w, { "upper-5": 10 });
    const lent = { ...partyOf(me, GUN_CREWS)!.from };
    expect(lent.idlers).toBe(10);
    for (let i = 0; i < 200 && !me.rulings!.out.idlers; i++) volley(w, [me.cls.armament!.find((g) => g.id === "upper-starboard-5")!.x]);
    expect(me.rulings!.out.idlers).toBeGreaterThan(0);
    expect(me.rulings!.out["upper-5"]).toBe(10); // her own ten, and no more were ever hers
    expectOneCompany(w);
    enforce(w, me);
    expectOneCompany(w);
  });

  const lends: Record<string, (w: World) => void> = {
    "nobody lent": () => {},
    "men at the pumps": (w) => { drawInOrder(w, ours(w), "pumps", 20); },
    "men at the pumps from the guns": (w) => { drawParty(w, ours(w), "pumps", 24, "guns"); },
    "a boat's crew away, and part of it in a prize": (w) => {
      drawMarines(w, ours(w), boatParty("launch"), 4);
      drawParty(w, ours(w), boatParty("launch"), 12, "guns");
      putPrizeCrew(w, ours(w), "launch", "target", 6);
    },
    "whole crews at the sweeps": (w) => { drawParty(w, ours(w), "sweeps", 30, "guns", undefined, { whole: true }); },
    "the marines and the sail trimmers sent to the guns": (w) => { manGunsFrom(ours(w), "both"); },
    "work aloft": (w) => { drawParty(w, ours(w), "bend:fore-topsail", 30, "trimmers"); },
  };
  for (const [name, lend] of Object.entries(lends)) for (const shot of ["round", "grape"]) {
    it(`killed, wounded and fit are her company at every step till nobody is left: ${name}, ${shot}`, () => {
      const w = real(2), me = ours(w);
      lend(w);
      enforce(w, me);
      expectOneCompany(w);
      for (let i = 0; i < 80; i++) {
        w.t += 0.5;
        const at = Array.from({ length: 5 }, (_, k) => ((i * 7 + k * 11) % 37) - 18);
        volley(w, at, shot);
        expectOneCompany(w);
        // Men drawn and sent back while she is fired into.
        if (i % 20 === 7) drawInOrder(w, me, "fother", 8);
        if (i % 20 === 12) drawParty(w, me, "rigging", 6, "guns");
        if (i % 20 === 17) { releaseParty(me, "fother"); releaseParty(me, "rigging"); }
        enforce(w, me); // as the next step does, before any shot is ruled
        expectOneCompany(w);
      }
      expect(menOut(me)).toBeGreaterThan(0.4 * me.cls.complement);
    });
  }
});

describe("men lost out of a boat", () => {
  it("are gone from the stations they were drawn from: they do not come back to them with her", () => {
    const w = real(), me = ours(w);
    const before = drawParty(w, me, boatParty("launch"), 12, "guns");
    expect(before.ok && before.men).toBe(12);
    loseFrom(me, boatParty("launch"), 5);
    noteStruck(w, me, 5);
    expect(partyMen(partyOf(me, boatParty("launch")))).toBe(7);
    expectOneCompany(w);
    releaseParty(me, boatParty("launch"));
    enforce(w, me);
    expectOneCompany(w);
    expect(menOut(me)).toBe(5);
  });

  it("a boat manned from the watch: they are gone from the ship's company all the same", () => {
    const w = frigateAtSea({ seed: 1 }), me = ours(w);
    loseFrom(me, boatParty("launch"), 3);
    noteStruck(w, me, 3);
    expect(menOut(me)).toBe(3);
    expectOneCompany(w);
  });
});
