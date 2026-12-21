/**
 * Taking possession by boat (docs/design/the-convoy-and-the-summons.md, section 5): the cutter goes to
 * the struck vessel named and to nothing else, comes alongside her lee side and puts a prize crew of three aboard;
 * she lies by that prize until the ship signals her to take another, or recalls her.
 */
import { describe, expect, it } from "vitest";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { officerOf, possess } from "../../src/orders/boat-officer.ts";
import { boatVessel, hoistOut } from "../../src/orders/boats.ts";
import { colours, showColours } from "../../src/orders/colours.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";

const cv = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!;
const ship = (w: World, id: string) => w.ships.find((x) => x.id === id)!;

/** Step up to `s` seconds, until `done` says so: the events. */
function run(w: World, s: number, done: (es: GameEvent[]) => boolean = () => false): GameEvent[] {
  const all: GameEvent[] = [];
  for (let i = 0; i < s * 2; i++) {
    all.push(...stepWorld(w));
    if (done(all)) break;
  }
  return all;
}
const has = (type: string, id?: string) => (es: GameEvent[]) => es.some((e) => e.type === type && (!id || e.data?.vessel === id));

/** Struck: her colours down and lying to under bare poles, where (`along`, `out`) in our body axes puts her (m). */
function struckAt(w: World, id: string, along: number, out: number): void {
  const v = ship(w, id), us = ours(w).ship, at = bodyToWorld(us, along, out);
  v.ship.x = at.x;
  v.ship.y = at.y;
  v.ship.u = 0;
  cv(w, id).state = "struck";
  cv(w, id).believes = "enemy";
  showColours(v, "none");
  issueOrder(w, { kind: "make-sail", preset: "bare poles" }, v);
}

/** Our colours up, the sloop lying to under bare poles, the cutter hoisted out and on her boat rope; the convoy far off. */
function scene(): World {
  const w = createFirstCommand(1);
  showColours(ours(w), "own");
  for (const v of w.ships.slice(1)) v.ship.x += 60 * NAUTICAL_MILE;
  issueOrder(w, { kind: "make-sail", preset: "bare poles" });
  ours(w).ship.u = 0;
  w.officers.enabled = false;
  if (!hoistOut(w).ok) throw new Error("the cutter would not hoist out");
  run(w, 1200, has("BoatHoistedOut"));
  return w;
}

