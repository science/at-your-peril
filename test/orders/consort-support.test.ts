/**
 * The lugger supports the brig while he fights (tickets.md, T171, 1): she sees the sloop press him, close aboard or
 * raking him within her carronades' reach, and comes down to draw her off; and her station is the sloop's weather quarter,
 * so that she can always come down or haul off.
 */
import { knowTheFrenchIn } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { CABLE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { captainOf, lookOf } from "../../src/orders/captain.ts";
import { consortFacts, consortWords, quarterBeam, RELIEF_AGAIN_S, setEscorts } from "../../src/orders/consort.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";

const ship = (w: World, id: string) => w.ships.find((x) => x.id === id)!;

/**
 * The sloop steering `heading` off the wind (deg, + to the right of where it blows from); the brig `brig` cables from her
 * on the bearing `at` from her bow; the lugger four cables from her, broad on the other side. Both know her and fight.
 */
function scene(heading: number, brig: number, at: number): World {
  const w = knowTheFrenchIn(createFirstCommand(1));
  setEscorts(w, "coordinated");
  const us = ours(w), h = (w.wind.meanDir + heading + 360) % 360;
  us.ship.heading = h;
  issueOrder(w, { kind: "steer", heading: Math.round(h) });
  const put = (id: string, cables: number, rel: number, hdg: number) => {
    const r = ((h + rel) * Math.PI) / 180;
    Object.assign(ship(w, id).ship, { x: us.ship.x + cables * CABLE * Math.sin(r), y: us.ship.y + cables * CABLE * Math.cos(r), heading: hdg, u: 1.5 });
  };
  for (const v of w.ships.slice(1)) if (!["vigilante", "furet"].includes(v.id)) v.ship.x += 100_000;
  put("vigilante", brig, at, h);
  put("furet", 4, -at, h);
  us.crew.weatherliness = { closeHauledTwa: 67.5, madeGoodTwa: 72 };
  for (const id of ["vigilante", "furet"]) {
    const v = ship(w, id);
    v.crew.weatherliness = id === "furet" ? { closeHauledTwa: 56.25, madeGoodTwa: 62 } : { closeHauledTwa: 67.5, madeGoodTwa: 72 };
    w.convoy!.vessels.find((x) => x.id === id)!.believes = "enemy";
    captainOf(v)!.fighting = true;
    beatToQuarters(w, v);
    v.quarters!.readyAt = w.t;
  }
  stepWorld(w);
  return w;
}
const look = (w: World) => lookOf(w, ship(w, "furet"), captainOf(ship(w, "furet"))!)!;

describe("she sees the sloop press the brig (T171, 1)", () => {
  it("close aboard him, or raking him within her carronades' reach; not at long shot, broadside to broadside", () => {
    expect(consortFacts(look(scene(90, 1.2, 90)))?.pressed).toBe(true);
    expect(consortFacts(look(scene(90, 4, 90)))?.pressed).toBeFalsy();
    const raked = scene(90, 2.2, 90);
    expect(consortFacts(look(raked))?.pressed).toBeFalsy();
    ship(raked, "vigilante").ship.heading = (ours(raked).ship.heading + 90) % 360; // his stern to her broadside
    stepWorld(raked);
    expect(consortFacts(look(raked))?.pressed).toBe(true);
  });

  it("she comes down at once, not at her next review, to rake her", () => {
    const w = scene(90, 1.2, 90), f = ship(w, "furet"), c = captainOf(f)!;
    let came = false;
    for (let i = 0; i < 240 && !came; i++) { stepWorld(w); came = c.plan?.kind === "rake"; }
    expect(came).toBe(true);
    expect(consortWords(w, f).doing).toBe("comes down to draw her off the Vigilante");
  });
});

describe("her station is the weather quarter (T171, 1)", () => {
  it("the sloop reaching, the quarter to windward, whichever side the brig lies", () => {
    for (const at of [90, -90]) {
      expect(quarterBeam(look(scene(90, 4, at)), undefined), `brig at ${at}`).toBeLessThan(0); // the wind on her larboard side
      expect(quarterBeam(look(scene(-90, 4, at)), undefined), `brig at ${at}`).toBeGreaterThan(0);
    }
  });

  it("the sloop running, neither quarter to windward of the other: the one away from the brig, or the one she has", () => {
    expect(quarterBeam(look(scene(180, 4, 90)), undefined)).toBeLessThan(0);
    expect(quarterBeam(look(scene(180, 4, 90)), 150)).toBe(150);
  });

  it("no closer to the wind than the sloop, the quarter away from the brig, as before", () => {
    const w = scene(90, 4, -90);
    ship(w, "furet").crew.weatherliness = { closeHauledTwa: 67.5, madeGoodTwa: 72 };
    expect(quarterBeam(look(w), undefined)).toBeGreaterThan(0);
  });
});

describe("the first lieutenant sees her come down (T171, 4)", () => {
  const told = (w: World, s: number, each?: () => void) => {
    const out: string[] = [];
    for (let i = 0; i < 2 * s; i++) { each?.(); for (const e of stepWorld(w)) if (e.type === "EscortComesDown") out.push(describeEvent(e, w)!); }
    return out;
  };

  it("once as she does it, what he sees and what he takes her to mean", () => {
    const w = scene(90, 1.2, 90);
    expect(told(w, 240)).toEqual(["First lieutenant: The Furet's coming down on us, sir: I take it she means to draw us off the Vigilante."]);
  });

  it("not while the sloop stands off from the brig", () => {
    expect(told(scene(90, 4, 90), 60)).toEqual([]);
  });

  it("not when she cannot be seen from our deck", () => {
    const w = scene(90, 1.2, 90);
    w.visibility = { clear: 15_000, fog: { banks: [{ x: ours(w).ship.x, y: ours(w).ship.y, radius: 30_000 }], thick: 100, edge: 50, drift: { east: 0, north: 0 } } };
    expect(told(w, 120)).toEqual([]);
  });

  /** The scene, her last coming down told `ago` seconds since, and over. */
  const before = (ago: number) => { const w = scene(90, 1.2, 90); captainOf(ship(w, "furet"))!.consort!.down = { told: w.t - ago }; return w; };
  it("another time she does it is told, but not within half an hour of the last", () => {
    expect(RELIEF_AGAIN_S).toBe(1800);
    expect(told(before(RELIEF_AGAIN_S - 300), 240)).toEqual([]);
    expect(told(before(RELIEF_AGAIN_S), 240)).toHaveLength(1);
  });

  it("not once she comes to board us, though she still stands to rake: he has said that, and it is another thing", () => {
    /** Already coming down, and told; then `then` befalls her, with the half hour gone by. */
    const after = (then: (c: NonNullable<ReturnType<typeof captainOf>>) => void) => {
      const w = scene(90, 1.2, 90), c = captainOf(ship(w, "furet"))!;
      for (let i = 0; i < 480 && c.consort!.down?.told === undefined; i++) stepWorld(w);
      expect(c.plan?.kind).toBe("rake");
      c.consort!.down = { told: w.t - RELIEF_AGAIN_S };
      then(c);
      return told(w, 2);
    };
    expect(after(() => {})).toHaveLength(1);
    expect(after((c) => { c.pressing = true; })).toEqual([]);
  });
});
