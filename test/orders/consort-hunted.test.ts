/**
 * The lugger hunted draws the fight to the brig (tickets.md, T205; the user, 2026-12-22: "she should try to maneuver so
 * that she is not alone in a running fight - she will want to bring vigilante into the fight before she is done").
 * Our broadside threatening her and the brig too far off to support her, she hauls off on the slant that leads to him; and he,
 * seeing it, makes all the sail he can carry to come up, while he is himself out of reach.
 */
import { knowTheFrenchIn } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { bearingTo } from "../../src/core/relative.ts";
import { CABLE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { captainOf, lookOf } from "../../src/orders/captain.ts";
import { comesUp, consortWords, holderToJoin, setEscorts } from "../../src/orders/consort.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { chaseSail, fightingSail, openingCourse } from "../../src/orders/routines.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";

const ship = (w: World, id: string) => w.ships.find((x) => x.id === id)!;
const look = (w: World, id: string) => lookOf(w, ship(w, id), captainOf(ship(w, id))!)!;

/** The sloop with the wind `wind` degrees off her bow (to larboard), the lugger `off` cables on her starboard beam; the brig `cables` from the lugger, `rel` degrees from the sloop's head. */
function scene(off: number, cables: number, rel: number, wind = 90): World {
  const w = knowTheFrenchIn(createFirstCommand(1));
  setEscorts(w, "coordinated");
  const us = ours(w), h = (w.wind.meanDir + wind) % 360;
  us.ship.heading = h;
  issueOrder(w, { kind: "steer", heading: Math.round(h) });
  const from = (o: { x: number; y: number }, d: number, a: number) => { const r = ((h + a) * Math.PI) / 180; return { x: o.x + d * CABLE * Math.sin(r), y: o.y + d * CABLE * Math.cos(r) }; };
  for (const v of w.ships.slice(1)) if (!["vigilante", "furet"].includes(v.id)) v.ship.x += 100_000;
  Object.assign(ship(w, "furet").ship, from(us.ship, off, 90), { heading: h, u: 2 });
  Object.assign(ship(w, "vigilante").ship, from(ship(w, "furet").ship, cables, rel), { heading: h, u: 2 });
  for (const id of ["vigilante", "furet"]) {
    const v = ship(w, id);
    w.convoy!.vessels.find((x) => x.id === id)!.believes = "enemy";
    captainOf(v)!.fighting = true;
    beatToQuarters(w, v);
    v.quarters!.readyAt = w.t;
  }
  stepWorld(w);
  return w;
}
/** How far (deg) the course she would haul off on lies from the brig's bearing, and from ours. */
const offs = (w: World) => {
  const l = look(w, "furet"), c = openingCourse(l), f = ship(w, "furet").ship;
  return { brig: Math.abs(norm180(c - bearingTo(f, ship(w, "vigilante").ship))), us: Math.abs(norm180(c - bearingTo(f, ours(w).ship))) };
};

describe("hunted, she draws the fight to the brig (T205)", () => {
  it("the brig out of supporting distance, she hauls off on the slant that leads to him, whichever way he lies, her guns still bearing", () => {
    for (const rel of [0, 180]) {
      const o = offs(scene(2.5, 9, rel));
      expect(o.brig, `brig at ${rel}`).toBeLessThan(60);
      expect(o.us, `brig at ${rel}`).toBeGreaterThanOrEqual(90); // opening the range
      expect(o.us, `brig at ${rel}`).toBeLessThanOrEqual(115); // and we are in the arc of her broadside
    }
  });

  it("the way to him in the wind's eye, she lies as near it as she can while her guns bear; if they would not, she goes as before", () => {
    const near = offs(scene(2.5, 9, 180, 145)), far = offs(scene(2.5, 9, 180, 180));
    expect(near.brig).toBeLessThan(90);
    expect(near.us).toBeLessThan(135);
    expect(far.us).toBeCloseTo(110, 0);
  });

  it("he within supporting distance of us, or our broadside not threatening her, she goes as before", () => {
    expect(holderToJoin(look(scene(2.5, 9, 0), "furet"))).not.toBeNull();
    expect(holderToJoin(look(scene(2.5, 2, 0), "furet"))).toBeNull();
    expect(holderToJoin(look(scene(6, 9, 0), "furet"))).toBeNull();
  });

  it("he struck, she has nobody to join", () => {
    const w = scene(2.5, 9, 0);
    rulingsOf(ship(w, "vigilante")).beaten = { t: w.t, why: "men" };
    expect(holderToJoin(look(w, "furet"))).toBeNull();
  });

  it("the god view says so", () => {
    const w = scene(2.5, 9, 180);
    expect(consortWords(w, ship(w, "furet")).doing).toBe("hunted: hauls off towards the Vigilante");
  });
});

describe("the brig comes up to her (T205)", () => {
  it("seeing her threatened and himself out of our reach and his own, he makes all the sail he can carry", () => {
    const w = scene(2.5, 9, 180), v = ship(w, "vigilante");
    expect(comesUp(look(w, "vigilante"))).toBe(true);
    expect(chaseSail(look(w, "vigilante"))).not.toBe(fightingSail(look(w, "vigilante")));
    let most = false;
    for (let i = 0; i < 240 && !most; i++) { stepWorld(w); most = captainOf(v)!.plan?.sail === chaseSail(look(w, "vigilante")); }
    expect(most).toBe(true);
  });

  it("within our reach he keeps his fighting sail; and with her not threatened there is nothing to come up for", () => {
    expect(comesUp(look(scene(2.5, 2, 180), "vigilante"))).toBe(false);
    expect(comesUp(look(scene(6, 9, 180), "vigilante"))).toBe(false);
  });
});