describe("taking possession by boat", () => {
  it("sent to a struck merchant, the cutter goes alongside her and puts three men aboard (T174): she is taken, under our colours", () => {
    const w = scene();
    struckAt(w, "marie-jeanne", 0, 3 * CABLE);
    expect(possess(w, "marie-jeanne")).toEqual({ ok: true, how: "away" });
    const out = run(w, 1800, has("PrizeTaken", "marie-jeanne"));
    expect(out.some((e) => e.type === "PrizeTaken" && e.data?.vessel === "marie-jeanne")).toBe(true);
    expect(cv(w, "marie-jeanne").state).toBe("taken");
    expect(colours(ship(w, "marie-jeanne"))).toBe("british");
    const o = officerOf(w)!;
    expect(o.duty).toBe("lying-by");
    expect(o.men).toBe(7);
    expect(out.find((e) => e.type === "PrizeBoarded")?.data?.men).toBe(3);
    const b = boatVessel(w)!.ship, mj = ship(w, "marie-jeanne").ship;
    expect(Math.hypot(b.x - mj.x, b.y - mj.y)).toBeLessThan(60);
  });

  it("lying by her first prize she stays made fast astern of her, an hour on (the user's seed 27205: she drifted 18 cables off)", () => {
    const w = scene();
    struckAt(w, "marie-jeanne", 0, 3 * CABLE);
    possess(w, "marie-jeanne");
    run(w, 1800, has("PrizeTaken", "marie-jeanne"));
    run(w, 3600);
    expect(officerOf(w)!.duty).toBe("lying-by");
    const b = boatVessel(w)!.ship, mj = ship(w, "marie-jeanne");
    expect(Math.hypot(b.x - mj.ship.x, b.y - mj.ship.y)).toBeLessThan(mj.cls.hull.lwl / 2 + 40);
  });

  it("lying by her first prize she does not go on to a second struck vessel until the ship signals her to; then she takes her, and keeps four to pull home", () => {
    const w = scene();
    struckAt(w, "marie-jeanne", 0, 3 * CABLE);
    struckAt(w, "deux-freres", 3 * CABLE, 3 * CABLE);
    possess(w, "marie-jeanne");
    run(w, 1800, has("PrizeTaken", "marie-jeanne"));
    run(w, 300);
    expect(cv(w, "deux-freres").state).toBe("struck");
    expect(officerOf(w)!.duty).toBe("lying-by");
    expect(possess(w, "deux-freres")).toEqual({ ok: true, how: "signal" });
    const out = run(w, 1800, has("PrizeTaken", "deux-freres"));
    expect(cv(w, "deux-freres").state).toBe("taken");
    expect(out.some((e) => e.type === "BoatTakesSignal")).toBe(true);
    expect(officerOf(w)!.men).toBe(4);
    expect(officerOf(w)!.duty).toBe("lying-by");
  });

  it("with her last prize crew aboard, the empty cutter is taken in tow astern of that prize, and stays there as she sails (UAT)", async () => {
    const { describeEvent } = await import("../../src/present/text.ts");
    const { recallBoat, TOW_PAINTER } = await import("../../src/orders/boat-officer.ts");
    const w = scene();
    struckAt(w, "marie-jeanne", 0, 3 * CABLE);
    possess(w, "marie-jeanne");
    officerOf(w)!.men = 5; // five left: a crew of three would leave too few to pull, so all five go (T174)
    const out = run(w, 1800, has("PrizeTaken", "marie-jeanne"));
    const o = officerOf(w)!;
    expect(o.duty).toBe("in-tow");
    expect(o.towedBy).toBe("marie-jeanne");
    // The scene keeps the convoy out of sight until she is put here, so she was never named: her papers name her (T27).
    // By the time the cutter, lowered from her davits (T35), has her, her rig is made out.
    expect(describeEvent(out.find((e) => e.type === "PrizeTaken")!, w)).toBe(
      "First lieutenant: The chasse-marée is ours, sir: her papers name her the Marie-Jeanne. Mr Lisle has gone aboard her with the last five men, and taken the cutter in tow astern. He has his orders: to keep two miles from the enemy.");
    const mj = ship(w, "marie-jeanne").ship;
    issueOrder(w, { kind: "make-sail", preset: ship(w, "marie-jeanne").cls.sailLadder[0]! }, ship(w, "marie-jeanne"));
    run(w, 300);
    const b = boatVessel(w)!.ship;
    expect(mj.u).toBeGreaterThan(0.5);
    expect(b.heading).toBeCloseTo(mj.heading, 5);
    expect(b.u).toBeCloseTo(mj.u, 5);
    const astern = bodyToWorld(mj, -(ship(w, "marie-jeanne").cls.hull.lwl / 2 + TOW_PAINTER), 0);
    expect(Math.hypot(b.x - astern.x, b.y - astern.y)).toBeLessThan(1);
    expect(recallBoat(w)).toEqual({ ok: false, why: "in tow" });
    expect(possess(w, "deux-freres")).toEqual({ ok: false, why: "no men" });
  });

  it("with no prize crews left in her she will not be sent again; on her way to one she is not sent to another", () => {
    const w = scene();
    struckAt(w, "marie-jeanne", 0, 3 * CABLE);
    struckAt(w, "deux-freres", 0, -3 * CABLE);
    possess(w, "marie-jeanne");
    run(w, 60);
    expect(possess(w, "deux-freres")).toEqual({ ok: false, why: "on her way" });
    officerOf(w)!.men = 0;
    expect(possess(w, "deux-freres")).toEqual({ ok: false, why: "no men" });
  });

  it("the sloop lying by a struck merchant no longer takes her: only the boat does", () => {
    const w = scene();
    struckAt(w, "marie-jeanne", 0, 0.5 * CABLE);
    run(w, 180);
    expect(cv(w, "marie-jeanne").state).toBe("struck");
  });
});

describe("a boat bound for her (T124, the user's UAT: 'asking me to do what I just asked to do')", () => {
  it("signalled to take another while lying by her first prize, the boat is bound for her: no offer of a boat for her while the signal flies unread", async () => {
    const { boatBoundFor } = await import("../../src/orders/boats.ts");
    const { PRIZE_WAIT_S } = await import("../../src/orders/lieutenant.ts");
    const w = scene();
    struckAt(w, "deux-freres", 0, 3 * CABLE);
    possess(w, "deux-freres");
    run(w, 1800, has("PrizeTaken", "deux-freres"));
    expect(officerOf(w)!.duty).toBe("lying-by");
    struckAt(w, "marie-jeanne", 3 * CABLE, -1 * CABLE);
    cv(w, "marie-jeanne").struckAt = w.t - PRIZE_WAIT_S - 10;
    expect(boatBoundFor(w, "marie-jeanne")).toBe(false);
    // "Signal the cutter to take the Marie-Jeanne": her pendant over eight-nought, at the main.
    expect(possess(w, "marie-jeanne")).toEqual({ ok: true, how: "signal" });
    expect(boatBoundFor(w, "marie-jeanne")).toBe(true);
    w.officers.enabled = true;
    const asked: string[] = [];
    for (let i = 0; i < 240; i++) { stepWorld(w); if (w.officers.inquiry) asked.push(w.officers.inquiry.kind); }
    expect(asked).not.toContain("prize-waiting");
  });
});
