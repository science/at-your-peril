/**
 * A man does one job (T299), and what is lost out of a boat of ours is the ship's loss (T300).
 */
import { describe, expect, it } from "vitest";
import { awayBoat } from "../../src/orders/boat-officer.ts";
import { boatParty, boatVessel, FIRST_CUTTER, hoistOut, manPrize, prizeParty } from "../../src/orders/boats.ts";
import { casualtiesOf, lossesAnswer, noteStruck } from "../../src/orders/damage.ts";
import { partyMen, partyOf } from "../../src/orders/parties.ts";
import { atQuarters, beatToQuarters } from "../../src/orders/quarters.ts";
import { liftRulings, menOut, rulingsOf, stepRulings } from "../../src/orders/rulings.ts";
import { manPumps } from "../../src/orders/water.ts";
import { ours, type GameEvent, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { expectOneCompany, musterOf } from "./muster.ts";
import { frigateAtSea, sail } from "./support.ts";

const drawn = (ev: GameEvent[]) => ev.filter((e) => e.type === "DrawnAtQuarters");
/** The frigate with her cutter away on an errand of her own, not at quarters. */
function cutterAway(seed = 1): World {
  const w = frigateAtSea({ seed, preset: "bare poles", speedKn: 0 });
  expect(hoistOut(w).ok).toBe(true);
  sail(w, 2400, (types) => types.includes("BoatHoistedOut"));
  expect(awayBoat(w).ok).toBe(true);
  sail(w, 240);
  expect(ours(w).boatRope).toBeNull();
  return w;
}

describe("a man does one job", () => {
  it("the watch's men at the pumps are not at their guns too when she goes to quarters: they are drawn as at quarters", () => {
    const w = frigateAtSea({ seed: 1 }), me = ours(w);
    manPumps(w, me, 40);
    const n = partyMen(partyOf(me, "pumps")); // as many as can get at the handles
    expect(partyOf(me, "pumps")!.from).toEqual({ watch: n });
    beatToQuarters(w);
    const ev = drawn(sail(w, 2));
    const p = partyOf(me, "pumps")!;
    expect(p.from.watch).toBeUndefined();
    expect(partyMen(p)).toBe(n);
    const m = musterOf(me);
    expect(m.stations).toBe(me.cls.complement - n);
    expect(ev.length).toBeLessThanOrEqual(1);
  });

  it("the first lieutenant says so when the guns are the shorter for it, and once", () => {
    const w = frigateAtSea({ seed: 1 }), me = ours(w);
    manPumps(w, me, 20);
    partyOf(me, "pumps")!.from.watch = 90;
    beatToQuarters(w);
    const ev = drawn(sail(w, 20));
    expect(ev).toHaveLength(1);
    expect(describeEvent(ev[0]!, w)).toMatch(/^First lieutenant: Ninety men are at the pumps, sir, and \S+ of them belong to the after guns\./);
  });

  it("nor are the people of a boat away, or a prize crew left in a prize", () => {
    const w = cutterAway(), me = ours(w), crew = me.cls.boats!.find((b) => b.id === FIRST_CUTTER)!.crew!;
    expect(partyOf(me, boatParty(FIRST_CUTTER))).toBeUndefined();
    manPrize(w, "marie", 5, FIRST_CUTTER);
    beatToQuarters(w);
    sail(w, 2);
    expect(partyMen(partyOf(me, boatParty(FIRST_CUTTER)))).toBe(crew);
    expect(partyMen(partyOf(me, prizeParty("marie")))).toBe(5);
    expect(musterOf(me).stations).toBe(me.cls.complement - crew - 5);
    expectOneCompany(w);
  });

  it("not at quarters nothing is drawn from the quarter bill", () => {
    const w = frigateAtSea({ seed: 1 }), me = ours(w);
    manPumps(w, me, 20);
    sail(w, 5);
    expect(atQuarters(w)).toBe(false);
    expect(partyOf(me, "pumps")!.from).toEqual({ watch: 20 });
  });
});

describe("a boat of ours fired into", () => {
  /** So many of her people struck, as a ball ruled through her would leave it. */
  function hit(w: World, men: number): void {
    const boat = boatVessel(w)!;
    rulingsOf(boat).out["sail-trimmers"] = (rulingsOf(boat).out["sail-trimmers"] ?? 0) + men;
    if (w.damage === "real") noteStruck(w, boat, men);
  }
  const told = (ev: GameEvent[]) => ev.filter((e) => e.type === "BoatMenDown");

  it("in sight and near, she is seen to be hit: her killed and wounded are the ship's, once, and it is told", () => {
    const w = cutterAway(), me = ours(w);
    w.damage = "real";
    const b = boatVessel(w)!.ship;
    Object.assign(b, { x: me.ship.x + 150, y: me.ship.y });
    hit(w, 3);
    const ev = told(sail(w, 10));
    expect(ev).toHaveLength(1);
    expect(describeEvent(ev[0]!, w)).toBe("First lieutenant: The cutter's hit, sir: three men down in her.");
    const r = casualtiesOf(me), theirs = casualtiesOf(boatVessel(w)!);
    expect([r.killed, r.wounded]).toEqual([theirs.killed, theirs.wounded]);
    expect(r.killed + r.wounded).toBe(3);
    expect(menOut(me)).toBe(3);
    expect(lossesAnswer(w)[0]).not.toMatch(/no men/);
    expectOneCompany(w);
  });

  it("a ball through her side strikes her people, and it reaches the ship's count", () => {
    const w = cutterAway(), me = ours(w), boat = boatVessel(w)!;
    w.damage = "real";
    Object.assign(boat.ship, { x: me.ship.x + 150, y: me.ship.y });
    const ball = { by: "target", gun: "upper-larboard-7", target: boat.id, shot: "round", notional: false, speed: 450, from: { x: boat.ship.x, y: boat.ship.y - 200 }, pellets: 1, part: "hull", face: "side", side: "starboard", u: 0, z: 0.5, inc: 0, below: false, raking: false };
    for (let i = 0; i < 40 && !menOut(boat); i++) stepRulings(w, [{ t: w.t, type: "ShotStruck", significance: 0, data: ball }]);
    expect(menOut(boat)).toBeGreaterThan(0);
    sail(w, 1);
    expect(menOut(me)).toBe(menOut(boat));
    expectOneCompany(w);
  });

  it("far off, nobody aboard knows of it till she is alongside again", () => {
    const w = cutterAway(), me = ours(w);
    w.damage = "real";
    const b = boatVessel(w)!;
    Object.assign(b.ship, { x: me.ship.x + 4000, y: me.ship.y });
    hit(w, 2);
    expect(told(sail(w, 10))).toHaveLength(0);
    expect(menOut(me)).toBe(0);
    b.officer = null;
    me.boatRope = { vessel: FIRST_CUTTER, x: 0, y: 8 };
    const ev = told(sail(w, 5));
    expect(ev).toHaveLength(1);
    expect(describeEvent(ev[0]!, w)).toMatch(/^First lieutenant: The cutter's alongside with .+ in her, sir\./);
    expect(menOut(me)).toBe(2);
    expectOneCompany(w);
  });

  it("with the umpires, those they rule out in her are out of the ship's company too, until the rulings are lifted", () => {
    const w = cutterAway(), me = ours(w);
    Object.assign(boatVessel(w)!.ship, { x: me.ship.x + 150, y: me.ship.y });
    hit(w, 2);
    sail(w, 5);
    expect(menOut(me)).toBe(2);
    for (const v of w.ships) liftRulings(w, v);
    sail(w, 5);
    expect(menOut(me)).toBe(0);
    hit(w, 1);
    sail(w, 5);
    expect(menOut(me)).toBe(1);
  });
});
