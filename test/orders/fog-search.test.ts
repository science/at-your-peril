/**
 * Searching in fog, by character (the-convoy-orders.md, 9; the user, 2026-12-11): an eager captain searches
 * longer and wider, a careful one gives up sooner and goes back to his duty; given up, he lies to and listens for
 * our guns or our bell. And the convoy judges the sloop by what it sees.
 */
import { describe, expect, it } from "vitest";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { BELL_EVERY, captainOf, SEARCH_S, SWEEP_LEG } from "../../src/orders/captain.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import { shamFight } from "./support.ts";
import { LOST_S } from "../../src/orders/convoy.ts";
import { snapshot } from "../../src/inspect/frame.ts";

function run(w: World, seconds: number): void {
  for (const end = w.t + seconds; w.t < end - 1e-9;) stepWorld(w);
}
function thickFog(w: World): void {
  w.visibility = { clear: 8 * NAUTICAL_MILE, fog: { banks: [{ x: 0, y: 0, radius: 40 * NAUTICAL_MILE }], thick: 50, edge: 50, drift: { east: 0, north: 0 } } };
}
/** The sham fight, the Circe of the temperament given; the fog comes down and the Apollo runs west unseen. */
function lostHer(temperament: "eager" | "careful") {
  const s = shamFight();
  s.captain.temperament = temperament;
  issueOrder(s.w, { kind: "steer", heading: 90 });
  run(s.w, 90);
  thickFog(s.w);
  run(s.w, 10);
  issueOrder(s.w, { kind: "steer", heading: 270 });
  run(s.w, 60);
  expect(s.captain.search).toBeDefined();
  return s;
}

describe("searching in fog, by character", () => {
  it("a careful captain gives up within a quarter of an hour, and makes back for the exercise's start", () => {
    const { w, circe, captain } = lostHer("careful");
    run(w, SEARCH_S.careful + 60);
    expect(captain.search?.gaveUp).toBeDefined();
    const home = captain.home!, off = () => Math.hypot(circe.ship.x - home.x, circe.ship.y - home.y);
    const before = off();
    run(w, 20 * 60);
    expect(circe.order?.spec.kind === "heave-to" || off() < before - 3 * CABLE).toBe(true);
    expect(circe.order?.spec.kind).toMatch(/beat-to|heave-to/);
  }, 120_000);

  it("an eager captain searches longer, sweeping across her last course", () => {
    const { w, circe, captain } = lostHer("eager");
    const headings = new Set<number>();
    for (let i = 0; i < (SEARCH_S.careful + 2 * SWEEP_LEG + 300) / 60; i++) { run(w, 60); headings.add(Math.round(circe.ship.heading / 30)); }
    expect(captain.search?.gaveUp).toBeUndefined();
    expect(headings.size).toBeGreaterThan(2);
    run(w, SEARCH_S.eager - SEARCH_S.careful);
    expect(captain.search?.gaveUp).toBeDefined();
  }, 120_000);

  it("given up, he listens: our gun brings him back searching towards it", () => {
    const { w, captain } = lostHer("careful");
    run(w, SEARCH_S.careful + 60);
    expect(captain.search?.gaveUp).toBeDefined();
    const us = { x: ours(w).ship.x, y: ours(w).ship.y };
    w.lastGun = { t: w.t, ...us };
    run(w, 30);
    expect(captain.search?.gaveUp).toBeUndefined();
    expect(captain.search).toMatchObject({ heard: "gun", ...us });
  }, 120_000);

  it("and our bell, struck at the half hour, within a mile", () => {
    const { w, circe, captain } = lostHer("careful");
    run(w, SEARCH_S.careful + 60);
    const next = (Math.floor(w.t / BELL_EVERY) + 1) * BELL_EVERY;
    run(w, next - w.t - 20);
    expect(captain.search?.heard).toBeUndefined();
    const at = bodyToWorld(ours(w).ship, 0, 0.6 * NAUTICAL_MILE);
    Object.assign(circe.ship, { x: at.x, y: at.y });
    run(w, 60);
    expect(captain.search).toMatchObject({ heard: "bell" });
  }, 120_000);

  it("an escort that gives up goes back to the convoy: she keeps station on the brig", () => {
    const w = createFirstCommand(1);
    w.officers.enabled = false;
    const furet = w.ships.find((v) => v.id === "furet")!, c = captainOf(furet)!;
    w.convoy!.vessels.find((x) => x.id === "furet")!.believes = "enemy";
    c.fighting = true;
    c.temperament = "careful";
    const at = bodyToWorld(ours(w).ship, 4 * CABLE, 0);
    Object.assign(furet.ship, { x: at.x, y: at.y });
    run(w, 60);
    thickFog(w);
    run(w, 30);
    issueOrder(w, { kind: "steer", heading: (ours(w).ship.heading + 180) % 360 });
    run(w, SEARCH_S.careful + 240);
    expect(c.search?.gaveUp).toBeDefined();
    expect(furet.order?.spec).toMatchObject({ kind: "keep-station", target: "vigilante" });
  }, 120_000);
});

describe("the convoy judges the sloop by what it sees", () => {
  it("an escort does not see through a sloop she cannot see; in clear weather, she does", () => {
    const scene = (fog: boolean) => {
      const w = createFirstCommand(1);
      if (fog) thickFog(w);
      const vig = w.ships.find((v) => v.id === "vigilante")!;
      const at = bodyToWorld(ours(w).ship, 2 * CABLE, 0);
      Object.assign(vig.ship, { x: at.x, y: at.y });
      run(w, 120);
      return w.convoy!.vessels.find((x) => x.id === "vigilante")!.believes;
    };
    expect(scene(false)).toBe("enemy");
    expect(scene(true)).toBe("friend");
  }, 120_000);
});

describe("a merchant running loses the sloop in the fog (in it herself)", () => {
  it("in the fog she stops and lies to, and the god view says she lies to in the fog", () => {
    const w = createFirstCommand(1);
    const mj = w.ships.find((v) => v.id === "marie-jeanne")!, x = w.convoy!.vessels.find((c) => c.id === "marie-jeanne")!;
    x.believes = "enemy";
    x.state = "running";
    run(w, 30);
    thickFog(w);
    const at = bodyToWorld(ours(w).ship, 0, 2 * NAUTICAL_MILE);
    Object.assign(mj.ship, { x: at.x, y: at.y });
    run(w, LOST_S + 120);
    expect(x.state).toBe("lying-to");
    expect(snapshot(w).ships.find((s) => s.id === "marie-jeanne")!.convoy?.doing).toBe("lying to in the fog");
  }, 120_000);
});
