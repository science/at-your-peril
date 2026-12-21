/**
 * "Guns bear" by the broadside's own rule (T147, fault 1 of the agent's UAT of 2026-12-20): firing by broadsides or
 * held for the word, the lieutenant says she bears only when the broadside would go: three quarters of the side's guns
 * bearing within the gun captains' range, the carronades' and not the long six's. At seed 1 he said "Starboard guns
 * bear, sir." at six cables, twice, stopping the clock, and no gun fired.
 */
import { describe, expect, it } from "vitest";
import { CABLE } from "../../src/core/units.ts";
import { carryOutDeck } from "../../src/cli/deck.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { captainOf } from "../../src/orders/captain.ts";
import { carry } from "../../src/orders/gun-reports.ts";
import { gunsOf, runOut } from "../../src/orders/guns.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { beatToQuarters, CLEAR_FOR_ACTION } from "../../src/orders/quarters.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { yawBand } from "../../src/orders/yaw-fire.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";

const run = (w: World, s: number) => { const out: GameEvent[] = []; for (const end = w.t + s; w.t < end;) out.push(...stepWorld(w)); return out; };
const vig = (w: World) => w.ships.find((v) => v.id === "vigilante")!;
const of = (events: GameEvent[], type: string) => events.filter((e) => e.type === type);

/** The Pelican at quarters, run out, steering north; the Vigilante idle on her starboard beam, `metres` off. */
function abeam(): World {
  const w = createFirstCommand(1);
  for (const v of w.ships.slice(1)) if (v.id !== "vigilante") v.ship.x += 100_000;
  w.convoy!.vessels.find((x) => x.id === "vigilante")!.believes = "enemy";
  captainOf(vig(w))!.fighting = false;
  ours(w).colours = "british";
  w.officers.silenced.push("spares-below", "fighting-sail");
  beatToQuarters(w);
  run(w, CLEAR_FOR_ACTION + 1);
  issueOrder(w, { kind: "steer", heading: 0 });
  run(w, 60);
  runOut(w, "starboard");
  runOut(w, "larboard");
  run(w, 30);
  return w;
}

/** The Vigilante put on our starboard beam, `metres` off, heading as we do and keeping pace. */
function place(w: World, metres: number): void {
  const us = ours(w), at = bodyToWorld(us.ship, 0, metres);
  Object.assign(vig(w).ship, { x: at.x, y: at.y, heading: us.ship.heading, u: us.ship.u, v: 0, r: 0 });
}

/** Between the broadside's reach and the longest gun's: where the report used to say she bears. */
function between(w: World): number {
  const will = yawBand(w)!.will, reach = carry(ours(w));
  expect(reach).toBeGreaterThan(will + CABLE);
  return (will + reach) / 2;
}

describe("guns bear, by the broadside's own rule (T147, 1)", () => {
  it("firing by broadsides, beyond the carronades' reach: nothing said, nothing fired", () => {
    const w = abeam();
    carryOutDeck(w, { kind: "fire", how: "by-broadside", target: "vigilante" });
    place(w, between(w));
    const e: GameEvent[] = [];
    for (let i = 0; i < 20; i++) { place(w, between(w)); e.push(...run(w, 1)); }
    expect(of(e, "GunsBear")).toEqual([]);
    expect(of(e, "ShotsFired")).toEqual([]);
  });

  it("held for the word, beyond the carronades' reach: neither 'guns bear' nor the held broadside's 'bear'", () => {
    const w = abeam();
    carryOutDeck(w, { kind: "fire", how: "held", target: "vigilante" });
    const e: GameEvent[] = [];
    for (let i = 0; i < 20; i++) { place(w, between(w)); e.push(...run(w, 1)); }
    expect(of(e, "GunsBear")).toEqual([]);
    expect(of(e, "BroadsideBears")).toEqual([]);
  });

  it("firing by broadsides within reach, the broadside ready: it goes, and no word that she bears", () => {
    const w = abeam();
    carryOutDeck(w, { kind: "fire", how: "by-broadside", target: "vigilante" });
    const e: GameEvent[] = [];
    for (let i = 0; i < 10; i++) { place(w, 2 * CABLE); e.push(...run(w, 1)); }
    expect(of(e, "ShotsFired").length).toBeGreaterThan(0);
    expect(of(e, "GunsBear")).toEqual([]);
  });

  it("firing by broadsides within reach, the side still loading: he says she bears", () => {
    const w = abeam();
    carryOutDeck(w, { kind: "fire", how: "by-broadside", target: "vigilante" });
    for (const s of Object.values(gunsOf(ours(w)).state)) s.loaded = null;
    const e: GameEvent[] = [];
    for (let i = 0; i < 3; i++) { place(w, 2 * CABLE); e.push(...run(w, 1)); }
    expect(of(e, "GunsBear").map((x) => x.data!.side)).toEqual(["starboard"]);
  });
});
