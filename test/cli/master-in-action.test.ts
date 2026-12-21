/**
 * The master's helm and sail work in action (tickets.md, T80; docs/review/first-command-agent-uat-2026-12-16.md,
 * "The master's helm and sail work"). Each case plays the opening of one of the agent's games
 * (docs/review/uat-games/) to the moment the fault showed, and holds the master to what he should have done.
 */
import { knowTheFrenchIn, knownLevel } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { bearingTo, rangeTo } from "../../src/core/relative.ts";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { runTo } from "../../src/time/controller.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { CABLE, knots, toKnots } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import { presetArea, presetSet, setSailArea } from "../../src/ship/ship.ts";

const OPTS = { autoPause: "normal", station: null, save: null, par: false, damage: "real" } as const;

function game(seed: number): Session {
  const r = knownLevel(startLevel("first-command", { ...OPTS, seed }));
  if ("error" in r) throw new Error(r.error);
  return r.session;
}

/** The orders at their game times (s), as the agent gave them. */
function play(s: Session, orders: [number, string][]): void {
  for (const [t, line] of orders) {
    runTo(s.clock, t);
    execute(s, line);
  }
}

/** Steps of the world for `s` seconds; the events. */
function run(w: World, s: number): GameEvent[] {
  const out: GameEvent[] = [];
  for (let i = 0; i < s * 2; i++) out.push(...stepWorld(w));
  return out;
}

/**
 * The first command at quarters, the Vigilante a slow enemy `cables` off on `bearing` from our bow (deg, + to
 * starboard), steering our course under `preset`, with no captain to change it; the rest of the convoy far off.
 */
function action(cables: number, bearing: number, preset: string, heading = 45, herHeading = heading): World {
  const w = knowTheFrenchIn(createFirstCommand(1));
  w.officers.enabled = false;
  Object.assign(w.wind, { meanDir: 191, meanSpeed: knots(8), pending: [], ramp: undefined }); // as it blew at 09:51 in uat-2
  const me = ours(w);
  for (const v of w.ships.slice(1)) if (v.id !== "vigilante") v.ship.x += 100_000;
  Object.assign(me.ship, { heading });
  const vig = w.ships.find((v) => v.id === "vigilante")!;
  const at = bodyToWorld(me.ship, Math.cos((bearing * Math.PI) / 180) * cables * CABLE, Math.sin((bearing * Math.PI) / 180) * cables * CABLE);
  Object.assign(vig.ship, { x: at.x, y: at.y, heading: herHeading });
  vig.officer = undefined;
  issueOrder(w, { kind: "make-sail", preset }, vig);
  issueOrder(w, { kind: "steer", heading: herHeading }, vig);
  w.convoy!.vessels.find((x) => x.id === "vigilante")!.believes = "enemy";
  beatToQuarters(w);
  run(w, 120);
  return w;
}

/** Keeping her on our larboard beam at a cable for ten minutes: the least way and canvas, and where she lay from the Vigilante's bow. */
function keepOnBeam(w: World) {
  const me = ours(w), her = w.ships.find((v) => v.id === "vigilante")!;
  issueOrder(w, { kind: "keep-station", target: "vigilante", name: "Vigilante", mode: "station", at: { bearing: 90, range: CABLE } });
  const m = { slowest: Infinity, canvas: Infinity, near: Infinity, far: 0, abaft: 180, before: 0, herKn: 0 };
  for (let t = 0; t < 600; t += 10) {
    run(w, 10);
    m.canvas = Math.min(m.canvas, setSailArea(me.ship, me.cls));
    if (t < 120) continue; // settling to it
    const range = rangeTo(me.ship, her.ship), from = Math.abs(norm180(bearingTo(her.ship, me.ship) - her.ship.heading));
    m.slowest = Math.min(m.slowest, toKnots(me.ship.u));
    m.near = Math.min(m.near, range); m.far = Math.max(m.far, range); m.abaft = Math.min(m.abaft, from); m.before = Math.max(m.before, from);
    m.herKn = Math.max(m.herKn, toKnots(her.ship.u));
  }
  return { ...m, fighting: presetArea(me.cls, "topsails") - 1 };
}

