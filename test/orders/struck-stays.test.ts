/**
 * A struck escort does not fight again (ticket T54, found by T50): one that strikes while she still takes us for a
 * friend, and then learns we are the enemy, stays struck. She does not clear for action, run out or fire, and her
 * commander does not take up the fight.
 */
import { describe, expect, it } from "vitest";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { captainOf } from "../../src/orders/captain.ts";
import { showColours } from "../../src/orders/colours.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { readOurColours } from "./support.ts";

const cv = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!;
const ship = (w: World, id: string) => w.ships.find((x) => x.id === id)!;

function run(w: World, s: number): GameEvent[] {
  const all: GameEvent[] = [];
  for (let i = 0; i < s * 2; i++) all.push(...stepWorld(w));
  return all;
}

/** The Vigilante struck and lying to five cables on our beam (beyond SEEN_THROUGH), still taking us for a friend; the rest of the convoy far off. */
function struckUnderFalseColours(): World {
  const w = createFirstCommand(1);
  showColours(ours(w), "french");
  for (const v of w.ships.slice(1)) v.ship.x += 60 * NAUTICAL_MILE;
  const v = ship(w, "vigilante"), at = bodyToWorld(ours(w).ship, 0, 5 * CABLE);
  Object.assign(v.ship, { x: at.x, y: at.y, u: 0, heading: ours(w).ship.heading });
  cv(w, "vigilante").state = "struck";
  cv(w, "vigilante").believes = "friend";
  showColours(v, "none");
  issueOrder(w, { kind: "make-sail", preset: "bare poles" }, v);
  return w;
}

function expectStillStruck(w: World, es: GameEvent[]): void {
  const v = ship(w, "vigilante");
  expect(cv(w, "vigilante").state).toBe("struck");
  expect(v.quarters ?? null).toBeNull();
  expect(captainOf(v)?.fighting ?? false).toBe(false);
  expect(w.gunnery?.next.vigilante).toBeUndefined();
  expect(es.filter((e) => e.type === "EscortAlerted")).toEqual([]);
  // The commodore struck makes no signal to fight: not "close on me", nor the private signal's challenge.
  expect(es.filter((e) => e.type === "EscortSignal" && e.data?.kind !== "every-man")).toEqual([]);
  expect(v.colours).toBeNull();
}

describe("a struck escort does not fight again (T54)", () => {
  it("struck under our French colours, she sees ours hoisted and stays struck", () => {
    const w = struckUnderFalseColours();
    const es = run(w, 60);
    expect(cv(w, "vigilante").believes).toBe("friend");
    showColours(ours(w), "own");
    es.push(...run(w, 10 * 60));
    expect(cv(w, "vigilante").believes).toBe("enemy");
    expectStillStruck(w, es);
  });

  it("struck with our own colours already up, she learns it at once and stays struck", () => {
    const w = struckUnderFalseColours();
    showColours(ours(w), "own");
    const es = run(w, 10 * 60);
    expectStillStruck(w, es);
  });

  it("her commander fighting when she is marked struck, her rulings lifted, stands down and fires no more", () => {
    const w = struckUnderFalseColours();
    const v = ship(w, "vigilante");
    cv(w, "vigilante").state = undefined;
    showColours(ours(w), "own");
    readOurColours(w, "vigilante"); // her people have made out our own colours (T114)
    run(w, 1);
    expect(v.quarters).toBeTruthy();
    expect(captainOf(v)?.fighting).toBe(true);
    // Struck (by the umpires' ruling, lifted since by our beating the retreat): only her state says so now.
    cv(w, "vigilante").state = "struck";
    const es = run(w, 10 * 60);
    expect(captainOf(v)?.fighting).toBe(false);
    expect(v.quarters ?? null).toBeNull();
    expect(w.gunnery?.next.vigilante).toBeUndefined();
    expect(es.filter((e) => e.type === "EscortSignal" && e.data?.kind !== "every-man")).toEqual([]);
  });
});
