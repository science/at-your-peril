/** Soldiers carried in a ship (docs/design/boarding-while-fighting.md, B8; src/orders/soldiers.ts): where they are at the guns, what it costs her, and who sees them. */
import { describe, expect, it } from "vitest";
import { handToHandLevel } from "../../src/cli/hand-to-hand-level.ts";
import { factsFor, lookOver, shyOf } from "../../src/orders/boarding-mind.ts";
import { captainOf } from "../../src/orders/captain.ts";
import { ensureGuns, gunPace } from "../../src/orders/guns.ts";
import { stepMusketry } from "../../src/orders/musketry.ts";
import { enforce, menOut, rule } from "../../src/orders/rulings.ts";
import { fitSoldiers, ladderSeconds, placeByRange, placeSoldiers, roomToWork, seaLegs, settleSoldiers, shotAmongSoldiers, soldiersSeen, strikeSoldiers } from "../../src/orders/soldiers.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { expectOneCompany } from "./muster.ts";

const level = (soldiers = 60, herSoldiers = 0): World => handToHandLevel(1, { soldiers, herSoldiers });
/** What so many balls do among them, each of which would put out so many of a whole crew. */
const struck = (at: "below" | "lying" | "rail", deck: "low" | "open"): number => {
  const w = level(), v = ours(w);
  let n = 0;
  v.soldiers!.at = at;
  for (let i = 0; i < 400; i++) { n += shotAmongSoldiers(w, v, deck, 2.5); Object.assign(v.soldiers!, { killed: 0, wounded: 0 }); }
  return n / 400;
};

describe("soldiers aboard", () => {
  it("are no part of her company, and a ship without them has nothing of them", () => {
    const w = level();
    expect(fitSoldiers(ours(w))).toBe(60); expect(w.ships[1]!.soldiers).toBeUndefined();
    expectOneCompany(w);
    expect(ours(handToHandLevel(1)).soldiers).toBeUndefined();
    expect(fitSoldiers(level(0, 30).ships[1]!)).toBe(30);
  });
  it("begin below, and are a minute coming up; lying down and standing up are done at a word", () => {
    const w = level(), v = ours(w);
    expect(v.soldiers!.at).toBe("below"); expect(ladderSeconds(60)).toBe(60);
    expect(placeSoldiers(w, v, "lying")).toEqual({ how: "going", seconds: 60 });
    w.t += 59; settleSoldiers(w, v); expect(v.soldiers!.at).toBe("below");
    w.t += 1; settleSoldiers(w, v); expect(v.soldiers!.at).toBe("lying");
    expect(placeSoldiers(w, v, "rail")).toEqual({ how: "going", seconds: 0 }); expect(v.soldiers!.at).toBe("rail");
    expect(placeSoldiers(w, v, "rail").how).toBe("there");
  });
  it("at the rail a ball finds them as it does the seamen, lying down a fifth as often, and below only a ball between decks", () => {
    const share = (2.5 * 60) / 121;
    expect(struck("rail", "open")).toBeCloseTo(share, 0); expect(struck("lying", "open") / struck("rail", "open")).toBeCloseTo(0.2, 1);
    expect(struck("below", "open")).toBe(0); expect(struck("rail", "low")).toBe(0);
    expect(struck("below", "low") / struck("rail", "open")).toBeCloseTo(0.5, 1);
  });
  it("are in the way on deck, and not below", () => {
    const v = ours(level());
    expect(roomToWork(v)).toBe(1);
    v.soldiers!.at = "lying"; expect(roomToWork(v)).toBeCloseTo(0.85, 2);
  });
  it("are seen from another ship at the rail as far as any men are, lying down only from close to, and below never", () => {
    const v = ours(level());
    expect(soldiersSeen(v, 10).people).toBe(0);
    v.soldiers!.at = "lying"; expect(soldiersSeen(v, 150).people).toBe(0); expect(soldiersSeen(v, 90)).toEqual({ people: 60, muskets: 60 });
    v.soldiers!.at = "rail"; expect(soldiersSeen(v, 350).muskets).toBe(60); expect(soldiersSeen(v, 500).people).toBe(0);
  });
  it("an officer with no orders keeps them below, has them up at a cable, and at the rail within half a musket shot", () => {
    const w = level(), v = ours(w), at = (range: number) => { placeByRange(w, v, range, 90); w.t += 100; settleSoldiers(w, v); return v.soldiers!.at; };
    expect(at(600)).toBe("below"); expect(at(180)).toBe("lying"); expect(at(250)).toBe("lying"); expect(at(80)).toBe("rail"); expect(at(120)).toBe("lying"); expect(at(400)).toBe("below");
  });
  it("are the worse for a sea", () => { expect(seaLegs(0)).toBe(1); expect(seaLegs(1)).toBeCloseTo(0.85); expect(seaLegs(9)).toBe(0.5); });
  it("the ship's own company is whole beside them through some minutes at the guns", () => {
    const w = level(60, 30);
    for (let i = 0; i < 1200; i++) stepWorld(w);
    expectOneCompany(w);
  }, 60_000);
});