describe("keeping a slow enemy on the beam in action (T80, 2)", () => {
  it("never shortens below fighting sail, keeps steerage way, and keeps her abeam (uat-2, 09:51: two knots)", () => {
    const m = keepOnBeam(action(1, -90, "topsails", 21));
    expect(m.herKn).toBeLessThan(3);
    expect(m.canvas).toBeGreaterThanOrEqual(m.fighting);
    expect(m.slowest).toBeGreaterThan(1.75);
    expect(m.near).toBeGreaterThan(0.5 * CABLE);
    expect(m.far).toBeLessThan(2 * CABLE);
    expect(m.abaft).toBeGreaterThan(60);
    expect(m.before).toBeLessThan(120);
  });

  it("an enemy of a knot: he sheers off her course to keep his way, and never crosses her bow", () => {
    const m = keepOnBeam(action(1, -90, "close-reefed topsails", 21));
    expect(m.herKn).toBeLessThan(1.5);
    expect(m.canvas).toBeGreaterThanOrEqual(m.fighting);
    expect(m.slowest).toBeGreaterThan(1.75);
    expect(m.abaft).toBeGreaterThan(20);
    expect(m.far).toBeLessThan(3 * CABLE);
  });
});

describe("closing an enemy who holds her distance (T80, 3)", () => {
  it("from her bow he closes her, on to her quarter, under the sail it takes, and never says he will overrun her (uat-5, 09:52)", () => {
    // As at 09:52 in uat-5: she five cables off on our larboard quarter, steering our course or near it; we on her starboard bow.
    const w = action(5.4, -115, "plain sail", 126, 130);
    const me = ours(w), her = w.ships.find((v) => v.id === "vigilante")!;
    issueOrder(w, { kind: "keep-station", target: "vigilante", name: "Vigilante", mode: "close", until: CABLE });
    const said: GameEvent[] = [];
    let nearest = Infinity, slowest = Infinity;
    for (let t = 0; t < 900; t += 10) {
      said.push(...run(w, 10));
      nearest = Math.min(nearest, rangeTo(me.ship, her.ship));
      if (t >= 60) slowest = Math.min(slowest, toKnots(me.ship.u));
    }
    expect(said.filter((e) => e.type === "SpeedBeyond")).toEqual([]);
    expect(nearest).toBeLessThan(1.5 * CABLE);
    expect(slowest).toBeGreaterThan(1.75);
  });
});

describe("all plain sail ordered while hove to (T80, 4)", () => {
  it("is set in full, the courses with it, when she fills away (uat-11, 08:33 to 08:57)", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    w.officers.enabled = false;
    const me = ours(w);
    issueOrder(w, { kind: "make-sail", preset: "all sail" });
    run(w, 240);
    issueOrder(w, { kind: "heave-to" });
    run(w, 240);
    issueOrder(w, { kind: "make-sail", preset: "all plain sail" });
    run(w, 120);
    issueOrder(w, { kind: "steer", heading: 45 });
    run(w, 420);
    expect(presetSet(me.ship, me.cls)).toBe("all plain sail");
  });
});

describe("make for a ship among merchants coming to us (T80, 1)", () => {
  it("holds on for the Vigilante under French colours, and neither circles nor runs a merchant down (uat-2, 08:30 to 09:06)", () => {
    const s = game(2);
    play(s, [[0, "hoist French colours"], [0, "steer for the Vigilante"], [600.5, "beat to quarters"], [621, "yes"]]);
    const w = s.clock.world, me = ours(w);
    let worst = 0, nearest = Infinity;
    for (let t = 1800; t <= 3960; t += 30) {
      runTo(s.clock, t);
      const brig = w.ships.find((v) => v.id === "vigilante")!;
      worst = Math.max(worst, Math.abs(norm180(me.ship.heading - bearingTo(me.ship, brig.ship))));
      for (const id of ["marie-jeanne", "deux-freres"]) nearest = Math.min(nearest, rangeTo(me.ship, w.ships.find((v) => v.id === id)!.ship));
    }
    expect(worst).toBeLessThan(45);
    expect(nearest).toBeGreaterThan(40);
  });
});
