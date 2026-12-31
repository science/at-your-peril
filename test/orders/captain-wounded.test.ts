/**
 * The captain wounded and carried below (T111; docs/design/the-captain-wounded.md), behind --nerve: a man put out of
 * action on her open deck near where the captain stands may be the captain. He is carried below to the cockpit, the
 * first lieutenant has the ship, and he cannot come on deck again in this mission.
 */
import { describe, expect, it } from "vitest";
import { rulingsOf, stepRulings } from "../../src/orders/rulings.ts";
import { stationOf } from "../../src/orders/cabin.ts";
import { captainDown, CAPTAIN_AT, fallOdds, FIRST_TAKES_DECK, woundCaptain } from "../../src/orders/wounded.ts";
import { shockOdds } from "../../src/orders/nerve.ts";
import { captainOf, createCaptain } from "../../src/orders/captain.ts";
import { addVessel, ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { engaged, F5_WEATHERLINESS, sail } from "./support.ts";

/** Grape over our rail from the target, `u` m forward of midships: as shot.ts reports a strike on our deck. */
function overRail(w: World, u: number): GameEvent {
  const t = w.ships.find((v) => v.id === "target")!;
  return {
    t: w.t, type: "ShotStruck", significance: 0,
    data: { by: "target", gun: "upper-larboard-7", target: ours(w).id, shot: "grape", notional: false, speed: 400, from: { x: t.ship.x, y: t.ship.y }, pellets: 9, part: "deck", u },
  };
}

/** A real fight: real damage, and the ship's company on unless `nerve` is false. */
function fight(nerve = true): World {
  const w = engaged({ south: 300 });
  w.damage = "real";
  if (nerve) w.nerve = true;
  return w;
}

/** Strike her deck at `u` up to `n` times, or until he is down; what was told aboard ours. */
function rake(w: World, u: number, n: number): GameEvent[] {
  const out: GameEvent[] = [];
  for (let i = 0; i < n && !captainDown(w); i++) {
    out.push(...stepRulings(w, [overRail(w, u)]).ours);
  }
  return out;
}

describe("the first lieutenant takes the deck when the captain falls (T139, 2)", () => {
  it("says so for all to hear: 'I have the ship! Stand to your guns!'", () => {
    const w = fight();
    expect(describeEvent(woundCaptain(w, "target"), w)).toMatch(/I have the ship! Stand to your guns!/);
  });

  it("which halves the shock's odds of breaking a crew, unless the officers are down already", () => {
    const ordinary = { quality: 0, confidence: 0, belief: 0 };
    expect(fallOdds(1, ordinary, true)).toBeCloseTo(shockOdds("captain-down", 1, ordinary) * FIRST_TAKES_DECK, 9);
    expect(fallOdds(1, ordinary, false)).toBeCloseTo(shockOdds("captain-down", 1, ordinary), 9);
    expect(FIRST_TAKES_DECK).toBeLessThan(1);
  });
});

describe("the captain wounded and carried below (--nerve)", () => {
  it("grape sweeping the quarterdeck where he stands strikes him down at last; he is carried below to the cockpit", () => {
    const w = fight(), at = CAPTAIN_AT * ours(w).cls.hull.lwl;
    const said = rake(w, at, 400);
    expect(captainDown(w)).toBe(true);
    const e = said.find((x) => x.type === "CaptainWounded");
    expect(e?.significance).toBe(3);
    expect(describeEvent(e!, w)).toMatch(/captain's (hit|down)/i);
    expect(describeEvent(e!, w)).toMatch(/I have the ship/);
    // On his way below, carried; there in the time it takes.
    expect(stationOf(w).moving?.to).toBe("below");
    sail(w, 120);
    expect(stationOf(w)).toMatchObject({ at: "below", moving: null });
  });

  it("is never struck by grape far forward of where he stands", () => {
    const w = fight();
    rake(w, ours(w).cls.hull.lwl * 0.4, 400);
    expect(captainDown(w)).toBe(false);
  });

  it("without --nerve, never; and the umpires' dice are not moved by the draw", () => {
    const off = fight(false), on = fight(), at = CAPTAIN_AT * ours(off).cls.hull.lwl;
    // Forty strikes the same in both: the men put out the same, whether or not the captain was among them.
    for (let i = 0; i < 40; i++) {
      const a = stepRulings(off, [overRail(off, at)]).ours, b = stepRulings(on, [overRail(on, at)]).ours.filter((e) => e.type !== "CaptainWounded");
      expect(a.map((e) => e.type)).toEqual(b.map((e) => e.type));
    }
    expect(ours(off).rulings!.out).toEqual(ours(on).rulings!.out);
    expect(captainDown(off)).toBe(false);
  });
});

describe("the first lieutenant fights her (--nerve)", () => {
  /** The target commanded by a captain fighting us. */
  function enemy(w: World, id = "target"): void {
    w.ships.find((v) => v.id === id)!.officer = createCaptain(ours(w).id);
  }

  it("with the captain down he fights her by the coded captain's rules against the enemy fighting us", () => {
    const w = fight();
    enemy(w);
    woundCaptain(w, "target");
    stepWorld(w);
    expect(captainOf(ours(w))?.enemy).toBe("target");
    expect(captainOf(ours(w))?.fighting).toBe(true);
  });

  it("with no enemy fighting us he takes no fight on himself: the orders in force stand", () => {
    const w = fight();
    woundCaptain(w, "target");
    stepWorld(w);
    expect(ours(w).officer ?? null).toBeNull();
  });

  it("not while the captain is on deck", () => {
    const w = fight();
    enemy(w);
    stepWorld(w);
    expect(ours(w).officer ?? null).toBeNull();
  });

  it("his enemy beaten, he turns to the next fighting us; with none left he says so and awaits the captain's orders", () => {
    const w = fight();
    enemy(w);
    woundCaptain(w, "target");
    stepWorld(w);
    const t = w.ships.find((v) => v.id === "target")!;
    const second = addVessel(w, { id: "second", cls: t.cls, name: "Second", preset: "bare poles", heading: 90, speedKn: 0, x: t.ship.x + 400, y: t.ship.y, weatherliness: F5_WEATHERLINESS });
    second.officer = createCaptain(ours(w).id);
    rulingsOf(t).beaten = { t: w.t, why: "men" } as never;
    const said = [...stepWorld(w)];
    expect(captainOf(ours(w))?.enemy).toBe("second");
    expect(said.map((e) => describeEvent(e, w)).join("\n")).toMatch(/Target.*(struck|beaten).*Second/);
    second.officer = null;
    const after = [...stepWorld(w)];
    expect(ours(w).officer ?? null).toBeNull();
    expect(after.map((e) => describeEvent(e, w)).join("\n")).toMatch(/none fighting us.*orders/i);
  });
});

describe("with the captain in the cockpit, the deck does not put to him what is the first lieutenant's", () => {
  it("no change of the con is told him, and no officer asks him a question, while the first lieutenant fights her", () => {
    const w = fight();
    w.ships.find((v) => v.id === "target")!.officer = createCaptain(ours(w).id);
    woundCaptain(w, "target");
    const said: GameEvent[] = [];
    // Till she strikes, or for twenty minutes: her captain hears of every man he loses, and gives in within the time (T301).
    const from = w.t, her = w.ships.find((v) => v.id === "target")!;
    while (w.t < from + 20 * 60 && !her.rulings?.beaten) {
      said.push(...stepWorld(w));
      if (!her.rulings?.beaten) expect(captainOf(ours(w))?.enemy).toBe("target");
    }
    expect(w.t - from).toBeGreaterThan(5 * 60);
    expect(her.rulings?.beaten?.why ?? "men").toBe("men");
    expect(said.filter((e) => e.type === "HandsChanged" || e.type === "Inquiry").map((e) => describeEvent(e, w))).toEqual([]);
  });
});