/** The Hermine beside us, so far off (m), and neither of them sailing anywhere; both have fired. */
const beside = (range: number, soldiers = 60, herSoldiers = 0): World => {
  const w = level(soldiers, herSoldiers), v = w.ships[1]!;
  for (const x of w.ships) ensureGuns(x).lastFired = w.t;
  Object.assign(v.ship, { x: ours(w).ship.x + range, y: ours(w).ship.y });
  return w;
};
const mindOf = (w: World) => captainOf(w.ships[1]!)!.mind!;

describe("soldiers at the guns, in the world", () => {
  it("a ball through her side that finds the crew finds them too, and they are not counted among the ship's own", () => {
    const w = level(), v = ours(w); v.soldiers!.at = "rail";
    for (let i = 0; i < 40; i++) rule(w, v, { by: "hermine", gun: "none", target: v.id, shot: "round", notional: false, speed: 350, from: { x: v.ship.x + 100, y: v.ship.y }, part: "hull", face: "side", side: "starboard", u: -8 + (i % 16), z: 2.2, inc: 5 } as never);
    expect(menOut(v)).toBeGreaterThan(20); expect(fitSoldiers(v)).toBeLessThan(45); expect(fitSoldiers(v)).toBeGreaterThan(0);
    expect(Object.keys(v.rulings!.out)).not.toContain("soldiers");
  });
  it("her guns and her braces are slower with them on deck", () => {
    const w = level(), v = ours(w), g = v.cls.armament![0]!, pace = () => gunPace(v, ensureGuns(v), g)!;
    const before = pace(); enforce(w, v); expect(v.ship.crew.hands).toBeUndefined();
    v.soldiers!.at = "lying"; expect(pace() / before).toBeCloseTo(0.85, 2); enforce(w, v); expect(v.ship.crew.hands).toBeCloseTo(0.85, 2);
    v.soldiers!.at = "below"; enforce(w, v); expect(v.ship.crew.hands).toBeUndefined();
  });
  it("at the rail they fire with the marines on an enemy within half a musket shot, and are hit among the others", () => {
    const fell = (at: "below" | "rail", n = 60) => { const w = beside(40, n), v = w.ships[1]!; v.officer = null; for (let i = 0; i < 240; i++) stepWorld(w); Object.assign(v.ship, { x: ours(w).ship.x + 40, y: ours(w).ship.y }); if (n) ours(w).soldiers!.at = at; for (let i = 0; i < 1800; i++) { w.t += 0.5; for (const x of w.ships) x.guns!.lastFired = w.t; stepMusketry(w, 0.5); } return { hers: menOut(v), soldiers: fitSoldiers(ours(w)), seamen: menOut(ours(w)) }; };
    const shown = fell("rail"), hidden = fell("below"), none = fell("below", 0);
    expect(none.seamen).toBe(0); /* her marines do not fire on a ship without soldiers: the fault in musketry.ts */ expect(shown.hers).toBeGreaterThan(2 * hidden.hers);
    expect(hidden.soldiers).toBe(60); expect(shown.soldiers).toBeLessThan(60); expect(shown.seamen).toBeLessThan(hidden.seamen);
  });
  it("her captain counts them and their muskets when he can see them, and reckons with his own whether he shows them or not", () => {
    const w = beside(200, 60, 30), v = w.ships[1]!, me = ours(w), look = () => { lookOver(w, v, me, mindOf(w)); return factsFor(w, v, me, mindOf(w), false); };
    const hidden = look(); me.soldiers!.at = "lying"; expect(look().hers).toEqual(hidden.hers);
    me.soldiers!.at = "rail"; const shown = look();
    expect(shown.hers.people - hidden.hers.people).toBeCloseTo(60 * mindOf(w).eye); expect(shown.hers.muskets - hidden.hers.muskets).toBeCloseTo(60 * mindOf(w).eye);
    expect(shyOf(shown)).toBe(true);
    delete v.soldiers; expect(shown.mine.people - look().mine.people).toBe(30);
  });
  it("her captain has his up as the ships close, and our officer says that he can see them, once", () => {
    const w = beside(180, 0, 30), v = w.ships[1]!, said: string[] = [];
    const run = (secs: number, range: number) => { for (let i = 0; i < 2 * secs; i++) { Object.assign(v.ship, { x: ours(w).ship.x + range, y: ours(w).ship.y }); for (const e of stepWorld(w)) if (e.type === "DeckFight") said.push(String(e.data!.what)); } };
    run(60, 180); expect(v.soldiers!.at).toBe("lying"); expect(said).not.toContain("her-soldiers");
    run(20, 80); expect(v.soldiers!.at).toBe("rail"); expect(said.filter((x) => x === "her-soldiers")).toHaveLength(1);
  });
  it("when several of ours are down it is told, apart from the seamen", () => {
    const w = beside(300), said: Record<string, unknown>[] = [];
    strikeSoldiers(w, ours(w), 4);
    for (let i = 0; i < 10; i++) for (const e of stepWorld(w)) if (e.type === "DeckFight") said.push(e.data!);
    expect(said.filter((x) => x.what === "soldiers-hit")).toEqual([expect.objectContaining({ men: 4 })]);
  });
});
