/**
 * Every class that carries an anchor weighed and got under way (T254; a lugger so ordered stopped the game with `unknown sail plan "topsails"`).
 * What a square-rigger does under her topsails, a vessel of another rig does under the plan that serves in their place (`easySail`, ship.ts).
 */
import { describe, expect, it } from "vitest";
import { createSession, execute } from "../../src/cli/session.ts";
import { depthAt } from "../../src/coast/coast.ts";
import { knots, toKnots } from "../../src/core/units.ts";
import { setHelmOrder } from "../../src/crew/helmsman.ts";
import { letGo, tackleOf } from "../../src/orders/anchors.ts";
import { pressChecks } from "../../src/orders/on-the-ground.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { createWorld } from "../../src/orders/world.ts";
import { underWayAim } from "../../src/present/con.ts";
import { SHIP_CLASSES } from "../../src/ship/classes/index.ts";
import { LUGGER } from "../../src/ship/classes/lugger.ts";
import { easySail, isSet, presetArea } from "../../src/ship/ship.ts";
import type { ShipClass } from "../../src/ship/types.ts";
import { TEST_ORIGIN } from "../coast/support.ts";
import { F5_WEATHERLINESS } from "../orders/support.ts";
import { anchorage, bandX, rideFor } from "./support.ts";

const DECKED = SHIP_CLASSES.filter((c) => c.groundTackle).map((c) => [c.id, c] as const);

function afloat(cls: ShipClass, preset: string) {
  const w = createWorld({ cls, name: "Trial", preset, heading: 270, speedKn: 0, wind: { from: 270, kn: 12 }, seed: 1, weatherliness: F5_WEATHERLINESS, origin: TEST_ORIGIN, coast: anchorage() });
  const v = w.ships[0]!;
  v.ship.x = bandX("sand");
  setHelmOrder(v.crew.helm, { kind: "rudder", angle: 0 });
  return { w, v };
}

/** At anchor in 12 knots under bare poles, ordered and answered as a player would, and an hour and a quarter gone by. */
function weighed(cls: ShipClass, ...lines: string[]) {
  const { w, v } = afloat(cls, "bare poles"), a = tackleOf(v)[0]!;
  a.bent = true;
  expect(letGo(w, v, a.id, 5 * depthAt(w, v.ship)).ok).toBe(true);
  rideFor(w, 5);
  const s = createSession(w, { autoPause: "off" });
  for (const l of lines) execute(s, l);
  rideFor(w, 75);
  return { w, v, a };
}

describe("every class with an anchor", () => {
  it("is all of them but the open boat", () => expect(SHIP_CLASSES.length - DECKED.length).toBe(1));

  it.each(DECKED)("%s weighs and gets under way", (_id, cls) => {
    const { v, a } = weighed(cls, "get her under way");
    expect(a.where).not.toBe("down");
    expect(cls.sails.some((x) => isSet(v.ship.sails[x.id]!))).toBe(true);
    expect(toKnots(v.ship.u)).toBeGreaterThan(1.5);
  });

  it.each(DECKED)("%s, told to heave to at anchor and yes to weighing, is hove to under sail", (_id, cls) => {
    const { v, a } = weighed(cls, "heave to", "yes");
    expect(a.where).not.toBe("down");
    expect(v.crew.manoeuvre?.kind).toBe("heave-to");
    expect(cls.sails.some((x) => isSet(v.ship.sails[x.id]!))).toBe(true);
  });
});

describe("the easy sail of a class", () => {
  it.each(SHIP_CLASSES.map((c) => [c.id, c] as const))("%s has one, a plan of her own and no more than her working canvas", (_id, cls) => {
    const plan = easySail(cls);
    expect(cls.presets[plan]).toBeDefined();
    expect(presetArea(cls, plan)).toBeGreaterThan(0);
    expect(presetArea(cls, plan)).toBeLessThanOrEqual(presetArea(cls, cls.presets["plain sail"] ? "plain sail" : cls.sailLadder[0]!));
  });

  it("a lugger under way sets her lugs reefed, and he says so; with her lugs set already she makes no other sail", () => {
    const bare = afloat(LUGGER, "bare poles");
    issueOrder(bare.w, { kind: "under-way" });
    expect(bare.v.crew.underWay?.madeSail).toBe("reefed lugs");
    expect(underWayAim(bare.w)).toMatch(/^set the reefed lugs, /);
    const set = afloat(LUGGER, "lugs");
    issueOrder(set.w, { kind: "under-way" });
    expect(set.v.crew.underWay).toBeTruthy();
    expect(set.v.crew.underWay?.madeSail).toBeUndefined();
  });

  it("a lugger aground in a fresh breeze off the bank is offered the same to press her off", () => {
    const { w, v } = afloat(LUGGER, "bare poles"), c = anchorage(), depth = c.depth.slice();
    v.ship.x = 0; v.ship.heading = 0; // the bank to larboard, west of her, and the wind from the west
    for (let j = 0; j < c.rows; j++) for (let i = 0; i < c.cols; i++) depth[j * c.cols + i] = c.x0 + (i + 0.5) * c.cell < 0 ? 5 : 60;
    w.coast = { ...c, depth };
    v.ship.aground = { since: 0, at: "midships", lacking: 0.3, borne: 0.1, bottom: "sand" };
    w.wind.meanSpeed = knots(20);
    expect(pressChecks(w, v).map((x) => x.proposal)).toEqual([{ kind: "make-sail", preset: "reefed lugs" }]);
  });
});
